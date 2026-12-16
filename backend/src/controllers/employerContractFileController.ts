import { Request, Response } from 'express'
import { createWriteStream } from 'fs'
import { mkdir, readFile, rm } from 'fs/promises'
import path from 'path'
import { createHash, randomBytes, randomInt, randomUUID } from 'crypto'
import { Readable } from 'stream'
import JSZip from 'jszip'
import { getRequestAgencyId } from '../auth'
import {
  addEmployerContractFilesStore,
  deleteEmployerContractFileStore,
  getEmployerContractFileStore,
  getEmployerContractFilesStore,
  createEmployerDocumentEmailAccessStore,
  getEmployerDocumentEmailAccessStore,
  setEmployerDocumentEmailCodeStore,
  verifyEmployerDocumentEmailCodeStore,
  consumeEmployerDocumentEmailGrantStore,
} from '../store'
import { downloadPrivateObject, isPrivateStorageRef } from '../services/privateStorageService'
import { sendMarketingEmail } from '../email'
import { getEmployerContractStore } from '../store'

const MAX_FILES = 10
const MAX_BYTES_PER_FILE = 100 * 1024 * 1024
const MAX_BYTES_TOTAL = 200 * 1024 * 1024
const UNSUPPORTED_FILE_MESSAGE = 'Only PDF and Excel (.xlsx) files are allowed'
const FILE_SIZE_LIMIT_MESSAGE = 'File exceeds 100MB limit'
const uploadsRoot = path.resolve(__dirname, '../../data/uploads')
const PDF_HEADER = Buffer.from('%PDF-', 'ascii')
const XLSX_HEADER = Buffer.from([0x50, 0x4b, 0x03, 0x04])
const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

const normalizeBase64 = (value: string) => value.replace(/\s+/g, '')

const escapeRegExp = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const sanitizePathSegment = (value: string, fallback: string) => {
  const normalized = value
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
  return normalized || fallback
}

const buildUploadTarget = (
  agencyId: number,
  refCode: string,
  fileName: string
) => {
  const safeRef = sanitizePathSegment(refCode, 'general')
  const sanitizedName = sanitizePathSegment(fileName, 'document.pdf')
  const extension = path.extname(sanitizedName).toLowerCase() || '.pdf'
  const baseName = path.basename(sanitizedName, path.extname(sanitizedName)) || 'document'
  const uniqueFileName = `${baseName}-${randomUUID()}${extension}`
  const relativePath = path
    .posix
    .join('employer-contract-files', `agency-${agencyId}`, safeRef, uniqueFileName)
  return {
    absolutePath: path.join(uploadsRoot, relativePath),
    relativePath,
  }
}

const writeChunk = async (stream: ReturnType<typeof createWriteStream>, chunk: Buffer) => {
  if (stream.write(chunk)) {
    return
  }
  await new Promise<void>((resolve, reject) => {
    stream.once('drain', resolve)
    stream.once('error', reject)
  })
}

