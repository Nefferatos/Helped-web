import type { ReactNode } from "react";
import { AlertTriangle, CircleAlert } from "lucide-react";

export type UserFacingErrorKind =
  | "general"
  | "network"
  | "server"
  | "validation"
  | "unauthorized"
  | "notFound"
  | "database";

export interface UserFacingErrorMessage {
  kind: UserFacingErrorKind;
  title: string;
  description: string;
  actionLabel: "Try Again" | "Retry" | "Refresh" | "Contact Support" | "Go Back" | "Close";
  icon: ReactNode;
}

const TECHNICAL_ERROR_PATTERNS = [
  /\bselect\b|\binsert\b|\bupdate\b|\bdelete\b|\bwhere\b|\bjoin\b/i,
  /\bSQL\b|\bPostgres\b|\bPrisma\b|\bSupabase\b|\bdatabase query\b/i,
  /\bTypeError\b|\bReferenceError\b|\bSyntaxError\b|\bstack\b|\bat\s+\w+/i,
  /\bECONNREFUSED\b|\bETIMEDOUT\b|\bENOTFOUND\b|\bEAI_AGAIN\b/i,
  /\{[\s\S]*\}|\[[\s\S]*\]/,
  /<html|<!doctype/i,
];

const hasTechnicalDetails = (message: string) =>
  TECHNICAL_ERROR_PATTERNS.some((pattern) => pattern.test(message));

const textFromUnknown = (error: unknown): string => {
  if (!error) return "";
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  if (typeof error === "object" && "message" in error) {
    const message = (error as { message?: unknown }).message;
    return typeof message === "string" ? message : "";
  }
  return "";
};

