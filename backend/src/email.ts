import nodemailer from 'nodemailer'
import SMTPTransport from 'nodemailer/lib/smtp-transport'

export class MailConfigurationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'MailConfigurationError'
  }
}

export class MailDeliveryError extends Error {
  code?: string

  constructor(message: string, code?: string) {
    super(message)
    this.name = 'MailDeliveryError'
    this.code = code
  }
}

type TellFriendEmailInput = {
  toName?: string
  toEmail: string
  fromName?: string
  fromEmail: string
  subject: string
  message: string
  maidRefCode?: string
}

let transporterPromise: Promise<nodemailer.Transporter> | null = null

// Rate limiting: max 5 emails per sender address per 10 minutes
const EMAIL_RATE_LIMIT = 5
const EMAIL_RATE_WINDOW_MS = 10 * 60 * 1000
const emailRateLimitMap = new Map<string, { count: number; windowStart: number }>()

const checkEmailRateLimit = (senderKey: string) => {
  const now = Date.now()
  const entry = emailRateLimitMap.get(senderKey)
  if (!entry || now - entry.windowStart > EMAIL_RATE_WINDOW_MS) {
    emailRateLimitMap.set(senderKey, { count: 1, windowStart: now })
    return true
  }
  if (entry.count >= EMAIL_RATE_LIMIT) return false
  entry.count++
  return true
}

// Prune stale rate-limit entries every 30 minutes to prevent unbounded growth
setInterval(() => {
  const cutoff = Date.now() - EMAIL_RATE_WINDOW_MS
  for (const [key, entry] of emailRateLimitMap) {
    if (entry.windowStart < cutoff) emailRateLimitMap.delete(key)
  }
}, 30 * 60 * 1000).unref()

const DEFAULT_SMTP_PORT = 587
const DEFAULT_CONNECTION_TIMEOUT_MS = 10_000
const DEFAULT_GREETING_TIMEOUT_MS = 10_000
const DEFAULT_SOCKET_TIMEOUT_MS = 20_000
const DEFAULT_MAX_MESSAGE_BYTES = 50_000
const DEFAULT_SUBJECT_LENGTH = 200
const DEFAULT_NAME_LENGTH = 100
const DEFAULT_REF_CODE_LENGTH = 50
const DEFAULT_TLS_MIN_VERSION: SMTPTransport.Options['tls'] extends
  | infer T
  | undefined
  ? T extends { minVersion?: infer V }
    ? V
    : never
  : never = 'TLSv1.2'

const getRequiredEnv = (key: string) => {
  const value = process.env[key]?.trim()
  if (!value) {
    throw new MailConfigurationError(`Missing ${key} mail configuration`)
  }
  return value
}

const getOptionalEnv = (key: string) => process.env[key]?.trim() || ''

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

const parseIntegerEnv = (key: string, fallback: number) => {
  const raw = process.env[key]?.trim()
  if (!raw) {
    return fallback
  }

  const value = Number(raw)
  if (!Number.isInteger(value) || value <= 0) {
    throw new MailConfigurationError(`${key} must be a positive integer`)
  }

  return value
}

const parseBooleanEnv = (key: string, fallback: boolean) => {
  const raw = process.env[key]?.trim().toLowerCase()
  if (!raw) {
    return fallback
  }

  if (raw === 'true') return true
  if (raw === 'false') return false

  throw new MailConfigurationError(`${key} must be "true" or "false"`)
}

const normalizeHeaderValue = (value: string, maxLength: number) =>
  value.replace(/[\r\n"]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, maxLength)

const normalizeTextContent = (value: string, maxLength: number) =>
  value.replace(/\r\n/g, '\n').trim().slice(0, maxLength)

const formatAddress = (email: string, name?: string) => {
  const safeName = name ? normalizeHeaderValue(name, DEFAULT_NAME_LENGTH) : ''
  return safeName ? `"${safeName}" <${email}>` : email
}

const sendEmailViaResend = async ({
  toEmail,
  toName,
  fromEmail,
  fromName,
  subject,
  text,
  html,
  idempotencyKey,
}: {
  toEmail: string
  toName?: string
  fromEmail: string
  fromName?: string
  subject: string
  text: string
  html?: string
  idempotencyKey?: string
}) => {
  const apiKey = getOptionalEnv('RESEND_API_KEY')
  const from = getOptionalEnv('RESEND_FROM')

  if (!apiKey || !from) {
    throw new MailConfigurationError(
      'Missing email configuration. Configure SMTP or RESEND_API_KEY/RESEND_FROM.'
    )
  }

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      authorization: `Bearer ${apiKey}`,
      'content-type': 'application/json',
      ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
    },
    body: JSON.stringify({
      from,
      to: [formatAddress(toEmail, toName)],
      ...(fromEmail ? { reply_to: formatAddress(fromEmail, fromName) } : {}),
      subject,
      text,
      ...(html ? { html } : {}),
    }),
    signal: AbortSignal.timeout(parseIntegerEnv('MAIL_SEND_TIMEOUT_MS', 8000)),
  })

  if (!response.ok) {
    const details = await response.text().catch(() => '')
    throw new MailDeliveryError(
      `Resend request failed${details ? `: ${details.slice(0, 200)}` : ''}`,
      'RESEND_FAILED'
    )
  }
}