const streamMultipartDocumentToDisk = async (
  file: {
    name: string
    type: string
    size?: number
    stream: () => unknown
  },
  agencyId: number,
  refCode: string
) => {
  const normalizedType = file.type.trim().toLowerCase()
  const isXlsx = path.extname(file.name).toLowerCase() === '.xlsx' &&
    (!normalizedType || normalizedType === XLSX_MIME || normalizedType === 'application/octet-stream')
  const isPdf = path.extname(file.name).toLowerCase() === '.pdf' && file.type.trim().toLowerCase() === 'application/pdf'
  if (!isPdf && !isXlsx) throw new Error(UNSUPPORTED_FILE_MESSAGE)

  const target = buildUploadTarget(agencyId, refCode, file.name)
  await mkdir(path.dirname(target.absolutePath), { recursive: true })

  const fileStream = file.stream()
  const nodeStream = Readable.fromWeb(fileStream as globalThis.ReadableStream)
  const output = createWriteStream(target.absolutePath, { flags: 'wx' })

  let totalBytes = 0
  let header = Buffer.alloc(0)
  const expectedHeader = isPdf ? PDF_HEADER : XLSX_HEADER

  try {
    for await (const chunk of nodeStream) {
      const bufferChunk = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
      totalBytes += bufferChunk.length

      if (totalBytes > MAX_BYTES_PER_FILE) {
        throw new Error(FILE_SIZE_LIMIT_MESSAGE)
      }

      if (header.length < expectedHeader.length) {
        header = Buffer.concat([header, bufferChunk]).subarray(0, expectedHeader.length)
        if (
          header.length === expectedHeader.length &&
          !header.equals(expectedHeader)
        ) {
          throw new Error(UNSUPPORTED_FILE_MESSAGE)
        }
      }

      await writeChunk(output, bufferChunk)
    }

    if (header.length < expectedHeader.length || !header.equals(expectedHeader)) {
      throw new Error(UNSUPPORTED_FILE_MESSAGE)
    }

    await new Promise<void>((resolve, reject) => {
      output.end((error?: Error | null) => {
        if (error) {
          reject(error)
          return
        }
        resolve()
      })
    })

    return {
      size: totalBytes,
      storagePath: target.relativePath.replace(/\\/g, '/'),
    }
  } catch (error) {
    output.destroy()
    await rm(target.absolutePath, { force: true }).catch(() => undefined)
    throw error
  }
}

const parseMultipartRequest = async (req: Request) => {
  const requestUrl = `${req.protocol}://${req.get('host') || 'localhost'}${req.originalUrl || req.url}`
  const requestCtor = (globalThis as typeof globalThis & {
    Request: new (
      input: string,
      init: {
        method: string
        headers: Record<string, string>
        body: unknown
        duplex: 'half'
      }
    ) => {
      formData: () => Promise<{
        get: (name: string) => unknown
      }>
    }
  }).Request

  const webRequest = new requestCtor(requestUrl, {
    method: req.method,
    headers: Object.fromEntries(
      Object.entries(req.headers).flatMap(([key, value]) =>
        typeof value === 'string'
          ? [[key, value]]
          : Array.isArray(value)
          ? [[key, value.join(', ')]]
          : []
      )
    ),
    body: req,
    duplex: 'half',
  })

  return await webRequest.formData()
}

const isSupportedDocument = (type: string, fileName: string, buffer: Buffer) => {
  const normalizedType = type.trim().toLowerCase()
  const normalizedName = fileName.trim().toLowerCase()
  if (normalizedType === 'application/pdf' && normalizedName.endsWith('.pdf')) {
    return buffer.subarray(0, PDF_HEADER.length).equals(PDF_HEADER)
  }
  return (normalizedType === XLSX_MIME || normalizedType === 'application/octet-stream' || !normalizedType) && normalizedName.endsWith('.xlsx') &&
    buffer.subarray(0, XLSX_HEADER.length).equals(XLSX_HEADER)
}

export const listEmployerContractFiles = async (_req: Request, res: Response) => {
  try {
    const agencyId = await getRequestAgencyId(_req)
    const files = await getEmployerContractFilesStore(agencyId)
    res.status(200).json({
      files: files.map((f) => ({
        id: f.id,
        name: f.name,
        size: f.size,
        type: f.type,
        category: f.category,
        refCode: f.refCode,
        createdAt: f.createdAt,
      })),
    })
  } catch (error) {
    console.error('Error fetching contract files:', error)
    res.status(500).json({ error: 'Failed to fetch contract files' })
  }
}

