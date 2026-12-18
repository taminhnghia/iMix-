import type { BookmarkItem } from '../types/browser';

export interface ParsedBookmarkInput {
  title: string;
  url: string;
  folder: string;
}

/**
 * Parses Netscape Bookmark HTML exported from Chrome, Edge, Coc Coc, Brave, Firefox, or Safari.
 * Also supports JSON bookmark backups.
 */
export function parseBookmarksFileContent(content: string): ParsedBookmarkInput[] {
  const trimmed = content.trim();
  if (!trimmed) return [];

  // JSON format fallback
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      const list = Array.isArray(parsed)
        ? parsed
        : Array.isArray((parsed as { bookmarks?: unknown[] }).bookmarks)
          ? (parsed as { bookmarks: unknown[] }).bookmarks
          : [];
      const results: ParsedBookmarkInput[] = [];
      const seen = new Set<string>();
      for (const item of list) {
        const rec = item as { title?: unknown; url?: unknown; folder?: unknown };
        if (typeof rec.url === 'string' && /^https?:\/\//i.test(rec.url.trim())) {
          const cleanUrl = rec.url.trim();
          const key = cleanUrl.toLowerCase();
          if (seen.has(key)) continue;
          seen.add(key);
          results.push({
            title:
              typeof rec.title === 'string' && rec.title.trim()
                ? rec.title.trim().slice(0, 120)
                : cleanUrl,
            url: cleanUrl,
            folder:
              typeof rec.folder === 'string' && rec.folder.trim()
                ? rec.folder.trim().slice(0, 50)
                : 'Đã nhập',
          });
        }
      }
      return results;
    } catch {
      return [];
    }
  }

  // Standard Netscape Bookmark HTML parser via DOMParser (safe, no script execution)
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(content, 'text/html');
    const links = Array.from(doc.querySelectorAll('a[href]'));
    const results: ParsedBookmarkInput[] = [];
    const seen = new Set<string>();

    for (const a of links) {
      const href = (a.getAttribute('href') || '').trim();
      if (!/^https?:\/\//i.test(href)) continue;
      const key = href.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);

      let folder = 'Đã nhập';
      const parentDl = a.closest('dl');
      const prevEl = parentDl?.previousElementSibling;
      if (prevEl && prevEl.tagName === 'H3' && prevEl.textContent?.trim()) {
        folder = prevEl.textContent.trim().slice(0, 50);
      }

      const title = (a.textContent || '').trim().slice(0, 120) || href;
      results.push({ title, url: href, folder });
      if (results.length >= 250) break;
    }

    return results;
  } catch {
    return [];
  }
}

/**
 * Generates a Chrome / Edge / Firefox compatible Netscape Bookmark HTML file and triggers download.
 */
export function exportBookmarksToHtml(bookmarks: BookmarkItem[]): void {
  const esc = (s: string) =>
    s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const byFolder = new Map<string, BookmarkItem[]>();
  for (const bm of bookmarks) {
    const folder = bm.folder || 'Chung';
    const arr = byFolder.get(folder) || [];
    arr.push(bm);
    byFolder.set(folder, arr);
  }

  const lines: string[] = [
    '<!DOCTYPE NETSCAPE-Bookmark-file-1>',
    '<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">',
    '<TITLE>iMix Browser Bookmarks</TITLE>',
    '<H1>iMix Browser Bookmarks</H1>',
    '<DL><p>',
  ];

  for (const [folder, items] of byFolder.entries()) {
    lines.push(`  <DT><H3>${esc(folder)}</H3>`);
    lines.push('  <DL><p>');
    for (const item of items) {
      const addDate = Math.floor((item.createdAtMs || Date.now()) / 1000);
      lines.push(
        `    <DT><A HREF="${esc(item.url)}" ADD_DATE="${addDate}">${esc(item.title)}</A>`
      );
    }
    lines.push('  </DL><p>');
  }

  lines.push('</DL><p>');

  const blob = new Blob([lines.join('\n')], { type: 'text/html;charset=utf-8' });
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = `imix-bookmarks-${new Date().toISOString().slice(0, 10)}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
}
