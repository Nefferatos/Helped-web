import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation, type Location } from "react-router-dom";
import { lazy, Suspense, useEffect, useState, type ComponentType, type LazyExoticComponent, type ReactNode } from "react";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import AppLayout from "@/components/AppLayout";
import {
  clearAgencyAdminAuth,
  getAgencyAdminAuthHeaders,
  getAgencyAdminToken,
  getStoredAgencyAdmin,
  saveAgencyAdminAuth,
} from "@/lib/agencyAdminAuth";
import { clearClientAuth } from "@/lib/clientAuth";
import { supabase } from "@/lib/supabaseClient";
import {
  clearSupabaseSessionStorage,
  hasActiveClientSession,
  isClientLogoutPending,
  syncClientProfileFromSession,
} from "@/lib/supabaseAuth";
import { adminPath } from "@/lib/routes";
import ProtectedClientRoute from "@/components/ProtectedClientRoute";
import SeoMetadata from "@/components/SeoMetadata";
import ClientLandingPage from "@/ClientPage/ClientLandingPage";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

const RouteLoader = () => (
  <div className="flex min-h-[40vh] items-center justify-center p-6">
    <div className="rounded-xl border bg-card px-5 py-4 text-sm text-muted-foreground shadow-sm">
      Loading...
    </div>
  </div>
);

const lazyRoute = <T extends ComponentType<object>>(
  factory: () => Promise<{ default: T }>,
): LazyExoticComponent<T> => lazy(factory);