export const uploadEmployerContractFiles = async (req: Request, res: Response) => {
  try {
    const agencyId = await getRequestAgencyId(req)
    const contentType = String(req.headers['content-type'] ?? '')
    if (/multipart\/form-data/i.test(contentType)) {
      const formData = await parseMultipartRequest(req)
      const uploadedFile = formData.get('file')
      const category = String(formData.get('category') ?? '').trim()
      const refCode = String(formData.get('refCode') ?? '').trim()

      if (
        !uploadedFile ||
        typeof uploadedFile !== 'object' ||
        typeof (uploadedFile as { name?: unknown }).name !== 'string' ||
        typeof (uploadedFile as { stream?: unknown }).stream !== 'function'
      ) {
        return res.status(400).json({ error: 'file is required' })
      }
      if (!category) {
        return res.status(400).json({ error: 'category is required' })
      }
      if (!refCode) {
        return res.status(400).json({ error: 'refCode is required' })
      }

      const file = uploadedFile as {
        name: string
        type: string
        size?: number
        stream: () => unknown
      }

      if (!file.name.trim()) {
        return res.status(400).json({ error: 'Invalid file payload' })
      }

      const [saved] = await addEmployerContractFilesStore([
        await (async () => {
          const persisted = await streamMultipartDocumentToDisk(file, agencyId, refCode)
          return {
            name: file.name,
            size: persisted.size,
            type: path.extname(file.name).toLowerCase() === '.xlsx' ? XLSX_MIME : 'application/pdf',
            dataBase64: '',
            storagePath: persisted.storagePath,
            category,
            refCode,
          }
        })(),
      ], agencyId)

      return res.status(200).json({
        fileUrl: `/api/employer-files/${saved.id}/view`,
        fileName: saved.name,
        category,
      })
    }

    const { files } = req.body as {
      files?: Array<{
        name?: string
        size?: number
        type?: string
        dataBase64?: string
        category?: string
        refCode?: string
      }>
    }
    if (!Array.isArray(files) || files.length === 0) {
      return res.status(400).json({ error: 'files is required' })
    }
    if (files.length > MAX_FILES) {
      return res.status(400).json({ error: `Max ${MAX_FILES} files` })
    }

    const normalized = files.map((file) => ({
      name: String(file.name ?? ''),
      size: Number(file.size ?? 0) || 0,
      type: String(file.type ?? ''),
      dataBase64: normalizeBase64(String(file.dataBase64 ?? '')),
      category: String(file.category ?? ''),
      refCode: String(file.refCode ?? ''),
    }))
    const validatedFiles: Array<{
      name: string
      size: number
      type: string
      dataBase64: string
      category: string
      refCode: string
    }> = []

    let totalBytes = 0
    for (const f of normalized) {
      if (!f.name || !f.size || !f.dataBase64) {
        return res.status(400).json({ error: 'Invalid file payload' })
      }
      if (!/^[A-Za-z0-9+/=\-_]+$/.test(f.dataBase64)) {
        return res.status(400).json({ error: 'Invalid base64 data' })
      }
      const buffer = Buffer.from(f.dataBase64, 'base64')
      if (!buffer.length) {
        return res.status(400).json({ error: 'Invalid file payload' })
      }
      if (buffer.length > MAX_BYTES_PER_FILE) {
        return res.status(400).json({ error: FILE_SIZE_LIMIT_MESSAGE })
      }
      totalBytes += buffer.length
      if (totalBytes > MAX_BYTES_TOTAL) {
        return res.status(413).json({ error: 'Total upload size exceeds 200MB limit' })
      }
      if (!isSupportedDocument(f.type, f.name, buffer)) {
        return res.status(400).json({ error: UNSUPPORTED_FILE_MESSAGE })
      }
      validatedFiles.push({
        ...f,
        size: buffer.length,
      })
    }

    const saved = await addEmployerContractFilesStore(validatedFiles, agencyId)
    res.status(200).json({
      files: saved.map((f) => ({
        id: f.id,
        name: f.name,
        size: f.size,
        type: f.type,
        category: f.category,
        refCode: f.refCode,
        createdAt: f.createdAt,
      })),
    })
  } catch (error) {
    console.error('Error uploading contract files:', error)
    const message = error instanceof Error ? error.message : ''
    if (message === UNSUPPORTED_FILE_MESSAGE) {
      return res.status(400).json({ error: UNSUPPORTED_FILE_MESSAGE })
    }
    if (message === FILE_SIZE_LIMIT_MESSAGE) {
      return res.status(413).json({ error: FILE_SIZE_LIMIT_MESSAGE })
    }
    res.status(500).json({ error: 'Failed to upload contract files' })
  }
}

