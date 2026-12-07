type RefreshToken = () => Promise<string | null>;
type PhotoRequest = {
  referenceCode: string;
  agencyId: number | string | undefined;
  photoIndex: number;
  variant: "card" | "profile";
  token: string;
  refreshToken: RefreshToken;
  cacheKey: string;
  resolve: (url: string) => void;
  reject: (error: Error) => void;
};

const MAX_CACHED_MAID_PHOTOS = 36;
const MAX_BATCH_SIZE = 12;
const cachedPhotos = new Map<string, string>();
const pendingPhotos = new Map<string, Promise<string>>();
const queuedPhotos = new Map<string, PhotoRequest>();
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let cacheGeneration = 0;

const photoCacheKey = (
  token: string,
  agencyId: number | string | undefined,
  referenceCode: string,
  photoIndex: number,
  variant: "card" | "profile",
) => `${token}:${agencyId ?? ""}:${referenceCode}:${photoIndex}:${variant}`;

const alternateVariant = (variant: "card" | "profile") => variant === "card" ? "profile" : "card";

const decodeDataUrlToObjectUrl = async (dataUrl: string) => {
  const blob = await (await fetch(dataUrl)).blob();
  const objectUrl = URL.createObjectURL(blob);
  try {
    const decoded = new Image();
    decoded.src = objectUrl;
    await decoded.decode();
    return objectUrl;
  } catch (error) {
    URL.revokeObjectURL(objectUrl);
    throw error;
  }
};

const runBatch = async (requests: PhotoRequest[]) => {
  const first = requests[0];
  if (!first) return;
  const generation = cacheGeneration;
  const send = (token: string) => fetch("/api/client/maids/photos-authenticated-batch", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      maids: requests.map(({ referenceCode, agencyId, photoIndex, variant }) => ({ referenceCode, agencyId, photoIndex, variant })),
    }),
    cache: "no-store",
  });

  try {
    let response = await send(first.token);
    if (response.status === 401) {
      const refreshedToken = await first.refreshToken().catch(() => null);
      if (refreshedToken) response = await send(refreshedToken);
    }
    if (!response.ok) throw new Error(`Could not load authenticated maid photos (${response.status})`);
    const data = await response.json() as { photos?: Record<string, string> };
    await Promise.all(requests.map(async (request) => {
      try {
        const dataUrl = data.photos?.[`${request.referenceCode}:${request.photoIndex}`]
          ?? (request.photoIndex === 0 ? data.photos?.[request.referenceCode] : undefined);
        if (!dataUrl) throw new Error("Maid photo is unavailable");
        const objectUrl = await decodeDataUrlToObjectUrl(dataUrl);
        if (generation !== cacheGeneration) {
          URL.revokeObjectURL(objectUrl);
          throw new Error("Photo session changed while the image was loading");
        }
        cachedPhotos.set(request.cacheKey, objectUrl);
        while (cachedPhotos.size > MAX_CACHED_MAID_PHOTOS) {
          const oldestKey = cachedPhotos.keys().next().value;
          if (!oldestKey) break;
          const oldestUrl = cachedPhotos.get(oldestKey);
          cachedPhotos.delete(oldestKey);
          if (oldestUrl) URL.revokeObjectURL(oldestUrl);
        }
        // Publish each card as soon as its own image is decoded. Waiting for
        // the slowest image in the batch kept every other card blank.
        request.resolve(objectUrl);
      } catch (error) {
        request.reject(error instanceof Error ? error : new Error("Could not decode maid photo"));
      }
    }));
  } catch (error) {
    const failure = error instanceof Error ? error : new Error("Could not load authenticated maid photo");
    requests.forEach((request) => request.reject(failure));
  } finally {
    requests.forEach(({ cacheKey }) => pendingPhotos.delete(cacheKey));
  }
};

const flushQueuedPhotos = () => {
  flushTimer = null;
  const requests = [...queuedPhotos.values()];
  queuedPhotos.clear();
  // Group by token so each batch uses one employer session. The brief queue
  // window coalesces photos revealed together as a results row enters view.
  const byToken = new Map<string, PhotoRequest[]>();
  requests.forEach((request) => {
    const group = byToken.get(request.token) ?? [];
    group.push(request);
    byToken.set(request.token, group);
  });
  for (const group of byToken.values()) {
    for (let offset = 0; offset < group.length; offset += MAX_BATCH_SIZE) {
      void runBatch(group.slice(offset, offset + MAX_BATCH_SIZE));
    }
  }
};

export const loadAuthenticatedMaidPhoto = (
  referenceCode: string,
  agencyId: number | string | undefined,
  token: string,
  refreshToken: RefreshToken,
  photoIndex = 0,
  variant: "card" | "profile" = "card",
) => {
  const cacheKey = photoCacheKey(token, agencyId, referenceCode, photoIndex, variant);
  const cached = cachedPhotos.get(cacheKey);
  if (cached) {
    cachedPhotos.delete(cacheKey);
    cachedPhotos.set(cacheKey, cached);
    return Promise.resolve(cached);
  }
  // Search cards and maid profiles show the same photo bytes at different
  // sizes. Reuse a decoded URL across those views to avoid another request
  // during the transition from search results into a profile.
  const siblingKey = photoCacheKey(token, agencyId, referenceCode, photoIndex, alternateVariant(variant));
  const siblingCached = cachedPhotos.get(siblingKey);
  if (siblingCached) {
    cachedPhotos.delete(siblingKey);
    cachedPhotos.set(siblingKey, siblingCached);
    return Promise.resolve(siblingCached);
  }
  const pending = pendingPhotos.get(cacheKey);
  if (pending) return pending;
  const siblingPending = pendingPhotos.get(siblingKey);
  if (siblingPending) return siblingPending;

  const promise = new Promise<string>((resolve, reject) => {
    queuedPhotos.set(cacheKey, { referenceCode, agencyId, photoIndex, variant, token, refreshToken, cacheKey, resolve, reject });
    if (!flushTimer) flushTimer = setTimeout(flushQueuedPhotos, 16);
  });
  pendingPhotos.set(cacheKey, promise);
  return promise;
};

export const clearAuthenticatedMaidPhotoCache = () => {
  cacheGeneration += 1;
  for (const objectUrl of cachedPhotos.values()) URL.revokeObjectURL(objectUrl);
  cachedPhotos.clear();
  pendingPhotos.clear();
  queuedPhotos.clear();
  if (flushTimer) clearTimeout(flushTimer);
  flushTimer = null;
};