const AgenciesPage = lazyRoute(() => import("@/pages/AgenciesPage"));
const AgencyDetailsPage = lazyRoute(() => import("@/pages/AgencyDetailsPage"));
const HiringProcessPage = lazyRoute(() => import("@/pages/HiringProcessPage"));
const HomePage = lazyRoute(() => import("@/pages/HomePage"));
const AgencyProfile = lazyRoute(() => import("@/pages/AgencyProfile"));
const AgencyProfileEdit = lazyRoute(() => import("@/pages/AgencyProfileEdit"));
const SettingsPage = lazyRoute(() => import("@/pages/SettingsPage"));
const AddMaid = lazyRoute(() => import("@/pages/AddMaid"));
const EditMaids = lazyRoute(() => import("@/pages/EditMaids"));
const MaidProfile = lazyRoute(() => import("@/pages/MaidProfile"));
const MaidProfileFullView = lazyRoute(() => import("@/pages/MaidProfileFullView"));
const EditMaid = lazyRoute(() => import("@/pages/EditMaidProfile"));
const PublicMaidProfile = lazyRoute(() => import("@/pages/PublicMaidProfile"));
const PublicEmployerDocuments = lazyRoute(() => import("@/pages/PublicEmployerDocuments"));
const EmployerDocumentOwnerApproval = lazyRoute(() => import("@/pages/EmployerDocumentOwnerApproval"));
const PublicSigningPage = lazyRoute(() => import("@/pages/PublicSigningPage"));
const ChangePassword = lazyRoute(() => import("@/pages/ChangePassword"));
const AdminEnquiry = lazyRoute(() => import("@/pages/AdminEnquiry"));
const EmploymentContracts = lazyRoute(() => import("@/pages/EmploymentContracts"));
const PricePlansPage = lazyRoute(() => import("@/pages/PricePlansPage"));
const WorkPermitApplicationsPage = lazyRoute(() => import("@/pages/WorkPermitApplicationsPage"));
const AgencyFinancePage = lazyRoute(() => import("@/pages/AgencyFinancePage"));
const AgencyInvoiceSettingsPage = lazyRoute(() => import("@/pages/AgencyInvoiceSettingsPage"));
const AddEmployment = lazyRoute(() => import("@/pages/AddEmployment"));
const EmploymentContractView = lazyRoute(() => import("@/pages/EmploymentContractView"));
const ContractESignSetupPage = lazyRoute(() => import("@/pages/ContractESignSetupPage"));
const HandoverDownload = lazyRoute(() => import("@/pages/HandoverDownload"));
const EditEmployer = lazyRoute(() => import("@/pages/EditEmployer"));
const AdminSupportChat = lazyRoute(() => import("@/pages/AdminSupportChat"));
const RequestsPage = lazyRoute(() => import("@/pages/RequestsPage"));
const RequestDetailsPage = lazyRoute(() => import("@/pages/RequestDetailsPage"));
const AtsRecruitmentPage = lazyRoute(() => import("@/pages/AtsRecruitmentPage"));
const OperationsBoardPage = lazyRoute(() => import("@/pages/OperationsBoardPage"));
const MaidInterviewsPage = lazyRoute(() => import("@/pages/MaidInterviewsPage"));
const CalendarPage = lazyRoute(() => import("@/pages/CalendarPage"));
const AgencyOperationsCenterPage = lazyRoute(() => import("@/pages/AgencyOperationsCenterPage"));
const ContractorTasksPage = lazyRoute(() => import("@/pages/ContractorTasksPage"));
const AgencyReportsPage = lazyRoute(() => import("@/pages/AgencyReportsPage"));
const TelegramBroadcastPage = lazyRoute(() => import("@/pages/TelegramBroadcastPage"));
const WhatsAppBroadcastPage = lazyRoute(() => import("@/pages/WhatsAppBroadcastPage"));
const ReferralLeadsPage = lazyRoute(() => import("@/pages/ReferralLeadsPage"));
const ReferralChatsPage = lazyRoute(() => import("@/pages/ReferralChatsPage"));
const PublicReferralChatPage = lazyRoute(() => import("@/pages/PublicReferralChatPage"));
const PublicReferralWhatsAppOptInPage = lazyRoute(() => import("@/pages/PublicReferralWhatsAppOptInPage"));
const PublicMaidApplicationPage = lazyRoute(() => import("@/pages/PublicMaidApplicationPage"));
const PublicMaidApplicationStatusPage = lazyRoute(() => import("@/pages/PublicMaidApplicationStatusPage"));
const ContractorAcknowledgementPage = lazyRoute(() => import("@/pages/ContractorAcknowledgementPage"));
const FdwApplicationChatPage = lazyRoute(() => import("@/pages/FdwApplicationChatPage"));
const NotFound = lazyRoute(() => import("@/pages/NotFound"));
const AuthCallback = lazyRoute(() => import("@/pages/AuthCallback"));
const TikTokCallback = lazyRoute(() => import("@/pages/TikTokCallback"));
const PrivacyPolicy = lazyRoute(() => import("@/pages/PrivacyPolicy"));
const TermsOfService = lazyRoute(() => import("@/pages/TermsOfService"));
const DataDeletion = lazyRoute(() => import("@/pages/DataDeletion"));
const AiAutomationPage = lazyRoute(() => import("@/pages/AiAutomationPage"));
const AiAgentsPage = lazyRoute(() => import("@/pages/AiAgentsPage"));
const AiCommandCenterPage = lazyRoute(() => import("@/pages/AiCommandCenterPage"));
const GlobalAiCommandCenter = lazy(() => import("@/pages/AiAgentsPage").then((module) => ({ default: module.GlobalAiCommandCenter })));
const AiDirectMarketingPage = lazyRoute(() => import("@/pages/AiDirectMarketingPage"));
const A1ReferralAgentPage = lazyRoute(() => import("@/pages/A1ReferralAgentPage"));
const ClientEmployerLogin = lazyRoute(() => import("@/ClientPage/ClientEmployerLogin"));
const ClientSupportChat = lazyRoute(() => import("@/ClientPage/ClientSupportChat"));
const ClientAccountDashboard = lazyRoute(() => import("@/ClientPage/ClientAccountDashboard"));
const ClientShortlistPage = lazyRoute(() => import("@/ClientPage/ClientShortlistPage"));
const ClientHistoryPage = lazyRoute(() => import("@/ClientPage/ClientHistoryPage"));
const ClientMaidsPage = lazyRoute(() => import("@/ClientPage/ClientMaidsPage"));
const MaidSearchPage = lazyRoute(() => import("@/ClientPage/MaidSearchPage"));
const ClientProfilePage = lazyRoute(() => import("@/ClientPage/ClientProfilePage"));
const ClientPortalHome = lazyRoute(() => import("@/ClientPage/ClientPortalHome"));
const ClientPlacementDocumentsPage = lazyRoute(() => import("@/ClientPage/ClientPlacementDocumentsPage"));
const ClientChangePasswordPage = lazyRoute(() => import("@/ClientPage/ClientChangePasswordPage"));
const ClientRequestsPage = lazyRoute(() => import("@/ClientPage/ClientRequestsPage"));
const AboutUs = lazyRoute(() => import("./ClientPage/AboutUs"));
const DarjeelingMaidsPage = lazyRoute(() => import("./ClientPage/DarjeelingMaidsPage"));
const Enquiry2 = lazyRoute(() => import("./ClientPage/Enquiry"));
const ServiceDetail = lazyRoute(() => import("./ClientPage/ServiceDetails"));
const FaqPage = lazyRoute(() => import("./ClientPage/FAQPage"));
const MaidHiringGuide = lazyRoute(() => import("@/pages/MaidHiringGuide"));
const AgencyPortal = lazyRoute(() => import("./ClientPage/AgencyPortal"));
const ClientPortalLayout = lazyRoute(() => import("@/ClientPage/ClientPortalLayout"));
const PublicAiReceptionist = lazyRoute(() => import("@/components/ai/PublicAiReceptionist"));
;