const sendEmployerContractFile = async (
  req: Request,
  res: Response,
  disposition: 'attachment' | 'inline'
) => {
  try {
    const agencyId = await getRequestAgencyId(req)
    const id = Number(req.params.id)
    if (!Number.isFinite(id)) return res.status(400).json({ error: 'Invalid id' })
    const file = await getEmployerContractFileStore(id, agencyId)
    if (!file) return res.status(404).json({ error: 'File not found' })
    let buffer: Buffer
    if (file.storagePath && isPrivateStorageRef(file.storagePath)) {
      buffer = (await downloadPrivateObject(file.storagePath)) ?? Buffer.alloc(0)
    } else if (file.storagePath) {
      const resolvedPath = path.resolve(uploadsRoot, file.storagePath)
      if (!resolvedPath.startsWith(uploadsRoot + path.sep) && resolvedPath !== uploadsRoot) {
        return res.status(400).json({ error: 'Invalid file path' })
      }
      buffer = await readFile(resolvedPath)
    } else {
      buffer = Buffer.from(file.dataBase64, 'base64')
    }
    const safeFileName = file.name.replace(new RegExp(escapeRegExp('"'), 'g'), '')
    res.status(200)
      .setHeader('Content-Type', file.type || 'application/octet-stream')
      .setHeader('Content-Disposition', `${disposition}; filename="${safeFileName}"`)
      .send(buffer)
  } catch (error) {
    console.error('Error serving contract file:', error)
    res.status(500).json({ error: 'Failed to serve contract file' })
  }
}

export const viewEmployerContractFile = async (req: Request, res: Response) =>
  sendEmployerContractFile(req, res, 'inline')

export const downloadEmployerContractFile = async (req: Request, res: Response) =>
  sendEmployerContractFile(req, res, 'attachment')

export const deleteEmployerContractFile = async (req: Request, res: Response) => {
  try {
    const agencyId = await getRequestAgencyId(req)
    const id = Number(req.params.id)
    if (!Number.isFinite(id)) return res.status(400).json({ error: 'Invalid id' })
    const deleted = await deleteEmployerContractFileStore(id, agencyId)
    if (!deleted) return res.status(404).json({ error: 'File not found' })
    res.status(200).json({ message: 'File deleted successfully' })
  } catch (error) {
    console.error('Error deleting contract file:', error)
    res.status(500).json({ error: 'Failed to delete contract file' })
  }
}

