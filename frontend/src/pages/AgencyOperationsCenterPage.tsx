import { FormEvent, useCallback, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, BookOpen, Check, CheckCircle2, ChevronsUpDown, ExternalLink, FileAudio, FolderSync, Search, ShieldCheck, Sparkles, UsersRound, Plane, Stethoscope, HeartHandshake, ClipboardList, Trash2 } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { Button } from '@/components/ui/button'
import { getAgencyAdminAuthHeaders, getStoredAgencyAdmin } from '@/lib/agencyAdminAuth'
import { adminPath } from '@/lib/routes'
import ContractorTasksPage from '@/pages/ContractorTasksPage'
import type { KnowledgeAudience } from '../../../shared/knowledgeAudience'

type Placement = { id: string; maid_reference_code: string | null; status: string; flight_booked: boolean; medical_completed: boolean; sip_completed: boolean; handover_completed: boolean }
type KnowledgeSnippet = { id: string; title: string; category: string; content: string; similarity: number }
type KnowledgeDocument = { id: string; source_key: string; title: string; category: string; active: boolean; current_version?: number; ingestion_status?: string; processing_error?: string; source_file_name?: string | null; updated_at: string }
type Requirements = { service_type?: string; location?: string; household_size?: number | null; children_count?: number | null; elderly_count?: number | null; cooking_requirements?: string; preferred_start_date?: string | null; max_monthly_salary?: number; availability?: string; preferred_nationalities?: string[]; preferred_languages?: string[]; minimum_experience_years?: number; notes?: string }
type MatchCandidate = { maidId: number; maidReferenceCode: string; maidName: string; score: number; reasons: string[]; manual?: boolean; photoDataUrl?: string }
type ManualMaidOption = { id: number; referenceCode: string; fullName: string; nationality?: string; status?: string; photoDataUrl?: string }
type EmployerLoginAccount = { id: string; supabaseUserId: string; loginType: string; email: string; name: string; company: string; phone: string; linkedEmployers: Array<{ id: string; refCode: string; name: string }> }
type MatchResponse = { data?: { matches?: MatchCandidate[]; aiUsed?: boolean; fallbackUsed?: boolean } }
type TranscriptResult = { fileName: string; transcript: string }

const api = async <T,>(path: string, init?: RequestInit): Promise<T> => {
  let response: Response
  try {
    response = await fetch(path, { ...init, headers: { ...getAgencyAdminAuthHeaders(), ...(init?.headers ?? {}) } })
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'Network connection failed'
    throw new Error(`Unable to reach ${path}: ${detail}`)
  }

  const responseText = await response.text().catch(() => '')
  let data: Record<string, unknown> = {}
  try {
    const parsed: unknown = responseText ? JSON.parse(responseText) : {}
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) data = parsed as Record<string, unknown>
  } catch {
    // Keep the response text below so proxy and server errors aren't hidden.
  }
  if (!response.ok) {
    const detail = typeof data.error === 'string' ? data.error : responseText.trim().slice(0, 240)
    throw new Error(`${path} failed (${response.status})${detail ? `: ${detail}` : ''}`)
  }
  return data as T
}

const splitList = (value: string) => value.split(',').map((item) => item.trim()).filter(Boolean)

const getPositiveEmployerId = (value: string): number | null => {
  const employerId = Number(value)
  return Number.isInteger(employerId) && employerId > 0 ? employerId : null
}

// One friendly, rounded field style shared by every input on the page — same
// tokens (background/border/primary) the rest of the app already uses.
const fieldClass = 'w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm text-black placeholder:text-black outline-none transition-shadow focus:ring-2 focus:ring-primary/40'
const labelClass = 'mb-1.5 block text-sm font-medium text-black'

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className={labelClass}>{label}</span>
      {children}
    </label>
  )
}

const primaryButton = 'rounded-2xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90'
const secondaryButton = 'rounded-2xl border border-border bg-card px-5 py-3 text-sm font-medium text-foreground transition-colors hover:bg-muted'

// Every subject on the page is one of these — same soft shape, same accent, no clutter.
function Card({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: React.ElementType
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <section className="overflow-hidden rounded-[28px] border border-border bg-card shadow-sm transition-shadow hover:shadow-md">
      <div className="flex items-center gap-4 border-b border-border bg-gradient-to-r from-primary/10 via-primary/5 to-transparent px-5 py-5 sm:px-7">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-card text-primary shadow-sm ring-1 ring-primary/15">
          <Icon className="h-5 w-5" />
        </span>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-primary">Operations workspace</p>
          <h2 className="mt-0.5 text-lg font-bold text-foreground">{title}</h2>
          <p className="mt-0.5 text-sm text-black">{description}</p>
        </div>
      </div>
      <div className="space-y-5 p-5 sm:p-7">{children}</div>
    </section>
  )
}

const STATS = [
  { key: 'totalApplicants', label: 'Applicants', icon: UsersRound },
  { key: 'totalEmployers', label: 'Employers', icon: UsersRound },
  { key: 'activePlacements', label: 'Active placements', icon: ClipboardList },
  { key: 'newInquiries', label: 'New enquiries', icon: Search },
  { key: 'upcomingInterviews', label: 'Upcoming interviews', icon: ClipboardList },
  { key: 'contractsAwaitingSignatures', label: 'Contract signature tasks', icon: ClipboardList },
  { key: 'momApplicationsPending', label: 'MOM application tasks', icon: ClipboardList },
  { key: 'ipaApprovalsPending', label: 'IPA approval tasks', icon: ClipboardList },
  { key: 'upcomingArrivals', label: 'Arrivals in 72 hours', icon: Plane },
  { key: 'airportPickupsPending', label: 'Pickup tasks', icon: Plane },
  { key: 'medicalExaminationsPending', label: 'Medical exam tasks', icon: Stethoscope },
  { key: 'sipPending', label: 'SIP tasks', icon: ClipboardList },
  { key: 'workPermitsPending', label: 'Work permit tasks', icon: ClipboardList },
  { key: 'completedHandovers', label: 'Verified handovers', icon: HeartHandshake },
  { key: 'overdueTasks', label: 'Overdue tasks', icon: ClipboardList },
  { key: 'openChecklistTasks', label: 'Open checklist tasks', icon: ClipboardList },
] as const

type OperationsSummary = Record<(typeof STATS)[number]['key'], number | null> & { generatedAt: string; unavailable?: string[] }

// Layout note: the five sections below used to be stacked in one long
// scroll. They're grouped into tabs instead — Overview, Matching,
// Knowledge, Integrations — so staff land on the one thing they came to
// do instead of scrolling past the other four. The KPI strip and the
// notice banner stay visible above the tabs regardless of which tab is
// open, since those are useful no matter what task someone's doing.
// State, handlers, and API calls below are all unchanged.
const TABS = [
  { key: 'overview' as const, label: 'Overview', icon: ClipboardList, tone: 'text-teal-700 bg-teal-50', buttonTone: 'border-teal-200 bg-teal-50 hover:border-teal-300 hover:bg-teal-100' },
  { key: 'matching' as const, label: 'Match helper', icon: UsersRound, tone: 'text-violet-700 bg-violet-50', buttonTone: 'border-violet-200 bg-violet-50 hover:border-violet-300 hover:bg-violet-100' },
  { key: 'contractor' as const, label: 'Placement steps', icon: ClipboardList, tone: 'text-blue-700 bg-blue-50', buttonTone: 'border-blue-200 bg-blue-50 hover:border-blue-300 hover:bg-blue-100' },
  { key: 'knowledge' as const, label: 'Staff guide', icon: BookOpen, tone: 'text-amber-700 bg-amber-50', buttonTone: 'border-amber-200 bg-amber-50 hover:border-amber-300 hover:bg-amber-100' },
  { key: 'integrations' as const, label: 'Files & uploads', icon: FolderSync, tone: 'text-rose-700 bg-rose-50', buttonTone: 'border-rose-200 bg-rose-50 hover:border-rose-300 hover:bg-rose-100' },
]
type TabKey = (typeof TABS)[number]['key']

const placementSignal = (placement: Placement) => {
  const flags = [placement.flight_booked, placement.medical_completed, placement.sip_completed, placement.handover_completed]
  const status = placement.status.toLowerCase()
  if (/blocked|attention|overdue|issue|delayed|cancelled|canceled/.test(status)) return { label: 'Needs attention', light: 'bg-red-500 shadow-[0_0_12px_rgba(239,68,68,.55)]', badge: 'border-red-200 bg-red-50 text-red-800' }
  if (flags.every(Boolean)) return { label: 'Completed', light: 'bg-green-500 shadow-[0_0_12px_rgba(34,197,94,.5)]', badge: 'border-green-200 bg-green-50 text-green-800' }
  if (flags.some(Boolean)) return { label: 'In progress', light: 'bg-blue-500 shadow-[0_0_12px_rgba(59,130,246,.5)]', badge: 'border-blue-200 bg-blue-50 text-blue-800' }
  return { label: 'Not started', light: 'bg-amber-500 shadow-[0_0_12px_rgba(245,158,11,.5)]', badge: 'border-amber-200 bg-amber-50 text-amber-900' }
}

