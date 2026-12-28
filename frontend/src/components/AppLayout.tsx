import { useCallback, useEffect, useRef, useState } from "react";
import { normalizeAgencyDisplayName } from "@/lib/agencyDisplayName";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  LogOut,
  LayoutDashboard,
  Building2,
  UserPlus,
  Pencil,
  MessageSquare,
  Lock,
  FileText,
  PhoneIncoming,
  Bell,
  HelpCircle,
  Menu,
  X,
  ClipboardList,
  ChevronLeft,
  ChevronRight,
  Hand,
  Sparkles,
  Brain,
  Megaphone,
  CheckCircle,
  Users,
  Settings2,
  CalendarDays,
  Send,
  MessageCircle,
  Bot,
  CircleDollarSign,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { adminPath } from "@/lib/routes";
import { toast } from "@/components/ui/sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  clearAgencyAdminAuth,
  getAgencyAdminAuthHeaders,
  getStoredAgencyAdmin,
  markAgencyAdminWelcomeShown,
  shouldShowAgencyAdminWelcome,
  type AgencyAdminUser,
} from "@/lib/agencyAdminAuth";
import {
  fetchAdminUnreadChatCount,
  type SupportNotification,
} from "@/lib/chat";

/* ─── Responsive breakpoint hook ─────────────────────────────────────────── */

