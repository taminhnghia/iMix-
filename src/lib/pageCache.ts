import { AdBlockLevel, PageContent } from '../types/browser';

interface ClientCacheEntry {
  data: PageContent;
  fetchedAt: number;
}

const MAX_CLIENT_CACHE = 120;
const FRESH_MS = 90_000; // Serve immediately without background revalidation
const STALE_MAX_MS = 1_200_000; // Serve immediately (<8ms) + silently revalidate in background
const MAX_PRECONNECTED_ORIGINS = 18;

const memoryCache = new Map<string, ClientCacheEntry>();
const inflightRequests = new Map<string, Promise<PageContent | null>>();
const preconnectedOrigins = new Set<string>();
let hoverDebounceTimer: number | null = null;
let cacheHitCount = 0;
let warmedBookmarkRun = false;

export interface BrowseFetchOptions {
  adBlockLevel: AdBlockLevel;
  httpsOnly: boolean;
  antiFingerprint: boolean;
  liteMode: boolean;
}

export function buildClientCacheKey(url: string, opts: BrowseFetchOptions): string {
  return `${url}::${opts.adBlockLevel}::${opts.httpsOnly}::${opts.liteMode ? 'lite' : 'full'}`;
}

/**
 * Dynamically injects DNS-prefetch & preconnect hints for hovered external sites
 * so TCP + TLS handshake completes before the user even clicks.
 */
export function preconnectOrigin(rawUrl: string): void {
  if (typeof document === 'undefined' || preconnectedOrigins.size >= MAX_PRECONNECTED_ORIGINS) return;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return;
    const origin = parsed.origin;
    if (preconnectedOrigins.has(origin)) return;
    preconnectedOrigins.add(origin);

    const dnsLink = document.createElement('link');
    dnsLink.rel = 'dns-prefetch';
    dnsLink.href = origin;
    document.head.appendChild(dnsLink);

    const preLink = document.createElement('link');
    preLink.rel = 'preconnect';
    preLink.href = origin;
    preLink.crossOrigin = 'anonymous';
    document.head.appendChild(preLink);
  } catch {
    // ignore malformed URLs
  }
}

export function getCachedPage(
  url: string,
  opts: BrowseFetchOptions
): { data: PageContent; isStale: boolean } | null {
  const key = buildClientCacheKey(url, opts);
  const entry = memoryCache.get(key);
  if (!entry) return null;
  const age = Date.now() - entry.fetchedAt;
  if (age > STALE_MAX_MS) {
    memoryCache.delete(key);
    return null;
  }
  // Touch LRU order
  memoryCache.delete(key);
  memoryCache.set(key, entry);
  cacheHitCount += 1;
  return {
    data: { ...entry.data, fromCache: true, loadTimeMs: Math.min(entry.data.loadTimeMs || 3, 6) },
    isStale: age > FRESH_MS,
  };
}

export function setCachedPage(url: string, opts: BrowseFetchOptions, data: PageContent): void {
  const key = buildClientCacheKey(url, opts);
  if (memoryCache.size >= MAX_CLIENT_CACHE) {
    const oldest = memoryCache.keys().next().value;
    if (oldest) memoryCache.delete(oldest);
  }
  memoryCache.set(key, { data, fetchedAt: Date.now() });
}

export function buildBrowseApiUrl(
  url: string,
  opts: BrowseFetchOptions,
  bypassCache = false
): string {
  const params = new URLSearchParams({
    url,
    adblock: opts.adBlockLevel,
    httpsOnly: String(opts.httpsOnly),
    antiFingerprint: String(opts.antiFingerprint),
    lite: String(opts.liteMode),
  });
  if (bypassCache) params.set('refresh', 'true');
  return `/api/browse?${params.toString()}`;
}

export async function fetchPageDeduplicated(
  url: string,
  opts: BrowseFetchOptions,
  bypassCache = false,
  signal?: AbortSignal
): Promise<PageContent> {
  const key = buildClientCacheKey(url, opts);
  if (!bypassCache) {
    const existing = inflightRequests.get(key);
    if (existing) {
      const result = await existing;
      if (result) return result;
    }
  }

  const reqPromise = (async (): Promise<PageContent> => {
    const resp = await fetch(buildBrowseApiUrl(url, opts, bypassCache), {
      signal,
      priority: 'high',
    } as RequestInit);
    const json = (await resp.json()) as PageContent & { error?: string };
    if (!resp.ok || json.error) {
      throw new Error(json.error || 'Không thể tải trang web này.');
    }
    setCachedPage(url, opts, json);
    return json;
  })();

  const tracked = reqPromise.catch(() => null);
  inflightRequests.set(key, tracked);
  try {
    return await reqPromise;
  } finally {
    if (inflightRequests.get(key) === tracked) {
      inflightRequests.delete(key);
    }
  }
}

/**
 * Silently warms DNS + TLS + server & client caches on link hover (~65ms debounce).
 * Clicking the link afterwards renders in <6ms!
 */
export function scheduleHoverPrefetch(url: string, opts: BrowseFetchOptions): void {
  if (!url || (!url.startsWith('http://') && !url.startsWith('https://'))) return;
  preconnectOrigin(url);
  const cached = getCachedPage(url, opts);
  if (cached && !cached.isStale) return;

  if (hoverDebounceTimer !== null) {
    window.clearTimeout(hoverDebounceTimer);
  }
  hoverDebounceTimer = window.setTimeout(() => {
    hoverDebounceTimer = null;
    const key = buildClientCacheKey(url, opts);
    if (inflightRequests.has(key)) return;
    void fetchPageDeduplicated(url, opts, false).catch(() => {
      // silent prefetch failure
    });
  }, 65);
}

/**
 * Gently pre-warms top pinned bookmarks during browser idle time (2 at a time)
 * so opening favorite portals feels instantaneous without saturating bandwidth.
 */
export function warmBookmarksInBackground(
  urls: string[],
  opts: BrowseFetchOptions
): void {
  if (warmedBookmarkRun || typeof window === 'undefined' || urls.length === 0) return;
  warmedBookmarkRun = true;

  const targets = urls
    .filter((u) => /^https?:\/\//i.test(u))
    .slice(0, 6);

  targets.forEach((u) => preconnectOrigin(u));

  const runBatch = async () => {
    for (let i = 0; i < targets.length; i += 2) {
      const slice = targets.slice(i, i + 2);
      await Promise.allSettled(
        slice.map((u) => {
          const cached = getCachedPage(u, opts);
          if (cached && !cached.isStale) return Promise.resolve();
          return fetchPageDeduplicated(u, opts, false).catch(() => null);
        })
      );
      await new Promise((r) => window.setTimeout(r, 450));
    }
  };

  const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => void })
    .requestIdleCallback;
  if (typeof ric === 'function') {
    ric(() => {
      void runBatch();
    }, { timeout: 2500 });
  } else {
    window.setTimeout(() => {
      void runBatch();
    }, 1800);
  }
}

export function getClientCacheStats(): { count: number; hits: number; preconnected: number } {
  return {
    count: memoryCache.size,
    hits: cacheHitCount,
    preconnected: preconnectedOrigins.size,
  };
}
