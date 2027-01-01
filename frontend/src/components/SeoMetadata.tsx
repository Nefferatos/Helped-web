import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const SITE_URL = "https://rinzinagency.com";
const SITE_NAME = "At The Agency (formerly Rinzin Agency Pte. Ltd)";
const DEFAULT_DESCRIPTION =
  "Find verified North East Indian and Indian Nepali domestic helpers from Darjeeling, Manipur, Sikkim, Mizoram, Arunachal Pradesh and Assam in Singapore.";

const pageMetadata: Record<string, { title: string; description: string; image?: string; imageAlt?: string; imageWidth?: number; imageHeight?: number }> = {
  "/": {
    title: "North East Indian Maid Agency Singapore | AT The Agency",
    description: "Find verified North East Indian and Indian Nepali domestic helpers from Darjeeling, Manipur, Sikkim, Mizoram, Arunachal Pradesh and Assam in Singapore.",
  },
  "/search-maids": {
    title: "Indian Maid Agency in Singapore | AT The Agency",
    description: "Browse verified North East Indian, Indian Nepali, Filipino, Indonesian and Myanmar domestic helpers available through AT The Agency in Singapore.",
  },
  "/maid-hiring-guide": {
    title: "Domestic Helper Hiring Guide Singapore | AT The Agency",
    description: "Compare new, transfer and ex-Singapore helpers, learn what to check in profiles and prepare questions before choosing a domestic helper in Singapore.",
  },
  "/search-maids/results": {
    title: "Search Domestic Helper Profiles | AT The Agency Singapore",
    description: "Search and filter verified domestic helper profiles available through AT The Agency in Singapore.",
  },
  "/darjeeling-maids-singapore": {
    title: "Darjeeling Maid Agency Singapore | AT The Agency",
    description: "Looking for a Darjeeling or North East Indian domestic helper in Singapore? Ask AT The Agency about profiles from Darjeeling, Sikkim, Manipur, Mizoram, Arunachal Pradesh and Assam.",
    image: `${SITE_URL}/darjeeling-domestic-helper-singapore.png`,
    imageAlt: "Illustrative domestic helper portrait for Darjeeling and North East Indian recruitment enquiries in Singapore",
    imageWidth: 500,
    imageHeight: 500,
  },
  "/about": {
    title: "North East Indian Maid Specialists | AT The Agency Singapore",
    description: "Learn about AT The Agency, a Singapore employment agency specializing in verified North East Indian and Indian Nepali domestic helpers.",
  },
  "/agency": {
    title: "Maid Agency Services in Singapore | AT The Agency",
    description: "Explore domestic-helper recruitment, matching, placement and support services from AT The Agency in Singapore.",
  },
  "/faq": {
    title: "Domestic Helper Hiring FAQ | AT The Agency Singapore",
    description: "Get answers about finding, hiring and supporting a domestic helper through AT The Agency in Singapore.",
  },
  "/enquiry2": {
    title: "Maid Agency Enquiry | AT The Agency Singapore",
    description: "Send an enquiry to AT The Agency for help finding a suitable domestic helper in Singapore.",
  },
  "/apply-as-maid": {
    title: "Apply as a Domestic Helper | AT The Agency Singapore",
    description: "Apply to join AT The Agency's domestic-helper recruitment network for placement opportunities in Singapore.",
  },
  "/services/housekeeping": {
    title: "Housekeeping Helpers in Singapore | AT The Agency",
    description: "Find domestic helpers experienced in cleaning, laundry, cooking and everyday household organization in Singapore.",
  },
  "/services/elderly-care": {
    title: "Elderly Care Helpers in Singapore | AT The Agency",
    description: "Find compassionate domestic helpers experienced in elderly care, companionship and daily assistance in Singapore.",
  },
  "/services/infant-care": {
    title: "Infant Care Helpers in Singapore | AT The Agency",
    description: "Find verified domestic helpers experienced in newborn, infant and toddler care for Singapore families.",
  },
  "/services/kid-care": {
    title: "Child Care Helpers in Singapore | AT The Agency",
    description: "Find domestic helpers experienced in child care, school routines, meals and safe supervision in Singapore.",
  },
  "/privacy-policy": {
    title: "Privacy Policy | AT The Agency",
    description: "Read how AT The Agency handles personal information on its website and services.",
  },
  "/terms-of-service": {
    title: "Terms of Service | AT The Agency",
    description: "Review the terms for using the AT The Agency website and online services.",
  },
  "/data-deletion": {
    title: "Data Deletion Requests | AT The Agency",
    description: "Find out how to request deletion of personal data held by AT The Agency.",
  },
  "/agencies": {
    title: "Employment Agencies | AT The Agency Singapore",
    description: "Browse employment agency information and contact AT The Agency in Singapore.",
  },
  "/agency-portal": {
    title: "Agency Portal | AT The Agency Singapore",
    description: "Agency portal and services from AT The Agency in Singapore.",
  },
  "/agencyportal": {
    title: "Agency Portal | AT The Agency Singapore",
    description: "Agency portal and services from AT The Agency in Singapore.",
  },
  "/employer-login": {
    title: "Employer Login | AT The Agency Singapore",
    description: "Sign in to the AT The Agency employer portal.",
  },
  "/client": {
    title: "Client Portal | AT The Agency Singapore",
    description: "Access your AT The Agency client portal.",
  },
  "/client/home": {
    title: "Client Dashboard | AT The Agency Singapore",
    description: "View your domestic helper requests, messages and account details.",
  },
  "/client/dashboard": {
    title: "Client Dashboard | AT The Agency Singapore",
    description: "View your domestic helper requests, messages and account details.",
  },
  "/client/about": {
    title: "About AT The Agency | Client Portal",
    description: "Learn about AT The Agency and its domestic helper services.",
  },
  "/client/enquiry": {
    title: "Contact the Agency | AT The Agency Client Portal",
    description: "Contact AT The Agency about domestic helper services.",
  },
  "/client/maids": {
    title: "Browse Maid Profiles | AT The Agency Singapore",
    description: "Browse domestic helper profiles available through AT The Agency.",
  },
  "/client/maids/search": {
    title: "Search Maid Profiles | AT The Agency Singapore",
    description: "Search and filter domestic helper profiles in the AT The Agency client portal.",
  },
  "/client/faq": {
    title: "Client FAQ | AT The Agency Singapore",
    description: "Answers to common questions about hiring a domestic helper through AT The Agency.",
  },
  "/client/requests": {
    title: "My Maid Requests | AT The Agency Client Portal",
    description: "Review and manage your domestic helper requests.",
  },
  "/client/placement-documents": {
    title: "Placement Documents | AT The Agency Client Portal",
    description: "View documents related to your domestic helper placement.",
  },
  "/client/support-chat": {
    title: "Messages | AT The Agency Client Portal",
    description: "Message AT The Agency about your domestic helper service.",
  },
  "/client/profile": {
    title: "My Profile | AT The Agency Client Portal",
    description: "Manage your AT The Agency employer profile and account details.",
  },
  "/client/change-password": {
    title: "Change Password | AT The Agency Client Portal",
    description: "Update your AT The Agency client portal password.",
  },
  "/client/history": {
    title: "Placement History | AT The Agency Client Portal",
    description: "View your domestic helper placement history.",
  },
  "/client/ai-assistant": {
    title: "Client Dashboard | AT The Agency Singapore",
    description: "Access your AT The Agency client portal.",
  },
  "/client/messages": {
    title: "Messages | AT The Agency Client Portal",
    description: "Message AT The Agency about your domestic helper service.",
  },
  "/user-portal": {
    title: "Client Portal | AT The Agency Singapore",
    description: "Access your AT The Agency client portal.",
  },
  "/userportal": {
    title: "Client Portal | AT The Agency Singapore",
    description: "Access your AT The Agency client portal.",
  },
  "/agency-admin-portal": {
    title: "Agency Portal Login | AT The Agency",
    description: "Sign in to the AT The Agency administration portal.",
  },
  "/agencyadminportal": {
    title: "Agency Portal Login | AT The Agency",
    description: "Sign in to the AT The Agency administration portal.",
  },
  "/agencyadmin/login": {
    title: "Agency Portal Login | AT The Agency",
    description: "Sign in to the AT The Agency administration portal.",
  },
  "/auth/callback": {
    title: "Signing In | AT The Agency",
    description: "Completing your secure sign-in to AT The Agency.",
  },
  "/auth/tiktok/callback": {
    title: "Connecting TikTok | AT The Agency",
    description: "Completing the TikTok account connection for AT The Agency.",
  },
  "/apply-as-maid/chat": {
    title: "Application Assistant | AT The Agency Singapore",
    description: "Get help completing your domestic helper application.",
  },
  "/contractor/acknowledge": {
    title: "Contractor Task Acknowledgement | AT The Agency",
    description: "Review and acknowledge your assigned contractor task.",
  },
  "/dashboard/whatsapp-broadcast": {
    title: "WhatsApp Broadcasts | AT The Agency Agency Portal",
    description: "Manage agency WhatsApp broadcast campaigns.",
  },
};

