import type { BookmarkItem, BrowserSettings, QuickNoteItem } from '../types/browser';
import type { FlashcardDeck, FlashcardItem } from './flashcards';
import type { AutofillProfile } from './autofillVault';
import { sanitizeZapperSelector } from './elementZapper';

export const BACKUP_SCHEMA = 'imix-browser-backup-v1' as const;
const MAX_BACKUP_BYTES = 2 * 1024 * 1024; // 2 MB strict safety limit

const VALID_DECKS: FlashcardDeck[] = [
  'Giao tiếp',
  'Công việc',
  'Công nghệ',
  'Từ web',
  'ERP & Kế toán',
  'IT & AI',
  'IELTS',
];

export type BackupNoteItem = QuickNoteItem;

export interface BackupQuickTaskItem {
  id: string;
  text: string;
  done: boolean;
}

export interface ImixBrowserBackup {
  schema: typeof BACKUP_SCHEMA;
  exportedAt: number;
  appVersion: string;
  bookmarks: Array<{ title: string; url: string; folder: string }>;
  flashcards: FlashcardItem[];
  notes: BackupNoteItem[];
  autofillProfiles: AutofillProfile[];
  zapperRules: Record<string, string[]>;
  quickTasks: BackupQuickTaskItem[];
  settings?: Partial<BrowserSettings>;
}