function useIsDesktop(breakpoint = 1024) {
  const [isDesktop, setIsDesktop] = useState(
    () => typeof window !== "undefined" && window.innerWidth >= breakpoint
  );
  useEffect(() => {
    const mq = window.matchMedia(`(min-width: ${breakpoint}px)`);
    const handler = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, [breakpoint]);
  return isDesktop;
}

/* ─── Nav items ──────────────────────────────────────────────────────────── */

const navItems = [
  {
    label: "Dashboard",
    path: adminPath("/dashboard"),
    icon: LayoutDashboard,
    iconBg: "linear-gradient(145deg, #6EE7B7, #059669)",
    iconShadow: "0 4px 0 #047857, 0 6px 12px rgba(5,150,105,0.45)",
    iconShadowActive: "0 2px 0 #047857, 0 3px 8px rgba(5,150,105,0.4)",
    iconColor: "#fff",
    badgeKey: null,
  },
  {
    label: "Agency Profile",
    path: adminPath("/agency-profile"),
    icon: Building2,
    iconBg: "linear-gradient(145deg, #93C5FD, #2563EB)",
    iconShadow: "0 4px 0 #1D4ED8, 0 6px 12px rgba(37,99,235,0.35)",
    iconShadowActive: "0 2px 0 #1D4ED8, 0 3px 8px rgba(37,99,235,0.3)",
    iconColor: "#fff",
    badgeKey: null,
  },
  {
    label: "Add Maid",
    path: adminPath("/add-maid"),
    icon: UserPlus,
    iconBg: "linear-gradient(145deg, #FCA5A5, #DC2626)",
    iconShadow: "0 4px 0 #B91C1C, 0 6px 12px rgba(220,38,38,0.45)",
    iconShadowActive: "0 2px 0 #B91C1C, 0 3px 8px rgba(220,38,38,0.4)",
    iconColor: "#fff",
    badgeKey: null,
  },
  {
    label: "AI Command Center",
    path: adminPath("/ai-command-center"),
    icon: Sparkles,
    iconBg: "linear-gradient(145deg, #C4B5FD, #7C3AED)",
    iconShadow: "0 4px 0 #6D28D9, 0 6px 12px rgba(124,58,237,0.35)",
    iconShadowActive: "0 2px 0 #6D28D9, 0 3px 8px rgba(124,58,237,0.3)",
    iconColor: "#fff",
    badgeKey: null,
  },
  {
    label: "Manage Maids",
    path: adminPath("/edit-maids"),
    icon: Pencil,
    iconBg: "linear-gradient(145deg, #FDE68A, #D97706)",
    iconShadow: "0 4px 0 #B45309, 0 6px 12px rgba(217,119,6,0.45)",
    iconShadowActive: "0 2px 0 #B45309, 0 3px 8px rgba(217,119,6,0.4)",
    iconColor: "#fff",
    badgeKey: null,
  },
  {
    label: "Maid Interviews",
    path: adminPath("/maid-interviews"),
    icon: CalendarDays,
    iconBg: "linear-gradient(145deg, #C4B5FD, #7C3AED)",
    iconShadow: "0 4px 0 #6D28D9, 0 6px 12px rgba(124,58,237,0.35)",
    iconShadowActive: "0 2px 0 #6D28D9, 0 3px 8px rgba(124,58,237,0.3)",
    iconColor: "#fff",
    badgeKey: null,
  },
  {
    label: "Calendar",
    path: adminPath("/calendar"),
    icon: CalendarDays,
    iconBg: "linear-gradient(145deg, #BFDBFE, #2563EB)",
    iconShadow: "0 4px 0 #1D4ED8, 0 6px 12px rgba(37,99,235,0.35)",
    iconShadowActive: "0 2px 0 #1D4ED8, 0 3px 8px rgba(37,99,235,0.3)",
    iconColor: "#fff",
    badgeKey: null,
  },
  {
    label: "Applicants List",
    path: adminPath("/recruitment"),
    icon: Brain,
    iconBg: "linear-gradient(145deg, #A7F3D0, #10B981)",
    iconShadow: "0 4px 0 #059669, 0 6px 12px rgba(16,185,129,0.45)",
    iconShadowActive: "0 2px 0 #059669, 0 3px 8px rgba(16,185,129,0.4)",
    iconColor: "#fff",
    badgeKey: "unreadApplicants" as const,
  },
  {
    label: "Messages",
    path: adminPath("/chat-support"),
    icon: MessageSquare,
    iconBg: "linear-gradient(145deg, #C4B5FD, #7C3AED)",
    iconShadow: "0 4px 0 #6D28D9, 0 6px 12px rgba(124,58,237,0.45)",
    iconShadowActive: "0 2px 0 #6D28D9, 0 3px 8px rgba(124,58,237,0.4)",
    iconColor: "#fff",
    badgeKey: "unreadChats" as const,
  },
  {
    label: "Security",
    path: adminPath("/change-password"),
    icon: Lock,
    iconBg: "linear-gradient(145deg, #FDBA74, #EA580C)",
    iconShadow: "0 4px 0 #C2410C, 0 6px 12px rgba(234,88,12,0.45)",
    iconShadowActive: "0 2px 0 #C2410C, 0 3px 8px rgba(234,88,12,0.4)",
    iconColor: "#fff",
    badgeKey: null,
  },
  {
    label: "Employers Contract",
    path: adminPath("/employment-contracts"),
    icon: FileText,
    iconBg: "linear-gradient(145deg, #6EE7F9, #0891B2)",
    iconShadow: "0 4px 0 #0E7490, 0 6px 12px rgba(8,145,178,0.45)",
    iconShadowActive: "0 2px 0 #0E7490, 0 3px 8px rgba(8,145,178,0.4)",
    iconColor: "#fff",
    badgeKey: null,
  },
  {
    label: "Price Plans",
    path: adminPath("/price-plans"),
    icon: CircleDollarSign,
    iconBg: "linear-gradient(145deg, #93C5FD, #2563EB)",
    iconShadow: "0 4px 0 #1D4ED8, 0 6px 12px rgba(37,99,235,0.35)",
    iconShadowActive: "0 2px 0 #1D4ED8, 0 3px 8px rgba(37,99,235,0.3)",
    iconColor: "#fff",
    badgeKey: null,
  },
  {
    label: "Work Permit Applications",
    path: adminPath("/work-permit-applications"),
    icon: ClipboardList,
    iconBg: "linear-gradient(145deg, #A7F3D0, #059669)",
    iconShadow: "0 4px 0 #047857, 0 6px 12px rgba(5,150,105,0.35)",
    iconShadowActive: "0 2px 0 #047857, 0 3px 8px rgba(5,150,105,0.3)",
    iconColor: "#fff",
    badgeKey: null,
  },
  {
    label: "Invoices",
    path: adminPath("/invoices"),
    icon: CircleDollarSign,
    iconBg: "linear-gradient(145deg, #7DD3FC, #0284C7)",
    iconShadow: "0 4px 0 #0369A1, 0 6px 12px rgba(2,132,199,0.35)",
    iconShadowActive: "0 2px 0 #0369A1, 0 3px 8px rgba(2,132,199,0.3)",
    iconColor: "#fff",
    badgeKey: null,
  },
  {
    label: "Enquiries",
    path: adminPath("/enquiry"),
    icon: PhoneIncoming,
    iconBg: "linear-gradient(145deg, #86EFAC, #16A34A)",
    iconShadow: "0 4px 0 #15803D, 0 6px 12px rgba(22,163,74,0.45)",
    iconShadowActive: "0 2px 0 #15803D, 0 3px 8px rgba(22,163,74,0.4)",
    iconColor: "#fff",
    badgeKey: "unreadEnquiries" as const,
  },
  {
    label: "Referral Leads",
    path: adminPath("/referral-leads"),
    icon: Users,
    iconBg: "linear-gradient(145deg, #A7F3D0, #10B981)",
    iconShadow: "0 4px 0 #059669, 0 6px 12px rgba(16,185,129,0.35)",
    iconShadowActive: "0 2px 0 #059669, 0 3px 8px rgba(16,185,129,0.3)",
    iconColor: "#fff",
    badgeKey: null,
  },
  {
    label: "Referral Chats",
    path: adminPath("/referral-chats"),
    icon: MessageCircle,
    iconBg: "linear-gradient(145deg, #67E8F9, #0891B2)",
    iconShadow: "0 4px 0 #0E7490, 0 6px 12px rgba(8,145,178,0.35)",
    iconShadowActive: "0 2px 0 #0E7490, 0 3px 8px rgba(8,145,178,0.3)",
    iconColor: "#fff",
    badgeKey: null,
  },
  {
    label: "Telegram Broadcast",
    path: adminPath("/telegram-broadcast"),
    icon: Send,
    iconBg: "linear-gradient(145deg, #7DD3FC, #0284C7)",
    iconShadow: "0 4px 0 #0369A1, 0 6px 12px rgba(2,132,199,0.35)",
    iconShadowActive: "0 2px 0 #0369A1, 0 3px 8px rgba(2,132,199,0.3)",
    iconColor: "#fff",
    badgeKey: null,
  },
  {
    label: "WhatsApp Broadcast",
    path: adminPath("/whatsapp-broadcast"),
    icon: MessageCircle,
    iconBg: "linear-gradient(145deg, #86EFAC, #16A34A)",
    iconShadow: "0 4px 0 #15803D, 0 6px 12px rgba(22,163,74,0.35)",
    iconShadowActive: "0 2px 0 #15803D, 0 3px 8px rgba(22,163,74,0.3)",
    iconColor: "#fff",
    badgeKey: null,
  },
  {
    label: "AI Agents",
    path: adminPath("/ai-agents"),
    icon: Sparkles,
    iconBg: "linear-gradient(145deg, #67E8F9, #0891B2)",
    iconShadow: "0 4px 0 #0E7490, 0 6px 12px rgba(8,145,178,0.45)",
    iconShadowActive: "0 2px 0 #0E7490, 0 3px 8px rgba(8,145,178,0.4)",
    iconColor: "#fff",
    badgeKey: null,
  },
  {
    label: "AI Marketing",
    path: adminPath("/ai-marketing"),
    icon: Megaphone,
    iconBg: "linear-gradient(145deg, #F9A8D4, #DB2777)",
    iconShadow: "0 4px 0 #BE185D, 0 6px 12px rgba(219,39,119,0.45)",
    iconShadowActive: "0 2px 0 #BE185D, 0 3px 8px rgba(219,39,119,0.4)",
    iconColor: "#fff",
    badgeKey: null,
  },
  {
    label: "A1 Referral Agent",
    path: adminPath("/a1"),
    icon: Bot,
    iconBg: "linear-gradient(145deg, #A7F3D0, #059669)",
    iconShadow: "0 4px 0 #047857, 0 6px 12px rgba(5,150,105,0.35)",
    iconShadowActive: "0 2px 0 #047857, 0 3px 8px rgba(5,150,105,0.3)",
    iconColor: "#fff",
    badgeKey: null,
  },
  {
    label: "Settings",
    path: adminPath("/settings"),
    icon: Settings2,
    iconBg: "linear-gradient(145deg, #CBD5E1, #475569)",
    iconShadow: "0 4px 0 #334155, 0 6px 12px rgba(71,85,105,0.35)",
    iconShadowActive: "0 2px 0 #334155, 0 3px 8px rgba(71,85,105,0.3)",
    iconColor: "#fff",
    badgeKey: null,
  },
];

// Warm route chunks as the pointer reaches a sidebar link. This keeps the
// initial application bundle small while removing the download pause on the
// first visit to commonly used admin pages.
const preloadAdminRoute = (path: string) => {
  const preloaders: Record<string, () => Promise<unknown>> = {
    [adminPath("/dashboard")]: () => import("@/pages/HomePage"),
    [adminPath("/ai-command-center")]: () => import("@/pages/AiCommandCenterPage"),
    [adminPath("/add-maid")]: () => import("@/pages/AddMaid"),
    [adminPath("/edit-maids")]: () => import("@/pages/EditMaids"),
    [adminPath("/agency-profile")]: () => import("@/pages/AgencyProfile"),
    [adminPath("/maid-interviews")]: () => import("@/pages/MaidInterviewsPage"),
    [adminPath("/calendar")]: () => import("@/pages/CalendarPage"),
    [adminPath("/recruitment")]: () => import("@/pages/AtsRecruitmentPage"),
    [adminPath("/chat-support")]: () => import("@/pages/AdminSupportChat"),
    [adminPath("/employment-contracts")]: () => import("@/pages/EmploymentContracts"),
    [adminPath("/work-permit-applications")]: () => import("@/pages/WorkPermitApplicationsPage"),
    [adminPath("/enquiry")]: () => import("@/pages/AdminEnquiry"),
    [adminPath("/requests")]: () => import("@/pages/RequestsPage"),
    [adminPath("/referral-leads")]: () => import("@/pages/ReferralLeadsPage"),
  };
  void preloaders[path]?.().catch(() => {});
};

/* ─── Badge counts type ───────────────────────────────────────────────────── */

type BadgeCounts = {
  unreadChats: number;
  unreadEnquiries: number;
  unreadApplicants: number;
  unreadRequests: number;
};

const EMPTY_BADGE_COUNTS: BadgeCounts = {
  unreadChats: 0,
  unreadEnquiries: 0,
  unreadApplicants: 0,
  unreadRequests: 0,
};

/* ─── Notification cache helpers ─────────────────────────────────────────── */

/**
 * Derive a per-agency localStorage key so that different agency admins on the
 * same browser never bleed notification state into each other.
 * Falls back to the legacy global key when no agencyId is available.
 */
const getNotificationCacheKey = (agencyId?: number | null) =>
  agencyId && agencyId > 0
    ? `helped-admin-notification-cache-a${agencyId}`
    : "helped-admin-notification-cache";

type AdminNotificationCache = {
  badgeCounts: BadgeCounts;
  chatNotifications: SupportNotification[];
  agencyLogoUrl: string;
};

const readAdminNotificationCache = (agencyId?: number | null): AdminNotificationCache | null => {
  if (typeof window === "undefined") return null;

  try {
    // Try agency-scoped key first, fall back to legacy global key.
    const scopedKey = getNotificationCacheKey(agencyId);
    const raw =
      window.localStorage.getItem(scopedKey) ??
      (agencyId ? window.localStorage.getItem(getNotificationCacheKey()) : null);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<AdminNotificationCache>;
    const badgeCounts = parsed.badgeCounts;
    if (!badgeCounts) return null;

    return {
      badgeCounts: {
        unreadChats: Number(badgeCounts.unreadChats) || 0,
        unreadEnquiries: Number(badgeCounts.unreadEnquiries) || 0,
        unreadApplicants: Number(badgeCounts.unreadApplicants) || 0,
        unreadRequests: Number(badgeCounts.unreadRequests) || 0,
      },
      chatNotifications: Array.isArray(parsed.chatNotifications)
        ? parsed.chatNotifications
        : [],
      agencyLogoUrl: typeof parsed.agencyLogoUrl === "string" ? parsed.agencyLogoUrl : "",
    };
  } catch {
    return null;
  }
};

const writeAdminNotificationCache = (
  agencyId: number | undefined | null,
  cache: AdminNotificationCache,
) => {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(getNotificationCacheKey(agencyId), JSON.stringify(cache));
    // Remove the legacy global key so it doesn't leak to other agency sessions.
    if (agencyId) {
      window.localStorage.removeItem(getNotificationCacheKey());
    }
  } catch {
    // Storage can be unavailable in private sessions; notifications still work in memory.
  }
};

