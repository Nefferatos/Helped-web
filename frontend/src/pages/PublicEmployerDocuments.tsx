import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Download, Loader2, Mail, ShieldCheck } from 'lucide-react'

const PublicEmployerDocuments = () => {
  const { token = '' } = useParams()
  const [code, setCode] = useState('')
  const [emailHint, setEmailHint] = useState('')
  const [codeSent, setCodeSent] = useState(false)
  const [grant, setGrant] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const sendCode = async () => {
    setBusy(true); setError('')
    try {
      const response = await fetch(`/api/public/employer-documents/${encodeURIComponent(token)}/send-code`, { method: 'POST' })
      const result = await response.json() as { error?: string; emailHint?: string }
      if (!response.ok) throw new Error(result.error || 'Could not send the code.')
      setEmailHint(result.emailHint || 'your email address')
      setCodeSent(true)
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not send the code.') }
    finally { setBusy(false) }
  }

  const verify = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setError('')
    try {
      const response = await fetch(`/api/public/employer-documents/${encodeURIComponent(token)}/verify`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }),
      })
      const result = await response.json() as { error?: string; grant?: string }
      if (!response.ok || !result.grant) throw new Error(result.error || 'Could not verify the code.')
      setGrant(result.grant)
      const download = await fetch(`/api/public/employer-documents/${encodeURIComponent(token)}/download?grant=${encodeURIComponent(result.grant)}`)
      if (!download.ok) {
        const detail = await download.json().catch(() => ({})) as { error?: string }
        throw new Error(detail.error || 'Could not download the documents.')
      }
      const blob = await download.blob()
      const objectUrl = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = objectUrl
      anchor.download = 'employer-documents.zip'
      document.body.appendChild(anchor); anchor.click(); anchor.remove()
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000)
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not verify the code.') }
    finally { setBusy(false) }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <section className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
        <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-sky-100 text-sky-700"><ShieldCheck className="h-6 w-6" /></div>
        <h1 className="text-2xl font-bold text-slate-900">Secure document access</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">Verify your email with a one time password to download the documents. The code expires after 10 minutes.</p>
        {!codeSent ? (
          <button type="button" onClick={() => void sendCode()} disabled={busy} className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-3 font-semibold text-white hover:bg-sky-700 disabled:opacity-60">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
            Send OTP to my email
          </button>
        ) : (
          <form onSubmit={(event) => void verify(event)} className="mt-7 space-y-4">
            <p className="text-sm text-slate-600">A six digit code was sent to <strong>{emailHint}</strong>.</p>
            <label className="block text-sm font-medium text-slate-700" htmlFor="otp">One time password</label>
            <input id="otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))} className="w-full rounded-xl border border-slate-300 px-4 py-3 text-center text-2xl tracking-[0.4em] outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100" placeholder="••••••" />
            <button type="submit" disabled={busy || code.length !== 6} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-3 font-semibold text-white hover:bg-sky-700 disabled:opacity-60">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              Verify and download documents
            </button>
            <button type="button" disabled={busy} onClick={() => void sendCode()} className="w-full py-2 text-sm font-medium text-sky-700 hover:underline disabled:opacity-60">Resend code</button>
          </form>
        )}
        {grant && !error && <p className="mt-4 text-sm text-emerald-700">Your verified download has started.</p>}
        {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <p className="mt-6 border-t border-slate-100 pt-4 text-xs text-slate-500">For your security, the download link expires after 7 days and the verified download can only be used once.</p>
      </section>
    </main>
  )
}

export default PublicEmployerDocuments
