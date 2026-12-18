export interface FocusShieldConfig {
  enabled: boolean;
  blockedDomains: string[];
  eyeBreak202020: boolean;
  bypassUntilByDomain: Record<string, number>;
}

const STORAGE_KEY = 'imix_focus_shield_v1';

export const DEFAULT_DISTRACTION_DOMAINS: string[] = [
  'facebook.com',
  'tiktok.com',
  'youtube.com',
  'instagram.com',
  'x.com',
  'reddit.com',
  'shopee.vn',
];

export const DEFAULT_FOCUS_SHIELD: FocusShieldConfig = {
  enabled: false,
  blockedDomains: DEFAULT_DISTRACTION_DOMAINS,
  eyeBreak202020: false,
  bypassUntilByDomain: {},
};

export function loadFocusShield(): FocusShieldConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_FOCUS_SHIELD;
    const parsed = JSON.parse(raw) as Partial<FocusShieldConfig>;
    return {
      enabled: Boolean(parsed.enabled),
      blockedDomains:
        Array.isArray(parsed.blockedDomains) && parsed.blockedDomains.length > 0
          ? parsed.blockedDomains
          : DEFAULT_DISTRACTION_DOMAINS,
      eyeBreak202020: Boolean(parsed.eyeBreak202020),
      bypassUntilByDomain:
        parsed.bypassUntilByDomain && typeof parsed.bypassUntilByDomain === 'object'
          ? parsed.bypassUntilByDomain
          : {},
    };
  } catch {
    return DEFAULT_FOCUS_SHIELD;
  }
}

export function saveFocusShield(config: FocusShieldConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore storage errors
  }
}

export function matchBlockedDomain(url: string, config: FocusShieldConfig, nowMs = Date.now()): string | null {
  if (!config.enabled || !/^https?:\/\//i.test(url)) return null;
  try {
    const hostname = new URL(url).hostname.replace(/^www\./i, '').toLowerCase();
    for (const raw of config.blockedDomains) {
      const dom = raw.trim().replace(/^www\./i, '').toLowerCase();
      if (!dom) continue;
      if (hostname === dom || hostname.endsWith(`.${dom}`)) {
        const bypassUntil = config.bypassUntilByDomain[dom] || 0;
        if (bypassUntil > nowMs) return null;
        return dom;
      }
    }
  } catch {
    // ignore invalid URL
  }
  return null;
}
