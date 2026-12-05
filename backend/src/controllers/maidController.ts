import { Request, Response } from 'express'
import { getAuthenticatedAgencyAdmin, getAuthenticatedClient, getRequestAgencyId } from '../auth'
import {
  addMaidPhotoStore,
  bulkUpsertMaidRecordsStore,
  createMaidStore,
  deleteMaidStore,
  getAgencyNameByIdStore,
  getAllMaidsStore,
  getMaidByReferenceCodeStore,
  getMaidPhotosBatchStore,
  getMaidsPageStore,
  getMaidsStore,
  getPublicMaidByReferenceCodeStore,
  MaidRecord,
  replaceMaidPhotosStore,
  updateMaidPhotoStore,
  updateMaidVideoStore,
  updateMaidStore,
  bringMaidRecordsToTopStore,
  getMaidRecordsByReferencesStore,
  updateMaidsVisibilityStore,
  deleteMaidRecordsStore,
  reorderMaidRecordsStore,
  updateMaidVisibilityStore,
} from '../store'
import {
  consumeOriginalPhotoToken,
  createBlurredPhotoPreview,
  issueOriginalPhotoToken,
  readMaidPhotoBytes,
} from '../services/maidPhotoService'

interface MaidProfile {
  fullName: string
  referenceCode: string
  status?: string
  type: string
  nationality: string
  dateOfBirth: string
  placeOfBirth: string
  height: number
  weight: number
  religion: string
  maritalStatus: string
  numberOfChildren: number
  numberOfSiblings: number
  homeAddress: string
  airportRepatriation: string
  educationLevel: string
  languageSkills: Record<string, string>
  skillsPreferences: Record<string, unknown>
  workAreas: Record<string, unknown>
  employmentHistory: Array<Record<string, unknown>>
  introduction: Record<string, unknown>
  agencyContact: Record<string, unknown>
  photoDataUrl?: string
  photoDataUrls?: string[]
  videoDataUrl?: string
  isPublic?: boolean
  hasPhoto?: boolean
}

type MaidImportOperation =
  | {
      type: 'csv'
      csv?: string
      fileName?: string
    }
  | {
      type: 'profile'
      payload?: Partial<MaidProfile>
      fileName?: string
    }

type MaidImportOperationResult = {
  fileName: string
  created: number
  updated: number
  failed: number
  errors: string[]
}

const defaultMaidProfile = {
  status: 'available',
  type: 'New maid',
  nationality: 'Filipino maid',
  dateOfBirth: '',
  placeOfBirth: '',
  height: 150,
  weight: 50,
  religion: 'Catholic',
  maritalStatus: 'Single',
  numberOfChildren: 0,
  numberOfSiblings: 0,
  homeAddress: '',
  airportRepatriation: '',
  educationLevel: 'High School (10-12 yrs)',
  languageSkills: { English: 'Zero' },
  skillsPreferences: {},
  workAreas: {},
  employmentHistory: [],
  introduction: {},
  agencyContact: {},
  photoDataUrl: '',
  photoDataUrls: [],
  videoDataUrl: '',
  isPublic: false,
  hasPhoto: false,
}

const csvColumns = [
  'referenceCode',
  'fullName',
  'type',
  'nationality',
  'dateOfBirth',
  'placeOfBirth',
  'height',
  'weight',
  'religion',
  'maritalStatus',
  'numberOfChildren',
  'numberOfSiblings',
  'homeAddress',
  'airportRepatriation',
  'educationLevel',
  'isPublic',
  'hasPhoto',
] as const

type MaidListItem = Omit<MaidRecord, 'homeAddress' | 'agencyContact' | 'videoDataUrl' | 'photoDataUrls'> & {
  photoDataUrls: string[]
  agencyName: string
}

type MaidListPayload = MaidListItem[]

type MaidListCacheEntry = {
  expiresAt: number
  payload: MaidListPayload
}

const MAID_LIST_CACHE_TTL_MS = 10_000
const maidListCache = new Map<string, MaidListCacheEntry>()

const clearMaidListCache = () => {
  maidListCache.clear()
}

// Evict expired entries every 30 seconds to prevent unbounded Map growth
setInterval(() => {
  const now = Date.now()
  for (const [key, entry] of maidListCache) {
    if (entry.expiresAt <= now) maidListCache.delete(key)
  }
}, 30_000).unref()

const buildMaidListCacheKey = (params: {
  search?: string
  visibility?: string
  agencyId: number | 'all-public'
  page?: number | null
  pageSize?: number | null
  offset?: number | null
  limit?: number | null
}) =>
  JSON.stringify({
    search: params.search?.trim().toLowerCase() ?? '',
    visibility: params.visibility ?? '',
    agencyId: params.agencyId,
    page: params.page ?? null,
    pageSize: params.pageSize ?? null,
    offset: params.offset ?? null,
    limit: params.limit ?? null,
  })

const getCachedMaidList = (key: string) => {
  const cached = maidListCache.get(key)
  if (!cached) return null
  if (cached.expiresAt <= Date.now()) {
    maidListCache.delete(key)
    return null
  }
  return cached.payload
}

const setCachedMaidList = (key: string, payload: MaidListPayload) => {
  maidListCache.set(key, {
    payload,
    expiresAt: Date.now() + MAID_LIST_CACHE_TTL_MS,
  })
}

const toMaidListItem = (maid: MaidRecord, agencyName: string): MaidListItem => {
  const primaryPhoto =
    (Array.isArray(maid.photoDataUrls) ? maid.photoDataUrls[0] : null) ||
    maid.photoDataUrl ||
    ''

  return {
    id: maid.id,
    agencyId: maid.agencyId,
    agencyName,
    fullName: maid.fullName,
    referenceCode: maid.referenceCode,
    status: maid.status,
    type: maid.type,
    nationality: maid.nationality,
    dateOfBirth: maid.dateOfBirth,
    placeOfBirth: maid.placeOfBirth,
    height: maid.height,
    weight: maid.weight,
    religion: maid.religion,
    maritalStatus: maid.maritalStatus,
    numberOfChildren: maid.numberOfChildren,
    numberOfSiblings: maid.numberOfSiblings,
    airportRepatriation: maid.airportRepatriation,
    educationLevel: maid.educationLevel,
    languageSkills: maid.languageSkills,
    skillsPreferences: maid.skillsPreferences,
    workAreas: maid.workAreas,
    employmentHistory: maid.employmentHistory,
    introduction: maid.introduction,
    photoDataUrl: primaryPhoto,
    photoDataUrls: primaryPhoto ? [primaryPhoto] : [],
    isPublic: maid.isPublic,
    hasPhoto: maid.hasPhoto,
    createdAt: maid.createdAt,
    updatedAt: maid.updatedAt,
  }
}