const clearNotificationCacheForAgency = (agencyId?: number | null) => {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(getNotificationCacheKey(agencyId));
    window.localStorage.removeItem(getNotificationCacheKey());
  } catch { /* ignore */ }
};

const formatNotificationTime = (iso: string) => {
  if (!iso) return "";
  const date = new Date(iso);
  const diffMs = Date.now() - date.getTime();
  const diffMinutes = Math.floor(diffMs / 60000);
  if (diffMinutes < 1) return "Just now";
  if (diffMinutes < 60) return `${diffMinutes} min ago`;
  if (diffMinutes < 1440) return `${Math.floor(diffMinutes / 60)} hr ago`;
  return date.toLocaleDateString([], { month: "short", day: "numeric" });
};

const getAdminNotificationHref = (notification: SupportNotification) => {
  const params = new URLSearchParams();
  params.set("clientId", String(notification.clientId));
  params.set("type", notification.conversationType === "agency" ? "agency" : "support");
  if (notification.clientName) params.set("clientName", notification.clientName);
  if (notification.conversationType === "agency" && notification.agencyId) {
    params.set("agencyId", String(notification.agencyId));
    if (notification.agencyName) params.set("agencyName", notification.agencyName);
  }
  return `${adminPath("/chat-support")}?${params.toString()}`;
};

const getNotificationTone = (priority?: SupportNotification["priority"]) => {
  switch (priority) {
    case "URGENT":
      return { bg: "#fef2f2", fg: "#b91c1c" };
    case "HIGH":
      return { bg: "#fff7ed", fg: "#c2410c" };
    case "MEDIUM":
      return { bg: "#fffbeb", fg: "#b45309" };
    default:
      return { bg: "#eff6ff", fg: "#1d4ed8" };
  }
};

/* ─── 3D Icon ────────────────────────────────────────────────────────────── */

const Icon3D = ({
  icon: IconComp,
  bg,
  shadow,
  shadowActive,
  color,
  isActive,
}: {
  icon: React.ElementType;
  bg: string;
  shadow: string;
  shadowActive: string;
  color: string;
  isActive: boolean;
}) => (
  <span
    style={{
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      width: 34,
      height: 34,
      borderRadius: 10,
      background: bg,
      boxShadow: isActive ? shadowActive : shadow,
      transform: isActive ? "translateY(2px)" : "translateY(0)",
      transition: "box-shadow 0.15s ease, transform 0.15s ease",
      flexShrink: 0,
    }}
  >
    <IconComp
      style={{
        width: 17,
        height: 17,
        color,
        filter: "drop-shadow(0 1px 1px rgba(0,0,0,0.25))",
      }}
    />
  </span>
);

/* ─── Tooltip ────────────────────────────────────────────────────────────── */

const Tooltip = ({ label }: { label: string }) => (
  <div
    style={{
      position: "absolute",
      left: "calc(100% + 10px)",
      top: "50%",
      transform: "translateY(-50%)",
      background: "#1e293b",
      color: "#fff",
      fontSize: 12,
      fontWeight: 600,
      padding: "4px 10px",
      borderRadius: 6,
      whiteSpace: "nowrap",
      pointerEvents: "none",
      zIndex: 200,
      boxShadow: "0 4px 12px rgba(0,0,0,0.25)",
    }}
  >
    {label}
    <span
      style={{
        position: "absolute",
        left: -5,
        top: "50%",
        transform: "translateY(-50%)",
        width: 0,
        height: 0,
        borderTop: "5px solid transparent",
        borderBottom: "5px solid transparent",
        borderRight: "5px solid #1e293b",
      }}
    />
  </div>
);

/* ─── Badge component ─────────────────────────────────────────────────────── */