export const shouldShowGlobalAiCommandCenter = (pathname: string) => {
  const normalized = pathname.replace(/\/+$/, "");
  return normalized === "/agencyadmin/dashboard";
};

const AdminShell = ({ children }: { children: ReactNode }) => {
  const location = useLocation();
  const shouldShow = shouldShowGlobalAiCommandCenter(location.pathname);
  return (
    <AppLayout>
      <Suspense fallback={<RouteLoader />}>
        {children}
      </Suspense>
      {shouldShow && (
        <Suspense fallback={null}>
          <GlobalAiCommandCenter />
        </Suspense>
      )}
    </AppLayout>
  );
};
const withRouteLoader = (element: ReactNode) => <Suspense fallback={<RouteLoader />}>{element}</Suspense>;

interface AgencyAdminMeResponse {
  error?: string;
    admin?: {
      id: number;
      agencyId: number;
      username: string;
      email?: string;
      role?: "admin" | "agency" | "staff";
      agencyName: string;
      profileImageUrl?: string;
      createdAt: string;
  };
}

const ProtectedAdminRoute = ({ children, resumeHandover }: { children: ReactNode; resumeHandover?: boolean }) => {
  const current = useLocation();
  const token = getAgencyAdminToken();
  const storedAdmin = getStoredAgencyAdmin();
  const storedAdminId = storedAdmin?.id ?? null;
  const [status, setStatus] = useState<"checking" | "allowed" | "denied">(
    token ? (storedAdmin ? "allowed" : "checking") : "denied",
  );

  useEffect(() => {
    if (!token) {
      setStatus("denied");
      return;
    }

    let cancelled = false;

    // storedAdmin is captured from the render-time closure — same value as at
    // mount, without the unstable-reference problem of putting it in deps.
    if (storedAdmin) {
      setStatus("allowed");
    }

    const validateSession = async () => {
      try {
        const response = await fetch("/api/agency-auth/me", {
          headers: { ...getAgencyAdminAuthHeaders() },
        });
        const data = (await response.json().catch(() => ({}))) as AgencyAdminMeResponse;

        if (!response.ok || !data.admin) {
          throw new Error(data.error || "Unauthorized");
        }

        if (!cancelled) {
          saveAgencyAdminAuth(token, data.admin, { refreshLoginSession: false });
          setStatus("allowed");
        }
      } catch {
        clearAgencyAdminAuth();
        if (!cancelled) {
          setStatus("denied");
        }
      }
    };

    void validateSession();

    return () => {
      cancelled = true;
    };
  }, [token, storedAdminId]);

  if (status === "checking") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted p-6">
        <div className="rounded-xl border bg-card px-5 py-4 text-sm text-muted-foreground shadow-sm">
          Checking agency portal access...
        </div>
      </div>
    );
  }

  if (status === "denied") {
    return <Navigate to={adminPath("/login")} state={resumeHandover ? {handover: current.pathname} : undefined} replace />;
  }

  return <>{children}</>;
};

const AdminIndexRedirect = () => {
  const token = getAgencyAdminToken();
  return <Navigate to={token ? adminPath("/dashboard") : adminPath("/login")} replace />;
};

const ClientHomeRedirect = () => {
  const location = useLocation();
  const isPasswordRecoveryRedirect =
    new URLSearchParams(location.hash.slice(1)).get("type") === "recovery";
  // Public content should paint immediately. Session restoration can happen in
  // the background and redirect authenticated clients once it resolves.
  const [status, setStatus] = useState<"portal" | "landing">("landing");

  useEffect(() => {
    let cancelled = false;

    const resolveHome = async () => {
      try {
        const isAuthenticated = await hasActiveClientSession();
        if (!cancelled) setStatus(isAuthenticated ? "portal" : "landing");
      } catch {
        clearSupabaseSessionStorage();
        if (!cancelled) setStatus("landing");
      }
    };

    void resolveHome();

    return () => {
      cancelled = true;
    };
  }, []);

  if (isPasswordRecoveryRedirect) {
    return (
      <Navigate
        to={{ pathname: "/client/change-password", search: location.search, hash: location.hash }}
        replace
      />
    );
  }

  return status === "portal" ? <Navigate to="/client/home" replace /> : <ClientLandingPage />;
};