export default function AgencyOperationsCenterPage({ embedded = false }: { embedded?: boolean } = {}) {
  const [searchParams] = useSearchParams()
  const preferredCandidateReference = searchParams.get('preferredCandidate')?.trim() ?? ''
  const sourceRequestId = searchParams.get('requestId')?.trim() ?? ''
  const requestedTab = searchParams.get('tab')
  const initialTab: TabKey = TABS.some((tab) => tab.key === requestedTab) ? requestedTab as TabKey : preferredCandidateReference ? 'matching' : 'overview'
  const [activeTab, setActiveTab] = useState<TabKey>(initialTab)
  const [placements, setPlacements] = useState<Placement[]>([])
  const [operationsSummary, setOperationsSummary] = useState<OperationsSummary | null>(null)
  const [removingPlacementId, setRemovingPlacementId] = useState<string | null>(null)
  const [notice, setNotice] = useState('')
  const [employerId, setEmployerId] = useState('')
  const [employerLoginAccounts, setEmployerLoginAccounts] = useState<EmployerLoginAccount[]>([])
  const [selectedLoginAccountId, setSelectedLoginAccountId] = useState('')
  const [employerPickerOpen, setEmployerPickerOpen] = useState(false)
  const [creatingEmployerRecord, setCreatingEmployerRecord] = useState(false)
  const creatingEmployerRecordRef = useRef(false)
  const [manualLinkAccountId, setManualLinkAccountId] = useState('')
  const [manualLinkPickerOpen, setManualLinkPickerOpen] = useState(false)
  const [manualLinkBusy, setManualLinkBusy] = useState(false)
  const [manualLinkMessage, setManualLinkMessage] = useState('')
  const [requestEmployerChoices, setRequestEmployerChoices] = useState<EmployerLoginAccount[]>([])
  const [requestClientLabel, setRequestClientLabel] = useState('')
  const [requestEmployerResolution, setRequestEmployerResolution] = useState('')
  const [requirements, setRequirements] = useState<Requirements>({ preferred_nationalities: [], preferred_languages: [] })
  const [matches, setMatches] = useState<MatchCandidate[] | null>(null)
  const [manualMaids, setManualMaids] = useState<ManualMaidOption[]>([])
  const [manualMaidSearch, setManualMaidSearch] = useState('')
  const [manualMaidLoading, setManualMaidLoading] = useState(false)
  const [manualMaidError, setManualMaidError] = useState('')
  const [manualPickerOpen, setManualPickerOpen] = useState(false)
  const [isMatching, setIsMatching] = useState(false)
  const [placementCandidate, setPlacementCandidate] = useState<MatchCandidate | null>(null)
  const [startingPlacementId, setStartingPlacementId] = useState<number | null>(null)
  const [knowledge, setKnowledge] = useState<{ sourceKey: string; title: string; category: string; content: string; audiences: KnowledgeAudience[] }>({ sourceKey: '', title: '', category: 'SOP', content: '', audiences: [] })
  const [knowledgeDocuments, setKnowledgeDocuments] = useState<KnowledgeDocument[]>([])
  const [showInactiveKnowledge, setShowInactiveKnowledge] = useState(false)
  const [knowledgeFile, setKnowledgeFile] = useState<File | null>(null)
  const knowledgeFileInputRef = useRef<HTMLInputElement>(null)
  const [knowledgeUploading, setKnowledgeUploading] = useState(false)
  const [knowledgeSaving, setKnowledgeSaving] = useState(false)
  const [knowledgeDocumentsLoading, setKnowledgeDocumentsLoading] = useState(false)
  const [reprocessingKnowledgeId, setReprocessingKnowledgeId] = useState<string | null>(null)
  const [removingKnowledgeId, setRemovingKnowledgeId] = useState<string | null>(null)
  const [knowledgeQuery, setKnowledgeQuery] = useState('')
  const [snippets, setSnippets] = useState<KnowledgeSnippet[]>([])
  const [knowledgeSearchCompleted, setKnowledgeSearchCompleted] = useState(false)
  const [knowledgeSearching, setKnowledgeSearching] = useState(false)
  const [expandedKnowledgeSnippetId, setExpandedKnowledgeSnippetId] = useState<string | null>(null)
  const [driveFile, setDriveFile] = useState<File | null>(null)
  const [driveFolderKey, setDriveFolderKey] = useState('')
  const [driveSyncing, setDriveSyncing] = useState(false)
  const [mediaFile, setMediaFile] = useState<File | null>(null)
  const [mediaLanguage, setMediaLanguage] = useState('en-US')
  const [isTranscribing, setIsTranscribing] = useState(false)
  const [transcriptResult, setTranscriptResult] = useState<TranscriptResult | null>(null)

  const visibleKnowledgeDocuments = knowledgeDocuments.filter((document) =>
    showInactiveKnowledge ? !document.active : document.active,
  )
  const inactiveKnowledgeCount = knowledgeDocuments.filter((document) => !document.active).length

  const loadPlacements = async () => {
    setNotice('')
    const [placementsResult, summaryResult] = await Promise.allSettled([
      api<{ placements: Placement[] }>('/api/operations-board'),
      api<OperationsSummary>('/api/operations-board/summary'),
    ])
    if (placementsResult.status === 'fulfilled') setPlacements(placementsResult.value.placements ?? [])
    else setNotice(placementsResult.reason instanceof Error ? placementsResult.reason.message : 'Unable to load operations board')
    if (summaryResult.status === 'fulfilled') {
      setOperationsSummary(summaryResult.value)
      if (summaryResult.value.unavailable?.length) {
        setNotice(`Some dashboard counts are unavailable: ${summaryResult.value.unavailable.join(', ')}. Check the Supabase schema and service-role access for those sources.`)
      }
    }
    else {
      setOperationsSummary(null)
      const summaryError = summaryResult.reason instanceof Error ? summaryResult.reason.message : 'the summary request failed'
      const boardError = placementsResult.status === 'rejected'
        ? placementsResult.reason instanceof Error ? ` The placement board also failed: ${placementsResult.reason.message}` : ' The placement board also failed.'
        : ''
      setNotice(`Dashboard counts are unavailable: ${summaryError}.${boardError}`)
    }
  }
  const loadKnowledgeDocuments = async () => {
    setKnowledgeDocumentsLoading(true)
    try { setKnowledgeDocuments((await api<{ documents: KnowledgeDocument[] }>('/api/knowledge/documents')).documents ?? []) }
    catch (error) { setNotice(error instanceof Error ? error.message : 'Unable to load knowledge documents') }
    finally { setKnowledgeDocumentsLoading(false) }
  }
  useEffect(() => { void loadPlacements() }, [])
  useEffect(() => { if (activeTab === 'knowledge') void loadKnowledgeDocuments() }, [activeTab])

  useEffect(() => {
    if (activeTab !== 'matching') return
    let cancelled = false
    void api<{ loginAccounts?: EmployerLoginAccount[] }>('/api/operations-board/employer-login-accounts')
      .then(({ loginAccounts }) => {
        if (cancelled) return
        setEmployerLoginAccounts(loginAccounts ?? [])
      })
      .catch((error) => { if (!cancelled) setNotice(error instanceof Error ? error.message : 'Unable to load employer accounts') })
    return () => { cancelled = true }
  }, [activeTab])

  const selectedLoginAccount = employerLoginAccounts.find((account) => account.id === selectedLoginAccountId)
  const manualLinkAccount = employerLoginAccounts.find((account) => account.id === manualLinkAccountId)

  const chooseEmployerAccount = useCallback(async (
    accountId: string,
    availableAccounts: EmployerLoginAccount[] = employerLoginAccounts,
    quiet = false,
  ): Promise<string | null> => {
    setSelectedLoginAccountId(accountId)
    setMatches(null)
    setPlacementCandidate(null)
    if (!accountId) { setEmployerId(''); return null }
    const account = availableAccounts.find((item) => item.id === accountId)
    setEmployerId('')
    if (!account || creatingEmployerRecordRef.current) return null
    if (account.linkedEmployers.length > 1) {
      if (!quiet) setNotice('This employer has more than one record. Please resolve the duplicate before continuing.')
      return null
    }
    if (account.linkedEmployers.length === 1) {
      const linkedEmployerId = account.linkedEmployers[0].id
      setEmployerId(linkedEmployerId)
      if (!quiet) setNotice('Employer selected.')
      return linkedEmployerId
    }
    creatingEmployerRecordRef.current = true
    setCreatingEmployerRecord(true)
    try {
      const result = await api<{ employer: { id: string; refCode: string; name: string; email: string } }>(`/api/operations-board/employer-login-accounts/${encodeURIComponent(account.id)}/employer-record`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ confirmEmployerAccount: true }),
      })
      const { loginAccounts } = await api<{ loginAccounts?: EmployerLoginAccount[] }>('/api/operations-board/employer-login-accounts')
      setEmployerLoginAccounts(loginAccounts ?? [])
      setEmployerId(result.employer.id)
      if (!quiet) setNotice('Employer selected.')
      return result.employer.id
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to link employer login'
      setNotice(message)
      if (quiet) setRequestEmployerResolution(message)
      return null
    } finally {
      creatingEmployerRecordRef.current = false
      setCreatingEmployerRecord(false)
    }
  }, [employerLoginAccounts])

  const linkSelectedEmployerAccount = async () => {
    const account = employerLoginAccounts.find((item) => item.id === manualLinkAccountId)
    if (!account || manualLinkBusy) return
    setManualLinkBusy(true)
    setManualLinkMessage('')
    try {
      const result = await api<{ employer: { id: string; refCode: string; name: string }; alreadyExisted?: boolean }>(`/api/operations-board/employer-login-accounts/${encodeURIComponent(account.id)}/employer-record`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ confirmEmployerAccount: true }),
      })
      const { loginAccounts } = await api<{ loginAccounts?: EmployerLoginAccount[] }>('/api/operations-board/employer-login-accounts')
      const refreshedAccounts = loginAccounts ?? []
      setEmployerLoginAccounts(refreshedAccounts)
      // Keep the linked account selected in the matching form so placements
      // created from this workflow carry the same employer link into the checklist.
      setSelectedLoginAccountId(account.id)
      setEmployerId(result.employer.id)
      setMatches(null)
      setPlacementCandidate(null)
      const resultText = result.alreadyExisted
        ? `${account.name || account.email} is linked to this agency through employer record ${result.employer.refCode} and selected for matching.`
        : `Created employer record ${result.employer.refCode} for ${account.name || account.email}, linked it to this agency, and selected it for matching.`
      setManualLinkMessage(resultText)
    } catch (error) {
      setManualLinkMessage(error instanceof Error ? error.message : 'Could not link this employer account.')
    } finally {
      setManualLinkBusy(false)
    }
  }

  useEffect(() => {
    if (!preferredCandidateReference) return
    let cancelled = false
    setActiveTab('matching')
    void Promise.all([
      api<{ maid?: ManualMaidOption & { agencyId?: number; isPublic?: boolean; status?: string } }>(`/api/maids/${encodeURIComponent(preferredCandidateReference)}`),
      api<{ data?: { id: string; agencyId: number; status: string; details: Record<string, unknown>; client?: { name?: string; email?: string } | null } }>(`/api/requests/${encodeURIComponent(sourceRequestId)}`),
      api<{ loginAccounts?: EmployerLoginAccount[] }>('/api/operations-board/employer-login-accounts'),
    ])
      .then(([{ maid }, { data: request }, { loginAccounts }]) => {
        if (cancelled) return
        setEmployerLoginAccounts(loginAccounts ?? [])
        if (!maid?.id || maid.referenceCode !== preferredCandidateReference || maid.agencyId !== getStoredAgencyAdmin()?.agencyId || maid.isPublic !== true) {
          setNotice('The preferred helper is no longer available in this agency. Refresh the request and confirm the current shortlist.')
          return
        }
        if (!request || request.id !== sourceRequestId || request.agencyId !== getStoredAgencyAdmin()?.agencyId || request.status !== 'interested' || request.details?.finalCandidateReference !== preferredCandidateReference) {
          setNotice('The request does not confirm this preferred helper for your agency. Refresh the request before starting placement steps.')
          return
        }
        const clientEmail = request.client?.email?.trim().toLowerCase() ?? ''
        setRequestClientLabel(request.client?.name || 'Client on request')
        const emailMatches = (loginAccounts ?? []).filter((employer) => clientEmail && employer.email.trim().toLowerCase() === clientEmail)
        setRequestEmployerChoices(emailMatches)
        // A request email can identify the account, but placement APIs require
        // the agency's numeric employer-record ID. Preselect only when the
        // email maps to exactly one account and that account to exactly one
        // employer record; ambiguous or unlinked accounts still need staff action.
        setSelectedLoginAccountId('')
        setEmployerId('')
        if (emailMatches.length === 1) {
          const matchingAccount = emailMatches[0]
          if (matchingAccount.linkedEmployers.length === 1) {
            setSelectedLoginAccountId(matchingAccount.id)
            setEmployerId(matchingAccount.linkedEmployers[0].id)
            setRequestEmployerResolution(`Employer account matched by email: ${matchingAccount.name || matchingAccount.email}.`)
          } else if (matchingAccount.linkedEmployers.length === 0) {
            setRequestEmployerResolution('One verified employer login matches this request. Linking its agency employer record…')
            void chooseEmployerAccount(matchingAccount.id, loginAccounts ?? [], true).then((linkedEmployerId) => {
              if (cancelled || !linkedEmployerId) return
              setRequestEmployerResolution(`Employer account linked and ready: ${matchingAccount.name || matchingAccount.email}.`)
            })
          } else {
            setRequestEmployerResolution(`This employer login has multiple agency records. Select the correct employer record before starting placement.`)
          }
        } else if (emailMatches.length > 1) {
          setRequestEmployerResolution('Several employer accounts match this email. Select the correct account from the Employer list.')
        } else {
          setRequestEmployerResolution('No account matches this email. Choose the correct employer from the list.')
        }
        const candidate: MatchCandidate = {
          maidId: maid.id, maidReferenceCode: maid.referenceCode, maidName: maid.fullName,
          score: 0, reasons: ["Client's preferred helper"], manual: true, photoDataUrl: maid.photoDataUrl,
        }
        setMatches([candidate])
        setPlacementCandidate(candidate)
        setNotice(`Preferred helper ${maid.referenceCode}${sourceRequestId ? ` from request ${sourceRequestId.slice(0, 8)}` : ''} loaded. Confirm the employer account and helper choice before starting placement steps.`)
      })
      .catch((error) => { if (!cancelled) setNotice(error instanceof Error ? error.message : 'Unable to load the preferred helper') })
    return () => { cancelled = true }
  }, [chooseEmployerAccount, preferredCandidateReference, sourceRequestId])

  const removePlacement = async (placement: Placement) => {
    const reference = placement.maid_reference_code || placement.id
    if (!window.confirm(`Delete placement ${reference} and its checklist/task records? This cannot be undone.`)) return
    setRemovingPlacementId(placement.id)
    try {
      await api(`/api/operations-board/placements/${placement.id}`, { method: 'DELETE' })
      setPlacements((current) => current.filter((item) => item.id !== placement.id))
      setNotice(`Deleted placement ${reference}.`)
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Unable to delete placement')
    } finally { setRemovingPlacementId(null) }
  }

  const loadRequirements = async () => {
    const numericEmployerId = getPositiveEmployerId(employerId)
    if (!numericEmployerId) return setNotice('Enter a positive numeric Employer ID, for example 1042.')
    try {
      const data = await api<{ requirements: Requirements | null }>(`/api/employers/${numericEmployerId}/requirements`)
      setRequirements(data.requirements ?? { preferred_nationalities: [], preferred_languages: [] })
      setNotice(data.requirements ? 'Employer requirements loaded.' : 'No saved requirements yet.')
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Unable to load requirements') }
  }

  const saveRequirements = async (event: FormEvent) => {
    event.preventDefault()
    const numericEmployerId = getPositiveEmployerId(employerId)
    if (!numericEmployerId) return setNotice('Enter a positive numeric Employer ID, for example 1042.')
    try {
      await api(`/api/employers/${numericEmployerId}/requirements`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
        serviceType: requirements.service_type, location: requirements.location, maxMonthlySalary: requirements.max_monthly_salary,
        availability: requirements.availability, preferredNationalities: requirements.preferred_nationalities,
        preferredLanguages: requirements.preferred_languages, minimumExperienceYears: requirements.minimum_experience_years, notes: requirements.notes,
        householdSize: requirements.household_size, childrenCount: requirements.children_count, elderlyCount: requirements.elderly_count,
        cookingRequirements: requirements.cooking_requirements, preferredStartDate: requirements.preferred_start_date,
      }) })
      setNotice('Employer requirements saved. Future matches will use them.')
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Unable to save requirements') }
  }

  const findMatches = async () => {
    const numericEmployerId = getPositiveEmployerId(employerId)
    if (!numericEmployerId) return setNotice('Enter a positive numeric Employer ID, then save the requirements first.')
    setIsMatching(true)
    setMatches(null)
    try {
      const result = await api<MatchResponse>('/api/operations-board/match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ employerId: numericEmployerId }),
      })
      const shortlist = result.data?.matches ?? []
      const matchesWithPhotos = await Promise.all(shortlist.map(async (match) => {
        try {
          const details = await api<{ maid?: { photoDataUrl?: string; photoDataUrls?: string[] } }>(`/api/maids/${encodeURIComponent(match.maidReferenceCode)}`)
          return { ...match, photoDataUrl: details.maid?.photoDataUrls?.[0] || details.maid?.photoDataUrl || '' }
        } catch {
          return match
        }
      }))
      setMatches(matchesWithPhotos)
      setNotice(shortlist.length ? `Found ${shortlist.length} matching profile${shortlist.length === 1 ? '' : 's'}. Review before contacting an employer.` : 'No matching profiles found. Adjust the saved requirements or review available maid profiles.')
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Unable to find matching profiles')
    } finally {
      setIsMatching(false)
    }
  }

  const openManualMaidPicker = async () => {
    setManualPickerOpen((open) => !open)
    if (manualMaids.length || manualMaidLoading) return
    setManualMaidLoading(true)
    setManualMaidError('')
    try {
      const result = await api<{ maids?: ManualMaidOption[] }>('/api/maids?visibility=public&page=1&pageSize=500')
      const options = (result.maids ?? []).filter((maid) => maid.id && maid.referenceCode && maid.fullName)
      setManualMaids(options)
      if (!options.length) setManualMaidError('No public maid profiles are available to select.')
    } catch (error) {
      setManualMaidError(error instanceof Error ? error.message : 'Unable to load maid profiles')
    } finally { setManualMaidLoading(false) }
  }

  const addManualMatch = (maid: ManualMaidOption) => {
    setMatches((current) => {
      const next = current ?? []
      return next.some((match) => match.maidId === maid.id)
        ? next.filter((match) => match.maidId !== maid.id)
        : [...next, { maidId: maid.id, maidReferenceCode: maid.referenceCode, maidName: maid.fullName, score: 0, reasons: ['Manually selected'], manual: true, photoDataUrl: maid.photoDataUrl }]
    })
  }

  const filteredManualMaids = manualMaids.filter((maid) =>
    `${maid.fullName} ${maid.referenceCode} ${maid.nationality ?? ''}`.toLowerCase().includes(manualMaidSearch.trim().toLowerCase()),
  )

  const startPlacement = async (candidate: MatchCandidate) => {
    const numericEmployerId = getPositiveEmployerId(employerId)
    if (!numericEmployerId) {
      setNotice('Select an employer account with one linked agency employer record before starting placement steps.')
      return
    }

    setStartingPlacementId(candidate.maidId)
    try {
      const result = await api<{ checklist?: { ready: boolean; taskCount: number } }>('/api/operations-board/placements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ maidId: candidate.maidId, employerId: numericEmployerId, ...(sourceRequestId && candidate.maidReferenceCode === preferredCandidateReference ? { sourceRequestId } : {}) }),
      })
      await loadPlacements()
      setPlacementCandidate(null)
      setNotice(result.checklist?.ready
        ? `Placement started for ${candidate.maidName}. ${result.checklist.taskCount} deployment tasks are ready for staff updates.`
        : `Placement started for ${candidate.maidName}, but the deployment checklist was not initialized. Apply the deployment task database migration, then initialize the checklist from the Operations Board.`)
      setActiveTab('contractor')
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Unable to start placement')
    } finally {
      setStartingPlacementId(null)
    }
  }

  const indexKnowledge = async (event: FormEvent) => {
    event.preventDefault()
    if (knowledgeSaving) return
    setKnowledgeSaving(true)
    try {
      const { audiences, ...document } = knowledge
      const result = await api<{ duplicate?: boolean; legacyFallback?: boolean; notice?: string }>('/api/knowledge/documents', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...document, metadata: { audiences } }) })
      setKnowledge({ sourceKey: '', title: '', category: 'SOP', content: '', audiences: [] }); setNotice(result.duplicate ? 'Identical content is already indexed for your agency; no duplicate was added.' : result.legacyFallback ? (result.notice ?? 'Knowledge was saved with the existing index.') : 'Knowledge document indexed for AI search.'); await loadKnowledgeDocuments()
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Unable to index knowledge') }
    finally { setKnowledgeSaving(false) }
  }

  const uploadKnowledgeFile = async () => {
    if (!knowledgeFile) return setNotice('Choose a TXT or Markdown file first.')
    if (knowledgeFile.size > 2 * 1024 * 1024) return setNotice('The selected file is larger than the 2 MB upload limit.')
    setKnowledgeUploading(true)
    try {
      const body = new FormData()
      body.append('file', knowledgeFile)
      body.append('category', knowledge.category)
      body.append('metadata', JSON.stringify({ audiences: knowledge.audiences }))
      if (knowledge.title.trim()) body.append('title', knowledge.title.trim())
      if (knowledge.sourceKey.trim()) body.append('sourceKey', knowledge.sourceKey.trim())
      const result = await api<{ duplicate?: boolean; legacyFallback?: boolean; notice?: string }>('/api/knowledge/documents/upload', { method: 'POST', body })
      setKnowledgeFile(null); if (knowledgeFileInputRef.current) knowledgeFileInputRef.current.value = ''; setKnowledge({ sourceKey: '', title: '', category: 'SOP', content: '', audiences: [] })
      setNotice(result.duplicate ? 'This file’s content is already indexed for your agency; no duplicate was added.' : result.legacyFallback ? (result.notice ?? 'File uploaded and indexed using the existing knowledge index.') : 'Private knowledge source uploaded and indexed.'); await loadKnowledgeDocuments()
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Unable to upload knowledge source') }
    finally { setKnowledgeUploading(false) }
  }

  const reprocessKnowledgeDocument = async (documentId: string) => {
    if (reprocessingKnowledgeId) return
    setReprocessingKnowledgeId(documentId)
    try { const result = await api<{ notice?: string }>(`/api/knowledge/documents/${encodeURIComponent(documentId)}/reprocess`, { method: 'POST', body: JSON.stringify({}) }); setNotice(result.notice ?? 'Knowledge document reprocessed.'); await loadKnowledgeDocuments() }
    catch (error) { setNotice(error instanceof Error ? error.message : 'Unable to reprocess knowledge') }
    finally { setReprocessingKnowledgeId(null) }
  }

  const removeKnowledgeDocument = async (documentId: string, title: string) => {
    if (!window.confirm(`Remove “${title}” from AI knowledge search? It will be deactivated, not permanently deleted.`)) return
    setRemovingKnowledgeId(documentId)
    try { await api(`/api/knowledge/documents/${encodeURIComponent(documentId)}`, { method: 'DELETE' }); setNotice('Knowledge document removed from AI retrieval.'); await loadKnowledgeDocuments() }
    catch (error) { setNotice(error instanceof Error ? error.message : 'Unable to remove knowledge') }
    finally { setRemovingKnowledgeId(null) }
  }

  const searchKnowledge = async () => {
    if (!knowledgeQuery.trim()) { setKnowledgeSearchCompleted(false); setSnippets([]); return setNotice('Enter a search phrase first.') }
    setKnowledgeSearching(true)
    setKnowledgeSearchCompleted(false)
    try { setSnippets((await api<{ snippets: KnowledgeSnippet[] }>(`/api/knowledge/search?q=${encodeURIComponent(knowledgeQuery)}`)).snippets ?? []); setKnowledgeSearchCompleted(true) }
    catch (error) { setNotice(error instanceof Error ? error.message : 'Unable to search knowledge') }
    finally { setKnowledgeSearching(false) }
  }

  const syncDrive = async (event: FormEvent) => {
    event.preventDefault()
    if (!driveFile) return setNotice('Choose a document first.')
    setDriveSyncing(true)
    try { const body = new FormData(); body.append('file', driveFile); if (driveFolderKey.trim()) body.append('folderKey', driveFolderKey.trim()); const data = await api<{ jobId: string; result?: { webViewLink?: string } }>('/api/integrations/google-drive/upload-and-sync', { method: 'POST', body }); setNotice(data.result?.webViewLink ? `Uploaded to Google Drive. Open it: ${data.result.webViewLink}` : `Uploaded ${driveFile.name} and started Google Drive sync (${data.jobId}).`); setDriveFile(null) }
    catch (error) { setNotice(error instanceof Error ? error.message : 'Unable to start Drive sync') }
    finally { setDriveSyncing(false) }
  }

  const transcribe = async () => {
    if (!mediaFile) return setNotice('Choose an audio or video file first.')
    setIsTranscribing(true)
    setTranscriptResult(null)
    try {
      const body = new FormData()
      body.append('file', mediaFile)
      body.append('language', mediaLanguage)
      const data = await api<{ transcript?: string; jobId: string }>('/api/integrations/media/upload-and-transcribe', { method: 'POST', body })
      if (data.transcript) {
        setTranscriptResult({ fileName: mediaFile.name, transcript: data.transcript })
        setNotice('Transcription complete. Your transcript is shown below.')
      } else {
        setNotice(`Transcription started for ${mediaFile.name}. (${data.jobId})`)
      }
      setMediaFile(null)
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Unable to transcribe media') }
    finally { setIsTranscribing(false) }
  }

  return (
    <main className={embedded ? "bg-transparent" : "min-h-screen bg-background"}>
      <div className={embedded ? "operations-center operations-center-embedded mx-auto max-w-6xl space-y-6" : "operations-center mx-auto max-w-5xl space-y-6 p-4 py-8 md:p-8"}>
        {embedded && <style>{`
          .operations-center-embedded{--ops-ink:#102a43;--ops-muted:#425c70;--ops-teal:#087f72;--ops-blue:#2563a8;color:var(--ops-ink);font-size:16px;perspective:1400px}
          .operations-center-embedded :is(p,span,label,li,button,a,input,textarea,select,option,strong,h1,h2,h3,h4,small){color:inherit}
          .operations-center-embedded .text-foreground{color:var(--ops-ink)!important}
          .operations-center-embedded .text-black{color:var(--ops-muted)!important}
          .operations-center-embedded .text-primary{color:var(--ops-teal)!important}
          .operations-center-embedded :is(.text-xs,.text-sm){font-size:16px!important;line-height:1.5!important}
          .operations-center-embedded .text-base{font-size:16px!important;line-height:1.5!important}
          .operations-center-embedded .text-lg{font-size:20px!important;line-height:1.35!important}
          .operations-center-embedded .text-xl{font-size:24px!important;line-height:1.3!important}
          .operations-center-embedded .text-2xl{font-size:32px!important;line-height:1.2!important}
          .operations-center-embedded .text-3xl{font-size:36px!important;line-height:1.15!important}
          .operations-center-embedded :is(.text-white,.text-primary-foreground){color:#fff!important}
          .operations-center-embedded [role=tab][aria-selected=true],.operations-center-embedded [role=tab][aria-selected=true] span{color:#fff!important}
          .operations-center-embedded :is(input,textarea,select){font-size:16px!important;border-radius:12px}
          .operations-center-embedded button{min-height:44px;transition:transform .15s,box-shadow .15s,border-color .15s}
          .operations-center-embedded button:hover:not(:disabled){box-shadow:0 4px 14px rgba(15,23,42,.09)}
          .operations-center-embedded .placement-empty-cta{background-color:#0D6E56!important;color:#fff!important;box-shadow:0 2px 6px rgba(13,110,86,.18)!important}
          .operations-center-embedded .placement-empty-cta:hover{background-color:#0b5a46!important;box-shadow:0 5px 14px rgba(13,110,86,.24)!important}
          .operations-center-embedded .placement-empty-cta:focus-visible{outline:3px solid rgba(13,110,86,.35);outline-offset:2px}
          .operations-center-embedded section{border-color:#dbe4f0;box-shadow:0 8px 22px rgba(15,42,67,.07)}
          .operations-center-embedded h1,.operations-center-embedded h2,.operations-center-embedded h3{color:var(--ops-ink)!important}
          .operations-center-embedded .operations-stats-grid{perspective:1200px}
          .operations-center-embedded .operations-stat-card{position:relative;isolation:isolate;min-height:94px;overflow:hidden;border-color:#d7e5ee;background:linear-gradient(145deg,#fff 15%,#f1f8fb 100%);box-shadow:0 7px 0 #dbe7ef,0 12px 24px rgba(15,42,67,.1);transform:translateZ(0);transform-style:preserve-3d;transition:transform .22s ease,box-shadow .22s ease,border-color .22s ease}
          .operations-center-embedded .operations-stat-card:after{position:absolute;z-index:-1;right:-24px;bottom:-42px;width:112px;height:112px;border-radius:50%;background:var(--ops-glow,#c8f2e8);content:"";opacity:.55;filter:blur(1px)}
          .operations-center-embedded .operations-stat-card:hover{border-color:var(--ops-accent,#0b8276);box-shadow:0 3px 0 #dbe7ef,0 19px 28px rgba(15,42,67,.16);transform:translateY(-5px) rotateX(2deg) rotateY(-1deg)}
          .operations-center-embedded .operations-stat-card:nth-child(4n+1){--ops-accent:#07836f;--ops-glow:#b8efe0}
          .operations-center-embedded .operations-stat-card:nth-child(4n+2){--ops-accent:#2875ba;--ops-glow:#c7e6ff}
          .operations-center-embedded .operations-stat-card:nth-child(4n+3){--ops-accent:#a55b16;--ops-glow:#ffe4b8}
          .operations-center-embedded .operations-stat-card:nth-child(4n){--ops-accent:#7653b6;--ops-glow:#e0d3ff}
          .operations-center-embedded .operations-stat-card>span{background:color-mix(in srgb,var(--ops-accent,#087f72) 12%,white)!important;color:var(--ops-accent,#087f72)!important;box-shadow:0 4px 12px color-mix(in srgb,var(--ops-accent,#087f72) 18%,transparent)}
          .operations-center-embedded [role=tablist]{border-color:#d5e2ed;background:linear-gradient(130deg,#eef6f5,#f1f6fc);box-shadow:inset 0 1px 0 #fff,0 8px 20px rgba(15,42,67,.07)}
          .operations-center-embedded [role=tab]{transform-style:preserve-3d;transition:transform .18s ease,box-shadow .18s ease,background .18s ease}
          .operations-center-embedded [role=tab]:hover{transform:translateY(-3px) rotateX(2deg);box-shadow:0 7px 0 rgba(15,42,67,.08),0 12px 20px rgba(15,42,67,.11)}
          .operations-center-embedded [role=tab][aria-selected=true]{background:linear-gradient(135deg,#087f72,#1767a2);box-shadow:0 5px 0 #0b5367,0 10px 22px rgba(8,79,103,.22)}
          @media(prefers-reduced-motion:reduce){.operations-center-embedded *{transition-duration:.01ms!important;animation-duration:.01ms!important}}
          .operations-center :is(input,textarea,select){transition:border-color .18s,box-shadow .18s,background-color .18s}
          .operations-center :is(input,textarea,select):focus{border-color:#14b8a6;box-shadow:0 0 0 4px rgba(20,184,166,.13)}
          .operations-center [role=tablist] button[aria-selected=true]{box-shadow:0 5px 15px rgba(15,23,42,.13)}
          .operations-center [role=tablist] button:focus-visible{outline:3px solid rgba(20,184,166,.45);outline-offset:2px}
          .operations-center article{transition:transform .16s,border-color .16s,box-shadow .16s}
          .operations-center article:hover{border-color:#cbd5e1;box-shadow:0 10px 24px rgba(15,23,42,.08)}
          @media(max-width:640px){.operations-center-embedded .text-2xl{font-size:28px!important}.operations-center-embedded .text-3xl{font-size:32px!important}}
        `}</style>}
        {/* ── Page header ───────────────────────────────────────────── */}
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-foreground">Operations Center</h1>
            <p className="mt-1 text-sm text-black">Everything for running today's placements, in one place.</p>
          </div>
          <button onClick={loadPlacements} className={secondaryButton}>
            Refresh
          </button>
        </header>

        {notice && (
          <p aria-live="polite" className="rounded-2xl border border-primary/20 bg-primary/5 px-5 py-3 text-sm text-foreground">{notice}</p>
        )}





        {/* ── KPI strip — always visible, whatever tab is open ────────── */}
        <div className="operations-stats-grid grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {STATS.map(({ key, label, icon: Icon }) => (
            <div key={key} className="operations-stat-card flex items-center gap-3 rounded-2xl border border-border p-4 text-left sm:p-5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Icon className="h-5 w-5" /></span>
              <div><p className="text-2xl font-bold leading-none text-foreground">{!operationsSummary ? '—' : operationsSummary[key] == null ? 'N/A' : operationsSummary[key]}</p><p className="mt-1 text-xs font-medium text-black">{label}</p></div>
            </div>
          ))}
        </div>
        <p className="-mt-4 text-xs text-black">Counts reflect agency records and open checklist tasks as of {operationsSummary?.generatedAt ? new Date(operationsSummary.generatedAt).toLocaleString() : 'the latest refresh'}. Checklist counts track staff tasks; they do not confirm an external authority’s approval.</p>

        {/* ── Tab navigation ───────────────────────────────────────── */}
        <div role="tablist" aria-label="Operations Center sections" className="grid grid-cols-2 gap-2 rounded-[26px] border border-border bg-muted/60 p-2 sm:grid-cols-3 lg:grid-cols-5">
          {TABS.map(({ key, label, icon: Icon, tone, buttonTone }) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              role="tab"
              aria-selected={activeTab === key}
              className={`flex min-h-[60px] items-center gap-3 rounded-2xl border px-3 py-2.5 text-left text-sm font-semibold transition-all ${activeTab === key ? 'border-slate-900 bg-slate-900 text-white shadow-lg' : `${buttonTone} text-black shadow-sm hover:-translate-y-0.5 hover:shadow-md`}`}
            >
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${activeTab === key ? 'bg-white/15 text-white' : tone}`}><Icon className="h-4 w-4" /></span>
              <span className="leading-tight">{label}<span className={`mt-0.5 hidden text-xs font-normal sm:block ${activeTab === key ? 'text-white/75' : 'text-black'}`}>{key === 'overview' ? 'Live activity' : key === 'matching' ? 'Find candidates' : key === 'contractor' ? 'Track milestones' : key === 'knowledge' ? 'Agency resources' : 'Manage files'}</span></span>
            </button>
          ))}
        </div>

        {/* ── Overview tab ─────────────────────────────────────────── */}
        {activeTab === 'overview' ? (
          <Card icon={ClipboardList} title="Placement monitoring" description="Signal lights show each deployment's progress through key milestones.">
            {placements.length === 0 ? (
              <div className="rounded-2xl bg-muted p-5 text-sm">
                <p className="font-medium text-foreground">No active placements yet.</p>
                <p className="mt-1 text-black">When a placement begins, its progress will appear here automatically.</p>
                <button type="button" onClick={() => setActiveTab('matching')} className="placement-empty-cta group mt-4 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2">Start a new match <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" /></button>
              </div>
            ) : (
              <>
              <div className="mb-4 flex flex-wrap gap-2" aria-label="Placement signal legend">
                {[
                  ['bg-green-500', 'Completed'], ['bg-blue-500', 'In progress'], ['bg-amber-500', 'Not started'], ['bg-red-500', 'Needs attention'],
                ].map(([color, label]) => <span key={label} className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-sm font-semibold text-black"><span className={`h-3 w-3 rounded-full ${color}`} />{label}</span>)}
              </div>
              <div className="space-y-2">
                {placements.map((placement) => (
                  <div key={placement.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-muted px-4 py-3 text-sm">
                    <span className="flex items-center gap-2 font-medium text-foreground"><span aria-label={placementSignal(placement).label} className={`h-3.5 w-3.5 rounded-full ring-4 ring-white ${placementSignal(placement).light}`} />{placement.maid_reference_code || placement.id}</span>
                    <span className={`rounded-full border px-2.5 py-1 text-xs font-bold ${placementSignal(placement).badge}`}>{placementSignal(placement).label}</span>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-black">
                      <span className="flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-1"><span className={`h-2.5 w-2.5 rounded-full ${placement.flight_booked ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,.5)]' : 'bg-slate-300'}`} /><Plane className="h-3.5 w-3.5" />Flight {placement.flight_booked ? 'done' : 'pending'}</span>
                      <span className="flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-1"><span className={`h-2.5 w-2.5 rounded-full ${placement.medical_completed ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,.5)]' : 'bg-slate-300'}`} /><Stethoscope className="h-3.5 w-3.5" />Medical {placement.medical_completed ? 'done' : 'pending'}</span>
                      <span className="flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-1"><span className={`h-2.5 w-2.5 rounded-full ${placement.sip_completed ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,.5)]' : 'bg-slate-300'}`} /><ShieldCheck className="h-3.5 w-3.5" />SIP {placement.sip_completed ? 'done' : 'pending'}</span>
                      <span className="flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-1"><span className={`h-2.5 w-2.5 rounded-full ${placement.handover_completed ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,.5)]' : 'bg-slate-300'}`} /><HeartHandshake className="h-3.5 w-3.5" />Handover {placement.handover_completed ? 'done' : 'pending'}</span>
                    </div>
                    <button type="button" onClick={() => setActiveTab('contractor')} className="inline-flex min-h-9 items-center rounded-lg border border-blue-200 bg-white px-3 text-xs font-semibold text-blue-800 shadow-sm transition-colors hover:border-blue-300 hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2">Update steps</button>
                    <button type="button" onClick={() => void removePlacement(placement)} disabled={removingPlacementId === placement.id} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 text-xs font-semibold text-rose-700 shadow-sm transition-colors hover:border-rose-300 hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-50" aria-label={`Delete placement ${placement.maid_reference_code || placement.id}`}><Trash2 className="h-3.5 w-3.5" />{removingPlacementId === placement.id ? 'Deleting…' : 'Delete placement'}</button>
                  </div>
                ))}
              </div>
              </>
            )}
          </Card>
        ) : null}

        {/* ── Matching tab ─────────────────────────────────────────── */}
        {activeTab === 'matching' ? (
          <Card icon={UsersRound} title="Find a helper for an employer" description="Save the employer's needs, then generate a shortlist for staff review.">
            <div className="space-y-3 rounded-2xl border border-teal-200 bg-teal-50 p-4">
              <div><p className="font-semibold text-teal-950">Link an employer account to this agency</p><p className="mt-1 text-sm text-teal-900">Choose one verified employer login. It will be linked to an existing matching employer record or get a new agency record.</p></div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Popover open={manualLinkPickerOpen} onOpenChange={setManualLinkPickerOpen}>
                  <PopoverTrigger asChild>
                    <Button type="button" variant="outline" role="combobox" aria-expanded={manualLinkPickerOpen} aria-label="Search employer accounts to link" disabled={manualLinkBusy || employerLoginAccounts.length === 0} className={`${fieldClass} flex h-11 min-w-0 flex-1 items-center justify-between font-normal`}>
                      <span className="truncate text-left">{manualLinkAccount ? `${manualLinkAccount.name || 'Name not set'} · ${manualLinkAccount.email}${manualLinkAccount.linkedEmployers.length ? ` · ${manualLinkAccount.linkedEmployers.length} linked record${manualLinkAccount.linkedEmployers.length === 1 ? '' : 's'}` : ' · Not linked'}` : employerLoginAccounts.length ? 'Search or select an employer account' : 'No verified employer accounts available'}</span>
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
                    <Command>
                      <CommandInput placeholder="Search name, email, or phone…" aria-label="Search employer accounts" />
                      <CommandList>
                        <CommandEmpty>No employer accounts match that search.</CommandEmpty>
                        <CommandGroup>
                          {employerLoginAccounts.map((account) => <CommandItem key={account.id} value={`${account.name} ${account.company} ${account.email} ${account.phone}`} onSelect={() => { setManualLinkAccountId(account.id); setManualLinkMessage(''); setManualLinkPickerOpen(false) }}>
                            <Check className={`mr-2 h-4 w-4 ${manualLinkAccountId === account.id ? 'opacity-100' : 'opacity-0'}`} />
                            <span className="min-w-0"><span className="block truncate font-medium">{account.name || 'Name not set'}{account.company ? ` · ${account.company}` : ''}</span><span className="block truncate text-xs text-slate-600">{account.email}{account.phone ? ` · ${account.phone}` : ''}{account.linkedEmployers.length ? ` · ${account.linkedEmployers.length} linked record${account.linkedEmployers.length === 1 ? '' : 's'}` : ' · Not linked'}</span></span>
                          </CommandItem>)}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
                <Button type="button" onClick={() => void linkSelectedEmployerAccount()} disabled={!manualLinkAccountId || manualLinkBusy} className="shrink-0 bg-teal-800 text-white hover:bg-teal-900">{manualLinkBusy ? 'Linking account…' : 'Link selected account'}</Button>
              </div>
              {manualLinkMessage && <p role="status" className="text-sm font-medium text-teal-950">{manualLinkMessage}</p>}
            </div>
            <form onSubmit={saveRequirements} className="space-y-4">
              {preferredCandidateReference && <div className="rounded-2xl border border-violet-200 bg-violet-50 p-4 text-sm"><p className="font-semibold text-violet-950">Request handoff · {sourceRequestId.slice(0, 8)}</p><p className="mt-1 text-violet-900">Client: {requestClientLabel || "Loading request details…"}. Preferred helper: {preferredCandidateReference}.</p>{requestEmployerResolution && <p className="mt-2 text-xs font-medium text-violet-900">{requestEmployerResolution}</p>}</div>}
              <div className="grid gap-2 rounded-2xl bg-muted p-4 text-sm sm:grid-cols-3">
                <p className="flex gap-2 text-black"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">1</span><span><b className="block text-black">Choose employer</b>Confirm their name and account details.</span></p>
                <p className="flex gap-2 text-black"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">2</span><span><b className="block text-black">Save needs</b>Add preferences below.</span></p>
                <p className="flex gap-2 text-black"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">3</span><span><b className="block text-black">Review profiles</b>Check availability before sharing.</span></p>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                <div className="flex-1">
                  <Field label="Employer">
                    <Popover open={employerPickerOpen} onOpenChange={setEmployerPickerOpen}>
                      <PopoverTrigger asChild>
                        <Button type="button" variant="outline" role="combobox" aria-expanded={employerPickerOpen} aria-label="Choose employer" disabled={creatingEmployerRecord} className={`${fieldClass} flex h-12 items-center justify-between font-normal`}>
                          <span className="truncate text-left">{selectedLoginAccount ? `${selectedLoginAccount.name || "Name not set"}${selectedLoginAccount.company ? ` · ${selectedLoginAccount.company}` : ""} · ${selectedLoginAccount.email}` : "Select employer"}</span>
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
                        <Command>
                          <CommandInput placeholder="Search name, email, or phone…" aria-label="Search employers" />
                          <CommandList>
                            <CommandEmpty>No employers found.</CommandEmpty>
                            <CommandGroup>
                              {employerLoginAccounts.map((account) => <CommandItem key={account.id} value={`${account.name} ${account.company} ${account.email} ${account.phone}`} onSelect={() => { setEmployerPickerOpen(false); void chooseEmployerAccount(account.id) }}>
                                <Check className={`mr-2 h-4 w-4 ${selectedLoginAccountId === account.id ? "opacity-100" : "opacity-0"}`} />
                                <span className="min-w-0"><span className="block truncate font-medium">{account.name || "Name not set"}{account.company ? ` · ${account.company}` : ""}</span><span className="block truncate text-xs text-slate-600">{account.email}{account.phone ? ` · ${account.phone}` : ""}</span></span>
                              </CommandItem>)}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                    {creatingEmployerRecord && <p className="mt-1 text-xs text-black">Selecting employer…</p>}
                    {selectedLoginAccount && <p className="mt-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-black"><b>{selectedLoginAccount.name || "Name not set"}</b>{selectedLoginAccount.company ? ` · ${selectedLoginAccount.company}` : ""}<br />{selectedLoginAccount.email}{selectedLoginAccount.phone ? ` · ${selectedLoginAccount.phone}` : ""}</p>}
                    {requestEmployerChoices.length > 0 && <p className="mt-2 text-xs text-black">Request matches: {requestEmployerChoices.map((employer) => `${employer.name} (${employer.email})`).join(" · ")}</p>}
                  </Field>
                </div>
                <button type="button" onClick={loadRequirements} className={`${secondaryButton} shrink-0`}>
                  Load saved needs
                </button>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Service type">
                  <input className={fieldClass} placeholder="e.g. Full-time live-in" value={requirements.service_type ?? ''} onChange={(e) => setRequirements({ ...requirements, service_type: e.target.value })} />
                </Field>
                <Field label="Location">
                  <input className={fieldClass} placeholder="e.g. Bukit Timah" value={requirements.location ?? ''} onChange={(e) => setRequirements({ ...requirements, location: e.target.value })} />
                </Field>
                <Field label="Maximum monthly salary">
                  <input className={fieldClass} type="number" placeholder="e.g. 650" value={requirements.max_monthly_salary ?? ''} onChange={(e) => setRequirements({ ...requirements, max_monthly_salary: e.target.value ? Number(e.target.value) : undefined })} />
                </Field>
                <Field label="Minimum experience (years)">
                  <input className={fieldClass} type="number" placeholder="e.g. 2" value={requirements.minimum_experience_years ?? ''} onChange={(e) => setRequirements({ ...requirements, minimum_experience_years: e.target.value ? Number(e.target.value) : undefined })} />
                </Field>
                <Field label="Household size">
                  <input className={fieldClass} type="number" min="1" step="1" placeholder="e.g. 4" value={requirements.household_size ?? ''} onChange={(e) => setRequirements({ ...requirements, household_size: e.target.value ? Number(e.target.value) : null })} />
                </Field>
                <Field label="Children in household">
                  <input className={fieldClass} type="number" min="0" step="1" placeholder="Not specified" value={requirements.children_count ?? ''} onChange={(e) => setRequirements({ ...requirements, children_count: e.target.value ? Number(e.target.value) : null })} />
                </Field>
                <Field label="Elderly household members">
                  <input className={fieldClass} type="number" min="0" step="1" placeholder="Not specified" value={requirements.elderly_count ?? ''} onChange={(e) => setRequirements({ ...requirements, elderly_count: e.target.value ? Number(e.target.value) : null })} />
                </Field>
                <Field label="Preferred start date">
                  <input className={fieldClass} type="date" value={requirements.preferred_start_date ?? ''} onChange={(e) => setRequirements({ ...requirements, preferred_start_date: e.target.value || null })} />
                </Field>
                <Field label="Nationalities">
                  <input className={fieldClass} placeholder="comma separated" value={(requirements.preferred_nationalities ?? []).join(', ')} onChange={(e) => setRequirements({ ...requirements, preferred_nationalities: splitList(e.target.value) })} />
                </Field>
                <Field label="Languages">
                  <input className={fieldClass} placeholder="comma separated" value={(requirements.preferred_languages ?? []).join(', ')} onChange={(e) => setRequirements({ ...requirements, preferred_languages: splitList(e.target.value) })} />
                </Field>
              </div>

              <Field label="Cooking requirements">
                <textarea className={fieldClass} rows={2} maxLength={1000} placeholder="For example: Chinese home cooking, vegetarian meals, baking" value={requirements.cooking_requirements ?? ''} onChange={(e) => setRequirements({ ...requirements, cooking_requirements: e.target.value })} />
              </Field>

              <Field label="Notes">
                <textarea className={fieldClass} rows={3} placeholder="Anything else the matching process should know…" value={requirements.notes ?? ''} onChange={(e) => setRequirements({ ...requirements, notes: e.target.value })} />
              </Field>

              <div className="flex flex-wrap gap-3">
                <button className={primaryButton}>Save employer needs</button>
                <button type="button" onClick={() => void findMatches()} disabled={isMatching} className={secondaryButton}>
                  <Sparkles className="mr-1 inline h-4 w-4" />{isMatching ? 'Finding matches...' : 'Show matching profiles'}
                </button>
                <button type="button" onClick={() => void openManualMaidPicker()} className={secondaryButton}>
                  <Search className="mr-1 inline h-4 w-4" />{manualPickerOpen ? 'Hide manual selection' : 'Choose maids manually'}
                </button>
              </div>

              {manualPickerOpen && (
                <div className="rounded-2xl border border-border bg-muted/40 p-4">
                  <p className="font-semibold text-black">Manually select profiles</p>
                  <p className="mt-1 text-sm text-black">Choose one or more maids to add to the shortlist. Their availability is not changed.</p>
                  <input value={manualMaidSearch} onChange={(event) => setManualMaidSearch(event.target.value)} className={`${fieldClass} mt-3`} placeholder="Search name, nationality, or reference" aria-label="Search maid profiles" />
                  {manualMaidLoading ? <p className="py-5 text-center text-sm text-black">Loading maid profiles…</p> : manualMaidError ? <p className="py-4 text-sm text-black">{manualMaidError}</p> : (
                    <div className="mt-3 max-h-64 space-y-2 overflow-y-auto">
                      {filteredManualMaids.map((maid) => {
                        const selected = Boolean(matches?.some((match) => match.maidId === maid.id && match.manual))
                        return <label key={maid.id} className="flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-card p-3 hover:border-primary/40">
                          <input type="checkbox" checked={selected} onChange={() => addManualMatch(maid)} className="h-4 w-4 accent-primary" />
                          <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-sm font-semibold text-primary">
                            {maid.photoDataUrl ? <img src={maid.photoDataUrl} alt={maid.fullName} className="h-full w-full object-cover" loading="lazy" /> : maid.fullName.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()}
                          </span>
                          <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-black">{maid.fullName}</span><span className="block truncate text-sm text-black">{maid.referenceCode}{maid.nationality ? ` · ${maid.nationality}` : ''} · {maid.status || 'Status unavailable'}</span></span>
                        </label>
                      })}
                      {!filteredManualMaids.length && <p className="py-4 text-center text-sm text-black">No maid profiles match your search.</p>}
                    </div>
                  )}
                </div>
              )}

              <p className="text-xs text-black">Save employer needs first. The shortlist uses the saved preferences for this employer.</p>

              {matches && (
                <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4">
                  <p className="flex items-center gap-2 text-sm font-semibold text-foreground"><CheckCircle2 className="h-4 w-4 text-primary" />Suggested profiles</p>
                  <p className="mt-1 text-xs text-black">These are recommendations only. Confirm availability and review the full profile before sharing it.</p>
                  {matches.length ? (
                    <div className="mt-3 space-y-2">
                      {matches.map((match) => (
                        <article key={match.maidId} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-card p-3 shadow-sm">
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-sm font-semibold text-primary">
                              {match.photoDataUrl ? <img src={match.photoDataUrl} alt={match.maidName} className="h-full w-full object-cover" loading="lazy" /> : match.maidName.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate font-medium text-foreground">{match.maidName}</p>
                              <p className="text-xs text-black">{match.maidReferenceCode}{match.reasons.length ? ` - ${match.reasons.slice(0, 2).join(' - ')}` : ''}</p>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-primary/10 px-3 py-1 text-sm font-semibold text-primary">{match.manual ? 'Manual selection' : `${match.score}% match`}</span>
                            <button type="button" onClick={() => setPlacementCandidate(placementCandidate?.maidId === match.maidId ? null : match)} className={secondaryButton}>
                              Employer chose this helper
                            </button>
                          </div>
                          {placementCandidate?.maidId === match.maidId && (
                            <div className="w-full rounded-xl border border-primary/20 bg-primary/5 p-4">
                              <p className="font-semibold text-black">Has the employer confirmed this helper?</p>
                              <p className="mt-1 text-sm text-black">Only continue after the employer has chosen this profile. This creates the placement record and opens its checklist.</p>
                              <div className="mt-3 flex flex-wrap gap-2">
                                <button type="button" onClick={() => void startPlacement(match)} disabled={startingPlacementId === match.maidId || creatingEmployerRecord || !getPositiveEmployerId(employerId)} className={primaryButton}>
                                  {creatingEmployerRecord ? 'Linking employer account…' : startingPlacementId === match.maidId ? 'Starting placement…' : 'Yes, start placement steps'}
                                </button>
                                <button type="button" onClick={() => setPlacementCandidate(null)} disabled={startingPlacementId === match.maidId} className={secondaryButton}>Not yet</button>
                              </div>
                            </div>
                          )}
                        </article>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-3 rounded-xl bg-card p-3 text-sm text-black">No suitable profiles were found for the saved requirements.</p>
                  )}
                </div>
              )}
            </form>
          </Card>
        ) : null}

        {/* ── Knowledge tab ────────────────────────────────────────── */}
        {activeTab === 'contractor' ? <>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50 p-4 text-black">
            <div><p className="font-semibold">Placement tasks and contractor assignments</p><p className="mt-1 text-sm text-black">Use the checklist to assign deadlines and verify each deployment requirement.</p></div>
            <Link to={adminPath('/operations')} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-black hover:bg-slate-100">Open deployment checklist<ExternalLink className="h-4 w-4" /></Link>
          </div>
          <ContractorTasksPage onPlacementChange={loadPlacements} />
        </> : null}

        {activeTab === 'knowledge' ? (
          <Card icon={BookOpen} title="Knowledge library" description="Approved guidance used by AI Command Center, reception, and WhatsApp replies">
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-black">
              <p className="font-semibold">How this guide works</p>
              <p className="mt-1">Add an approved procedure or FAQ, then select <strong>Index knowledge</strong> to make it searchable. Search below to check what was indexed. Employer and applicant chatbots only receive documents explicitly approved for their audience. Loading an example only fills the form; it does not save or index anything.</p>
            </div>
            <form onSubmit={indexKnowledge} className="space-y-4">
              <button
                type="button"
                onClick={() => setKnowledge({
                  sourceKey: 'arrival-day-checklist',
                  title: 'New helper airport arrival checklist',
                  category: 'SOP',
                  content: 'Before arrival: confirm the flight details, arrival date and time, employer contact, and agreed pickup arrangements.\n\nOn arrival: confirm the helper has been met by the agreed contact. If the flight is delayed or the pickup plan changes, contact the agency supervisor and employer using the approved contact process.\n\nAfter arrival: record the arrival outcome and any follow-up needed in the agency system. Follow current agency procedures for identity checks, transport, and escalation.',
                  audiences: [],
                })}
                className={secondaryButton}
              >
                Load example
              </button>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Source key">
                  <input required maxLength={160} className={fieldClass} placeholder="e.g. sop-arrival" value={knowledge.sourceKey} onChange={(e) => setKnowledge({ ...knowledge, sourceKey: e.target.value })} />
                </Field>
                <Field label="Document title">
                  <input required maxLength={240} className={fieldClass} placeholder="e.g. Airport arrival checklist" value={knowledge.title} onChange={(e) => setKnowledge({ ...knowledge, title: e.target.value })} />
                </Field>
              </div>
              <Field label="Category">
                <select className={fieldClass} value={knowledge.category} onChange={(e) => setKnowledge({ ...knowledge, category: e.target.value })}>
                  <option value="SOP">SOP</option>
                  <option value="FAQ">FAQ</option>
                  <option value="MOM">MOM procedure</option>
                </select>
              </Field>
              <fieldset className="space-y-2">
                <legend className={labelClass}>AI audiences (optional)</legend>
                <p className="text-xs text-black">Only select an audience when this content has been approved for that group. Untagged knowledge stays staff-only.</p>
                <div className="flex flex-wrap gap-4 text-sm text-black">
                  {([
                    ['employer', 'Employer receptionist'],
                    ['applicant', 'FDW application form chatbot'],
                  ] as const).map(([audience, label]) => (
                    <label key={audience} className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={knowledge.audiences.includes(audience)}
                        onChange={(event) => setKnowledge((current) => ({
                          ...current,
                          audiences: event.target.checked
                            ? [...current.audiences, audience]
                            : current.audiences.filter((item) => item !== audience),
                        }))}
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </fieldset>
              <Field label="Content">
                <textarea required maxLength={80000} className={fieldClass} rows={4} placeholder="Paste approved knowledge content…" value={knowledge.content} onChange={(e) => setKnowledge({ ...knowledge, content: e.target.value })} />
              </Field>
              <button type="submit" disabled={knowledgeSaving || knowledgeUploading} className={`${primaryButton} disabled:cursor-not-allowed disabled:opacity-60`}>{knowledgeSaving ? 'Indexing…' : 'Index knowledge'}</button>
              <div className="rounded-2xl border border-border p-4">
                <label className={labelClass} htmlFor="knowledge-file">Or upload a private text source</label>
                <input ref={knowledgeFileInputRef} id="knowledge-file" type="file" accept=".txt,.md,text/plain,text/markdown" disabled={knowledgeUploading || knowledgeSaving} onChange={(event) => setKnowledgeFile(event.target.files?.[0] ?? null)} className="block w-full text-sm text-black disabled:opacity-50" />
                <p className="mt-1 text-xs text-black">UTF-8 TXT or Markdown, up to 2 MB. PDF, DOCX and spreadsheet extraction is not enabled yet.</p>
                {knowledgeFile && <p className="mt-1 text-xs text-slate-600">Selected: {knowledgeFile.name} ({(knowledgeFile.size / 1024).toFixed(0)} KB)</p>}
                <button type="button" disabled={!knowledgeFile || knowledgeUploading || knowledgeSaving} onClick={() => void uploadKnowledgeFile()} className={`${secondaryButton} mt-3 disabled:opacity-50`}>{knowledgeUploading ? 'Uploading and indexing…' : 'Upload and index'}</button>
              </div>

              <div className="rounded-2xl border border-border p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-black">
                    {showInactiveKnowledge ? 'Inactive agency documents' : 'Indexed agency documents'}
                  </span>
                  <div className="flex items-center gap-3">
                    {inactiveKnowledgeCount > 0 && (
                      <button
                        type="button"
                        onClick={() => setShowInactiveKnowledge((current) => !current)}
                        className="text-sm font-medium text-primary underline"
                      >
                        {showInactiveKnowledge ? 'Show active' : 'Show inactive (' + inactiveKnowledgeCount + ')'}
                      </button>
                    )}
                    <button type="button" disabled={knowledgeDocumentsLoading} onClick={() => void loadKnowledgeDocuments()} className="text-sm font-medium text-primary underline disabled:opacity-50">
                      {knowledgeDocumentsLoading ? 'Refreshing...' : 'Refresh'}
                    </button>
                  </div>
                </div>
                {knowledgeDocumentsLoading && knowledgeDocuments.length === 0 ? (
                  <p role="status" className="text-sm text-slate-600">Loading agency documents...</p>
                ) : visibleKnowledgeDocuments.length ? (
                  <div className="space-y-2">
                    {visibleKnowledgeDocuments.map((document) => (
                      <div key={document.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-muted p-3">
                        <div>
                          <b className="text-sm text-foreground">{document.title}</b>
                          <p className="text-xs text-black">
                            {document.category} · {document.current_version ? 'v' + document.current_version : 'legacy record'} · {document.ingestion_status || (document.active ? 'active' : 'inactive')}
                            {document.source_file_name ? ' · ' + document.source_file_name : ''}
                            {document.processing_error ? ' · Error: ' + document.processing_error : ''}
                          </p>
                        </div>
                        {document.active && (
                          <div className="flex gap-2">
                            <button type="button" disabled={Boolean(reprocessingKnowledgeId || removingKnowledgeId)} onClick={() => void reprocessKnowledgeDocument(document.id)} className="rounded-lg border px-3 py-1.5 text-xs font-semibold text-black disabled:opacity-50">
                              {reprocessingKnowledgeId === document.id ? 'Reprocessing...' : 'Reprocess'}
                            </button>
                            <button type="button" disabled={Boolean(reprocessingKnowledgeId || removingKnowledgeId)} onClick={() => void removeKnowledgeDocument(document.id, document.title)} className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 disabled:opacity-50">
                              {removingKnowledgeId === document.id ? 'Removing...' : 'Remove'}
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-black">
                    {showInactiveKnowledge ? 'No inactive agency documents.' : 'No active indexed agency documents.'}
                  </p>
                )}
              </div>

              <div className="rounded-2xl bg-muted p-4">
                <span className="mb-2 block text-sm font-medium text-black">Search what's already indexed</span>
                <div className="flex gap-2">
                  <input className={`${fieldClass} bg-card`} placeholder="Search…" value={knowledgeQuery} onChange={(e) => { setKnowledgeQuery(e.target.value); setKnowledgeSearchCompleted(false); setSnippets([]) }} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); void searchKnowledge() } }} />
                  <button type="button" disabled={knowledgeSearching} onClick={() => void searchKnowledge()} aria-label="Search indexed knowledge" className="shrink-0 rounded-2xl bg-card px-4 text-primary shadow-sm hover:bg-background disabled:opacity-50">
                    {knowledgeSearching ? <span className="text-xs">Searching…</span> : <Search className="h-4 w-4" />}
                  </button>
                </div>
                {knowledgeSearchCompleted && snippets.length === 0 && <p role="status" className="mt-3 text-sm text-slate-600">No matching indexed knowledge found. Check that the document is active and indexed.</p>}
                {snippets.length > 0 && (
                  <div className="mt-3 space-y-2">
                    {snippets.map((snippet, index) => (
                      <article key={`${snippet.id}-${index}`} className="rounded-xl bg-card p-3">
                        <div className="flex items-center justify-between gap-2">
                          <b className="text-sm text-foreground">{snippet.title}</b>
                          <span className="shrink-0 text-xs text-black">{snippet.category}</span>
                        </div>
                        <p className={`mt-1 text-sm text-black ${expandedKnowledgeSnippetId === `${snippet.id}-${index}` ? 'whitespace-pre-wrap' : 'line-clamp-2'}`}>{snippet.content}</p>
                        {snippet.content.length > 180 && (
                          <button
                            type="button"
                            aria-expanded={expandedKnowledgeSnippetId === `${snippet.id}-${index}`}
                            onClick={() => setExpandedKnowledgeSnippetId(expandedKnowledgeSnippetId === `${snippet.id}-${index}` ? null : `${snippet.id}-${index}`)}
                            className="mt-2 text-sm font-semibold text-primary underline-offset-2 hover:underline"
                          >
                            {expandedKnowledgeSnippetId === `${snippet.id}-${index}` ? 'Read less' : 'Read full'}
                          </button>
                        )}
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </form>
          </Card>
        ) : null}

        {/* ── Integrations tab ─────────────────────────────────────── */}
        {activeTab === 'integrations' ? (
          <div className="space-y-6">
            <Card icon={FolderSync} title="Google Drive sync" description="Send a private document to your Drive workflow">
              <form onSubmit={syncDrive} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Choose document">
                    <input className={fieldClass} type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.jpg,.jpeg,.png" onChange={(e) => setDriveFile(e.target.files?.[0] ?? null)} />
                  </Field>
                  <Field label="Drive folder key (optional)">
                    <input className={fieldClass} value={driveFolderKey} onChange={(e) => setDriveFolderKey(e.target.value)} placeholder="Uses your scenario default when blank" />
                  </Field>
                </div>
                {driveFile && <p className="text-sm text-black">Selected: {driveFile.name} ({Math.ceil(driveFile.size / 1024)} KB)</p>}
                <p className="text-xs text-black">Your document stays private. A short-lived link is sent to Make only for the upload.</p>
                <button className={primaryButton} disabled={driveSyncing}>{driveSyncing ? 'Uploading securely…' : 'Upload to Google Drive'}</button>
              </form>
            </Card>

            <Card icon={FileAudio} title="Transcribe a voice note" description="Choose an audio or video file. We upload it privately and return the text here.">
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Choose audio or video">
                    <input className={fieldClass} type="file" accept="audio/*,video/*,.m4a,.mp3,.wav,.aac,.mp4,.mov" onChange={(e) => setMediaFile(e.target.files?.[0] ?? null)} />
                  </Field>
                  <Field label="Spoken language">
                    <select className={fieldClass} value={mediaLanguage} onChange={(e) => setMediaLanguage(e.target.value)}>
                      <option value="en-US">English (US)</option>
                      <option value="en-GB">English (UK)</option>
                      <option value="id-ID">Indonesian</option>
                      <option value="zh-CN">Chinese (Mandarin)</option>
                      <option value="hi-IN">Hindi</option>
                      <option value="ja-JP">Japanese</option>
                      <option value="ko-KR">Korean</option>
                      <option value="es-ES">Spanish</option>
                      <option value="fr-FR">French</option>
                    </select>
                  </Field>
                </div>
                {mediaFile && <p className="text-sm text-black">Selected: {mediaFile.name} ({Math.ceil(mediaFile.size / 1024)} KB)</p>}
                <p className="rounded-xl bg-muted p-3 text-xs text-black">1. Choose a voice note or video. 2. Select its spoken language. 3. Select Transcribe. Files must be 25 MB or smaller.</p>
                <button type="button" onClick={() => void transcribe()} disabled={isTranscribing} className={primaryButton}>{isTranscribing ? 'Transcribing...' : 'Transcribe file'}</button>
                {transcriptResult && (
                  <section aria-live="polite" className="rounded-2xl border border-primary/20 bg-primary/5 p-4">
                    <p className="flex items-center gap-2 text-sm font-semibold text-foreground"><CheckCircle2 className="h-4 w-4 text-primary" />Transcript</p>
                    <p className="mt-1 text-xs text-black">{transcriptResult.fileName}</p>
                    <textarea readOnly value={transcriptResult.transcript} rows={8} className="mt-3 w-full resize-y rounded-xl border border-border bg-card p-3 text-sm leading-6 text-foreground outline-none" aria-label="Transcript output" />
                  </section>
                )}
                <p className="flex items-center gap-1.5 text-xs text-black">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                  Media stays private — only a short-lived link is ever shared.
                </p>
              </div>
            </Card>
          </div>
        ) : null}
      </div>
    </main>
  )
}