const NavBadge = ({
  count,
  collapsed,
}: {
  count: number;
  collapsed: boolean;
}) => {
  if (count <= 0) return null;

  if (collapsed) {
    return (
      <span
        style={{
          position: "absolute",
          top: 6,
          right: 6,
          width: 8,
          height: 8,
          borderRadius: "50%",
          background: "#EF4444",
          border: "2px solid #fff",
        }}
      />
    );
  }

  return (
    <span
      style={{
        display: "inline-flex",
        height: 18,
        minWidth: 18,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 9999,
        background: "#EF4444",
        padding: "0 5px",
        fontSize: 10,
        fontWeight: 700,
        color: "#fff",
        flexShrink: 0,
      }}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
};

/* ─── Display name helpers ───────────────────────────────────────────────── */

const getAgencyDisplayName = (agencyAdmin: AgencyAdminUser | null) => {
  if (!agencyAdmin) return "Agency";
  return normalizeAgencyDisplayName(agencyAdmin.agencyName || agencyAdmin.username) || "Agency";
};

const getAgencyDisplaySubtitle = (agencyAdmin: AgencyAdminUser | null) => {
  if (!agencyAdmin) return "Management Suite";
  if (agencyAdmin.role === "admin") return normalizeAgencyDisplayName(agencyAdmin.agencyName) || "At The Agency";
  if (agencyAdmin.role === "agency") return "Agency Account";
  return "Management Suite";
};

const getAgencyDisplayWelcomeName = (agencyAdmin: AgencyAdminUser | null) => {
  if (!agencyAdmin) return "Agency";
  return normalizeAgencyDisplayName(agencyAdmin.agencyName || agencyAdmin.username) || "Agency";
};

/* ─── Welcome Modal ──────────────────────────────────────────────────────── */

const WelcomeModal = ({
  agencyAdmin,
  agencyLogoUrl,
  onClose,
}: {
  agencyAdmin: AgencyAdminUser | null;
  agencyLogoUrl: string;
  onClose: () => void;
}) => {
  const name = getAgencyDisplayWelcomeName(agencyAdmin);
  const subtitle = getAgencyDisplaySubtitle(agencyAdmin);
  const initials = getAgencyDisplayWelcomeName(agencyAdmin).slice(0, 2).toUpperCase();
  const logoSrc = agencyLogoUrl || agencyAdmin?.profileImageUrl || "";

  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 20);
    return () => clearTimeout(t);
  }, []);

  const handleClose = () => {
    setVisible(false);
    setTimeout(onClose, 260);
  };

  return (
    <div
      onClick={handleClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: visible ? "rgba(0,0,0,0.45)" : "rgba(0,0,0,0)",
        transition: "background 0.26s ease",
        padding: 16,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 420,
          background: "#fff",
          borderRadius: 20,
          overflow: "hidden",
          boxShadow: "0 24px 64px rgba(0,0,0,0.18)",
          transform: visible
            ? "scale(1) translateY(0)"
            : "scale(0.92) translateY(24px)",
          opacity: visible ? 1 : 0,
          transition:
            "transform 0.26s cubic-bezier(0.34,1.56,0.64,1), opacity 0.22s ease",
        }}
      >
        {/* Green header band */}
        <div
          style={{
            background: "linear-gradient(135deg, #0D6E56 0%, #1aa37e 100%)",
            padding: "28px 28px 24px",
            textAlign: "center",
            position: "relative",
          }}
        >
          <Sparkles
            style={{
              width: 20,
              height: 20,
              color: "rgba(255,255,255,0.5)",
              position: "absolute",
              top: 18,
              left: 22,
            }}
          />
          <Sparkles
            style={{
              width: 14,
              height: 14,
              color: "rgba(255,255,255,0.3)",
              position: "absolute",
              bottom: 20,
              left: 38,
            }}
          />
          <Sparkles
            style={{
              width: 16,
              height: 16,
              color: "rgba(255,255,255,0.35)",
              position: "absolute",
              bottom: 24,
              right: 32,
            }}
          />

          <p
            style={{
              margin: "0 0 4px",
              fontSize: 13,
              fontWeight: 600,
              color: "rgba(255,255,255,0.75)",
              letterSpacing: "0.06em",
              textTransform: "uppercase",
            }}
          >
            Agency Portal
          </p>
          <p
            style={{
              margin: "0 0 20px",
              fontSize: 26,
              fontWeight: 800,
              color: "#fff",
              lineHeight: 1.25,
            }}
          >
            Welcome back!{" "}
            <Hand
              style={{
                width: 26,
                height: 26,
                display: "inline",
                verticalAlign: "middle",
              }}
            />
          </p>

          <div style={{ display: "flex", justifyContent: "center" }}>
            <div
              style={{
                width: 72,
                height: 72,
                borderRadius: "50%",
                border: "4px solid rgba(255,255,255,0.9)",
                overflow: "hidden",
                background: "#085041",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              {logoSrc ? (
                <img
                  src={logoSrc}
                  alt={name}
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              ) : (
                <span
                  style={{
                    fontSize: 22,
                    fontWeight: 800,
                    color: "#fff",
                    lineHeight: 1,
                  }}
                >
                  {initials}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Body */}
        <div style={{ padding: "20px 28px 28px", textAlign: "center" }}>
          <p
            style={{
              margin: "0 0 4px",
              fontSize: 20,
              fontWeight: 800,
              color: "#111827",
            }}
          >
            {name}
          </p>
          <p
            style={{
              margin: "0 0 20px",
              fontSize: 13,
              fontWeight: 500,
              color: "#6B7280",
            }}
          >
            {subtitle}
          </p>

          <div
            style={{
              background: "#F0FDF9",
              border: "1px solid #BBFAE3",
              borderRadius: 12,
              padding: "12px 16px",
              marginBottom: 22,
              textAlign: "left",
            }}
          >
            <p
              style={{
                margin: 0,
                fontSize: 13,
                color: "#065F46",
                fontWeight: 500,
                lineHeight: 1.6,
              }}
            >
              You're signed in to your agency dashboard. Manage your maids,
              contracts, and inquiries all in one place.
            </p>
          </div>

          <button
            onClick={handleClose}
            style={{
              width: "100%",
              padding: "12px 0",
              borderRadius: 10,
              border: "none",
              background: "linear-gradient(135deg, #0D6E56 0%, #1aa37e 100%)",
              color: "#fff",
              fontSize: 15,
              fontWeight: 700,
              cursor: "pointer",
              boxShadow: "0 4px 14px rgba(13,110,86,0.35)",
              transition: "opacity 0.15s ease, transform 0.15s ease",
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLButtonElement).style.opacity = "0.9";
              (e.currentTarget as HTMLButtonElement).style.transform =
                "translateY(-1px)";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLButtonElement).style.opacity = "1";
              (e.currentTarget as HTMLButtonElement).style.transform =
                "translateY(0)";
            }}
          >
            Get Started
          </button>
        </div>
      </div>
    </div>
  );
};

/* ─── Sidebar content ────────────────────────────────────────────────────── */