const withAgencyNames = async (maids: MaidRecord[]): Promise<MaidListPayload> => {
  const agencyIds = Array.from(new Set(maids.map((maid) => maid.agencyId)))
  const agencyEntries = await Promise.all(
    agencyIds.map(async (agencyId) => [agencyId, await getAgencyNameByIdStore(agencyId)] as const)
  )
  const agencyNameMap = new Map<number, string>(agencyEntries)

  return maids.map((maid) => ({
    ...toMaidListItem(
      maid,
      agencyNameMap.get(maid.agencyId) ?? `Agency ${maid.agencyId}`
    ),
  }))
}

const primaryPhotoSource = (maid: Pick<MaidRecord, 'photoDataUrl' | 'photoDataUrls'>) =>
  (Array.isArray(maid.photoDataUrls) ? maid.photoDataUrls[0] : '') || maid.photoDataUrl || ''

const publicPreviewUrl = (maid: Pick<MaidRecord, 'referenceCode' | 'agencyId'>) =>
  `/api/maids/${encodeURIComponent(maid.referenceCode)}/photo-preview?agencyId=${maid.agencyId}`

const originalPhotoUrl = (maid: Pick<MaidRecord, 'referenceCode' | 'agencyId'>, photoIndex = 0) => {
  const token = issueOriginalPhotoToken({
    agencyId: maid.agencyId,
    referenceCode: maid.referenceCode,
    photoIndex,
  })
  return `/api/maids/${encodeURIComponent(maid.referenceCode)}/photo-original?token=${encodeURIComponent(token)}`
}

const withPhotoAccessUrls = <T extends Pick<MaidRecord, 'photoDataUrl' | 'photoDataUrls' | 'referenceCode' | 'agencyId'>>(
  maid: T,
  allowOriginal: boolean
): T => {
  const photos = Array.isArray(maid.photoDataUrls) && maid.photoDataUrls.length > 0
    ? maid.photoDataUrls
    : maid.photoDataUrl
    ? [maid.photoDataUrl]
    : []
  const mapped = photos.map((_, index) =>
    allowOriginal ? originalPhotoUrl(maid, index) : publicPreviewUrl(maid)
  )
  return {
    ...maid,
    photoDataUrl: mapped[0] ?? '',
    photoDataUrls: mapped,
  }
}

const requiredFields: Array<keyof MaidProfile> = [
  'fullName',
  'referenceCode',
  'type',
  'nationality',
  'dateOfBirth',
  'placeOfBirth',
  'height',
  'weight',
  'religion',
  'maritalStatus',
  'numberOfChildren',
  'numberOfSiblings',
  'homeAddress',
  'airportRepatriation',
  'educationLevel',
  'languageSkills',
  'skillsPreferences',
  'workAreas',
  'employmentHistory',
  'introduction',
  'agencyContact',
]

const validateMaidPayload = (maid: Partial<MaidProfile>) => {
  const missingFields = requiredFields.filter((field) => maid[field] === undefined)
  if (missingFields.length > 0) {
    return `Missing required fields: ${missingFields.join(', ')}`
  }

  if (!maid.fullName?.trim() || !maid.referenceCode?.trim()) {
    return 'Full name and reference code are required'
  }

  return null
}

const isMediaTooLargeError = (error: unknown) =>
  error instanceof Error && error.message === 'MAID_MEDIA_TOO_LARGE'

const toMaidRecord = (
  maid: MaidProfile
): Omit<MaidRecord, 'id' | 'agencyId' | 'createdAt' | 'updatedAt'> => ({
  fullName: maid.fullName.trim(),
  referenceCode: maid.referenceCode.trim(),
  status: maid.status ?? 'available',
  type: maid.type,
  nationality: maid.nationality,
  dateOfBirth: maid.dateOfBirth,
  placeOfBirth: maid.placeOfBirth,
  height: maid.height,
  weight: maid.weight,
  religion: maid.religion,
  maritalStatus: maid.maritalStatus,
  numberOfChildren: maid.numberOfChildren,
  numberOfSiblings: maid.numberOfSiblings,
  homeAddress: maid.homeAddress,
  airportRepatriation: maid.airportRepatriation,
  educationLevel: maid.educationLevel,
  languageSkills: maid.languageSkills,
  skillsPreferences: maid.skillsPreferences,
  workAreas: maid.workAreas,
  employmentHistory: maid.employmentHistory,
  introduction: maid.introduction,
  agencyContact: maid.agencyContact,
  photoDataUrl: maid.photoDataUrl ?? '',
  photoDataUrls:
    (Array.isArray(maid.photoDataUrls)
      ? maid.photoDataUrls
      : maid.photoDataUrl
      ? [maid.photoDataUrl]
      : []
    ).slice(0, 5),
  videoDataUrl: maid.videoDataUrl ?? '',
  isPublic: maid.isPublic ?? false,
  hasPhoto:
    maid.hasPhoto ??
    Boolean(
      (Array.isArray(maid.photoDataUrls) && maid.photoDataUrls.length > 0) ||
        maid.photoDataUrl
    ),
})

const csvEscape = (value: unknown) => {
  const str = String(value ?? '')
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

const parseCsvRow = (line: string) => {
  const values: string[] = []
  let current = ''
  let inQuotes = false

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i]
    const next = line[i + 1]

    if (char === '"' && inQuotes && next === '"') {
      current += '"'
      i += 1
      continue
    }

    if (char === '"') {
      inQuotes = !inQuotes
      continue
    }

    if (char === ',' && !inQuotes) {
      values.push(current.trim())
      current = ''
      continue
    }

    current += char
  }

  values.push(current.trim())
  return values
}

const parseBoolean = (value: string | undefined, fallback = false) => {
  if (!value) return fallback
  const normalized = value.trim().toLowerCase()
  return normalized === 'true' || normalized === '1' || normalized === 'yes'
}

