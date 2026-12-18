import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { CheckCircle2, Loader2, ShieldCheck, XCircle } from 'lucide-react'

type ApprovalDetails = {
  refCode: string
  employerEmailHint: string
  files: string[]
  expiresAt: number
}

const EmployerDocumentOwnerApproval = () => {
  const { token = '' } = useParams()
  const [details, setDetails] = useState<ApprovalDetails | null>(null)
  const [acknowledged, setAcknowledged] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<'approved' | 'rejected' | ''>('')

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const response = await fetch(`/api/public/employer-document-approval/${encodeURIComponent(token)}`)
        const body = await response.json() as ApprovalDetails & { error?: string }
        if (!response.ok) throw new Error(body.error || 'This owner approval link is invalid or expired.')
        if (!cancelled) setDetails(body)
      } catch (cause) {
        if (!cancelled) setError(cause instanceof Error ? cause.message : 'Could not load the approval request.')
      }
    })()
    return () => { cancelled = true }
  }, [token])

  const decide = async (decision: 'approve' | 'reject') => {
    if (decision === 'approve' && !acknowledged) return
    setBusy(true); setError('')
    try {
      const response = await fetch(`/api/public/employer-document-approval/${encodeURIComponent(token)}/${decision}`, { method: 'POST' })
      const body = await response.json() as { error?: string; message?: string }
      if (!response.ok) throw new Error(body.error || 'Could not submit the owner decision.')
      setResult(decision === 'approve' ? 'approved' : 'rejected')
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not submit the owner decision.') }
    finally { setBusy(false) }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <section className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
        <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700"><ShieldCheck className="h-6 w-6" /></div>
        <h1 className="text-2xl font-bold text-slate-900">Employer document release approval</h1>
        {details && !result && <>
          <p className="mt-3 text-sm leading-6 text-slate-600">The employer at <strong>{details.employerEmailHint}</strong> requested access to the following documents for contract <strong>{details.refCode}</strong>.</p>
          <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-slate-700">{details.files.map((file, index) => <li key={`${file}-${index}`}>{file}</li>)}</ul>
          <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700">
            <input type="checkbox" checked={acknowledged} onChange={(event) => setAcknowledged(event.target.checked)} className="mt-1 h-4 w-4 shrink-0 accent-emerald-600" />
            <span>I have reviewed this request and authorize an OTP to be sent to the employer for these documents.</span>
          </label>
          <button type="button" onClick={() => void decide('approve')} disabled={busy || !acknowledged} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
            Approve and send employer OTP
          </button>
          <button type="button" onClick={() => void decide('reject')} disabled={busy} className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-60">
            <XCircle className="h-4 w-4" /> Decline request
          </button>
          <p className="mt-4 text-xs text-slate-500">This approval link expires {new Date(details.expiresAt).toLocaleString()}.</p>
        </>}
        {!details && !error && <p className="mt-3 text-sm text-slate-600">Loading approval request…</p>}
        {result === 'approved' && <p role="status" className="mt-4 rounded-lg bg-emerald-50 p-4 text-sm leading-6 text-emerald-800">Approval recorded. The OTP has been sent to the employer email address.</p>}
        {result === 'rejected' && <p role="status" className="mt-4 rounded-lg bg-slate-100 p-4 text-sm leading-6 text-slate-700">Request declined. No OTP was sent.</p>}
        {error && <p role="alert" className="mt-4 rounded-lg bg-rose-50 p-4 text-sm leading-6 text-rose-800">{error}</p>}
      </section>
    </main>
  )
}

export default EmployerDocumentOwnerApproval