const noIndexPrefixes = [
  "/agencyadmin",
  "/auth",
  "/client",
  "/employer-login",
  "/hire/",
  "/search-maids/results",
  "/apply-as-maid/chat",
  "/apply-as-maid/status",
  "/contractor/acknowledge",
  "/employer/",
  "/user-portal",
  "/userportal",
];

const upsertMeta = (
  selector: string,
  identityAttribute: "name" | "property",
  identityValue: string,
  content: string,
) => {
  let element = document.head.querySelector<HTMLMetaElement>(selector);
  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(identityAttribute, identityValue);
    document.head.appendChild(element);
  }
  element.content = content;
};

const SeoMetadata = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    const normalizedPath = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
    const maidProfile = normalizedPath.match(/^\/maids\/([^/]+)$/);
    const agencyDetails = normalizedPath.match(/^\/agencies\/([^/]+)$/);
    const hiringProcess = normalizedPath.match(/^\/hire\/([^/]+)$/);
    const maidApplicationStatus = normalizedPath.match(/^\/apply-as-maid\/status\/([^/]+)$/);
    const employerRoute = normalizedPath.match(/^\/employer\/(.+)$/);
    const signingLink = normalizedPath.match(/^\/esign\/[^/]+$/);
    const employerDocuments = normalizedPath.match(/^\/employer-documents\/[^/]+$/);
    const employerDocumentApproval = normalizedPath.match(/^\/employer-document-approval\/[^/]+$/);
    const referralOptIn = normalizedPath.match(/^\/referral-whatsapp-opt-in\/[^/]+$/);
    const metadata = pageMetadata[normalizedPath] ?? (maidProfile
      ? {
          title: `Domestic Helper Profile ${maidProfile[1]} | AT The Agency`,
          description: "View this publicly listed domestic helper profile from AT The Agency in Singapore.",
        }
      : agencyDetails
        ? {
            title: `Agency Details | AT The Agency Singapore`,
            description: "View employment agency details and contact information.",
          }
        : hiringProcess
          ? {
              title: "Domestic Helper Hiring Process | AT The Agency Singapore",
              description: "Continue your domestic helper hiring process with AT The Agency.",
            }
          : maidApplicationStatus
            ? {
                title: "Application Status | AT The Agency Singapore",
                description: "Check the status of your domestic helper application.",
              }
            : employerRoute
              ? {
                  title: "Employer Portal | AT The Agency Singapore",
                  description: "Access employer services through AT The Agency.",
                }
              : signingLink
                ? {
                    title: "Electronic signature | AT The Agency Singapore",
                    description: "Review and sign an agency document electronically.",
                  }
                : employerDocuments
                  ? {
                      title: "Placement documents | AT The Agency Singapore",
                      description: "Review documents shared by AT The Agency.",
                    }
                  : employerDocumentApproval
                    ? {
                        title: "Document access approval | AT The Agency Singapore",
                        description: "Review a document access request from AT The Agency.",
                      }
                    : referralOptIn
                      ? {
                          title: "WhatsApp referral opt-in | AT The Agency Singapore",
                          description: "Confirm WhatsApp updates about your referral.",
                        }
              : null);
    const isAgencyAdminPath =
      normalizedPath === "/agencyadmin" || normalizedPath.startsWith("/agencyadmin/");
    const resolvedMetadata = metadata ?? (isAgencyAdminPath
      ? {
          title: normalizedPath === "/agencyadmin/login"
            ? `Agency Portal Login | AT The Agency`
            : `Agency Portal | AT The Agency`,
          description: "Secure agency administration portal for AT The Agency.",
        }
      : {
          title: "Page not found | AT The Agency Singapore",
          description: "This page could not be found on the AT The Agency website.",
        });
    const canonicalUrl = `${SITE_URL}${normalizedPath === "/" ? "/" : `${normalizedPath}/`}`;
    const shouldNoIndex = !metadata || noIndexPrefixes.some((prefix) => normalizedPath.startsWith(prefix));

    document.title = resolvedMetadata.title;
    upsertMeta(
      'meta[name="robots"]',
      "name",
      "robots",
      shouldNoIndex ? "noindex, nofollow" : "index, follow",
    );
    upsertMeta('meta[name="description"]', "name", "description", resolvedMetadata.description);
    upsertMeta('meta[property="og:title"]', "property", "og:title", resolvedMetadata.title);
    upsertMeta('meta[property="og:site_name"]', "property", "og:site_name", SITE_NAME);
    upsertMeta(
      'meta[property="og:image"]',
      "property",
      "og:image",
      metadata?.image ?? `${SITE_URL}/favicon.png`,
    );
    upsertMeta(
      'meta[property="og:image:alt"]',
      "property",
      "og:image:alt",
      metadata?.imageAlt ?? "AT The Agency brand emblem",
    );
    upsertMeta(
      'meta[property="og:image:width"]',
      "property",
      "og:image:width",
      String(metadata?.imageWidth ?? 1254),
    );
    upsertMeta(
      'meta[property="og:image:height"]',
      "property",
      "og:image:height",
      String(metadata?.imageHeight ?? 1254),
    );
    upsertMeta(
      'meta[property="og:description"]',
      "property",
      "og:description",
      resolvedMetadata.description,
    );
    upsertMeta('meta[property="og:url"]', "property", "og:url", canonicalUrl);
    upsertMeta('meta[name="twitter:card"]', "name", "twitter:card", "summary_large_image");
    upsertMeta('meta[name="twitter:title"]', "name", "twitter:title", resolvedMetadata.title);
    upsertMeta('meta[name="twitter:description"]', "name", "twitter:description", resolvedMetadata.description);
    upsertMeta(
      'meta[name="twitter:image"]',
      "name",
      "twitter:image",
      metadata?.image ?? `${SITE_URL}/favicon.png`,
    );
    upsertMeta(
      'meta[name="twitter:image:alt"]',
      "name",
      "twitter:image:alt",
      metadata?.imageAlt ?? "AT The Agency brand emblem",
    );

    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;
  }, [pathname]);

  return null;
};

export default SeoMetadata;