const getTransporter = async () => {
  if (!transporterPromise) {
    transporterPromise = (async () => {
      const host = getRequiredEnv('SMTP_HOST')
      const port = parseIntegerEnv('SMTP_PORT', DEFAULT_SMTP_PORT)

      const secure =
        parseBooleanEnv('SMTP_SECURE', false) ||
        port === 465

      const transportOptions = {
        host,
        port,
        secure,
        pool: parseBooleanEnv('SMTP_POOL', true),
        connectionTimeout: parseIntegerEnv(
          'SMTP_CONNECTION_TIMEOUT_MS',
          DEFAULT_CONNECTION_TIMEOUT_MS
        ),
        greetingTimeout: parseIntegerEnv(
          'SMTP_GREETING_TIMEOUT_MS',
          DEFAULT_GREETING_TIMEOUT_MS
        ),
        socketTimeout: parseIntegerEnv(
          'SMTP_SOCKET_TIMEOUT_MS',
          DEFAULT_SOCKET_TIMEOUT_MS
        ),
        requireTLS: parseBooleanEnv('SMTP_REQUIRE_TLS', secure),
        tls: {
          rejectUnauthorized: parseBooleanEnv(
            'SMTP_TLS_REJECT_UNAUTHORIZED',
            process.env.NODE_ENV === 'production'
          ),
          minVersion:
            (process.env.SMTP_TLS_MIN_VERSION?.trim() as typeof DEFAULT_TLS_MIN_VERSION) ||
            DEFAULT_TLS_MIN_VERSION,
        },
        auth: {
          user: getRequiredEnv('SMTP_USER'),
          pass: getRequiredEnv('SMTP_PASS'),
        },
      }

      const transporter = nodemailer.createTransport(
        transportOptions as SMTPTransport.Options
      )

      await transporter.verify()
      return transporter
    })().catch((error) => {
      transporterPromise = null
      throw error
    })
  }

  return transporterPromise
}

export const sendTellFriendEmail = async ({
  toName,
  toEmail,
  fromName,
  fromEmail,
  subject,
  message,
  maidRefCode,
}: TellFriendEmailInput) => {
  if (!checkEmailRateLimit(fromEmail.toLowerCase())) {
    throw new MailDeliveryError('Too many emails sent. Please try again later.', 'RATE_LIMITED')
  }
  const normalizedSubject = normalizeHeaderValue(subject, DEFAULT_SUBJECT_LENGTH)
  const normalizedMessage = normalizeTextContent(
    message,
    parseIntegerEnv('MAIL_TELL_FRIEND_MAX_MESSAGE_BYTES', DEFAULT_MAX_MESSAGE_BYTES)
  )
  const normalizedMaidRefCode = maidRefCode
    ? normalizeHeaderValue(maidRefCode, DEFAULT_REF_CODE_LENGTH)
    : ''
  const senderLabel = normalizeHeaderValue(fromName?.trim() || fromEmail, DEFAULT_NAME_LENGTH)
  const safeMessage = escapeHtml(normalizedMessage).replace(/\n/g, '<br />')
  const mailProvider = getOptionalEnv('MAIL_PROVIDER').toLowerCase()

  if (mailProvider === 'resend' || (getOptionalEnv('RESEND_API_KEY') && getOptionalEnv('RESEND_FROM'))) {
    await sendEmailViaResend({
      toEmail,
      toName,
      fromEmail,
      fromName,
      subject: normalizedSubject,
      text: normalizedMessage,
    })
    return
  }

  const transporter = await getTransporter()
  const fromAddress = process.env.SMTP_FROM?.trim() || getRequiredEnv('SMTP_USER')

  const result = await transporter.sendMail({
    from: fromAddress,
    sender: formatAddress(fromEmail, fromName),
    to: formatAddress(toEmail, toName),
    replyTo: formatAddress(fromEmail, fromName),
    subject: normalizedSubject,
    text: normalizedMessage,
    html: `
      <div style="font-family: Arial, sans-serif; font-size: 14px; line-height: 1.6; color: #111827;">
        <p>${escapeHtml(senderLabel)} shared a maid profile with you.</p>
        <p>${safeMessage}</p>
        ${
          normalizedMaidRefCode
            ? `<p><strong>Reference code:</strong> ${escapeHtml(normalizedMaidRefCode)}</p>`
            : ''
        }
      </div>
    `,
  })

  if (Array.isArray(result.rejected) && result.rejected.length > 0) {
    throw new MailDeliveryError('Mail server rejected the recipient', 'RECIPIENT_REJECTED')
  }

  if (Array.isArray(result.pending) && result.pending.length > 0) {
    throw new MailDeliveryError('Mail delivery is pending', 'DELIVERY_PENDING')
  }
}