const FloatingAiReceptionist = () => {
  const location = useLocation();
  const pathname = location.pathname.replace(/\/+$/, "");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), 3_000);
    return () => window.clearTimeout(timer);
  }, []);

  if (
    !ready ||
    pathname === "/client/support-chat" ||
    pathname === "/client/change-password" ||
    pathname === "/employer-login" ||
    pathname.startsWith("/employer-documents/") ||
    pathname.startsWith("/employer-document-approval/") ||
    pathname.startsWith("/esign/") ||
    pathname.endsWith("/whatsapp-broadcast") ||
    pathname.startsWith("/apply-as-maid")
  ) return null;

  return (
    <Suspense fallback={null}>
      <PublicAiReceptionist />
    </Suspense>
  );
};

const BackgroundLocationRoutes = ({ children }: { children: ReactNode }) => {
  const location = useLocation();
  const backgroundLocation = (location.state as { backgroundLocation?: Location } | null)?.backgroundLocation;

  return (
    <>
      <Routes location={backgroundLocation ?? location}>{children}</Routes>
      {backgroundLocation && (
        <Routes>
          <Route
            path="/agencyadmin/invoices"
            element={withRouteLoader(<ProtectedAdminRoute><AgencyFinancePage /></ProtectedAdminRoute>)}
          />
        </Routes>
      )}
    </>
  );
};

