// Continuous Listen Queue — Podcast-style playlist for Web Speech API audio reading
// Persists queue items in localStorage so users can listen to multiple articles hands-free.

export interface ListenQueueItem {
  id: string;
  title: string;
  url: string;
  domain: string;
  text: string;
  addedAt: number;
  lang?: 'vi-VN' | 'en-US';
}

const STORAGE_KEY = 'imix_listen_queue_v1';
const MAX_ITEMS = 40;
const MAX_TEXT_CHARS = 30_000;

export function detectSpeechLang(text: string): 'vi-VN' | 'en-US' {
  // Vietnamese diacritics check
  const viMatches = text.match(/[ăâđêôơưàáạảãằắặẳẵầấậẩẫèéẹẻẽềếệểễìíịỉĩòóọỏõồốộổỗờớợởỡùúụủũừứựửữỳýỵỷỹ]/gi);
  return viMatches && viMatches.length >= 6 ? 'vi-VN' : 'en-US';
}

export function extractDomainSafe(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return 'iMix Audio';
  }
}

export function normalizeSpeechText(raw: string): string {
  return (raw || '')
    .replace(/\s+/g, ' ')
    .replace(/https?:\/\/\S+/gi, '')
    .trim()
    .slice(0, MAX_TEXT_CHARS);
}

export function splitIntoSpeechChunks(text: string, maxLen = 240): string[] {
  const clean = normalizeSpeechText(text);
  if (!clean) return [];
  const sentences = clean.split(/(?<=[.!?…;\n])\s+/);
  const chunks: string[] = [];
  let buffer = '';

  for (const s of sentences) {
    const part = s.trim();
    if (!part) continue;
    if ((buffer + ' ' + part).trim().length <= maxLen) {
      buffer = (buffer + ' ' + part).trim();
    } else {
      if (buffer) chunks.push(buffer);
      if (part.length <= maxLen) {
        buffer = part;
      } else {
        // Hard wrap very long sentence on spaces
        const words = part.split(/\s+/);
        let seg = '';
        for (const w of words) {
          if ((seg + ' ' + w).trim().length > maxLen) {
            if (seg) chunks.push(seg);
            seg = w;
          } else {
            seg = (seg + ' ' + w).trim();
          }
        }
        buffer = seg;
      }
    }
  }
  if (buffer) chunks.push(buffer);
  return chunks;
}

export function loadListenQueue(): ListenQueueItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is ListenQueueItem =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          typeof item.title === 'string' &&
          typeof item.text === 'string' &&
          item.text.trim().length > 0
      )
      .slice(0, MAX_ITEMS);
  } catch {
    return [];
  }
}

export function saveListenQueue(items: ListenQueueItem[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, MAX_ITEMS)));
  } catch {
    // Ignore storage quota errors
  }
}

export function createListenQueueItem(input: {
  title: string;
  url: string;
  text: string;
}): ListenQueueItem | null {
  const cleanText = normalizeSpeechText(input.text);
  if (cleanText.length < 15) return null;
  const domain = extractDomainSafe(input.url);
  return {
    id: `lq-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: (input.title || domain).trim().slice(0, 180),
    url: input.url || '',
    domain,
    text: cleanText,
    addedAt: Date.now(),
    lang: detectSpeechLang(cleanText),
  };
}