const SidebarContent = ({
  location,
  badgeCounts,
  agencyLogoUrl,
  agencyAdmin,
  collapsed,
  onNavClick,
}: {
  location: ReturnType<typeof useLocation>;
  badgeCounts: BadgeCounts;
  agencyLogoUrl: string;
  agencyAdmin: AgencyAdminUser | null;
  collapsed: boolean;
  onNavClick?: () => void;
}) => {
  const [hoveredPath, setHoveredPath] = useState<string | null>(null);
  const agencyDisplayName = getAgencyDisplayName(agencyAdmin);
  const agencyDisplaySubtitle = getAgencyDisplaySubtitle(agencyAdmin);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        minHeight: 0,
        overflow: "hidden",
      }}
    >
      {/* Brand */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: collapsed ? "center" : "flex-start",
          gap: 8,
          padding: collapsed ? "14px 0" : "14px 16px",
          borderBottom: "1px solid #E5E7EB",
          transition: "padding 0.3s ease",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: 32,
            height: 32,
            borderRadius: 9,
            background: "linear-gradient(145deg, #6EE7B7, #0D6E56)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            boxShadow: "0 2px 6px rgba(13,110,86,0.4)",
          }}
        >
          <Building2 style={{ width: 16, height: 16, color: "#fff" }} />
        </div>

        <div
          style={{
            overflow: "hidden",
            maxWidth: collapsed ? 0 : 200,
            opacity: collapsed ? 0 : 1,
            transition: "max-width 0.3s ease, opacity 0.2s ease",
            whiteSpace: "nowrap",
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: 17,
              fontWeight: 700,
              color: "#111827",
              lineHeight: 1.2,
            }}
          >
            Agency Portal
          </p>
          <span style={{ fontSize: 11, fontWeight: 600, color: "#6B7280" }}>
            Agency Management
          </span>
        </div>
      </div>

      {/* Agency identity strip */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: collapsed ? "center" : "flex-start",
          gap: 10,
          padding: collapsed ? "10px 0" : "10px 12px",
          background: "#0D6E56",
          borderBottom: "1px solid rgba(255,255,255,0.1)",
          transition: "padding 0.3s ease",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: 36,
            height: 36,
            flexShrink: 0,
            borderRadius: 8,
            overflow: "hidden",
            background: "rgba(255,255,255,0.2)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {agencyLogoUrl || agencyAdmin?.profileImageUrl ? (
            <img
              src={agencyLogoUrl || agencyAdmin?.profileImageUrl}
              alt="Agency logo"
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          ) : (
            <Building2 style={{ width: 18, height: 18, color: "#fff" }} />
          )}
        </div>

        <div
          style={{
            overflow: "hidden",
            maxWidth: collapsed ? 0 : 200,
            opacity: collapsed ? 0 : 1,
            transition: "max-width 0.3s ease, opacity 0.2s ease",
            whiteSpace: "nowrap",
          }}
        >
          <p
            style={{ margin: 0, fontSize: 13, fontWeight: 700, color: "#fff" }}
          >
            {agencyDisplayName}
          </p>
          <p
            style={{
              margin: 0,
              fontSize: 11,
              fontWeight: 500,
              color: "rgba(255,255,255,0.75)",
            }}
          >
            {agencyDisplaySubtitle}
          </p>
        </div>
      </div>

      {/* Nav */}
      <nav
        style={{
          flex: "1 1 0%",
          minHeight: 0,
          overflowY: "auto",
          overflowX: "hidden",
          paddingTop: 6,
          paddingBottom: 6,
        }}
      >
        {navItems.filter((item) => item.label !== "AI Agents").map((item) => {
          const isActive =
            location.pathname === item.path ||
            location.pathname.startsWith(`${item.path}/`);
          const isHovered = hoveredPath === item.path;

          // Resolve badge count from badgeKey
          const badgeCount = item.badgeKey ? badgeCounts[item.badgeKey] : 0;

          return (
            <div
              key={item.path}
              style={{ position: "relative" }}
              onMouseEnter={() => {
                setHoveredPath(item.path);
                preloadAdminRoute(item.path);
              }}
              onFocus={() => preloadAdminRoute(item.path)}
              onMouseLeave={() => setHoveredPath(null)}
            >
              <Link
                to={item.path}
                onClick={onNavClick}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: collapsed ? "8px 0" : "8px 12px",
                  justifyContent: collapsed ? "center" : "flex-start",
                  textDecoration: "none",
                  borderRight: isActive
                    ? "3px solid #0D6E56"
                    : "3px solid transparent",
                  background: isActive
                    ? "#E1F5EE"
                    : isHovered
                    ? "#F8FAFC"
                    : "transparent",
                  transition:
                    "background 0.15s ease, padding 0.3s ease, border-color 0.15s ease",
                  position: "relative",
                }}
              >
                <Icon3D
                  icon={item.icon}
                  bg={item.iconBg}
                  shadow={item.iconShadow}
                  shadowActive={item.iconShadowActive}
                  color={item.iconColor}
                  isActive={isActive}
                />

                <span
                  style={{
                    fontSize: 15,
                    fontWeight: isActive ? 700 : 600,
                    color: isActive ? "#0D6E56" : "#000000",
                    flex: 1,
                    minWidth: 0,
                    overflow: "hidden",
                    maxWidth: collapsed ? 0 : "100%",
                    opacity: collapsed ? 0 : 1,
                    transition: "max-width 0.3s ease, opacity 0.2s ease",
                    whiteSpace: "nowrap",
                    textOverflow: "ellipsis",
                  }}
                >
                  {item.label}
                </span>

                {/* Badge — expanded or collapsed dot */}
                <NavBadge count={badgeCount} collapsed={collapsed} />
              </Link>

              {collapsed && isHovered && <Tooltip label={item.label} />}
            </div>
          );
        })}
      </nav>
    </div>
  );
};

/* ─── AppLayout ──────────────────────────────────────────────────────────── */