export const emailEmployerContractFiles = async (req: Request, res: Response) => {
  try {
    const agencyId = await getRequestAgencyId(req)
    const refCode = String(req.params.refCode ?? '').trim()
    const { fileIds } = req.body as { fileIds?: unknown }
    if (!Array.isArray(fileIds) || fileIds.length < 1 || fileIds.length > 10) {
      return res.status(400).json({ error: 'Select between 1 and 10 documents.' })
    }
    const ids = [...new Set(fileIds.map((value) => Number(value)))]
    if (ids.length !== fileIds.length || ids.some((id) => !Number.isSafeInteger(id) || id < 1)) {
      return res.status(400).json({ error: 'Invalid document selection.' })
    }
    const contract = await getEmployerContractStore(refCode, agencyId)
    if (!contract) return res.status(404).json({ error: 'Employer contract not found.' })
    const toEmail = String(contract.employer.email ?? '').trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(toEmail)) {
      return res.status(400).json({ error: 'Add a valid employer email address and save the contract first.' })
    }
    const files = await Promise.all(ids.map((id) => getEmployerContractFileStore(id, agencyId)))
    if (files.some((file) => !file || file.refCode !== refCode)) {
      return res.status(404).json({ error: 'One or more selected documents do not belong to this employer.' })
    }
    const token = randomBytes(32).toString('base64url')
    const tokenHash = createHash('sha256').update(token).digest('hex')
    const linkBase = (process.env.PUBLIC_SITE_URL || process.env.SITE_URL || process.env.PUBLIC_APP_URL || process.env.FRONTEND_URL || 'https://rinzinagency.com').replace(/\/$/, '')
    const accessUrl = `${linkBase}/employer-documents/${token}`
    await createEmployerDocumentEmailAccessStore({
      tokenHash, agencyId, refCode, email: toEmail, fileIds: ids,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60_000).toISOString(),
      codeHash: '', codeExpiresAt: '', codeSentAt: '', attempts: 0, grantHash: '', grantExpiresAt: '',
    })
    const employerName = String(contract.employer.name ?? 'Employer').trim()
    const agencyName = String(contract.agency.name ?? 'Your employment agency').trim()
    await sendMarketingEmail({
      toEmail,
      toName: employerName,
      subject: `Documents for your employment contract ${refCode}`,
      text: `Dear ${employerName},\n\nYour documents for employment contract ${refCode} are ready. Open this secure link to request a one time password and download them:\n${accessUrl}\n\nThe link expires in 7 days.\n\nRegards,\n${agencyName}`,
      html: `<p>Dear ${employerName.replace(/[&<>\"]/g, '')},</p><p>Your documents for employment contract ${refCode.replace(/[&<>\"]/g, '')} are ready.</p><p><a href="${accessUrl}">Access documents securely</a></p><p>The link expires in 7 days. You will need a one time password sent to this email address to download the documents.</p><p>Regards,<br />${agencyName.replace(/[&<>\"]/g, '')}</p>`,
    })
    return res.status(200).json({ message: `Secure document link sent to ${toEmail}.`, sentCount: ids.length })
  } catch (error) {
    console.error('Error emailing employer documents:', error)
    return res.status(500).json({ error: 'Could not send documents. Check the email service configuration and try again.' })
  }
}

const hashValue = (value: string) => createHash('sha256').update(value).digest('hex')
const getPublicAccess = async (token: string) => getEmployerDocumentEmailAccessStore(hashValue(token))

export const requestEmployerDocumentEmailCode = async (req: Request, res: Response) => {
  try {
    const token = String(req.params.token ?? '')
    if (!/^[A-Za-z0-9_-]{40,60}$/.test(token)) return res.status(404).json({ error: 'This document link is invalid or expired.' })
    const access = await getPublicAccess(token)
    if (!access) return res.status(404).json({ error: 'This document link is invalid or expired.' })
    const code = String(randomInt(0, 1_000_000)).padStart(6, '0')
    const result = await setEmployerDocumentEmailCodeStore(access.tokenHash, hashValue(code))
    if (result === 'throttled') return res.status(429).json({ error: 'A code was just sent. Please wait a minute before requesting another.' })
    if (result !== 'ok') return res.status(410).json({ error: 'This document link is invalid or expired.' })
    await sendMarketingEmail({
      toEmail: access.email,
      subject: 'Your one time password for employer documents',
      text: `Your one time password is ${code}. It expires in 10 minutes. If you did not request this code, you can ignore this email.`,
      html: `<p>Your one time password is:</p><p style="font-size:28px;font-weight:bold;letter-spacing:6px">${code}</p><p>It expires in 10 minutes. If you did not request this code, you can ignore this email.</p>`,
    })
    return res.status(200).json({ message: 'A one time password was sent to the employer email address.', emailHint: access.email.replace(/^(.).+(@.*)$/, '$1••••$2') })
  } catch (error) {
    console.error('Error sending employer document OTP:', error)
    return res.status(500).json({ error: 'Could not send the one time password. Please try again later.' })
  }
}