export const getUserFacingError = (error: unknown): UserFacingErrorMessage => {
  const rawMessage = textFromUnknown(error).trim();
  const normalized = rawMessage.toLowerCase();

  if (
    normalized.includes("no actively opted-in recipients") ||
    normalized.includes("no opted-in contacts") ||
    normalized.includes("selected contacts and group have no opted-in recipients") ||
    normalized.includes("add at least one opted-in contact") ||
    normalized.includes("not actively opted in")
  ) {
    return {
      kind: "validation",
      title: "No opted-in contacts in this audience",
      description: "Choose a group with contacts who agreed to receive WhatsApp messages, or update contact permissions in Contacts.",
      actionLabel: "Close",
      icon: <AlertTriangle className="h-5 w-5 text-amber-600" aria-hidden="true" />,
    };
  }

  if (normalized.includes("campaign launch could not be confirmed")) {
    return {
      kind: "server",
      title: "Check campaign status before retrying",
      description: "We couldn't confirm whether the campaign started. Refresh the Campaigns list before trying again to avoid sending it twice.",
      actionLabel: "Close",
      icon: <CircleAlert className="h-5 w-5 text-red-600" aria-hidden="true" />,
    };
  }

  if (normalized.includes("no shared broadcast draft")) {
    return {
      kind: "notFound",
      title: "No shared draft found",
      description: "Open the other broadcast page in this browser, choose Share draft, then return here and load it.",
      actionLabel: "Close",
      icon: <AlertTriangle className="h-5 w-5 text-amber-600" aria-hidden="true" />,
    };
  }

  if (normalized.includes("could not save the shared draft")) {
    return {
      kind: "general",
      title: "Draft could not be shared",
      description: "This draft is shared through this browser's local storage. Check browser storage settings and try again.",
      actionLabel: "Close",
      icon: <AlertTriangle className="h-5 w-5 text-amber-600" aria-hidden="true" />,
    };
  }

  if (normalized.includes("this import allows up to 10 pdfs")) {
    return {
      kind: "validation",
      title: "10-PDF import limit",
      description: rawMessage,
      actionLabel: "Close",
      icon: <AlertTriangle className="h-5 w-5 text-amber-600" aria-hidden="true" />,
    };
  }

  if (normalized.includes("telegram sign-in code expired")) {
    return {
      kind: "validation",
      title: "Telegram code expired",
      description: "Request a fresh sign-in code from Telegram, then enter the new code here.",
      actionLabel: "Close",
      icon: <AlertTriangle className="h-5 w-5 text-amber-600" aria-hidden="true" />,
    };
  }

  if (normalized.includes("telegram sign-in code is incorrect")) {
    return {
      kind: "validation",
      title: "Check the Telegram code",
      description: "Enter the latest code Telegram sent, or request a fresh code if this one no longer works.",
      actionLabel: "Close",
      icon: <AlertTriangle className="h-5 w-5 text-amber-600" aria-hidden="true" />,
    };
  }

  if (normalized.includes("telegram two-step verification password")) {
    return {
      kind: "validation",
      title: "Telegram password needed",
      description: "Enter the two-step verification password set on the Telegram account to finish connecting.",
      actionLabel: "Close",
      icon: <AlertTriangle className="h-5 w-5 text-amber-600" aria-hidden="true" />,
    };
  }

  if (normalized.includes("telegram sign-in could not be completed")) {
    return {
      kind: "server",
      title: "Telegram sign-in failed",
      description: "Request a fresh Telegram code and try again. If it still fails, ask an administrator to check the direct-message service configuration.",
      actionLabel: "Close",
      icon: <CircleAlert className="h-5 w-5 text-red-600" aria-hidden="true" />,
    };
  }

  if (normalized.includes("telegram rate-limited or restricted this sender")) {
    return {
      kind: "validation",
      title: "Telegram sending limit reached",
      description: "Wait before trying again. Repeating the broadcast immediately can worsen a Telegram restriction.",
      actionLabel: "Close",
      icon: <AlertTriangle className="h-5 w-5 text-amber-600" aria-hidden="true" />,
    };
  }

  if (normalized.includes("telegram matched the number, but the recipient's privacy settings")) {
    return {
      kind: "unauthorized",
      title: "Recipient privacy blocked the message",
      description: "Telegram found the account, but its privacy or account settings do not allow this sender to message it. Use a recipient who can be contacted or the bot-subscriber channel.",
      actionLabel: "Close",
      icon: <AlertTriangle className="h-5 w-5 text-amber-600" aria-hidden="true" />,
    };
  }

  if (normalized.includes("telegram could not match the number")) {
    return {
      kind: "notFound",
      title: "No reachable Telegram account found",
      description: "Check the country code and number. Telegram's phone-number privacy settings can prevent account matching.",
      actionLabel: "Close",
      icon: <AlertTriangle className="h-5 w-5 text-amber-600" aria-hidden="true" />,
    };
  }

  if (normalized.includes("telegram did not confirm delivery")) {
    return {
      kind: "server",
      title: "Telegram delivery not confirmed",
      description: "Check Direct-message history before retrying to avoid sending a duplicate.",
      actionLabel: "Close",
      icon: <CircleAlert className="h-5 w-5 text-red-600" aria-hidden="true" />,
    };
  }

  if (normalized.includes("telegram rejected this direct message")) {
    return {
      kind: "validation",
      title: "Telegram rejected the message",
      description: "Check the recipient and sender account's messaging status. The failure reason is shown beside the broadcast result.",
      actionLabel: "Close",
      icon: <AlertTriangle className="h-5 w-5 text-amber-600" aria-hidden="true" />,
    };
  }

  if (normalized.includes("invalid username or password") || normalized.includes("invalid credentials")) {
    return {
      kind: "validation",
      title: "Agency sign-in failed",
      description: "The username or password does not match the agency account. Check the credentials or reset the agency password.",
      actionLabel: "Close",
      icon: <AlertTriangle className="h-5 w-5 text-amber-600" aria-hidden="true" />,
    };
  }

  if (normalized.includes("username and password are required")) {
    return {
      kind: "validation",
      title: "Enter your agency credentials",
      description: "Both the agency username and password are required.",
      actionLabel: "Close",
      icon: <AlertTriangle className="h-5 w-5 text-amber-600" aria-hidden="true" />,
    };
  }

  if (normalized.includes("direct-message request") && normalized.includes("already submitted")) {
    return {
      kind: "validation",
      title: "Telegram message request already attempted",
      description: "The same phone-number broadcast was submitted before, so it was blocked to prevent duplicate messages. Check Telegram Broadcast → Broadcast history → Direct-message history for its send status before trying again.",
      actionLabel: "Close",
      icon: <AlertTriangle className="h-5 w-5 text-amber-600" aria-hidden="true" />,
    };
  }

  if (
    normalized.includes("application under this name") ||
    normalized.includes("application with this name") ||
    normalized.includes("duplicate applicant")
  ) {
    return {
      kind: "validation",
      title: "Application already submitted",
      description: "An application with this name or contact information is already on file. Please don't submit another application. Contact the agency if you need to update the existing one.",
      actionLabel: "Close",
      icon: <AlertTriangle className="h-5 w-5 text-amber-600" aria-hidden="true" />,
    };
  }

  if (normalized.includes("insufficient agency role") || normalized.includes("forbidden") || /\b403\b/.test(normalized)) {
    return {
      kind: "unauthorized",
      title: "Agency permission required",
      description: "Your account role cannot delete applicants. Ask an agency administrator to update your access.",
      actionLabel: "Close",
      icon: <AlertTriangle className="h-5 w-5 text-amber-600" aria-hidden="true" />,
    };
  }

  if (normalized.includes("no selected applicants were found")) {
    return {
      kind: "notFound",
      title: "Applicant list changed",
      description: "Refresh the applicant list, select the records again, and retry.",
      actionLabel: "Refresh",
      icon: <AlertTriangle className="h-5 w-5 text-amber-600" aria-hidden="true" />,
    };
  }

  if (
    normalized.includes("documented opt-in") ||
    normalized.includes("opt-in before enabling consent")
  ) {
    return {
      kind: "validation",
      title: "Opt-in source required",
      description: "Enter where and when the contact opted in, using the actual documented source, before recording consent.",
      actionLabel: "Close",
      icon: <AlertTriangle className="h-5 w-5 text-amber-600" aria-hidden="true" />,
    };
  }

  if (normalized.includes("marketing consent") || normalized.includes("consent service") || normalized.includes("update consent")) {
    const migrationMissing = normalized.includes("not installed") || normalized.includes("migration") || normalized.includes("storage is not configured");
    return {
      kind: "database",
      title: migrationMissing ? "Consent storage needs setup" : "Could not save marketing consent",
      description: migrationMissing
        ? "Ask an administrator to apply supabase/20261116_marketing_consents.sql to the Supabase project used by this app, then try again."
        : "The consent change was not saved. Refresh the page and try again; if it continues, ask an administrator to check the consent storage configuration.",
      actionLabel: migrationMissing ? "Close" : "Retry",
      icon: <CircleAlert className="h-5 w-5 text-red-600" aria-hidden="true" />,
    };
  }

  if (
    normalized.includes("failed to fetch") ||
    normalized.includes("network") ||
    normalized.includes("connection") ||
    normalized.includes("offline")
  ) {
    return {
      kind: "network",
      title: "Connection Lost",
      description: "Please check your internet connection and try again.",
      actionLabel: "Retry",
      icon: <AlertTriangle className="h-5 w-5 text-amber-600" aria-hidden="true" />,
    };
  }

  if (normalized.includes("telegram account session expired")) {
    return {
      kind: "unauthorized",
      title: "Telegram sign-in expired",
      description: "Reconnect the Telegram account for direct messages, then retry the test once. Your agency portal session is still active.",
      actionLabel: "Close",
      icon: <AlertTriangle className="h-5 w-5 text-amber-600" aria-hidden="true" />,
    };
  }

  if (
    normalized.includes("unauthorized") ||
    normalized.includes("session") ||
    normalized.includes("sign in") ||
    normalized.includes("login")
  ) {
    return {
      kind: "unauthorized",
      title: "Session Expired",
      description: "Your session has expired. Please sign in again to continue.",
      actionLabel: "Go Back",
      icon: <AlertTriangle className="h-5 w-5 text-amber-600" aria-hidden="true" />,
    };
  }

  if (
    normalized.includes("reference code already exists") ||
    normalized.includes("reference_code_exists")
  ) {
    return {
      kind: "validation",
      title: "Reference code already in use",
      description: "Choose a different reference code, then save the maid profile again.",
      actionLabel: "Close",
      icon: <AlertTriangle className="h-5 w-5 text-amber-600" aria-hidden="true" />,
    };
  }

  if (normalized.includes("not found") || normalized.includes("404")) {
    return {
      kind: "notFound",
      title: "Page Not Found",
      description: "The page you're looking for doesn't exist or has been moved.",
      actionLabel: "Go Back",
      icon: <AlertTriangle className="h-5 w-5 text-amber-600" aria-hidden="true" />,
    };
  }

  if (
    normalized.includes("required") ||
    normalized.includes("invalid") ||
    normalized.includes("missing") ||
    normalized.includes("review")
  ) {
    return {
      kind: "validation",
      title: "Please review your information",
      description: "Some required fields are missing or contain invalid information.",
      actionLabel: "Close",
      icon: <AlertTriangle className="h-5 w-5 text-amber-600" aria-hidden="true" />,
    };
  }

  if (normalized.includes("database") || normalized.includes("sql") || normalized.includes("postgres")) {
    return {
      kind: "database",
      title: "Unable to Process Request",
      description: "We couldn't complete your request at this time. Please try again later.",
      actionLabel: "Contact Support",
      icon: <CircleAlert className="h-5 w-5 text-red-600" aria-hidden="true" />,
    };
  }

  if (
    normalized.includes("500") ||
    normalized.includes("server") ||
    normalized.includes("temporarily unavailable") ||
    hasTechnicalDetails(rawMessage)
  ) {
    return {
      kind: "server",
      title: "Server Temporarily Unavailable",
      description: "Our server is experiencing an issue. Please try again later.",
      actionLabel: "Refresh",
      icon: <CircleAlert className="h-5 w-5 text-red-600" aria-hidden="true" />,
    };
  }

  return {
    kind: "general",
    title: "Something went wrong",
    description: "We're unable to complete your request right now. Please try again in a few moments.",
    actionLabel: "Try Again",
    icon: <CircleAlert className="h-5 w-5 text-red-600" aria-hidden="true" />,
  };
};

export const logTechnicalError = (context: string, error: unknown) => {
  if (typeof console === "undefined") return;
  console.error(`[${context}]`, error);
};
