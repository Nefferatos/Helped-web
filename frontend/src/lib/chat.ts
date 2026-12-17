import { getAgencyAdminAuthHeaders } from "@/lib/agencyAdminAuth";
import { getClientAuthHeaders } from "@/lib/clientAuth";

export type ConversationType = "support" | "agency";
export type SupportConversationStatus =
  | "OPEN"
  | "WAITING_CLIENT"
  | "WAITING_SUPPORT"
  | "RESOLVED"
  | "CLOSED";
export type SupportInquiryCategory =
  | "Booking Concern"
  | "Payment Concern"
  | "Contract Concern"
  | "Maid Replacement"
  | "Technical Support"
  | "General Inquiry";
export type SupportPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export interface ChatAttachment {
  name: string;
  mimeType: string;
  size: number;
  clientUrl: string;
  adminUrl: string;
}

export interface ChatMessage {
  id: number;
  conversationId?: number;
  clientId: number;
  conversationType: ConversationType;
  agencyId?: number;
  agencyName?: string;
  clientProfileImageUrl?: string;
  agencyProfileImageUrl?: string;
  senderRole: "client" | "agency";
  senderName: string;
  message: string;
  attachments?: ChatAttachment[];
  createdAt: string;
  readByAgency?: boolean;
  readByClient?: boolean;
  isBot?: boolean;
  _optimistic?: boolean;
}

export interface ClientConversation {
  id?: number;
  key: string;
  clientId: number;
  conversationType: ConversationType;
  title: string;
  description: string;
  agencyId?: number;
  agencyName?: string;
  clientProfileImageUrl?: string;
  agencyProfileImageUrl?: string;
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
  unreadAdmin?: number;
  unreadClient?: number;
  status?: SupportConversationStatus;
  category?: SupportInquiryCategory;
  priority?: SupportPriority;
  assignedAdminId?: number;
  assignedAdminName?: string;
  subject?: string;
  /** True when an admin/agency is currently online (heartbeat within ~40s). */
  agencyOnline?: boolean;
}

export interface AdminConversation {
  id?: number;
  key: string;
  clientId: number;
  conversationType: ConversationType;
  agencyId?: number;
  agencyName?: string;
  clientName: string;
  clientEmail: string;
  clientCompany: string;
  clientProfileImageUrl?: string;
  agencyProfileImageUrl?: string;
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
  unreadAdmin?: number;
  unreadClient?: number;
  status?: SupportConversationStatus;
  category?: SupportInquiryCategory;
  priority?: SupportPriority;
  assignedAdminId?: number;
  assignedAdminName?: string;
  subject?: string;
  description?: string;
  /** True when this client is currently online (heartbeat within ~40s). */
  clientOnline?: boolean;
}

export interface SupportNotification {
  id: number;
  conversationId: number;
  messageId: number;
  clientId: number;
  agencyId: number;
  recipientType: "client" | "admin";
  recipientId?: number;
  title: string;
  body: string;
  createdAt: string;
  readAt?: string;
  conversationType?: ConversationType;
  agencyName?: string;
  clientName?: string;
  clientEmail?: string;
  status?: SupportConversationStatus;
  category?: SupportInquiryCategory;
  priority?: SupportPriority;
  subject?: string;
}

export interface AgencyChatbotTopicOption {
  id: string;
  label: string;
  icon: string;
  description: string;
  suggestedMessage: string;
  enabled: boolean;
}

export interface AgencyChatbotResponseRule {
  id: string;
  label: string;
  keywords: string[];
  response: string;
  enabled: boolean;
}

export interface AgencyChatbotConfig {
  agencyId: number;
  enabled: boolean;
  botName: string;
  welcomeMessage: string;
  fallbackShortResponse: string;
  fallbackLongResponse: string;
  suggestionChips: string[];
  topicOptions: AgencyChatbotTopicOption[];
  responseRules: AgencyChatbotResponseRule[];
  updatedAt: string;
}

const readUnreadCount = async (response: Response) => {
  const data = (await response.json().catch(() => ({}))) as {
    unreadCount?: number;
    notifications?: SupportNotification[];
    error?: string;
  };

  if (!response.ok || typeof data.unreadCount !== "number") {
    throw new Error(data.error || "Failed to load chat summary");
  }

  return {
    unreadCount: data.unreadCount,
    notifications: Array.isArray(data.notifications) ? data.notifications : [],
  };
};

export const fetchClientUnreadChatCount = async () => {
  const response = await fetch("/api/chats/client/summary", {
    headers: { ...getClientAuthHeaders() },
  });
  return readUnreadCount(response);
};

export const fetchAdminUnreadChatCount = async () => {
  const response = await fetch("/api/chats/admin/summary", {
    headers: { ...getAgencyAdminAuthHeaders() },
  });
  return readUnreadCount(response);
};

export const markAdminNotificationsRead = async () => {
  const response = await fetch('/api/chats/admin/notifications/read', {
    method: 'POST',
    headers: { ...getAgencyAdminAuthHeaders() },
  });
  if (!response.ok) {
    const data = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error || 'Failed to mark notifications read');
  }
};

export const markClientNotificationsRead = async () => {
  const response = await fetch('/api/chats/client/notifications/read', {
    method: 'POST',
    headers: { ...getClientAuthHeaders() },
  });
  if (!response.ok) {
    const data = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error || 'Failed to mark notifications read');
  }
};
