export type ScreenTimeCategory = 'work' | 'study' | 'entertainment' | 'other';

export interface ScreenTimeDayRecord {
  date: string; // YYYY-MM-DD
  domains: Record<string, number>; // domain -> seconds
}

export interface ScreenTimeStore {
  days: Record<string, ScreenTimeDayRecord>;
  overrides: Record<string, ScreenTimeCategory>;
  entertainmentLimitMinutes: number;
  limitEnabled: boolean;
}

const SCREEN_TIME_KEY = 'imix_screen_time_v1';

const WORK_HINTS = [
  'vinaoffice',
  'nexoerp',
  'viecai',
  'imix.asia',
  'roarcoffee',
  'docs.google',
  'sheets.google',
  'drive.google',
  'mail.google',
  'calendar.google',
  'outlook',
  'office.com',
  'slack.com',
  'teams.microsoft',
  'notion.so',
  'github.com',
  'gitlab.com',
  'figma.com',
  'trello.com',
  'jira',
  'linear.app',
  'zalo.me',
  'chat.zalo.me',
  'canva.com',
  'misa',
  'kiotviet',
  'sapo',
  'haravan',
  'nhanh.vn',
  'vista24',
];

const STUDY_HINTS = [
  'hochanh',
  'duolingo',
  'coursera',
  'udemy',
  'edx.org',
  'wikipedia.org',
  'stackoverflow.com',
  'developer.mozilla.org',
  'dictionary.cambridge.org',
  'oxfordlearnersdictionaries',
  'translate.google',
  'khanacademy',
  'leetcode',
  'hackerrank',
  'medium.com',
  'imix-flashcards',
];

const ENTERTAINMENT_HINTS = [
  'youtube.com',
  'youtu.be',
  'facebook.com',
  'fb.com',
  'tiktok.com',
  'instagram.com',
  'threads.net',
  'reddit.com',
  'netflix.com',
  'twitch.tv',
  'zingmp3.vn',
  'nhaccuatui',
  'spotify.com',
  'x.com',
  'twitter.com',
  'kenh14.vn',
  'genk.vn',
  'soha.vn',
  '24h.com.vn',
  'shopee.vn',
  'lazada.vn',
  'tiki.vn',
];

export function getTodayStamp(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function classifyDomain(
  domain: string,
  overrides: Record<string, ScreenTimeCategory> = {}
): ScreenTimeCategory {
  const clean = domain.toLowerCase().replace(/^www\./, '');
  if (overrides[clean]) return overrides[clean];
  if (WORK_HINTS.some((h) => clean.includes(h))) return 'work';
  if (STUDY_HINTS.some((h) => clean.includes(h))) return 'study';
  if (ENTERTAINMENT_HINTS.some((h) => clean.includes(h))) return 'entertainment';
  return 'other';
}

export function loadScreenTime(): ScreenTimeStore {
  try {
    const raw = localStorage.getItem(SCREEN_TIME_KEY);
    if (!raw) {
      return {
        days: {},
        overrides: {},
        entertainmentLimitMinutes: 60,
        limitEnabled: true,
      };
    }
    const parsed = JSON.parse(raw) as Partial<ScreenTimeStore>;
    return {
      days: parsed.days && typeof parsed.days === 'object' ? parsed.days : {},
      overrides: parsed.overrides && typeof parsed.overrides === 'object' ? parsed.overrides : {},
      entertainmentLimitMinutes: Math.max(10, Math.min(300, Number(parsed.entertainmentLimitMinutes) || 60)),
      limitEnabled: parsed.limitEnabled !== false,
    };
  } catch {
    return {
      days: {},
      overrides: {},
      entertainmentLimitMinutes: 60,
      limitEnabled: true,
    };
  }
}

export function saveScreenTime(store: ScreenTimeStore): void {
  try {
    // Keep only the most recent 14 days to keep storage super light
    const sortedDates = Object.keys(store.days).sort().slice(-14);
    const trimmedDays: Record<string, ScreenTimeDayRecord> = {};
    for (const d of sortedDates) {
      trimmedDays[d] = store.days[d];
    }
    localStorage.setItem(
      SCREEN_TIME_KEY,
      JSON.stringify({
        ...store,
        days: trimmedDays,
      })
    );
  } catch {
    // ignore storage errors
  }
}

export function addScreenTimeSeconds(
  store: ScreenTimeStore,
  domain: string,
  seconds: number
): ScreenTimeStore {
  const clean = domain.toLowerCase().replace(/^www\./, '').trim();
  if (!clean || seconds <= 0) return store;
  const today = getTodayStamp();
  const prevDay = store.days[today] || { date: today, domains: {} };
  const nextDomains = {
    ...prevDay.domains,
    [clean]: (prevDay.domains[clean] || 0) + seconds,
  };
  const next: ScreenTimeStore = {
    ...store,
    days: {
      ...store.days,
      [today]: {
        date: today,
        domains: nextDomains,
      },
    },
  };
  saveScreenTime(next);
  return next;
}

export function computeDayBreakdown(
  day: ScreenTimeDayRecord | undefined,
  overrides: Record<string, ScreenTimeCategory>
): {
  totalSeconds: number;
  byCategory: Record<ScreenTimeCategory, number>;
  topDomains: Array<{ domain: string; seconds: number; category: ScreenTimeCategory }>;
} {
  const byCategory: Record<ScreenTimeCategory, number> = {
    work: 0,
    study: 0,
    entertainment: 0,
    other: 0,
  };
  if (!day) {
    return { totalSeconds: 0, byCategory, topDomains: [] };
  }
  const entries = Object.entries(day.domains).map(([domain, seconds]) => {
    const category = classifyDomain(domain, overrides);
    byCategory[category] += seconds;
    return { domain, seconds, category };
  });
  entries.sort((a, b) => b.seconds - a.seconds);
  const totalSeconds = Object.values(byCategory).reduce((acc, n) => acc + n, 0);
  return { totalSeconds, byCategory, topDomains: entries };
}

export function formatDurationShort(totalSeconds: number): string {
  if (totalSeconds < 60) return `${Math.max(0, Math.round(totalSeconds))} giây`;
  const totalMinutes = Math.round(totalSeconds / 60);
  if (totalMinutes < 60) return `${totalMinutes} phút`;
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return mins > 0 ? `${hours}g ${mins}p` : `${hours} giờ`;
}

export const CATEGORY_META: Record<
  ScreenTimeCategory,
  { label: string; colorClass: string; badgeClass: string }
> = {
  work: {
    label: 'Công việc',
    colorClass: 'bg-sky-500',
    badgeClass: 'bg-sky-500/12 text-sky-700 dark:text-sky-300',
  },
  study: {
    label: 'Học tập',
    colorClass: 'bg-emerald-500',
    badgeClass: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
  },
  entertainment: {
    label: 'Giải trí',
    colorClass: 'bg-rose-500',
    badgeClass: 'bg-rose-500/12 text-rose-700 dark:text-rose-300',
  },
  other: {
    label: 'Khác',
    colorClass: 'bg-slate-400',
    badgeClass: 'bg-slate-500/12 text-slate-600 dark:text-slate-300',
  },
};