const parseNumber = (value: string | undefined, fallback: number) => {
  if (!value) return fallback
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

const parsePositiveInteger = (value: unknown) => {
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null
}

const buildMaidProfilesFromCsv = (
  csv: string,
  existingByReferenceCode: Map<string, MaidRecord>
) => {
  const lines = csv
    .replace(/\r/g, '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)

  if (lines.length < 2) {
    return {
      profiles: [] as Array<Omit<MaidRecord, 'id' | 'agencyId' | 'createdAt' | 'updatedAt'>>,
      created: 0,
      updated: 0,
      errors: ['CSV must include header and at least one row'],
    }
  }

  const headers = parseCsvRow(lines[0])
  const headerSet = new Set(headers)
  if (!headerSet.has('referenceCode') || !headerSet.has('fullName')) {
    return {
      profiles: [] as Array<Omit<MaidRecord, 'id' | 'agencyId' | 'createdAt' | 'updatedAt'>>,
      created: 0,
      updated: 0,
      errors: ['CSV must include referenceCode and fullName columns'],
    }
  }

  const profiles: Array<Omit<MaidRecord, 'id' | 'agencyId' | 'createdAt' | 'updatedAt'>> = []
  const errors: string[] = []
  let created = 0
  let updated = 0

  for (let i = 1; i < lines.length; i += 1) {
    const rowValues = parseCsvRow(lines[i])
    const rowMap = Object.fromEntries(headers.map((h, index) => [h, rowValues[index] ?? '']))
    const referenceCode = (rowMap.referenceCode || '').trim()
    const fullName = (rowMap.fullName || '').trim()

    if (!referenceCode || !fullName) {
      errors.push(`Row ${i + 1}: referenceCode and fullName are required`)
      continue
    }

    const existing = existingByReferenceCode.get(referenceCode.toUpperCase())
    const base: MaidRecord | (typeof defaultMaidProfile & { fullName: string; referenceCode: string }) =
      existing ??
      ({
        ...defaultMaidProfile,
        fullName,
        referenceCode,
      } as const)

    const profile: MaidProfile = {
      ...base,
      fullName: fullName || base.fullName,
      referenceCode,
      type: rowMap.type || base.type,
      nationality: rowMap.nationality || base.nationality,
      dateOfBirth: rowMap.dateOfBirth || base.dateOfBirth,
      placeOfBirth: rowMap.placeOfBirth || base.placeOfBirth,
      height: parseNumber(rowMap.height, base.height),
      weight: parseNumber(rowMap.weight, base.weight),
      religion: rowMap.religion || base.religion,
      maritalStatus: rowMap.maritalStatus || base.maritalStatus,
      numberOfChildren: parseNumber(
        rowMap.numberOfChildren,
        base.numberOfChildren
      ),
      numberOfSiblings: parseNumber(
        rowMap.numberOfSiblings,
        base.numberOfSiblings
      ),
      homeAddress: rowMap.homeAddress || base.homeAddress,
      airportRepatriation: rowMap.airportRepatriation || base.airportRepatriation,
      educationLevel: rowMap.educationLevel || base.educationLevel,
      languageSkills: base.languageSkills,
      skillsPreferences: base.skillsPreferences,
      workAreas: base.workAreas,
      employmentHistory: base.employmentHistory,
      introduction: base.introduction,
      agencyContact: base.agencyContact,
      photoDataUrl: existing?.photoDataUrl ?? '',
      photoDataUrls: existing?.photoDataUrls ?? [],
      videoDataUrl: existing?.videoDataUrl ?? '',
      isPublic: parseBoolean(rowMap.isPublic, base.isPublic),
      hasPhoto: parseBoolean(rowMap.hasPhoto, base.hasPhoto),
    }

    try {
      const record = toMaidRecord(profile)
      profiles.push(record)
      if (existing) {
        updated += 1
      } else {
        created += 1
      }
      existingByReferenceCode.set(referenceCode.toUpperCase(), {
        ...(existing ?? {
          id: 0,
          agencyId: 0,
          createdAt: '',
          updatedAt: '',
        }),
        ...record,
      })
    } catch (error) {
      errors.push(
        `Row ${i + 1}: ${
          error instanceof Error ? error.message : 'Failed to parse maid record'
        }`
      )
    }
  }

  return { profiles, created, updated, errors }
}

export const getMaidList = async (req: Request, res: Response) => {
  try {
    const { search, visibility } = req.query
    const requestedAgencyId = parsePositiveInteger(req.query.agencyId)
    const page = parsePositiveInteger(req.query.page)
    const pageSize = parsePositiveInteger(req.query.pageSize)
    const offset = parsePositiveInteger(req.query.offset) ?? 0
    const limit = pageSize ?? parsePositiveInteger(req.query.limit)
    const admin = await getAuthenticatedAgencyAdmin(req)
    const client = await getAuthenticatedClient(req)
    const allowOriginalPhotos = Boolean(admin || client)
    const noPhotos = req.query.noPhotos === '1' || req.query.noPhotos === 'true'
    const shouldUseAllPublic =
      !admin &&
      typeof visibility === 'string' &&
      visibility === 'public' &&
      requestedAgencyId == null

    const resolvedAgencyId = requestedAgencyId ?? (await getRequestAgencyId(req))
    const cacheKey = buildMaidListCacheKey({
      search: typeof search === 'string' ? search : undefined,
      visibility: typeof visibility === 'string' ? visibility : undefined,
      agencyId: shouldUseAllPublic ? 'all-public' : resolvedAgencyId,
      page,
      pageSize,
      offset,
      limit,
    })
    const useCache = page == null && pageSize == null && limit == null && offset === 0
    const cachedPayload = useCache ? getCachedMaidList(cacheKey) : null
    if (cachedPayload) {
      return res.status(200).json({
        maids: noPhotos
          ? cachedPayload.map((maid) => ({ ...maid, photoDataUrl: '', photoDataUrls: [] }))
          : cachedPayload.map((maid) => withPhotoAccessUrls(maid, allowOriginalPhotos)),
        total: cachedPayload.length,
        page: 1,
        pageSize: cachedPayload.length,
      })
    }

    const effectiveOffset = page != null && pageSize != null ? (page - 1) * pageSize : offset
    const shouldPageInStore = limit != null || effectiveOffset > 0
    const listResult = shouldPageInStore
      ? await getMaidsPageStore({
          search: typeof search === 'string' ? search : undefined,
          visibility: typeof visibility === 'string' ? visibility : undefined,
          ...(shouldUseAllPublic ? {} : { agencyId: resolvedAgencyId }),
          offset: effectiveOffset,
          limit: limit ?? undefined,
        })
      : {
          maids: shouldUseAllPublic
            ? await getAllMaidsStore(
                typeof search === 'string' ? search : undefined,
                typeof visibility === 'string' ? visibility : undefined
              )
            : await getMaidsStore(
                typeof search === 'string' ? search : undefined,
                typeof visibility === 'string' ? visibility : undefined,
                resolvedAgencyId
              ),
          total: 0,
        }

    const total = shouldPageInStore ? listResult.total : listResult.maids.length
    const payload = await withAgencyNames(listResult.maids)
    const maids = noPhotos
      ? payload.map((m) => ({ ...m, photoDataUrl: '', photoDataUrls: [] }))
      : payload.map((maid) => withPhotoAccessUrls(maid, allowOriginalPhotos))
    const responsePayload = {
      maids,
      total,
      page: page ?? 1,
      pageSize: limit ?? total,
    }
    if (useCache && !noPhotos) {
      setCachedMaidList(cacheKey, payload)
    }
    res.status(200).json(responsePayload)
  } catch (error) {
    console.error('Error fetching maids:', error)
    res.status(500).json({ error: 'Failed to fetch maids' })
  }
}

export const getMaidPhotosBatch = async (req: Request, res: Response) => {
  try {
    const agencyId = await getRequestAgencyId(req)
    const { refs } = req.body as { refs?: unknown }
    if (!Array.isArray(refs) || refs.length === 0) {
      return res.status(400).json({ error: 'refs array is required' })
    }
    if (refs.length > 100) {
      return res.status(400).json({ error: 'Maximum 100 refs per batch' })
    }
    const safeRefs = refs.map(String)
    const photos = await getMaidPhotosBatchStore(safeRefs, agencyId)
    return res.status(200).json({ photos })
  } catch (error) {
    console.error('Error fetching maid photos batch:', error)
    return res.status(500).json({ error: 'Failed to fetch photos' })
  }
}

export const exportMaidsCsv = async (req: Request, res: Response) => {
  try {
    const agencyId = await getRequestAgencyId(req)
    const maids = await getMaidsStore(undefined, undefined, agencyId)
    const header = csvColumns.join(',')
    const rows = maids.map((maid) =>
      [
        maid.referenceCode,
        maid.fullName,
        maid.type,
        maid.nationality,
        maid.dateOfBirth,
        maid.placeOfBirth,
        maid.height,
        maid.weight,
        maid.religion,
        maid.maritalStatus,
        maid.numberOfChildren,
        maid.numberOfSiblings,
        maid.homeAddress,
        maid.airportRepatriation,
        maid.educationLevel,
        maid.isPublic,
        maid.hasPhoto,
      ]
        .map(csvEscape)
        .join(',')
    )

    const csv = [header, ...rows].join('\n')
    const fileDate = new Date().toISOString().slice(0, 10)
    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="maids-${fileDate}.csv"`
    )
    res.status(200).send(csv)
  } catch (error) {
    console.error('Error exporting maids CSV:', error)
    res.status(500).json({ error: 'Failed to export maids CSV' })
  }
}

export const exportMaidsXls = async (req: Request, res: Response) => {
  try {
    const agencyId = await getRequestAgencyId(req)
    const maids = await getMaidsStore(undefined, undefined, agencyId)
    const header = csvColumns.join(',')
    const rows = maids.map((maid) =>
      [
        maid.referenceCode,
        maid.fullName,
        maid.type,
        maid.nationality,
        maid.dateOfBirth,
        maid.placeOfBirth,
        maid.height,
        maid.weight,
        maid.religion,
        maid.maritalStatus,
        maid.numberOfChildren,
        maid.numberOfSiblings,
        maid.homeAddress,
        maid.airportRepatriation,
        maid.educationLevel,
        maid.isPublic,
        maid.hasPhoto,
      ]
        .map(csvEscape)
        .join(',')
    )

    const csv = [header, ...rows].join('\n')
    const csvBase64 = Buffer.from(csv, 'utf8').toString('base64')

    const fileDate = new Date().toISOString().slice(0, 10)
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Maids Export</title>
          <style>
            body { font-family: Arial, sans-serif; color: #111827; margin: 18px; }
            h1 { font-size: 18px; margin: 0 0 10px; }
            table { width: 100%; border-collapse: collapse; }
            thead th { background: #f3f4f6; font-weight: 700; }
            th, td { border: 1px solid #d1d5db; padding: 6px 8px; text-align: left; vertical-align: top; }
            tbody tr:nth-child(even) { background: #fafafa; }
            .meta { color: #6b7280; font-size: 12px; margin-bottom: 12px; }
          </style>
        </head>
        <body>
          <!--MAIDS_CSV_BASE64:${csvBase64}-->
          <h1>Maids Export</h1>
          <div class="meta">Generated: ${fileDate}</div>
          <table>
            <thead>
              <tr>
                ${csvColumns.map((col) => `<th>${col}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${maids
                .map((maid) => {
                  const values = [
                    maid.referenceCode,
                    maid.fullName,
                    maid.type,
                    maid.nationality,
                    maid.dateOfBirth,
                    maid.placeOfBirth,
                    String(maid.height),
                    String(maid.weight),
                    maid.religion,
                    maid.maritalStatus,
                    String(maid.numberOfChildren),
                    String(maid.numberOfSiblings),
                    maid.homeAddress,
                    maid.airportRepatriation,
                    maid.educationLevel,
                    String(Boolean(maid.isPublic)),
                    String(Boolean(maid.hasPhoto)),
                  ]
                  const escape = (value: unknown) =>
                    String(value ?? '')
                      .replace(/&/g, '&amp;')
                      .replace(/</g, '&lt;')
                      .replace(/>/g, '&gt;')
                      .replace(/"/g, '&quot;')
                      .replace(/'/g, '&#39;')
                  return `<tr>${values.map((value) => `<td>${escape(value)}</td>`).join('')}</tr>`
                })
                .join('')}
            </tbody>
          </table>
        </body>
      </html>
    `.trim()

    res.setHeader('Content-Type', 'application/vnd.ms-excel; charset=utf-8')
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="maids-${fileDate}.xls"`
    )
    res.status(200).send(html)
  } catch (error) {
    console.error('Error exporting maids Excel:', error)
    res.status(500).json({ error: 'Failed to export maids Excel' })
  }
}

export const importMaidsCsv = async (req: Request, res: Response) => {
  try {
    const agencyId = await getRequestAgencyId(req)
    const { csv } = req.body as { csv?: string }
    if (!csv?.trim()) {
      return res.status(400).json({ error: 'CSV content is required' })
    }

    const lines = csv
      .replace(/\r/g, '')
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)

    if (lines.length < 2) {
      return res.status(400).json({ error: 'CSV must include header and at least one row' })
    }

    const headers = parseCsvRow(lines[0])
    const headerSet = new Set(headers)
    if (!headerSet.has('referenceCode') || !headerSet.has('fullName')) {
      return res.status(400).json({ error: 'CSV must include referenceCode and fullName columns' })
    }

    const errors: string[] = []

    const batchProfiles: Array<Omit<MaidRecord, 'id' | 'agencyId' | 'createdAt' | 'updatedAt'>> = []

    for (let i = 1; i < lines.length; i += 1) {
      const rowValues = parseCsvRow(lines[i])
      const rowMap = Object.fromEntries(
        headers.map((h, index) => [h, String(rowValues[index] ?? '').replace(/[<>"'`]/g, '').trim()])
      )
      const referenceCode = rowMap.referenceCode.replace(/[^a-zA-Z0-9._-]/g, '').trim()
      const fullName = rowMap.fullName

      if (!referenceCode || !fullName) {
        errors.push(`Row ${i + 1}: referenceCode and fullName are required`)
        continue
      }

      const existing = await getMaidByReferenceCodeStore(referenceCode, agencyId)
      const base: MaidRecord | (typeof defaultMaidProfile & { fullName: string; referenceCode: string }) =
        existing ??
        ({
          ...defaultMaidProfile,
          fullName,
          referenceCode,
        } as const)

      const profile: MaidProfile = {
        ...base,
        fullName: fullName || base.fullName,
        referenceCode,
        type: rowMap.type || base.type,
        nationality: rowMap.nationality || base.nationality,
        dateOfBirth: rowMap.dateOfBirth || base.dateOfBirth,
        placeOfBirth: rowMap.placeOfBirth || base.placeOfBirth,
        height: parseNumber(rowMap.height, base.height),
        weight: parseNumber(rowMap.weight, base.weight),
        religion: rowMap.religion || base.religion,
        maritalStatus: rowMap.maritalStatus || base.maritalStatus,
        numberOfChildren: parseNumber(
          rowMap.numberOfChildren,
          base.numberOfChildren
        ),
        numberOfSiblings: parseNumber(
          rowMap.numberOfSiblings,
          base.numberOfSiblings
        ),
        homeAddress: rowMap.homeAddress || base.homeAddress,
        airportRepatriation: rowMap.airportRepatriation || base.airportRepatriation,
        educationLevel: rowMap.educationLevel || base.educationLevel,
        languageSkills: base.languageSkills,
        skillsPreferences: base.skillsPreferences,
        workAreas: base.workAreas,
        employmentHistory: base.employmentHistory,
        introduction: base.introduction,
        agencyContact: base.agencyContact,
        photoDataUrl: existing?.photoDataUrl ?? '',
        photoDataUrls: existing?.photoDataUrls ?? [],
        isPublic: parseBoolean(rowMap.isPublic, base.isPublic),
        hasPhoto: parseBoolean(rowMap.hasPhoto, base.hasPhoto),
      }

      try {
        batchProfiles.push(toMaidRecord(profile))
      } catch (error) {
        errors.push(
          `Row ${i + 1}: ${
            error instanceof Error ? error.message : 'Failed to parse maid record'
          }`
        )
      }
    }

    let batchResult = { created: 0, updated: 0 }
    clearMaidListCache()
    if (batchProfiles.length > 0) {
      batchResult = await bulkUpsertMaidRecordsStore(batchProfiles, agencyId)
    }

    const statusCode = errors.length > 0 ? 207 : 200
    res.status(statusCode).json({
      message: 'CSV import completed',
      created: batchResult.created,
      updated: batchResult.updated,
      failed: errors.length,
      errors,
    })
  } catch (error) {
    console.error('Error importing maids CSV:', error)
    res.status(500).json({ error: 'Failed to import maids CSV' })
  }
}

export const importMaidsBatch = async (req: Request, res: Response) => {
  try {
    const agencyId = await getRequestAgencyId(req)
    const { operations } = req.body as { operations?: MaidImportOperation[] }

    if (!Array.isArray(operations) || operations.length === 0) {
      return res.status(400).json({ error: 'At least one import operation is required' })
    }

    const referencedCodes = new Set<string>()
    operations.forEach((operation) => {
      if (operation.type === 'profile' && operation.payload?.referenceCode) {
        referencedCodes.add(String(operation.payload.referenceCode).trim().toUpperCase())
      } else if (operation.type === 'csv' && operation.csv) {
        const lines = operation.csv.replace(/\r/g, '').split('\n').filter(Boolean)
        if (lines.length < 2) return
        const referenceIndex = parseCsvRow(lines[0]).findIndex((header) => header.trim().toLowerCase() === 'referencecode')
        if (referenceIndex < 0) return
        lines.slice(1).forEach((line) => {
          const referenceCode = parseCsvRow(line)[referenceIndex]?.trim()
          if (referenceCode) referencedCodes.add(referenceCode.toUpperCase())
        })
      }
    })
    const existingMaids = await getMaidRecordsByReferencesStore([...referencedCodes], agencyId)
    const existingByReferenceCode = new Map(
      existingMaids.map((maid) => [maid.referenceCode.toUpperCase(), maid] as const)
    )

    const records: Array<Omit<MaidRecord, 'id' | 'agencyId' | 'createdAt' | 'updatedAt'>> = []
    const results: MaidImportOperationResult[] = []
    let created = 0
    let updated = 0
    let failed = 0

    for (let index = 0; index < operations.length; index += 1) {
      const operation = operations[index]
      const fileName =
        typeof operation.fileName === 'string' && operation.fileName.trim()
          ? operation.fileName.trim()
          : `Import ${index + 1}`

      if (operation.type === 'csv') {
        if (!operation.csv?.trim()) {
          failed += 1
          results.push({
            fileName,
            created: 0,
            updated: 0,
            failed: 1,
            errors: ['CSV content is required'],
          })
          continue
        }

        const parsed = buildMaidProfilesFromCsv(operation.csv, existingByReferenceCode)
        records.push(...parsed.profiles)
        created += parsed.created
        updated += parsed.updated
        if (parsed.errors.length > 0) failed += 1
        results.push({
          fileName,
          created: parsed.created,
          updated: parsed.updated,
          failed: parsed.errors.length > 0 ? 1 : 0,
          errors: parsed.errors,
        })
        continue
      }

      if (operation.type === 'profile') {
        if (!operation.payload) {
          failed += 1
          results.push({
            fileName,
            created: 0,
            updated: 0,
            failed: 1,
            errors: ['Maid profile payload is required'],
          })
          continue
        }

        const validationError = validateMaidPayload(operation.payload)
        if (validationError) {
          failed += 1
          results.push({
            fileName,
            created: 0,
            updated: 0,
            failed: 1,
            errors: [validationError],
          })
          continue
        }

        const record = toMaidRecord(operation.payload as MaidProfile)
        const existed = existingByReferenceCode.has(record.referenceCode.toUpperCase())
        records.push(record)
        existingByReferenceCode.set(record.referenceCode.toUpperCase(), {
          ...(existingByReferenceCode.get(record.referenceCode.toUpperCase()) ?? {
            id: 0,
            agencyId: agencyId,
            createdAt: '',
            updatedAt: '',
          }),
          ...record,
        })
        if (existed) {
          updated += 1
        } else {
          created += 1
        }
        results.push({
          fileName,
          created: existed ? 0 : 1,
          updated: existed ? 1 : 0,
          failed: 0,
          errors: [],
        })
        continue
      }

      failed += 1
      results.push({
        fileName,
        created: 0,
        updated: 0,
        failed: 1,
        errors: ['Unsupported import operation type'],
      })
    }

    if (records.length > 0) {
      await bulkUpsertMaidRecordsStore(records, agencyId)
    }

    clearMaidListCache()
    res.status(failed > 0 ? 207 : 200).json({
      message: 'Batch import completed',
      created,
      updated,
      failed,
      results,
    })
  } catch (error) {
    console.error('Error importing maids batch:', error)
    res.status(500).json({ error: 'Failed to import maids batch' })
  }
}

export const getMaidByReferenceCode = async (req: Request, res: Response) => {
  try {
    const admin = await getAuthenticatedAgencyAdmin(req)
    const client = await getAuthenticatedClient(req)
    const requestedAgencyId = parsePositiveInteger(req.query.agencyId)
    const referenceCode = String(req.params.referenceCode ?? '').trim()
    const result = requestedAgencyId != null
      ? await getMaidByReferenceCodeStore(referenceCode, requestedAgencyId)
      : admin
      ? await getMaidByReferenceCodeStore(referenceCode, admin.agencyId)
      : await getPublicMaidByReferenceCodeStore(referenceCode)

    if (!result) {
      return res.status(404).json({ error: 'Maid not found' })
    }

    res.status(200).json({
      maid: {
        ...withPhotoAccessUrls(result, Boolean(admin || client)),
        agencyName: await getAgencyNameByIdStore(result.agencyId),
      },
    })
  } catch (error) {
    console.error('Error fetching maid:', error)
    res.status(500).json({ error: 'Failed to fetch maid' })
  }
}

/** Public, irreversible preview. The original bytes never leave this route. */
export const getMaidPhotoPreview = async (req: Request, res: Response) => {
  try {
    const referenceCode = String(req.params.referenceCode ?? '').trim()
    const requestedAgencyId = parsePositiveInteger(req.query.agencyId)
    const maid = requestedAgencyId != null
      ? await getMaidByReferenceCodeStore(referenceCode, requestedAgencyId)
      : await getPublicMaidByReferenceCodeStore(referenceCode)
    if (!maid || !maid.isPublic) return res.status(404).end()
    const source = primaryPhotoSource(maid)
    if (!source) return res.status(404).end()
    const preview = await createBlurredPhotoPreview(source)
    res.setHeader('Content-Type', 'image/webp')
    res.setHeader('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400')
    return res.status(200).send(preview)
  } catch (error) {
    console.warn('Unable to create public maid photo preview:', error instanceof Error ? error.message : error)
    return res.status(404).end()
  }
}

/** Serve original photo bytes to an authenticated employer without exposing them publicly. */
export const getMaidAuthenticatedPhoto = async (req: Request, res: Response) => {
  try {
    const admin = await getAuthenticatedAgencyAdmin(req)
    const client = await getAuthenticatedClient(req)
    if (!admin && !client) {
      return res.status(401).end()
    }

    const referenceCode = String(req.params.referenceCode ?? '').trim()
    const requestedAgencyId = parsePositiveInteger(req.query.agencyId)
    const maid = requestedAgencyId != null
      ? await getMaidByReferenceCodeStore(referenceCode, requestedAgencyId)
      : admin
      ? await getMaidByReferenceCodeStore(referenceCode, admin.agencyId)
      : await getPublicMaidByReferenceCodeStore(referenceCode)
    if (!maid) return res.status(404).end()

    const source = primaryPhotoSource(maid)
    if (!source) return res.status(404).end()
    const bytes = await readMaidPhotoBytes(source)
    res.setHeader('Content-Type', 'image/jpeg')
    res.setHeader('Cache-Control', 'private, no-store')
    return res.status(200).send(bytes)
  } catch {
    return res.status(404).end()
  }
}

/** A short-lived image URL is issued only in authenticated API responses. */
export const getMaidOriginalPhoto = async (req: Request, res: Response) => {
  try {
    const token = String(req.query.token ?? '').trim()
    const grant = consumeOriginalPhotoToken(token)
    if (!grant || grant.referenceCode !== String(req.params.referenceCode ?? '').trim()) {
      return res.status(403).end()
    }
    const maid = await getMaidByReferenceCodeStore(grant.referenceCode, grant.agencyId)
    const photos = Array.isArray(maid?.photoDataUrls) && maid.photoDataUrls.length > 0
      ? maid.photoDataUrls
      : maid?.photoDataUrl
      ? [maid.photoDataUrl]
      : []
    const source = photos[grant.photoIndex]
    if (!source) return res.status(404).end()
    const bytes = await readMaidPhotoBytes(source)
    res.setHeader('Content-Type', 'image/jpeg')
    res.setHeader('Cache-Control', 'private, no-store')
    return res.status(200).send(bytes)
  } catch {
    return res.status(404).end()
  }
}

export const bringMaidToTop = async (req: Request, res: Response) => {
  try {
    const agencyId = await getRequestAgencyId(req)
    const referenceCode = String(req.params.referenceCode ?? '').trim()
    const existing = await getMaidByReferenceCodeStore(referenceCode, agencyId)

    if (!existing) {
      return res.status(404).json({ error: 'Maid not found' })
    }

    const result = await updateMaidStore(referenceCode, toMaidRecord(existing), agencyId)

    if (!result) {
      return res.status(404).json({ error: 'Maid not found' })
    }

    clearMaidListCache()
    res.status(200).json({ maid: result })
  } catch (error) {
    console.error('Error bringing maid to top:', error)
    res.status(500).json({ error: 'Failed to bring maid to top' })
  }
}

export const bringMaidsToTop = async (req: Request, res: Response) => {
  try {
    const agencyId = await getRequestAgencyId(req)
    const rawReferences = (req.body as { referenceCodes?: unknown } | undefined)?.referenceCodes
    if (!Array.isArray(rawReferences)) {
      return res.status(400).json({ error: 'referenceCodes must be an array' })
    }
    const referenceCodes = [...new Set(rawReferences
      .filter((value): value is string => typeof value === 'string')
      .map((value) => value.trim().toUpperCase())
      .filter(Boolean))]
    if (referenceCodes.length === 0 || referenceCodes.length > 200) {
      return res.status(400).json({ error: 'Select between 1 and 200 maids' })
    }

    const updated = await bringMaidRecordsToTopStore(referenceCodes, agencyId)
    if (updated.length !== referenceCodes.length) {
      const available = await getMaidRecordsByReferencesStore(referenceCodes, agencyId)
      if (available.length !== referenceCodes.length) return res.status(404).json({ error: 'One or more selected maids could not be found' })
      return res.status(409).json({ error: 'The selected maid list changed. Refresh and try again.' })
    }

    const updatedByReference = new Map(updated.map((maid) => [maid.referenceCode.trim().toUpperCase(), maid]))
    clearMaidListCache()
    return res.status(200).json({
      maids: referenceCodes.map((referenceCode) => updatedByReference.get(referenceCode)).filter(Boolean),
    })
  } catch (error) {
    console.error('Error bringing selected maids to top:', error)
    return res.status(500).json({ error: 'Failed to bring selected maids to top' })
  }
}

export const reorderMaids = async (req: Request, res: Response) => {
  try {
    const agencyId = await getRequestAgencyId(req)
    const rawReferences = (req.body as { referenceCodes?: unknown } | undefined)?.referenceCodes
    if (!Array.isArray(rawReferences) || rawReferences.length < 2 || rawReferences.length > 200 || rawReferences.some((ref) => typeof ref !== 'string')) {
      return res.status(400).json({ error: 'referenceCodes must contain 2 to 200 maid references' })
    }
    const referenceCodes = [...new Set((rawReferences as string[]).map((ref) => ref.trim()).filter(Boolean))]
    if (referenceCodes.length !== rawReferences.length) {
      return res.status(400).json({ error: 'referenceCodes must be unique and non-empty' })
    }
    const reordered = await reorderMaidRecordsStore(referenceCodes, agencyId)
    if (!reordered) return res.status(409).json({ error: 'The maid list changed. Refresh and try again.' })
    clearMaidListCache()
    return res.status(200).json({ success: true })
  } catch (error) {
    console.error('Error reordering maids:', error)
    return res.status(500).json({ error: 'Failed to save maid placement' })
  }
}

export const createMaid = async (req: Request, res: Response) => {
  try {
    const agencyId = await getRequestAgencyId(req)
    const maid = req.body as Partial<MaidProfile>
    const payload = {
      ...maid,
      isPublic: maid.isPublic ?? true,
    } as Partial<MaidProfile>
    const validationError = validateMaidPayload(payload)

    if (validationError) {
      return res.status(400).json({ error: validationError })
    }

    clearMaidListCache()
    const created = await createMaidStore(toMaidRecord(payload as MaidProfile), agencyId)
    res.status(201).json({ maid: created })
  } catch (error) {
    if (isMediaTooLargeError(error)) {
      return res.status(413).json({ error: 'Uploaded photo or video is too large. Please use a smaller file.' })
    }
    if (error instanceof Error && error.message === 'REFERENCE_CODE_EXISTS') {
      return res.status(409).json({ error: 'Reference code already exists' })
    }
    console.error('Error creating maid:', error)
    res.status(500).json({ error: 'Failed to create maid' })
  }
}

export const updateMaid = async (req: Request, res: Response) => {
  try {
    const agencyId = await getRequestAgencyId(req)
    const { referenceCode } = req.params
    const maid = req.body as Partial<MaidProfile>
    const validationError = validateMaidPayload(maid)

    if (validationError) {
      return res.status(400).json({ error: validationError })
    }

    const existing = await getMaidByReferenceCodeStore(referenceCode, agencyId)
    if (!existing) {
      return res.status(404).json({ error: 'Maid not found' })
    }

    const payload = maid as MaidProfile
    const merged = {
      ...payload,
      status: payload.status !== undefined ? payload.status : existing.status,
      photoDataUrl:
        payload.photoDataUrl !== undefined
          ? payload.photoDataUrl
          : existing.photoDataUrl,
      photoDataUrls: Array.isArray(payload.photoDataUrls)
        ? payload.photoDataUrls.slice(0, 5)
        : existing.photoDataUrls,
      videoDataUrl:
        payload.videoDataUrl !== undefined
          ? payload.videoDataUrl
          : existing.videoDataUrl,
      hasPhoto:
        payload.photoDataUrl !== undefined || Array.isArray(payload.photoDataUrls)
          ? Boolean(
              (Array.isArray(payload.photoDataUrls) && payload.photoDataUrls.length > 0) ||
                payload.photoDataUrl
            )
          : existing.hasPhoto,
    }

    clearMaidListCache()
    const result = await updateMaidStore(referenceCode, toMaidRecord(merged), agencyId)

    if (!result) {
      return res.status(404).json({ error: 'Maid not found' })
    }

    res.status(200).json({ maid: result })
  } catch (error) {
    if (isMediaTooLargeError(error)) {
      return res.status(413).json({ error: 'Uploaded photo or video is too large. Please use a smaller file.' })
    }
    if (error instanceof Error && error.message === 'REFERENCE_CODE_EXISTS') {
      return res.status(409).json({ error: 'Reference code already exists' })
    }
    console.error('Error updating maid:', error)
    res.status(500).json({ error: 'Failed to update maid' })
  }
}

export const updateMaidVisibility = async (req: Request, res: Response) => {
  try {
    const agencyId = await getRequestAgencyId(req)
    const { referenceCode } = req.params
    const { isPublic } = req.body as { isPublic?: boolean }

    if (typeof isPublic !== 'boolean') {
      return res.status(400).json({ error: 'isPublic boolean is required' })
    }

    const result = await updateMaidVisibilityStore(referenceCode, isPublic, agencyId)

    if (!result) {
      return res.status(404).json({ error: 'Maid not found' })
    }

    clearMaidListCache()
    res.status(200).json({ maid: result })
  } catch (error) {
    console.error('Error updating maid visibility:', error)
    res.status(500).json({ error: 'Failed to update maid visibility' })
  }
}

export const updateMaidsVisibility = async (req: Request, res: Response) => {
  try {
    const agencyId = await getRequestAgencyId(req)
    const body = req.body as { referenceCodes?: unknown; isPublic?: unknown } | undefined
    if (!Array.isArray(body?.referenceCodes) || body.referenceCodes.length === 0 || body.referenceCodes.length > 200 || body.referenceCodes.some((ref) => typeof ref !== 'string') || typeof body.isPublic !== 'boolean') {
      return res.status(400).json({ error: 'Provide 1 to 200 maid references and a visibility value' })
    }
    const referenceCodes = [...new Set((body.referenceCodes as string[]).map((ref) => ref.trim().toUpperCase()).filter(Boolean))]
    if (referenceCodes.length !== body.referenceCodes.length) return res.status(400).json({ error: 'Maid references must be unique and non-empty' })
    const maids = await updateMaidsVisibilityStore(referenceCodes, body.isPublic, agencyId)
    if (maids.length !== referenceCodes.length) return res.status(409).json({ error: 'The selected maid list changed. Refresh and try again.' })
    clearMaidListCache()
    return res.status(200).json({ updated: maids.length })
  } catch (error) {
    console.error('Error updating maid visibility in bulk:', error)
    return res.status(500).json({ error: 'Failed to update maid visibility' })
  }
}

export const updateMaidPhoto = async (req: Request, res: Response) => {
  try {
    const agencyId = await getRequestAgencyId(req)
    const { referenceCode } = req.params
    const { photoDataUrl } = req.body as { photoDataUrl?: string }
    if (typeof photoDataUrl !== 'string') {
      return res.status(400).json({ error: 'photoDataUrl string is required' })
    }

    const result = await updateMaidPhotoStore(referenceCode, photoDataUrl, agencyId)
    if (!result) {
      return res.status(404).json({ error: 'Maid not found' })
    }

    clearMaidListCache()
    res.status(200).json({ maid: result })
  } catch (error) {
    if (isMediaTooLargeError(error)) {
      return res.status(413).json({ error: 'Uploaded photo or video is too large. Please use a smaller file.' })
    }
    console.error('Error updating maid photo:', error)
    res.status(500).json({ error: 'Failed to update maid photo' })
  }
}

export const addMaidPhoto = async (req: Request, res: Response) => {
  try {
    const agencyId = await getRequestAgencyId(req)
    const { referenceCode } = req.params
    const { photoDataUrl } = req.body as { photoDataUrl?: string }
    if (typeof photoDataUrl !== 'string' || !photoDataUrl.trim()) {
      return res.status(400).json({ error: 'photoDataUrl string is required' })
    }

    const result = await addMaidPhotoStore(referenceCode, photoDataUrl, agencyId)
    if (!result) {
      return res.status(404).json({ error: 'Maid not found' })
    }

    clearMaidListCache()
    res.status(200).json({ maid: result })
  } catch (error) {
    if (isMediaTooLargeError(error)) {
      return res.status(413).json({ error: 'Uploaded photo or video is too large. Please use a smaller file.' })
    }
    if (error instanceof Error && error.message === 'PHOTO_LIMIT_REACHED') {
      return res.status(400).json({ error: 'Maximum 5 photos allowed per maid' })
    }
    console.error('Error adding maid photo:', error)
    res.status(500).json({ error: 'Failed to add maid photo' })
  }
}

export const replaceMaidPhotos = async (req: Request, res: Response) => {
  try {
    const agencyId = await getRequestAgencyId(req)
    const { referenceCode } = req.params
    const { photoDataUrls, photoThumbnailDataUrls, photoPortraitDataUrls } = req.body as {
      photoDataUrls?: string[]
      photoThumbnailDataUrls?: string[]
      photoPortraitDataUrls?: string[]
    }
    if (!Array.isArray(photoDataUrls)) {
      return res.status(400).json({ error: 'photoDataUrls array is required' })
    }

    const result = await replaceMaidPhotosStore(referenceCode, photoDataUrls, agencyId, {
      photoThumbnailDataUrls,
      photoPortraitDataUrls,
    })
    if (!result) {
      return res.status(404).json({ error: 'Maid not found' })
    }

    clearMaidListCache()
    res.status(200).json({ maid: result })
  } catch (error) {
    if (isMediaTooLargeError(error)) {
      return res.status(413).json({ error: 'Uploaded photo or video is too large. Please use a smaller file.' })
    }
    console.error('Error replacing maid photos:', error)
    res.status(500).json({ error: 'Failed to replace maid photos' })
  }
}

export const updateMaidVideo = async (req: Request, res: Response) => {
  try {
    const agencyId = await getRequestAgencyId(req)
    const { referenceCode } = req.params
    const { videoDataUrl } = req.body as { videoDataUrl?: string }
    if (typeof videoDataUrl !== 'string') {
      return res.status(400).json({ error: 'videoDataUrl string is required' })
    }

    const result = await updateMaidVideoStore(referenceCode, videoDataUrl, agencyId)
    if (!result) {
      return res.status(404).json({ error: 'Maid not found' })
    }

    clearMaidListCache()
    res.status(200).json({ maid: result })
  } catch (error) {
    if (isMediaTooLargeError(error)) {
      return res.status(413).json({ error: 'Uploaded photo or video is too large. Please use a smaller file.' })
    }
    console.error('Error updating maid video:', error)
    res.status(500).json({ error: 'Failed to update maid video' })
  }
}

export const deleteMaid = async (req: Request, res: Response) => {
  try {
    const agencyId = await getRequestAgencyId(req)
    const { referenceCode } = req.params
    const result = await deleteMaidStore(referenceCode, agencyId)

    if (!result) {
      return res.status(404).json({ error: 'Maid not found' })
    }

    clearMaidListCache()
    res.status(200).json({ message: 'Maid deleted successfully' })
  } catch (error) {
    console.error('Error deleting maid:', error)
    res.status(500).json({ error: 'Failed to delete maid' })
  }
}

export const deleteMaids = async (req: Request, res: Response) => {
  try {
    const agencyId = await getRequestAgencyId(req)
    const body = req.body as { referenceCodes?: unknown } | undefined
    if (!Array.isArray(body?.referenceCodes) || body.referenceCodes.length === 0 || body.referenceCodes.length > 200 || body.referenceCodes.some((ref) => typeof ref !== 'string')) {
      return res.status(400).json({ error: 'Provide 1 to 200 maid references' })
    }
    const referenceCodes = [...new Set((body.referenceCodes as string[]).map((ref) => ref.trim().toUpperCase()).filter(Boolean))]
    if (referenceCodes.length !== body.referenceCodes.length) return res.status(400).json({ error: 'Maid references must be unique and non-empty' })
    const deleted = await deleteMaidRecordsStore(referenceCodes, agencyId)
    if (deleted.length !== referenceCodes.length) return res.status(409).json({ error: 'The selected maid list changed. Refresh and try again.' })
    clearMaidListCache()
    return res.status(200).json({ deleted: deleted.length })
  } catch (error) {
    console.error('Error deleting maids in bulk:', error)
    return res.status(500).json({ error: 'Failed to delete maids' })
  }
}