const ZAPPER_KEY = 'imix_zapper_rules_v1';
const QUICK_TASKS_KEY = 'imix_quick_tasks_v1';

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function isSafeHttpUrl(url: unknown): url is string {
  if (typeof url !== 'string') return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function getLocalZapperRuleCount(): number {
  const map = safeReadJson<Record<string, string[]>>(ZAPPER_KEY, {});
  return Object.values(map).reduce((acc, list) => acc + (Array.isArray(list) ? list.length : 0), 0);
}

export function buildBrowserBackupPayload(input: {
  bookmarks: BookmarkItem[];
  flashcards: FlashcardItem[];
  notes: BackupNoteItem[];
  autofillProfiles: AutofillProfile[];
  settings?: Partial<BrowserSettings>;
}): ImixBrowserBackup {
  const zapperRules = safeReadJson<Record<string, string[]>>(ZAPPER_KEY, {});
  const quickTasks = safeReadJson<BackupQuickTaskItem[]>(QUICK_TASKS_KEY, []);

  return {
    schema: BACKUP_SCHEMA,
    exportedAt: Date.now(),
    appVersion: '2.2.0',
    bookmarks: input.bookmarks
      .filter((b) => isSafeHttpUrl(b.url))
      .map((b) => ({
        title: String(b.title || '').slice(0, 180),
        url: b.url.trim(),
        folder: String(b.folder || 'Lối tắt').slice(0, 60),
      })),
    flashcards: input.flashcards.slice(0, 1000),
    notes: input.notes.slice(0, 500),
    autofillProfiles: input.autofillProfiles.slice(0, 100),
    zapperRules,
    quickTasks: Array.isArray(quickTasks) ? quickTasks.slice(0, 100) : [],
    settings: input.settings,
  };
}

export function triggerBackupDownload(payload: ImixBrowserBackup): void {
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateStr = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `imix-backup-${dateStr}.imix-backup.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseAndValidateBackup(rawText: string): {
  ok: true;
  data: ImixBrowserBackup;
} | {
  ok: false;
  error: string;
} {
  if (!rawText || rawText.length > MAX_BACKUP_BYTES) {
    return { ok: false, error: 'Tệp sao lưu quá lớn (tối đa 2MB) hoặc rỗng.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'Tệp không phải định dạng JSON hợp lệ.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Cấu trúc tệp sao lưu không hợp lệ.' };
  }

  const obj = parsed as Record<string, unknown>;
  if (obj.schema !== BACKUP_SCHEMA) {
    return { ok: false, error: 'Tệp này không phải bản sao lưu chuẩn của iMix Browser.' };
  }

  // Validate Bookmarks
  const rawBookmarks = Array.isArray(obj.bookmarks) ? obj.bookmarks : [];
  const bookmarks = rawBookmarks
    .filter((b): b is Record<string, unknown> => Boolean(b && typeof b === 'object'))
    .filter((b) => isSafeHttpUrl(b.url))
    .map((b) => ({
      title: String(b.title || b.url).trim().slice(0, 180),
      url: String(b.url).trim(),
      folder: String(b.folder || 'Lối tắt').trim().slice(0, 60) || 'Lối tắt',
    }))
    .slice(0, 1000);

  // Validate Flashcards
  const rawCards = Array.isArray(obj.flashcards) ? obj.flashcards : [];
  const flashcards: FlashcardItem[] = rawCards
    .filter((c): c is Record<string, unknown> => Boolean(c && typeof c === 'object'))
    .map((c, idx) => {
      const rawDeck = typeof c.deck === 'string' ? c.deck : '';
      const deck: FlashcardDeck = (VALID_DECKS as string[]).includes(rawDeck)
        ? (rawDeck as FlashcardDeck)
        : 'Từ web';
      const nextReviewAtMs =
        typeof c.nextReviewAtMs === 'number'
          ? c.nextReviewAtMs
          : typeof c.nextReviewAt === 'number'
          ? c.nextReviewAt
          : Date.now();
      const createdAtMs =
        typeof c.createdAtMs === 'number'
          ? c.createdAtMs
          : typeof c.createdAt === 'number'
          ? c.createdAt
          : Date.now();
      return {
        id: typeof c.id === 'string' && c.id.trim() ? c.id.trim().slice(0, 80) : `fc-imp-${Date.now()}-${idx}`,
        frontEn: String(c.frontEn || '').trim().slice(0, 140),
        backVi: String(c.backVi || '').trim().slice(0, 260),
        phonetic: typeof c.phonetic === 'string' ? c.phonetic.trim().slice(0, 80) : undefined,
        exampleEn: typeof c.exampleEn === 'string' ? c.exampleEn.trim().slice(0, 280) : undefined,
        deck,
        sourceUrl: isSafeHttpUrl(c.sourceUrl) ? c.sourceUrl : undefined,
        box: typeof c.box === 'number' && c.box >= 0 && c.box <= 4 ? Math.round(c.box) : 0,
        intervalDays: typeof c.intervalDays === 'number' && c.intervalDays >= 0 ? Math.round(c.intervalDays) : 0,
        nextReviewAtMs,
        createdAtMs,
        reviewCount: typeof c.reviewCount === 'number' ? Math.max(0, Math.round(c.reviewCount)) : 0,
      };
    })
    .filter((c) => c.frontEn && c.backVi)
    .slice(0, 1000);

  // Validate Notes
  const rawNotes = Array.isArray(obj.notes) ? obj.notes : [];
  const notes: BackupNoteItem[] = rawNotes
    .filter((n): n is Record<string, unknown> => Boolean(n && typeof n === 'object'))
    .map((n, idx) => ({
      id: typeof n.id === 'string' && n.id.trim() ? n.id.trim().slice(0, 80) : `note-imp-${Date.now()}-${idx}`,
      title: String(n.title || 'Ghi chú').trim().slice(0, 140),
      content: String(n.content || '').trim().slice(0, 8000),
      sourceUrl: isSafeHttpUrl(n.sourceUrl) ? n.sourceUrl : isSafeHttpUrl(n.url) ? n.url : undefined,
      sourceTitle: typeof n.sourceTitle === 'string' ? n.sourceTitle.trim().slice(0, 160) : undefined,
      updatedAtMs:
        typeof n.updatedAtMs === 'number'
          ? n.updatedAtMs
          : typeof n.updatedAt === 'number'
          ? n.updatedAt
          : Date.now(),
    }))
    .filter((n) => n.content || n.title)
    .slice(0, 500);

  // Validate Autofill Profiles
  const rawProfiles = Array.isArray(obj.autofillProfiles) ? obj.autofillProfiles : [];
  const autofillProfiles: AutofillProfile[] = rawProfiles
    .filter((p): p is Record<string, unknown> => Boolean(p && typeof p === 'object'))
    .map((p, idx) => ({
      id: typeof p.id === 'string' && p.id.trim() ? p.id.trim().slice(0, 80) : `af-imp-${Date.now()}-${idx}`,
      label: String(p.label || 'Hồ sơ').trim().slice(0, 100),
      type: (p.type === 'business' ? 'business' : 'personal') as AutofillProfile['type'],
      fullName: String(p.fullName || '').slice(0, 120),
      companyName: String(p.companyName || '').slice(0, 180),
      taxId: String(p.taxId || '').slice(0, 40),
      email: String(p.email || '').slice(0, 120),
      phone: String(p.phone || '').slice(0, 40),
      address: String(p.address || '').slice(0, 260),
      bankName: String(p.bankName || '').slice(0, 100),
      bankAccount: String(p.bankAccount || '').slice(0, 60),
      bankOwner: String(p.bankOwner || '').slice(0, 120),
      website: isSafeHttpUrl(p.website) ? p.website : '',
      updatedAtMs: typeof p.updatedAtMs === 'number' ? p.updatedAtMs : Date.now(),
    }))
    .filter((p) => Boolean(p.label))
    .slice(0, 100);

  // Validate Zapper Rules (strict selector sanitization!)
  const zapperRules: Record<string, string[]> = {};
  if (obj.zapperRules && typeof obj.zapperRules === 'object' && !Array.isArray(obj.zapperRules)) {
    for (const [domain, selectors] of Object.entries(obj.zapperRules as Record<string, unknown>)) {
      const cleanDomain = domain.trim().toLowerCase().slice(0, 120);
      if (!cleanDomain || !/^[a-z0-9.-]+$/i.test(cleanDomain) || !Array.isArray(selectors)) continue;
      const safeSelectors = selectors
        .map((s) => (typeof s === 'string' ? sanitizeZapperSelector(s) : null))
        .filter((s): s is string => Boolean(s))
        .slice(0, 50);
      if (safeSelectors.length > 0) {
        zapperRules[cleanDomain] = safeSelectors;
      }
    }
  }

  // Validate Quick Tasks
  const rawTasks = Array.isArray(obj.quickTasks) ? obj.quickTasks : [];
  const quickTasks: BackupQuickTaskItem[] = rawTasks
    .filter((t): t is Record<string, unknown> => Boolean(t && typeof t === 'object'))
    .map((t, idx) => ({
      id: typeof t.id === 'string' && t.id.trim() ? t.id.trim().slice(0, 80) : `task-imp-${Date.now()}-${idx}`,
      text: String(t.text || '').trim().slice(0, 160),
      done: Boolean(t.done),
    }))
    .filter((t) => Boolean(t.text))
    .slice(0, 100);

  return {
    ok: true,
    data: {
      schema: BACKUP_SCHEMA,
      exportedAt: typeof obj.exportedAt === 'number' ? obj.exportedAt : Date.now(),
      appVersion: typeof obj.appVersion === 'string' ? obj.appVersion.slice(0, 20) : '2.2.0',
      bookmarks,
      flashcards,
      notes,
      autofillProfiles,
      zapperRules,
      quickTasks,
    },
  };
}

export function applyLocalBackupExtras(
  zapperRules: Record<string, string[]>,
  quickTasks: BackupQuickTaskItem[],
  mode: 'merge' | 'replace'
): void {
  try {
    if (mode === 'replace') {
      localStorage.setItem(ZAPPER_KEY, JSON.stringify(zapperRules));
      localStorage.setItem(QUICK_TASKS_KEY, JSON.stringify(quickTasks));
    } else {
      const existingZapper = safeReadJson<Record<string, string[]>>(ZAPPER_KEY, {});
      const mergedZapper: Record<string, string[]> = { ...existingZapper };
      for (const [dom, list] of Object.entries(zapperRules)) {
        const cur = Array.isArray(mergedZapper[dom]) ? mergedZapper[dom] : [];
        mergedZapper[dom] = Array.from(new Set([...cur, ...list])).slice(0, 50);
      }
      localStorage.setItem(ZAPPER_KEY, JSON.stringify(mergedZapper));

      const existingTasks = safeReadJson<BackupQuickTaskItem[]>(QUICK_TASKS_KEY, []);
      const seenTexts = new Set(existingTasks.map((t) => t.text.toLowerCase()));
      const mergedTasks = [
        ...existingTasks,
        ...quickTasks.filter((t) => !seenTexts.has(t.text.toLowerCase())),
      ].slice(0, 100);
      localStorage.setItem(QUICK_TASKS_KEY, JSON.stringify(mergedTasks));
    }
  } catch {
    // ignore storage quota errors
  }
}
