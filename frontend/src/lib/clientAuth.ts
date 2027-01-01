import { supabase } from "@/lib/supabaseClient";
import { clearAuthenticatedMaidPhotoCache } from "@/lib/authenticatedMaidPhotos";
import { hasCompactJwtSegments } from "../../../shared/authToken";

export interface ClientUser {
  id: number;
  name: string;
  company?: string;
  phone?: string;
  email: string;
  emailVerified?: boolean;
  profileImageUrl?: string;
  maidPreferences?: {
    maidType?: string;
    nationality?: string;
    ageGroup?: string;
    language?: string;
    otherRequirements?: string;
    emailAlerts?: boolean;
    alertFrequency?: string;
  };
  createdAt: string;
}

let clientUserCache: ClientUser | null = null;
let clientAccessTokenCache: string | null = null;

export const saveClientAuth = (token: string | null, client: ClientUser | null) => {
  if (clientAccessTokenCache !== (token || null)) clearAuthenticatedMaidPhotoCache();
  clientAccessTokenCache = token || null;
  clientUserCache = client;
};

export const clearClientAuth = () => {
  clearAuthenticatedMaidPhotoCache();
  clientAccessTokenCache = null;
  clientUserCache = null;
};

export const getClientToken = () => clientAccessTokenCache;

export const getStoredClient = (): ClientUser | null => clientUserCache;

export const refreshClientToken = async () => {
  if (!supabase) {
    if (clientAccessTokenCache !== null) clearAuthenticatedMaidPhotoCache();
    clientAccessTokenCache = null;
    return null;
  }

  const { data, error } = await supabase.auth.getSession();
  if (error) {
    if (clientAccessTokenCache !== null) clearAuthenticatedMaidPhotoCache();
    clientAccessTokenCache = null;
    throw error;
  }

  const nextToken = data.session?.access_token || null;
  if (nextToken && !hasCompactJwtSegments(nextToken)) {
    saveClientAuth(null, null);
    const { error: signOutError } = await supabase.auth.signOut({ scope: "local" });
    if (signOutError) throw signOutError;
    return null;
  }

  if (clientAccessTokenCache !== nextToken) clearAuthenticatedMaidPhotoCache();
  clientAccessTokenCache = nextToken;
  return clientAccessTokenCache;
};

export const getClientAuthHeaders = () => {
  const token = getClientToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};