export const verifyEmployerDocumentEmailCode = async (req: Request, res: Response) => {
  const token = String(req.params.token ?? '')
  const code = String((req.body as { code?: unknown })?.code ?? '').trim()
  if (!/^[A-Za-z0-9_-]{40,60}$/.test(token) || !/^\d{6}$/.test(code)) {
    return res.status(400).json({ error: 'Enter the 6 digit one time password.' })
  }
  try {
    const access = await getPublicAccess(token)
    if (!access) return res.status(404).json({ error: 'This document link is invalid or expired.' })
    const grant = randomBytes(32).toString('base64url')
    const result = await verifyEmployerDocumentEmailCodeStore(access.tokenHash, code, hashValue(grant))
    if (result !== 'ok') {
      const status = result === 'locked' ? 429 : result === 'expired' ? 410 : 400
      const error = result === 'locked' ? 'Too many incorrect attempts. Request a new code in a minute.' : result === 'code_expired' ? 'The one time password expired. Request a new one.' : result === 'expired' ? 'This document link is invalid or expired.' : 'The one time password is incorrect.'
      return res.status(status).json({ error })
    }
    return res.status(200).json({ grant })
  } catch (error) {
    console.error('Error verifying employer document OTP:', error)
    return res.status(500).json({ error: 'Could not verify the one time password.' })
  }
}

export const downloadEmployerDocumentsWithOtp = async (req: Request, res: Response) => {
  const token = String(req.params.token ?? '')
  const grant = String(req.query.grant ?? '')
  if (!/^[A-Za-z0-9_-]{40,60}$/.test(token) || !/^[A-Za-z0-9_-]{40,60}$/.test(grant)) {
    return res.status(400).json({ error: 'A valid verification is required.' })
  }
  try {
    const access = await getPublicAccess(token)
    if (!access) return res.status(404).json({ error: 'This document link is invalid or expired.' })
    const authorized = await consumeEmployerDocumentEmailGrantStore(hashValue(grant), access.tokenHash)
    if (!authorized) return res.status(403).json({ error: 'Verify the one time password before downloading.' })
    const files = await Promise.all(authorized.fileIds.map((id) => getEmployerContractFileStore(id, authorized.agencyId)))
    if (files.some((file) => !file || file.refCode !== authorized.refCode)) return res.status(404).json({ error: 'One or more documents are no longer available.' })
    const zip = new JSZip()
    let totalBytes = 0
    for (const file of files) {
      if (!file) continue
      let content: Buffer
      if (file.storagePath && isPrivateStorageRef(file.storagePath)) content = (await downloadPrivateObject(file.storagePath)) ?? Buffer.alloc(0)
      else if (file.storagePath) {
        const resolvedPath = path.resolve(uploadsRoot, file.storagePath)
        if (!resolvedPath.startsWith(uploadsRoot + path.sep)) return res.status(400).json({ error: 'Invalid document path.' })
        content = await readFile(resolvedPath)
      } else content = Buffer.from(file.dataBase64, 'base64')
      totalBytes += content.length
      if (!content.length || totalBytes > 100 * 1024 * 1024) return res.status(413).json({ error: 'Selected documents exceed the 100 MB download limit.' })
      const safeName = file.name.replace(/[\\/\r\n]+/g, '_').slice(0, 180) || `document-${file.id}`
      zip.file(`${file.id}-${safeName}`, content)
    }
    const archive = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' })
    const safeRef = authorized.refCode.replace(/[^a-zA-Z0-9_-]/g, '_')
    return res.status(200).setHeader('Content-Type', 'application/zip')
      .setHeader('Content-Disposition', `attachment; filename="employer-documents-${safeRef}.zip"`)
      .setHeader('Cache-Control', 'no-store')
      .send(archive)
  } catch (error) {
    console.error('Error preparing OTP protected employer documents:', error)
    return res.status(500).json({ error: 'Could not prepare the documents for download.' })
  }
}