const App = () => {
  useEffect(() => {
    if (!supabase) return;
    const path = window.location.pathname;
    if (path.startsWith("/agencyadmin")) {
      return;
    }

    void (async () => {
      if (isClientLogoutPending()) {
        clearSupabaseSessionStorage();

        try {
          const { data } = await supabase.auth.getSession();
          if (data.session) {
            await supabase.auth.signOut({ scope: "local" });
          }
        } catch (error) {
          console.error("Failed to clear Supabase session after logout:", error);
        }
        return;
      }

      const { data: { session } = { session: null } } = await supabase.auth.getSession();
      if (session?.access_token) {
        try {
          // syncClientProfileFromSession is now cached + deduplicated, so this
          // won't race with the navbar's own call on initial load.
          await syncClientProfileFromSession();
        } catch (error) {
          console.error("Failed to sync Supabase session:", error);
        }
      }
    })();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        clearSupabaseSessionStorage();
        return;
      }

      if (session?.user) {
        if (isClientLogoutPending()) {
          void supabase.auth.signOut({ scope: "local" }).finally(() => {
            clearClientAuth();
            clearSupabaseSessionStorage();
          });
          return;
        }

        if (session.access_token) {
          // Deduplication in syncClientProfileFromSession means this is safe
          // to call even if the navbar already triggered a sync.
          void syncClientProfileFromSession().catch((error) => {
            console.error("Failed to sync Supabase session:", error);
          });
        }
        return;
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <SeoMetadata />
          <BackgroundLocationRoutes>
            <Route path="/contractor/acknowledge" element={withRouteLoader(<ContractorAcknowledgementPage />)} />
            <Route path="/referral-chat" element={withRouteLoader(<PublicReferralChatPage />)} />
            <Route path="/referral-whatsapp-opt-in/:token" element={withRouteLoader(<PublicReferralWhatsAppOptInPage />)} />
            <Route path="/employer-login" element={withRouteLoader(<ClientEmployerLogin />)} />
            <Route path="/auth/callback" element={withRouteLoader(<AuthCallback />)} />
            <Route path="/auth/tiktok/callback" element={withRouteLoader(<TikTokCallback />)} />
            <Route path="/agencies" element={withRouteLoader(<AgenciesPage />)} />
            <Route path="/agencies/:id" element={withRouteLoader(<AgencyDetailsPage />)} />
            <Route path="/agencyadmin/employment-contracts/:refCode/handover-2027"
              element={withRouteLoader(<ProtectedAdminRoute resumeHandover><HandoverDownload /></ProtectedAdminRoute>)} />
            <Route path="/agencyadmin/login" element={withRouteLoader(<AgencyPortal embedded />)} />
            <Route path="/agencyadmin/fdw-review" element={<Navigate to="/agencyadmin/work-permit-applications" replace />} />
            <Route path="/dashboard/whatsapp-broadcast" element={withRouteLoader(<ProtectedAdminRoute><AdminShell><WhatsAppBroadcastPage /></AdminShell></ProtectedAdminRoute>)} />
            <Route path="/agencyadmin/maid/:refCode/edit-popup" element={withRouteLoader(<ProtectedAdminRoute><EditMaid popup /></ProtectedAdminRoute>)} />
            <Route path="/agencyadmin" element={<ProtectedAdminRoute><AdminShell><Outlet /></AdminShell></ProtectedAdminRoute>}>
              <Route index element={<AdminIndexRedirect />} />
              <Route path="dashboard" element={<HomePage />} />
              <Route path="agency-profile" element={<AgencyProfile />} />
              <Route path="agency-profile/edit" element={<AgencyProfileEdit />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="technical" element={<Navigate to="/agencyadmin/settings" replace />} />
              <Route path="chatbot-config" element={<Navigate to="/agencyadmin/settings" replace />} />
              <Route path="add-maid" element={<AddMaid />} />
              <Route path="edit-maids" element={<EditMaids />} />
              <Route path="maid/:refCode" element={<MaidProfile />} />
              <Route path="maid/:refCode/full" element={<MaidProfileFullView />} />
              <Route path="maid/:refCode/edit" element={<EditMaid />} />
              <Route path="change-password" element={<ChangePassword />} />
              <Route path="enquiry" element={<AdminEnquiry />} />
              <Route path="requests" element={<RequestsPage />} />
              <Route path="requests/:requestId" element={<RequestDetailsPage />} />
              <Route path="telegram-broadcast" element={<TelegramBroadcastPage />} />
              <Route path="whatsapp-broadcast" element={<WhatsAppBroadcastPage />} />
              <Route path="referral-leads" element={<ReferralLeadsPage />} />
              <Route path="referral-chats" element={<ReferralChatsPage />} />
              <Route path="ai-agents" element={<AiAgentsPage />} />
              <Route path="ai-command-center" element={<AiCommandCenterPage />} />
              <Route path="ai-marketing" element={<AiDirectMarketingPage />} />
              <Route path="a1" element={<A1ReferralAgentPage />} />
              <Route path="recruitment" element={<AtsRecruitmentPage />} />
              <Route path="recruitment/applicant/:applicantId" element={<AtsRecruitmentPage />} />
              <Route path="operations" element={<OperationsBoardPage />} />
              <Route path="maid-interviews" element={<MaidInterviewsPage />} />
              <Route path="calendar" element={<CalendarPage />} />
              <Route path="operations/placements/:placementId" element={<OperationsBoardPage />} />
              <Route path="operations-center" element={<AgencyOperationsCenterPage />} />
              <Route path="contractor-tasks" element={<ContractorTasksPage />} />
              <Route path="reports" element={<AgencyReportsPage />} />
              <Route path="chat-support" element={<AdminSupportChat />} />
              <Route path="employment-contracts" element={<EmploymentContracts />} />
              <Route path="price-plans" element={<PricePlansPage />} />
              <Route path="work-permit-applications" element={<WorkPermitApplicationsPage />} />
              <Route path="finance" element={<AgencyFinancePage />} />
              <Route path="invoices" element={<AgencyFinancePage />} />
              <Route path="finance/settings" element={<AgencyInvoiceSettingsPage />} />
              <Route path="invoices/settings" element={<AgencyInvoiceSettingsPage />} />
              <Route path="employment-contracts/new" element={<AddEmployment />} />
              <Route path="employment-contracts/:refCode/esign" element={<ContractESignSetupPage />} />
              <Route path="employment-contracts/:refCode" element={<EmploymentContractView />} />
              <Route path="employment-contracts/:refCode/edit" element={<EditEmployer />} />
              <Route path="tiktok" element={<AiAutomationPage />} />
            </Route>
            <Route path="/client/change-password" element={withRouteLoader(<ClientChangePasswordPage />)} />

            {/* FIX: ClientPortalLayout is now imported eagerly at the top of this
                file, so this route renders the layout shell immediately without
                a second sequential chunk fetch. */}
            <Route path="/client" element={withRouteLoader(<ProtectedClientRoute><ClientPortalLayout /></ProtectedClientRoute>)}>
              <Route index element={<Navigate to="home" replace />} />
              <Route path="home" element={withRouteLoader(<ClientPortalHome />)} />
              <Route path="about" element={withRouteLoader(<AboutUs embedded />)} />
              <Route path="enquiry" element={withRouteLoader(<Enquiry2 embedded />)} />
              <Route path="maids" element={withRouteLoader(<ClientMaidsPage embedded />)} />
              <Route path="maids/search" element={withRouteLoader(<MaidSearchPage embedded />)} />
              <Route path="faq" element={withRouteLoader(<FaqPage />)} />
              <Route path="requests" element={withRouteLoader(<ClientRequestsPage />)} />
              <Route path="placement-documents" element={withRouteLoader(<ClientPlacementDocumentsPage />)} />
              <Route path="ai-assistant" element={<Navigate to="../home" replace />} />
              <Route path="messages" element={<Navigate to="../support-chat" replace />} />
              <Route path="support-chat" element={withRouteLoader(<ClientSupportChat />)} />
              <Route path="profile" element={withRouteLoader(<ClientProfilePage />)} />
              <Route path="history" element={<Navigate to="/client/profile" replace />} />
              {/* Keep existing dashboard route working */}
              <Route path="dashboard" element={withRouteLoader(<ClientAccountDashboard />)} />
              <Route path="shortlist" element={withRouteLoader(<ClientShortlistPage />)} />
            </Route>

            <Route path="/hire/:refCode" element={withRouteLoader(<HiringProcessPage />)} />
            <Route path="/maids/:refCode" element={withRouteLoader(<PublicMaidProfile />)} />
            <Route path="/employer-documents/:token" element={withRouteLoader(<PublicEmployerDocuments />)} />
            <Route path="/employer-document-approval/:token" element={withRouteLoader(<EmployerDocumentOwnerApproval />)} />
            <Route path="/esign/:token" element={withRouteLoader(<PublicSigningPage />)} />
            <Route path="/agency-portal" element={withRouteLoader(<AgenciesPage />)} />
            <Route path="/agencyportal" element={withRouteLoader(<AgenciesPage />)} />
            <Route path="/agency-admin-portal" element={<Navigate to="/agencyadmin/login" replace />} />
            <Route path="/agencyadminportal" element={<Navigate to="/agencyadmin/login" replace />} />
            <Route path="/user-portal" element={withRouteLoader(<ClientHomeRedirect />)} />
            <Route path="/userportal" element={withRouteLoader(<ClientHomeRedirect />)} />
            <Route path="/search-maids" element={withRouteLoader(<ClientMaidsPage resultsPath="/search-maids/results" />)} />
            <Route path="/search-maids/results" element={withRouteLoader(<MaidSearchPage basePath="/search-maids" />)} />
            <Route path="/apply-as-maid" element={withRouteLoader(<PublicMaidApplicationPage />)} />
            <Route path="/apply-as-maid/chat" element={withRouteLoader(<FdwApplicationChatPage />)} />
            <Route path="/apply-as-maid/status/:applicationId" element={withRouteLoader(<PublicMaidApplicationStatusPage />)} />
            <Route path="/privacy-policy" element={withRouteLoader(<PrivacyPolicy />)} />
            <Route path="/terms-of-service" element={withRouteLoader(<TermsOfService />)} />
            <Route path="/data-deletion" element={withRouteLoader(<DataDeletion />)} />
            <Route path="/" element={withRouteLoader(<ClientHomeRedirect />)} />
            <Route path="*" element={withRouteLoader(<NotFound />)} />
            <Route path="/about" element={withRouteLoader(<AboutUs />)} />
            <Route path="/darjeeling-maids-singapore" element={withRouteLoader(<DarjeelingMaidsPage />)} />
            <Route path="/maid-hiring-guide" element={withRouteLoader(<MaidHiringGuide />)} />
            <Route path="/enquiry2" element={withRouteLoader(<Enquiry2 />)} />
            <Route path="/services/:slug" element={withRouteLoader(<ServiceDetail />)} />
            <Route path="/employer/new" element={<Navigate to="/agencyadmin/employment-contracts/new" replace />} />
            <Route path="/employer/:refCode" element={<Navigate to="/agencyadmin/employment-contracts" replace />} />
            <Route path="/faq" element={withRouteLoader(<FaqPage />)} />
            <Route path="/agency" element={withRouteLoader(<AgencyPortal />)} />
          </BackgroundLocationRoutes>
          <FloatingAiReceptionist />
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