export const sendAgencyEnquiryNotification = async (enquiry: {
  id: number
  agencyId: number
  username: string
  date: string
  email: string
  phone: string
  message: string
  createdAt: string
}) => {
  const subject = `New agency enquiry #${enquiry.id} from ${normalizeHeaderValue(enquiry.username, DEFAULT_NAME_LENGTH)}`
  const text = [
    'A new enquiry was submitted in the agency portal.',
    '',
    `Enquiry ID: ${enquiry.id}`,
    `Agency ID: ${enquiry.agencyId}`,
    `Name: ${enquiry.username}`,
    `Email: ${enquiry.email}`,
    `Phone: ${enquiry.phone}`,
    `Submitted: ${enquiry.date}`,
    `Recorded: ${enquiry.createdAt}`,
    '',
    'Message:',
    enquiry.message,
  ].join('\n')
  const mailProvider = getOptionalEnv('MAIL_PROVIDER').toLowerCase()

  if (mailProvider === 'resend' || (getOptionalEnv('RESEND_API_KEY') && getOptionalEnv('RESEND_FROM'))) {
    await sendEmailViaResend({
      toEmail: 'enquiries.j1@gmail.com',
      fromEmail: enquiry.email,
      subject,
      text,
    })
    return
  }

  const transporter = await getTransporter()
  const result = await transporter.sendMail({
    from: process.env.SMTP_FROM?.trim() || getRequiredEnv('SMTP_USER'),
    to: 'enquiries.j1@gmail.com',
    replyTo: enquiry.email,
    subject,
    text,
  })
  if (result.rejected?.length || result.pending?.length) {
    throw new MailDeliveryError('Enquiry notification was not accepted for delivery', 'DELIVERY_FAILED')
  }
}

type MarketingEmailInput = {
  toEmail: string
  toName?: string
  subject: string
  text: string
  html?: string
  replyToEmail?: string
  replyToName?: string
  idempotencyKey?: string
}

/**
 * Generic transactional send used by AI Marketing ("Send email" on a campaign).
 * Routes through Resend when configured, otherwise SMTP. Supports an HTML body
 * so campaign emails can embed maid photos + profile links.
 */
export const sendMarketingEmail = async ({
  toEmail,
  toName,
  subject,
  text,
  html,
  replyToEmail,
  replyToName,
  idempotencyKey,
}: MarketingEmailInput) => {
  if (!checkEmailRateLimit(toEmail.toLowerCase())) {
    throw new MailDeliveryError('Too many emails sent. Please try again later.', 'RATE_LIMITED')
  }

  const normalizedSubject = normalizeHeaderValue(subject, DEFAULT_SUBJECT_LENGTH)
  const normalizedText = normalizeTextContent(
    text,
    parseIntegerEnv('MAIL_MARKETING_MAX_MESSAGE_BYTES', DEFAULT_MAX_MESSAGE_BYTES * 4)
  )
  const mailProvider = getOptionalEnv('MAIL_PROVIDER').toLowerCase()
  const resendConfigured =
    mailProvider === 'resend' ||
    Boolean(getOptionalEnv('RESEND_API_KEY') && getOptionalEnv('RESEND_FROM'))
  // Campaign delivery supplies a stable idempotency key. Do not silently
  // downgrade that workflow to SMTP, which cannot honor the same key after an
  // ambiguous network failure.
  if (idempotencyKey && !resendConfigured) {
    throw new MailConfigurationError('Campaign email delivery requires RESEND_API_KEY and RESEND_FROM for safe idempotent sending.')
  }
  const replyTo = replyToEmail ? formatAddress(replyToEmail, replyToName) : ''

  if (resendConfigured) {
    await sendEmailViaResend({
      toEmail,
      toName,
      fromEmail: replyToEmail || '',
      fromName: replyToName,
      subject: normalizedSubject,
      text: normalizedText,
      html,
      idempotencyKey,
    })
    return
  }

  const transporter = await getTransporter()
  const fromAddress = process.env.SMTP_FROM?.trim() || getRequiredEnv('SMTP_USER')
  const result = await transporter.sendMail({
    from: fromAddress,
    to: formatAddress(toEmail, toName),
    ...(replyTo ? { replyTo } : {}),
    subject: normalizedSubject,
    text: normalizedText,
    ...(html ? { html } : {}),
  })

  if (Array.isArray(result.rejected) && result.rejected.length > 0) {
    throw new MailDeliveryError('Mail server rejected the recipient', 'RECIPIENT_REJECTED')
  }
  if (Array.isArray(result.pending) && result.pending.length > 0) {
    throw new MailDeliveryError('Mail delivery is pending', 'DELIVERY_PENDING')
  }
}

export const sendClientConfirmationCodeEmail = async (
  _to: string,
  _code: string
) => {
  // Disabled: replaced with Supabase email verification.
  return { ok: false as const, error: 'disabled' as const }
}