const AppLayout = ({ children }: { children: React.ReactNode }) => {
  const location = useLocation();
  const isAiCommandCenterPage = location.pathname.endsWith("/ai-command-center");
  const navigate = useNavigate();
  const isDesktop = useIsDesktop(1024);
  const isAddMaidRoute = location.pathname === adminPath("/add-maid");

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [showWelcomeModal, setShowWelcomeModal] = useState(false);

  // ── All badge counts in one state object ──────────────────────────────────
  const agencyId = getStoredAgencyAdmin()?.agencyId ?? null;
  const [badgeCounts, setBadgeCounts] = useState<BadgeCounts>(
    () => readAdminNotificationCache(agencyId)?.badgeCounts ?? EMPTY_BADGE_COUNTS
  );
  const [chatNotifications, setChatNotifications] = useState<SupportNotification[]>(
    () => readAdminNotificationCache(agencyId)?.chatNotifications ?? []
  );
  const [agencyAdmin, setAgencyAdmin] = useState<AgencyAdminUser | null>(
    getStoredAgencyAdmin()
  );
  const [agencyLogoUrl, setAgencyLogoUrl] = useState(
    () => readAdminNotificationCache(agencyId)?.agencyLogoUrl ?? ""
  );

  // ── Refs so polling can read the latest state without stale closures ────
  const badgeCountsRef = useRef(badgeCounts);
  const chatNotificationsRef = useRef(chatNotifications);
  const agencyLogoUrlRef = useRef(agencyLogoUrl);
  const agencyAdminRef = useRef(agencyAdmin);
  useEffect(() => { badgeCountsRef.current = badgeCounts; }, [badgeCounts]);
  useEffect(() => { chatNotificationsRef.current = chatNotifications; }, [chatNotifications]);
  useEffect(() => { agencyLogoUrlRef.current = agencyLogoUrl; }, [agencyLogoUrl]);
  useEffect(() => { agencyAdminRef.current = agencyAdmin; }, [agencyAdmin]);

  // ── Persist notification state to localStorage on every change ───────────
  // This is the primary fix: optimistic clears (opening bell, navigating to
  // a page) must be written to cache so that polling fallback values and
  // page-reload initialisation never restore stale counts.
  useEffect(() => {
    const currentAgencyId = agencyAdminRef.current?.agencyId;
    if (!currentAgencyId) return;
    writeAdminNotificationCache(currentAgencyId, {
      badgeCounts,
      chatNotifications,
      agencyLogoUrl,
    });
  }, [badgeCounts, chatNotifications, agencyLogoUrl]);

  // Show the welcome modal once for each successful login session.
  useEffect(() => {
    if (!shouldShowAgencyAdminWelcome()) return;
    markAgencyAdminWelcomeShown();
    setShowWelcomeModal(true);
  }, []);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  // ── Polling: notifications + logo ────────────────────────────────────────
  useEffect(() => {
    let active = true;
    let loading = false;
    let logoLoaded = Boolean(agencyLogoUrlRef.current);

    const loadAll = async () => {
      if (loading || document.visibilityState === "hidden") return;
      const authHeaders = getAgencyAdminAuthHeaders();
      if (!authHeaders.Authorization) return;
      loading = true;

      try {
        const currentAgencyId = agencyAdminRef.current?.agencyId;
        const cached = readAdminNotificationCache(currentAgencyId);
        let companyLogo = cached?.agencyLogoUrl ?? agencyLogoUrlRef.current;
        // Use current state (not cache) as fallback – this ensures that an
        // already-acknowledged count stays at 0 even if the cache is stale.
        let unreadChats = badgeCountsRef.current.unreadChats;
        let unreadEnquiries = badgeCountsRef.current.unreadEnquiries;
        let unreadApplicants = badgeCountsRef.current.unreadApplicants;
        let unreadRequests = badgeCountsRef.current.unreadRequests;
        let dedicatedNotifications: SupportNotification[] = chatNotificationsRef.current;

        if (!isAddMaidRoute) {
          const [chatResult, enquiriesResult, requestsResult, companyResult, applicantsResult] = await Promise.allSettled([
            fetchAdminUnreadChatCount(),
            fetch("/api/enquiries/unread-count", {
              headers: authHeaders,
              cache: "no-store",
            }),
            fetch("/api/requests/unread-count", {
              headers: authHeaders,
              cache: "no-store",
            }),
            !logoLoaded ? fetch("/api/company", {
              headers: authHeaders,
              cache: "no-store",
            }) : Promise.resolve(null),
            fetch("/api/ats/applications/unread-count", {
              headers: authHeaders,
              cache: "no-store",
            }),
          ]);

          if (chatResult.status === "fulfilled") {
            unreadChats = chatResult.value.unreadCount;
            dedicatedNotifications = chatResult.value.notifications;
          }

          if (enquiriesResult.status === "fulfilled" && enquiriesResult.value.ok) {
            const enquiryData = (await enquiriesResult.value.json().catch(() => ({}))) as { unreadCount?: number };
            if (typeof enquiryData.unreadCount === "number") unreadEnquiries = enquiryData.unreadCount;
          }

          if (requestsResult.status === "fulfilled" && requestsResult.value.ok) {
            const requestData = (await requestsResult.value.json().catch(() => ({}))) as { unreadCount?: number };
            if (typeof requestData.unreadCount === "number") unreadRequests = requestData.unreadCount;
          }

          if (
            companyResult.status === "fulfilled" &&
            companyResult.value?.ok
          ) {
            const compData = (await companyResult.value.json().catch(() => ({}))) as {
              companyProfile?: { logo_data_url?: string };
            };
            companyLogo = compData.companyProfile?.logo_data_url || "";
            logoLoaded = true;
          }

          if (applicantsResult.status === "fulfilled" && applicantsResult.value.ok) {
            const applicantsData = (await applicantsResult.value.json().catch(() => ({}))) as {
              unreadCount?: number;
            };
            unreadApplicants = Number(applicantsData.unreadCount) || 0;
          }
        }

        if (!active) return;

        // Build the next counts.  When the API returns a value we always use
        // it (the backend is the source of truth).  When an API call failed we
        // keep the *current* React state – which was already acknowledged –
        // rather than falling back to the (potentially stale) cache.
        const nextBadgeCounts = {
          unreadChats,
          // The bell counts work that still needs a human, so it reads the
          // unread value. `enquiries` is the legacy name for that same number;
          // `totalEnquiries` is the dashboard tile and must never feed a badge.
          unreadEnquiries,
          unreadApplicants,
          unreadRequests,
        };

        setBadgeCounts(nextBadgeCounts);
        setChatNotifications(dedicatedNotifications);
        setAgencyLogoUrl(companyLogo);
      } catch (err) {
        console.warn("[AppLayout] Failed to refresh admin notifications", err);
      } finally {
        loading = false;
      }
    };

    void loadAll();
    const iv = window.setInterval(() => void loadAll(), 30_000);
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") void loadAll();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      active = false;
      window.clearInterval(iv);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [isAddMaidRoute]);

  useEffect(() => {
    setAgencyAdmin(getStoredAgencyAdmin());
  }, [location.pathname]);

  // Viewing Requests acknowledges the items without changing their workflow status.
  useEffect(() => {
    if (!location.pathname.endsWith("/requests")) return;
    const authHeaders = getAgencyAdminAuthHeaders();
    if (!authHeaders.Authorization) return;

    void (async () => {
      try {
        const response = await fetch("/api/requests/mark-viewed", {
          method: "POST",
          headers: authHeaders,
        });
        if (!response.ok) throw new Error(`Request acknowledgement failed (${response.status})`);
        setBadgeCounts((current) => ({ ...current, unreadRequests: 0 }));
      } catch (error) {
        console.warn("[AppLayout] Failed to mark requests viewed", error);
      }
    })();
  }, [location.pathname]);

  // Opening either inbox acknowledges its related notifications permanently.
  useEffect(() => {
    if (!location.pathname.endsWith("/enquiry")) return;
    const authHeaders = getAgencyAdminAuthHeaders();
    if (!authHeaders.Authorization) return;

    void (async () => {
      try {
        const response = await fetch("/api/enquiries/mark-viewed", {
          method: "POST",
          headers: authHeaders,
        });
        if (!response.ok) throw new Error(`Enquiry acknowledgement failed (${response.status})`);
        setBadgeCounts((current) => ({ ...current, unreadEnquiries: 0 }));
      } catch (error) {
        console.warn("[AppLayout] Failed to mark enquiries viewed", error);
      }
    })();
  }, [location.pathname]);

  useEffect(() => {
    if (!location.pathname.endsWith("/recruitment")) return;
    const authHeaders = getAgencyAdminAuthHeaders();
    if (!authHeaders.Authorization) return;

    void (async () => {
      try {
        const response = await fetch("/api/ats/applications/mark-viewed", {
          method: "POST",
          headers: authHeaders,
        });
        if (!response.ok) throw new Error(`Applicant acknowledgement failed (${response.status})`);
        setBadgeCounts((current) => ({ ...current, unreadApplicants: 0 }));
      } catch (error) {
        console.warn("[AppLayout] Failed to mark applicants viewed", error);
      }
    })();
  }, [location.pathname]);

  const handleLogout = async () => {
    try {
      await fetch("/api/agency-auth/logout", {
        method: "POST",
        headers: { ...getAgencyAdminAuthHeaders() },
      });
    } catch {
      // ignore error
    } finally {
      clearNotificationCacheForAgency(agencyAdminRef.current?.agencyId);
      clearAgencyAdminAuth();
      toast.success("Agency admin logged out");
      window.location.href = "/agency";
    }
  };

  const initials = getAgencyDisplayName(agencyAdmin).slice(0, 2).toUpperCase();
  const agencyDisplayName = getAgencyDisplayName(agencyAdmin);
  const agencyWelcomeName = getAgencyDisplayWelcomeName(agencyAdmin);
  const desktopWidth = collapsed ? 64 : 280;

  // Total unread count for the header bell icon
  const totalUnread =
    badgeCounts.unreadChats +
    badgeCounts.unreadEnquiries +
    badgeCounts.unreadApplicants +
    badgeCounts.unreadRequests;
  const visibleUnread = totalUnread;
  const visibleChatNotifications = chatNotifications.slice(0, 6);

  const sharedSidebarProps = {
    location,
    badgeCounts,
    agencyLogoUrl,
    agencyAdmin,
  };

  return (
    <div
      style={{
        display: "flex",
        height: "100vh",
        overflow: "hidden",
        background: "#F8FAFC",
      }}
    >
      {/* Welcome Modal */}
      {showWelcomeModal && (
        <WelcomeModal
          agencyAdmin={agencyAdmin}
          agencyLogoUrl={agencyLogoUrl}
          onClose={() => setShowWelcomeModal(false)}
        />
      )}

      {/* ══ MOBILE: backdrop + drawer ══════════════════════════════════════ */}
      {!isDesktop && mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 30,
            background: "rgba(0,0,0,0.4)",
          }}
          aria-hidden="true"
        />
      )}

      {!isDesktop && (
        <aside
          aria-label="Navigation drawer"
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            bottom: 0,
            width: 280,
            zIndex: 40,
            background: "#fff",
            borderRight: "1px solid #E5E7EB",
            boxShadow: "4px 0 24px rgba(0,0,0,0.12)",
            transform: mobileOpen ? "translateX(0)" : "translateX(-100%)",
            transition: "transform 0.3s ease",
          }}
        >
          <button
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
            style={{
              position: "absolute",
              top: 8,
              right: 8,
              zIndex: 10,
              width: 28,
              height: 28,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 6,
              border: "none",
              background: "transparent",
              cursor: "pointer",
              color: "#6B7280",
            }}
          >
            <X style={{ width: 16, height: 16 }} />
          </button>
          <SidebarContent
            {...sharedSidebarProps}
            collapsed={false}
            onNavClick={() => setMobileOpen(false)}
          />
        </aside>
      )}

      {/* ══ DESKTOP: persistent collapsible sidebar ════════════════════════ */}
      {isDesktop && (
        <aside
          style={{
            width: desktopWidth,
            flexShrink: 0,
            display: "flex",
            flexDirection: "column",
            minHeight: 0,
            borderRight: "1px solid #E5E7EB",
            background: "#fff",
            transition: "width 0.3s cubic-bezier(0.4,0,0.2,1)",
            position: "relative",
            overflow: "visible",
          }}
        >
          <SidebarContent {...sharedSidebarProps} collapsed={collapsed} />

          <button
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            style={{
              position: "absolute",
              right: -14,
              top: 72,
              zIndex: 50,
              width: 28,
              height: 28,
              borderRadius: "50%",
              border: "2px solid #E5E7EB",
              background: "#fff",
              boxShadow: "0 2px 8px rgba(0,0,0,0.12)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              color: "#0D6E56",
              transition: "background 0.15s ease, border-color 0.15s ease",
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLButtonElement).style.background =
                "#E1F5EE";
              (e.currentTarget as HTMLButtonElement).style.borderColor =
                "#0D6E56";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLButtonElement).style.background = "#fff";
              (e.currentTarget as HTMLButtonElement).style.borderColor =
                "#E5E7EB";
            }}
          >
            {collapsed ? (
              <ChevronRight style={{ width: 14, height: 14 }} />
            ) : (
              <ChevronLeft style={{ width: 14, height: 14 }} />
            )}
          </button>
        </aside>
      )}

      {/* ══ MAIN AREA ══════════════════════════════════════════════════════ */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          flex: 1,
          minWidth: 0,
          overflow: "hidden",
        }}
      >
        {/* ── Top header ─────────────────────────────────────────────────── */}
        <header
          style={{
            height: 64,
            flexShrink: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderBottom: "1px solid #E5E7EB",
            background: "#fff",
            padding: "0 20px",
            gap: 12,
          }}
        >
          {/* Left: hamburger + title */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              minWidth: 0,
            }}
          >
            {!isDesktop && (
              <button
                onClick={() => setMobileOpen(true)}
                aria-label="Open menu"
                style={{
                  display: "flex",
                  width: 36,
                  height: 36,
                  flexShrink: 0,
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: 8,
                  border: "1px solid #E5E7EB",
                  background: "transparent",
                  cursor: "pointer",
                  color: "#6B7280",
                  position: "relative",
                }}
              >
                <Menu style={{ width: 18, height: 18 }} />
                {/* Dot on hamburger when drawer is closed and there are unreads */}
                {totalUnread > 0 && (
                  <span
                    style={{
                      position: "absolute",
                      top: 4,
                      right: 4,
                      width: 8,
                      height: 8,
                      borderRadius: "50%",
                      background: "#EF4444",
                      border: "2px solid #fff",
                    }}
                  />
                )}
              </button>
            )}

            <span
              style={{
                fontSize: 16,
                fontWeight: 700,
                color: "#111827",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {isDesktop
                ? "Dashboard"
                : "Agency Portal Admin"}
            </span>
          </div>

          {/* Right: actions */}
          <div
            style={{
              display: "flex",
              flexShrink: 0,
              alignItems: "center",
              gap: 6,
            }}
          >
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  aria-label={
                    visibleUnread > 0
                      ? `Notifications, ${visibleUnread} unread`
                      : "Notifications, no unread notifications"
                  }
                  className="focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E56] focus-visible:ring-offset-1"
                  style={{
                    width: 38,
                    height: 38,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: 10,
                    border: visibleUnread > 0 ? "1px solid #FCA5A5" : "1px solid #E5E7EB",
                    background: visibleUnread > 0 ? "#FEF2F2" : "#F9FAFB",
                    cursor: "pointer",
                    color: visibleUnread > 0 ? "#DC2626" : "#6B7280",
                    transition: "background 0.15s, border-color 0.15s, color 0.15s",
                    flexShrink: 0,
                    position: "relative",
                  }}
                  onMouseEnter={(e) => {
                    const el = e.currentTarget as HTMLButtonElement;
                    el.style.background = visibleUnread > 0 ? "#FEE2E2" : "#F3F4F6";
                    el.style.borderColor = visibleUnread > 0 ? "#F87171" : "#D1D5DB";
                  }}
                  onMouseLeave={(e) => {
                    const el = e.currentTarget as HTMLButtonElement;
                    el.style.background = visibleUnread > 0 ? "#FEF2F2" : "#F9FAFB";
                    el.style.borderColor = visibleUnread > 0 ? "#FCA5A5" : "#E5E7EB";
                  }}
                >
                  <Bell style={{ width: 17, height: 17 }} />
                  {visibleUnread > 0 && (
                    <span
                      style={{
                        position: "absolute",
                        top: -4,
                        right: -4,
                        minWidth: 18,
                        height: 18,
                        borderRadius: 9999,
                        background: "#EF4444",
                        border: "2px solid #fff",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 10,
                        fontWeight: 700,
                        color: "#fff",
                        padding: "0 4px",
                        lineHeight: 1,
                        boxShadow: "0 1px 3px rgba(0,0,0,0.15)",
                      }}
                    >
                      {visibleUnread > 99 ? "99+" : visibleUnread}
                    </span>
                  )}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-[380px] max-w-[calc(100vw-24px)]"
                style={{ maxHeight: "min(480px, calc(100vh - 80px))", overflowY: "auto" }}
              >
                <DropdownMenuLabel className="flex items-center justify-between gap-3 py-3">
                  <span className="text-sm font-semibold">Notifications</span>
                  <span className="text-xs font-medium text-muted-foreground">
                    {totalUnread > 0 ? `${totalUnread} unread` : "All caught up"}
                  </span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />

                {badgeCounts.unreadRequests > 0 && (
                  <DropdownMenuItem asChild>
                    <Link
                      to={adminPath("/requests")}
                      className="flex items-start justify-between gap-3 py-2.5"
                    >
                      <div className="flex min-w-0 items-start gap-2.5">
                        <span
                          className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs"
                          style={{ background: "#EFF6FF", color: "#2563EB" }}
                        >
                          <ClipboardList style={{ width: 14, height: 14 }} />
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-foreground">Requests need review</div>
                          <div className="text-xs text-muted-foreground">
                            {badgeCounts.unreadRequests} unread request{badgeCounts.unreadRequests !== 1 ? "s" : ""}
                          </div>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                        Requests
                      </span>
                    </Link>
                  </DropdownMenuItem>
                )}

                {badgeCounts.unreadEnquiries > 0 && (
                  <DropdownMenuItem asChild>
                    <Link
                      to={adminPath("/enquiry")}
                      className="flex items-start justify-between gap-3 py-2.5"
                    >
                      <div className="flex min-w-0 items-start gap-2.5">
                        <span
                          className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs"
                          style={{ background: "#ECFDF5", color: "#059669" }}
                        >
                          <PhoneIncoming style={{ width: 14, height: 14 }} />
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-foreground">Enquiries need follow-up</div>
                          <div className="text-xs text-muted-foreground">
                            {badgeCounts.unreadEnquiries} unread enquir{badgeCounts.unreadEnquiries !== 1 ? "ies" : "y"}
                          </div>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                        Enquiry
                      </span>
                    </Link>
                  </DropdownMenuItem>
                )}

                {badgeCounts.unreadApplicants > 0 && (
                  <DropdownMenuItem asChild>
                    <Link
                      to={adminPath("/recruitment")}
                      className="flex items-start justify-between gap-3 py-2.5"
                    >
                      <div className="flex min-w-0 items-start gap-2.5">
                        <span
                          className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs"
                          style={{ background: "#F5F3FF", color: "#7C3AED" }}
                        >
                          <Brain style={{ width: 14, height: 14 }} />
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-foreground">Applicants need review</div>
                          <div className="text-xs text-muted-foreground">
                            {badgeCounts.unreadApplicants} unread applicant{badgeCounts.unreadApplicants !== 1 ? "s" : ""}
                          </div>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-semibold text-violet-700">
                        Applicants
                      </span>
                    </Link>
                  </DropdownMenuItem>
                )}

                {visibleChatNotifications.map((notification) => {
                  const tone = getNotificationTone(notification.priority);
                  return (
                    <DropdownMenuItem key={notification.id} asChild>
                      <Link
                        to={getAdminNotificationHref(notification)}
                        className="flex items-start justify-between gap-3 py-2.5"
                      >
                        <div className="flex min-w-0 items-start gap-2.5">
                          <span
                            className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs"
                            style={{ background: "#F5F3FF", color: "#7C3AED" }}
                          >
                            <MessageSquare style={{ width: 14, height: 14 }} />
                          </span>
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-foreground">
                              {notification.clientName || notification.title}
                            </div>
                            <div className="text-xs text-muted-foreground line-clamp-1">
                              {notification.body}
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] text-muted-foreground">
                              <span>{formatNotificationTime(notification.createdAt)}</span>
                              {notification.status ? <span>{notification.status.replace(/_/g, " ")}</span> : null}
                              {notification.category ? <span>{notification.category}</span> : null}
                            </div>
                          </div>
                        </div>
                        <span
                          className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold"
                          style={{ background: tone.bg, color: tone.fg }}
                        >
                          {notification.priority || "OPEN"}
                        </span>
                      </Link>
                    </DropdownMenuItem>
                  );
                })}

                {totalUnread === 0 && visibleChatNotifications.length === 0 && (
                  <div className="flex flex-col items-center gap-2 px-3 py-8 text-center">
                    <CheckCircle style={{ width: 28, height: 28, color: "#D1D5DB" }} />
                    <div className="text-sm font-medium text-muted-foreground">
                      You're all caught up
                    </div>
                    <div className="text-xs text-muted-foreground/70">
                      No new notifications right now.
                    </div>
                  </div>
                )}

                {visibleChatNotifications.length > 0 && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild>
                      <Link to={adminPath("/chat-support")} className="justify-center py-2 font-medium text-primary">
                        Open support inbox
                      </Link>
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Help */}
            {isDesktop && (
              <button
                aria-label="Help"
                style={{
                  width: 38,
                  height: 38,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: 10,
                  border: "1px solid #E5E7EB",
                  background: "#F9FAFB",
                  cursor: "pointer",
                  color: "#6B7280",
                  transition: "background 0.15s, border-color 0.15s",
                  flexShrink: 0,
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.background =
                    "#F3F4F6";
                  (e.currentTarget as HTMLButtonElement).style.borderColor =
                    "#D1D5DB";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.background =
                    "#F9FAFB";
                  (e.currentTarget as HTMLButtonElement).style.borderColor =
                    "#E5E7EB";
                }}
              >
                <HelpCircle style={{ width: 17, height: 17 }} />
              </button>
            )}

            {/* Divider */}
            <div
              style={{
                width: 1,
                height: 28,
                background: "#E5E7EB",
                margin: "0 4px",
                flexShrink: 0,
              }}
            />

            {/* Avatar dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "4px 10px 4px 4px",
                    border: "1px solid #E5E7EB",
                    borderRadius: 10,
                    background: "#F9FAFB",
                    cursor: "pointer",
                    transition: "background 0.15s, border-color 0.15s",
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLButtonElement).style.background =
                      "#F3F4F6";
                    (e.currentTarget as HTMLButtonElement).style.borderColor =
                      "#D1D5DB";
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLButtonElement).style.background =
                      "#F9FAFB";
                    (e.currentTarget as HTMLButtonElement).style.borderColor =
                      "#E5E7EB";
                  }}
                  className="focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E56]"
                >
                  <Avatar className="h-8 w-8">
                    <AvatarImage
                      src={agencyLogoUrl || agencyAdmin?.profileImageUrl}
                      alt={agencyAdmin?.agencyName || "Agency"}
                    />
                    <AvatarFallback className="bg-[#0D6E56] text-[13px] font-bold text-white">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  {isDesktop && (
                    <span
                      style={{
                        fontSize: 13,
                        fontWeight: 600,
                        color: "#111827",
                        maxWidth: 120,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {agencyWelcomeName}
                    </span>
                  )}
                </button>
              </DropdownMenuTrigger>

              <DropdownMenuContent align="end" className="w-64">
                <DropdownMenuLabel className="flex items-center gap-3 py-3 px-3">
                  <Avatar className="h-11 w-11 flex-shrink-0">
                    <AvatarImage
                      src={agencyLogoUrl || agencyAdmin?.profileImageUrl}
                      alt={agencyAdmin?.agencyName || "Agency"}
                    />
                    <AvatarFallback className="bg-[#0D6E56] text-[14px] font-bold text-white">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p
                      style={{
                        margin: 0,
                        fontSize: 14,
                        fontWeight: 700,
                        color: "#111827",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {agencyWelcomeName}
                    </p>
                    <p
                      style={{
                        margin: 0,
                        fontSize: 12,
                        fontWeight: 500,
                        color: "#6B7280",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {agencyDisplayName}
                    </p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => void handleLogout()}
                  className="cursor-pointer font-semibold text-[14px] text-red-500 focus:bg-red-50 focus:text-red-600 mx-1 mb-1 rounded-md"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Page content */}
        <main style={{ flex: 1, minHeight: 0, minWidth: 0, overflowY: isAiCommandCenterPage ? "hidden" : "auto", padding: isAiCommandCenterPage ? 0 : 24, ...(isAiCommandCenterPage ? { display: "flex", flexDirection: "column" as const } : {}) }}>
          {children}
        </main>

        {/* Footer */}
        <footer
          style={{
            flexShrink: 0,
            borderTop: "1px solid #E5E7EB",
            background: "#fff",
            padding: "10px 0",
            textAlign: "center",
            fontSize: 12,
            fontWeight: 500,
            color: "#6B7280",
          }}
        >
          © 2026 At The Agency (formerly Rinzin Agency Pte. Ltd.). All Rights Reserved.
        </footer>
      </div>
    </div>
  );
};

export default AppLayout;
