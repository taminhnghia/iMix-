import type { BookmarkItem, BrowserSettings, QuickNoteItem } from '../types/browser';
import type { FlashcardItem, FlashcardStreak } from './flashcards';
import type { BrowserProfile } from './profiles';

export interface ImixBackupBundle {
  format: 'imix-browser-backup';
  schemaVersion: 1;
  exportedAt: string;
  appVersion: string;
  data: {
    settings?: Partial<BrowserSettings>;
    bookmarks?: BookmarkItem[];
    flashcards?: FlashcardItem[];
    flashcardStreak?: FlashcardStreak;
    notes?: QuickNoteItem[];
    profiles?: BrowserProfile[];
    snippets?: unknown[];
    autofillProfiles?: unknown[];
    rssFeeds?: unknown[];
    pinnedTools?: string[];
  };
}

export function collectLocalBackupExtras(): Pick<
  ImixBackupBundle['data'],
  'snippets' | 'autofillProfiles' | 'rssFeeds' | 'pinnedTools'
> {
  const safeParse = <T,>(key: string, fallback: T): T => {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  };
  return {
    snippets: safeParse<unknown[]>('imix_snippets_vault_v1', []),
    autofillProfiles: safeParse<unknown[]>('imix_autofill_vault_v1', []),
    rssFeeds: safeParse<unknown[]>('imix_rss_feeds_v1', []),
    pinnedTools: safeParse<string[]>('imix_pinned_tools_v1', []),
  };
}

export function exportFullImixBackup(input: {
  settings: BrowserSettings;
  bookmarks: BookmarkItem[];
  flashcards: FlashcardItem[];
  flashcardStreak: FlashcardStreak;
  notes: QuickNoteItem[];
  profiles: BrowserProfile[];
}): { fileName: string; totalRecords: number } {
  const extras = collectLocalBackupExtras();
  const bundle: ImixBackupBundle = {
    format: 'imix-browser-backup',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    appVersion: '2.2.0',
    data: {
      settings: input.settings,
      bookmarks: input.bookmarks,
      flashcards: input.flashcards,
      flashcardStreak: input.flashcardStreak,
      notes: input.notes,
      profiles: input.profiles,
      ...extras,
    },
  };

  const stamp = new Date().toISOString().slice(0, 10);
  const fileName = `imix-browser-backup-${stamp}.imix-backup.json`;
  const blob = new Blob([JSON.stringify(bundle, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  const totalRecords =
    input.bookmarks.length +
    input.flashcards.length +
    input.notes.length +
    input.profiles.length +
    (extras.snippets?.length || 0) +
    (extras.autofillProfiles?.length || 0) +
    (extras.rssFeeds?.length || 0);

  return { fileName, totalRecords };
}

export function parseImixBackupFile(rawText: string): ImixBackupBundle['data'] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('File sao lưu không đúng định dạng JSON.');
  }
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Nội dung file sao lưu không hợp lệ.');
  }
  const obj = parsed as Partial<ImixBackupBundle>;
  if (obj.format !== 'imix-browser-backup' || !obj.data || typeof obj.data !== 'object') {
    throw new Error('File này không phải file sao lưu của iMix Browser (.imix-backup.json).');
  }
  return obj.data;
}

export function restoreLocalBackupExtras(data: ImixBackupBundle['data']): void {
  try {
    if (Array.isArray(data.snippets)) {
      localStorage.setItem('imix_snippets_vault_v1', JSON.stringify(data.snippets.slice(0, 200)));
    }
    if (Array.isArray(data.autofillProfiles)) {
      localStorage.setItem(
        'imix_autofill_vault_v1',
        JSON.stringify(data.autofillProfiles.slice(0, 100))
      );
    }
    if (Array.isArray(data.rssFeeds)) {
      localStorage.setItem('imix_rss_feeds_v1', JSON.stringify(data.rssFeeds.slice(0, 100)));
    }
    if (Array.isArray(data.pinnedTools)) {
      localStorage.setItem(
        'imix_pinned_tools_v1',
        JSON.stringify(data.pinnedTools.filter((s) => typeof s === 'string').slice(0, 4))
      );
    }
  } catch {
    // ignore storage quota errors
  }
}
