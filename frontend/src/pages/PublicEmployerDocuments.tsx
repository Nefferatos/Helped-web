import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Download, Loader2, Mail, ShieldCheck } from 'lucide-react'

const PublicEmployerDocuments = () => {
  const { token = '' } = useParams()
  const [code, setCode] = useState('')
  const [emailHint, setEmailHint] = useState('')
  const [codeSent, setCodeSent] = useState(false)
  const [approvalPending, setApprovalPending] = useState(false)
  const [ownerRejected, setOwnerRejected] = useState(false)
  const [grant, setGrant] = useState('')
  const [acknowledged, setAcknowledged] = useState(false)
  const [downloadStarted, setDownloadStarted] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const response = await fetch(`/api/public/employer-documents/${encodeURIComponent(token)}/status`)
        const result = await response.json() as { approvalPending?: boolean; ownerRejected?: boolean; otpSent?: boolean; emailHint?: string }
        if (!response.ok || cancelled) return
        setApprovalPending(Boolean(result.approvalPending))
        setOwnerRejected(Boolean(result.ownerRejected))
        if (result.otpSent) {
          setEmailHint(result.emailHint || 'your email address')
          setCodeSent(true)
        }
      } catch { /* The primary link remains usable if status lookup is temporarily unavailable. */ }
    })()
    return () => { cancelled = true }
  }, [token])

  const sendCode = async () => {
    setBusy(true); setError('')
    try {
      const response = await fetch(`/api/public/employer-documents/${encodeURIComponent(token)}/send-code`, { method: 'POST' })
      const result = await response.json() as { error?: string; emailHint?: string; approvalPending?: boolean; otpSent?: boolean }
      if (!response.ok) throw new Error(result.error || 'Could not send the code.')
      if (result.approvalPending) {
        setApprovalPending(true)
        setOwnerRejected(false)
        return
      }
      setApprovalPending(false)
      setEmailHint(result.emailHint || 'your email address')
      setCodeSent(true)
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not send the code.') }
    finally { setBusy(false) }
  }

  useEffect(() => {
    if (!approvalPending || ownerRejected) return
    let cancelled = false
    const checkApproval = async () => {
      try {
        const response = await fetch(`/api/public/employer-documents/${encodeURIComponent(token)}/status`)
        const result = await response.json() as { approvalPending?: boolean; ownerRejected?: boolean; otpSent?: boolean; emailHint?: string }
        if (!response.ok || cancelled) return
        if (result.ownerRejected) {
          setOwnerRejected(true)
          setApprovalPending(false)
        } else if (result.otpSent) {
          setEmailHint(result.emailHint || 'your email address')
          setCodeSent(true)
          setApprovalPending(false)
        } else if (!result.approvalPending) {
          setApprovalPending(false)
        }
      } catch { /* Keep waiting; the employer can refresh if the connection is interrupted. */ }
    }
    const timer = window.setInterval(() => void checkApproval(), 5000)
    return () => { cancelled = true; window.clearInterval(timer) }
  }, [approvalPending, ownerRejected, token])

  const verify = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setError('')
    try {
      const response = await fetch(`/api/public/employer-documents/${encodeURIComponent(token)}/verify`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }),
      })
      const result = await response.json() as { error?: string; grant?: string }
      if (!response.ok || !result.grant) throw new Error(result.error || 'Could not verify the code.')
      setGrant(result.grant)
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not verify the code.') }
    finally { setBusy(false) }
  }

  const acknowledgeAndDownload = async () => {
    if (!acknowledged || !grant) return
    setBusy(true); setError('')
    try {
      const download = await fetch(`/api/public/employer-documents/${encodeURIComponent(token)}/download`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ grant, acknowledged: true }),
      })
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
      setDownloadStarted(true)
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not download the documents.') }
    finally { setBusy(false) }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <section className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
        <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-sky-100 text-sky-700"><ShieldCheck className="h-6 w-6" /></div>
        <h1 className="text-2xl font-bold text-slate-900">Secure document access</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">Verify your email with a one time password to download the documents. The code expires after 10 minutes.</p>
        {approvalPending ? (
          <div className="mt-7 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
            <p className="font-bold">Waiting for agency owner approval</p>
            <p className="mt-1">The agency owner must approve this document request before an OTP can be sent. This page will update when the OTP is sent.</p>
          </div>
        ) : ownerRejected ? (
          <p role="alert" className="mt-7 rounded-lg bg-rose-50 p-4 text-sm leading-6 text-rose-800">The agency owner did not approve this document request. Please contact the agency.</p>
        ) : !codeSent ? (
          <button type="button" onClick={() => void sendCode()} disabled={busy} className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-3 font-semibold text-white hover:bg-sky-700 disabled:opacity-60">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
            Send OTP to my email
          </button>
        ) : !grant ? (
          <form onSubmit={(event) => void verify(event)} className="mt-7 space-y-4">
            <p className="text-sm text-slate-600">A six digit code was sent to <strong>{emailHint}</strong>.</p>
            <label className="block text-sm font-medium text-slate-700" htmlFor="otp">One time password</label>
            <input id="otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))} className="w-full rounded-xl border border-slate-300 px-4 py-3 text-center text-2xl tracking-[0.4em] outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100" placeholder="••••••" />
            <button type="submit" disabled={busy || code.length !== 6} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-3 font-semibold text-white hover:bg-sky-700 disabled:opacity-60">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              Verify one time password
            </button>
            <button type="button" disabled={busy} onClick={() => void sendCode()} className="w-full py-2 text-sm font-medium text-sky-700 hover:underline disabled:opacity-60">Resend code</button>
          </form>
        ) : (
          <div className="mt-7 space-y-5">
            <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">Email verified. Please acknowledge before accessing the documents.</p>
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700">
              <input type="checkbox" checked={acknowledged} onChange={(event) => setAcknowledged(event.target.checked)} className="mt-1 h-4 w-4 shrink-0 accent-sky-600" />
              <span>I acknowledge that I am the intended recipient or an authorized representative, and understand these documents contain confidential personal information.</span>
            </label>
            <button type="button" onClick={() => void acknowledgeAndDownload()} disabled={busy || !acknowledged || downloadStarted} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-3 font-semibold text-white hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              {downloadStarted ? 'Documents downloaded' : 'Acknowledge and download documents'}
            </button>
          </div>
        )}
        {downloadStarted && !error && <p className="mt-4 text-sm text-emerald-700">Your verified download has started.</p>}
        {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <p className="mt-6 border-t border-slate-100 pt-4 text-xs text-slate-500">For your security, the download link expires after 7 days and the verified download can only be used once.</p>
      </section>
    </main>
  )
}

export default PublicEmployerDocuments
