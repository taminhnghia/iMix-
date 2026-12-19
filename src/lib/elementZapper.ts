// Element Zapper — Per-domain cosmetic CSS selector blocker persisted in localStorage.
// Strictly sanitizes CSS selectors so injected rules can never break out or inject scripts.

const STORAGE_KEY = 'imix_zapper_rules_v1';
const MAX_RULES_PER_DOMAIN = 60;
const MAX_SELECTOR_LEN = 180;

// Allowlist safe CSS selector characters (blocks {, }, ;, \, @, <, >, javascript:, url(), expression())
const SAFE_SELECTOR_REGEX = /^[a-zA-Z0-9_#.:\-\s>+~\[\]="'()]+$/;

export function sanitizeZapperSelector(raw: string): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().replace(/\s+/g, ' ');
  if (!trimmed || trimmed.length > MAX_SELECTOR_LEN) return null;
  if (!SAFE_SELECTOR_REGEX.test(trimmed)) return null;
  const lower = trimmed.toLowerCase();
  if (
    lower.includes('url(') ||
    lower.includes('expression(') ||
    lower.includes('@import') ||
    lower.includes('javascript:') ||
    lower.includes('behavior:')
  ) {
    return null;
  }
  // Never allow hiding root structural elements accidentally
  if (/^(html|body|head|\*|:root)$/i.test(trimmed)) return null;
  return trimmed;
}

export function normalizeZapperDomain(urlOrDomain: string): string {
  if (!urlOrDomain) return '';
  try {
    const host = urlOrDomain.includes('://')
      ? new URL(urlOrDomain).hostname
      : urlOrDomain.split('/')[0];
    return host.toLowerCase().replace(/^www\./, '').trim();
  } catch {
    return '';
  }
}

type ZapperMap = Record<string, string[]>;

function loadZapperMap(): ZapperMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: ZapperMap = {};
    for (const [domain, list] of Object.entries(parsed)) {
      if (typeof domain !== 'string' || !Array.isArray(list)) continue;
      const safeList = list
        .map((s) => sanitizeZapperSelector(String(s)))
        .filter((s): s is string => Boolean(s))
        .slice(0, MAX_RULES_PER_DOMAIN);
      if (safeList.length > 0) {
        out[domain] = safeList;
      }
    }
    return out;
  } catch {
    return {};
  }
}

function saveZapperMap(map: ZapperMap): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore quota errors
  }
}

export function getDomainZapperRules(urlOrDomain: string): string[] {
  const domain = normalizeZapperDomain(urlOrDomain);
  if (!domain) return [];
  const map = loadZapperMap();
  return map[domain] || [];
}

export function addDomainZapperRule(urlOrDomain: string, selector: string): string[] {
  const domain = normalizeZapperDomain(urlOrDomain);
  const safe = sanitizeZapperSelector(selector);
  if (!domain || !safe) return getDomainZapperRules(urlOrDomain);
  const map = loadZapperMap();
  const current = map[domain] || [];
  if (!current.includes(safe)) {
    map[domain] = [...current, safe].slice(-MAX_RULES_PER_DOMAIN);
    saveZapperMap(map);
  }
  return map[domain] || [];
}

export function undoLastDomainZapperRule(urlOrDomain: string): string[] {
  const domain = normalizeZapperDomain(urlOrDomain);
  if (!domain) return [];
  const map = loadZapperMap();
  const current = map[domain] || [];
  if (current.length === 0) return [];
  const next = current.slice(0, -1);
  if (next.length === 0) {
    delete map[domain];
  } else {
    map[domain] = next;
  }
  saveZapperMap(map);
  return next;
}

export function clearDomainZapperRules(urlOrDomain: string): string[] {
  const domain = normalizeZapperDomain(urlOrDomain);
  if (!domain) return [];
  const map = loadZapperMap();
  if (map[domain]) {
    delete map[domain];
    saveZapperMap(map);
  }
  return [];
}

export function getTotalZapperRuleCount(): number {
  const map = loadZapperMap();
  return Object.values(map).reduce((sum, list) => sum + list.length, 0);
}
