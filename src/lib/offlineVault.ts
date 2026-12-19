// Offline Reading Vault — IndexedDB storage for full articles & clean-web pages
// Allows reading saved pages completely offline and adding them to the Listen Queue.

export interface OfflineArticle {
  id: string;
  url: string;
  title: string;
  domain: string;
  excerpt: string;
  textContent: string;
  htmlContent: string;
  readingMinutes: number;
  savedAt: number;
}

const DB_NAME = 'imix_offline_vault_v1';
const DB_VERSION = 1;
const STORE_NAME = 'articles';

function openVaultDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB không khả dụng trên trình duyệt này.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('by_url', 'url', { unique: false });
        store.createIndex('by_savedAt', 'savedAt', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Không thể mở kho lưu trữ Offline.'));
  });
}

export function extractDomainFromUrl(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return 'web';
  }
}

export function stripHtmlToCleanText(html: string): string {
  if (!html) return '';
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    doc.querySelectorAll('script, style, noscript, iframe, svg').forEach((el) => el.remove());
    return (doc.body?.textContent || '')
      .replace(/\s+/g, ' ')
      .trim();
  } catch {
    return html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }
}

export function sanitizeOfflineHtml(html: string): string {
  if (!html) return '';
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    // Remove potentially unsafe tags
    doc.querySelectorAll('script, iframe, object, embed, form, meta, link[rel="import"]').forEach((el) => el.remove());
    // Strip inline event handlers and javascript: URLs
    const all = doc.body?.querySelectorAll('*') || [];
    all.forEach((el) => {
      for (const attr of Array.from(el.attributes)) {
        const name = attr.name.toLowerCase();
        const val = attr.value.trim().toLowerCase();
        if (name.startsWith('on') || val.startsWith('javascript:') || val.startsWith('data:text/html')) {
          el.removeAttribute(attr.name);
        }
      }
    });
    return doc.body?.innerHTML || '';
  } catch {
    return '';
  }
}

export function estimateReadingMinutes(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

export async function saveOfflineArticle(input: {
  url: string;
  title: string;
  htmlContent?: string;
  textContent?: string;
}): Promise<OfflineArticle> {
  const cleanHtml = sanitizeOfflineHtml(input.htmlContent || '');
  const cleanText = (input.textContent && input.textContent.trim().length > 20)
    ? input.textContent.trim()
    : stripHtmlToCleanText(cleanHtml);

  const excerpt = cleanText.slice(0, 220).trim();
  const domain = extractDomainFromUrl(input.url);
  const readingMinutes = estimateReadingMinutes(cleanText);

  const db = await openVaultDb();
  try {
    // Check if an article with the same URL already exists so we update instead of duplicating
    const existing = await new Promise<OfflineArticle | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const idx = tx.objectStore(STORE_NAME).index('by_url');
      const req = idx.get(input.url);
      req.onsuccess = () => resolve(req.result as OfflineArticle | undefined);
      req.onerror = () => reject(req.error);
    });

    const article: OfflineArticle = {
      id: existing?.id || `off-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      url: input.url,
      title: (input.title || domain).trim().slice(0, 220),
      domain,
      excerpt,
      textContent: cleanText.slice(0, 120_000),
      htmlContent: cleanHtml.slice(0, 450_000),
      readingMinutes,
      savedAt: Date.now(),
    };

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(article);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });

    return article;
  } finally {
    db.close();
  }
}

export async function listOfflineArticles(): Promise<OfflineArticle[]> {
  try {
    const db = await openVaultDb();
    try {
      return await new Promise<OfflineArticle[]>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).getAll();
        req.onsuccess = () => {
          const items = (req.result as OfflineArticle[]) || [];
          items.sort((a, b) => b.savedAt - a.savedAt);
          resolve(items);
        };
        req.onerror = () => reject(req.error);
      });
    } finally {
      db.close();
    }
  } catch {
    return [];
  }
}

export async function getOfflineArticle(id: string): Promise<OfflineArticle | null> {
  try {
    const db = await openVaultDb();
    try {
      return await new Promise<OfflineArticle | null>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(id);
        req.onsuccess = () => resolve((req.result as OfflineArticle) || null);
        req.onerror = () => reject(req.error);
      });
    } finally {
      db.close();
    }
  } catch {
    return null;
  }
}

export async function deleteOfflineArticle(id: string): Promise<void> {
  const db = await openVaultDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function isUrlSavedOffline(url: string): Promise<boolean> {
  if (!url) return false;
  try {
    const db = await openVaultDb();
    try {
      return await new Promise<boolean>((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const idx = tx.objectStore(STORE_NAME).index('by_url');
        const req = idx.get(url);
        req.onsuccess = () => resolve(Boolean(req.result));
        req.onerror = () => resolve(false);
      });
    } finally {
      db.close();
    }
  } catch {
    return false;
  }
}
