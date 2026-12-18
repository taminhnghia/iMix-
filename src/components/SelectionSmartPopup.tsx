import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Calculator,
  Check,
  Copy,
  GraduationCap,
  Languages,
  Loader2,
  Search,
  StickyNote,
  Volume2,
  X,
} from 'lucide-react';
import { evaluateOmniboxInstant } from '../lib/smartOmnibox';
import { detectIsVietnamese, lookupEnglishDictionary } from '../lib/flashcards';

export interface TextSelectionPayload {
  text: string;
  x: number;
  y: number;
}

interface SelectionSmartPopupProps {
  selection: TextSelectionPayload | null;
  pageUrl: string;
  onClose: () => void;
  onSaveToNote: (title: string, content: string, sourceUrl: string) => void;
  onSaveToFlashcard: (input: {
    frontEn: string;
    backVi: string;
    phonetic?: string;
    exampleEn?: string;
    sourceUrl?: string;
  }) => void;
  onSearchText: (query: string) => void;
  onCopySuccess?: (message: string) => void;
}

function tryDetectCurrencyConversion(raw: string) {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 48) return null;
  // Direct evaluator (handles "120 USD", "50 EUR to VND", "10 km to miles", math expressions)
  const direct = evaluateOmniboxInstant(trimmed);
  if (direct) return direct;
  // Handle "$49.99", "€120", "¥5000", "£30"
  const symMatch = trimmed.match(/^([\$€¥£])\s*([\d,.]+)$/);
  if (symMatch) {
    const codeMap: Record<string, string> = {
      $: 'USD',
      '€': 'EUR',
      '¥': 'JPY',
      '£': 'GBP',
    };
    const code = codeMap[symMatch[1]];
    const num = symMatch[2].replace(/,/g, '');
    if (code && num) return evaluateOmniboxInstant(`${num} ${code}`);
  }
  return null;
}

export const SelectionSmartPopup: React.FC<SelectionSmartPopupProps> = ({
  selection,
  pageUrl,
  onClose,
  onSaveToNote,
  onSaveToFlashcard,
  onSearchText,
  onCopySuccess,
}) => {
  const [translated, setTranslated] = useState<string | null>(null);
  const [phonetic, setPhonetic] = useState<string | undefined>(undefined);
  const [exampleEn, setExampleEn] = useState<string | undefined>(undefined);
  const [targetLang, setTargetLang] = useState<'vi' | 'en'>('en');
  const [loading, setLoading] = useState(false);
  const [savedCard, setSavedCard] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setTranslated(null);
    setPhonetic(undefined);
    setExampleEn(undefined);
    setLoading(false);
    setSavedCard(false);
    setCopied(false);
    if (selection?.text) {
      setTargetLang(detectIsVietnamese(selection.text) ? 'en' : 'vi');
    }
  }, [selection?.text]);

  const instantConversion = useMemo(
    () => (selection?.text ? tryDetectCurrencyConversion(selection.text) : null),
    [selection?.text]
  );

  if (!selection) return null;

  const runTranslate = async (to: 'vi' | 'en', autoSaveFlashcard = false) => {
    setTargetLang(to);
    setLoading(true);
    try {
      const resp = await fetch(
        `/api/translate?text=${encodeURIComponent(selection.text)}&to=${to}`
      );
      if (resp.ok) {
        const data = (await resp.json()) as { translated?: string };
        const result = (data.translated || '').trim();
        setTranslated(result || 'Không thể dịch lúc này.');
        const enTerm = to === 'en' ? result : selection.text;
        const dict = await lookupEnglishDictionary(enTerm);
        setPhonetic(dict.phonetic);
        setExampleEn(dict.exampleEn);
        if (autoSaveFlashcard && result) {
          onSaveToFlashcard({
            frontEn: to === 'en' ? result : selection.text,
            backVi: to === 'en' ? selection.text : result,
            phonetic: dict.phonetic,
            exampleEn: dict.exampleEn,
            sourceUrl: pageUrl,
          });
          setSavedCard(true);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const speak = (text: string, lang: 'en' | 'vi') => {
    if (!text || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === 'en' ? 'en-US' : 'vi-VN';
    window.speechSynthesis.speak(u);
  };

  const clampedLeft = Math.max(12, Math.min(selection.x - 160, window.innerWidth - 360));
  const clampedTop = Math.max(56, Math.min(selection.y - 54, window.innerHeight - 210));

  return (
    <div
      style={{ left: clampedLeft, top: clampedTop }}
      onMouseDown={(e) => e.stopPropagation()}
      className="fixed z-50 w-[340px] max-w-[calc(100vw-24px)] rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-slate-200/90 dark:border-slate-700/80 shadow-2xl overflow-hidden text-slate-900 dark:text-slate-100"
    >
      {/* Quick Action Bar */}
      <div className="px-2 py-1.5 flex items-center justify-between gap-1">
        <div className="flex items-center gap-0.5 flex-wrap">
          <button
            type="button"
            onClick={() => void runTranslate(targetLang, false)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-sky-700 dark:text-sky-300 bg-sky-500/10 hover:bg-sky-500/20 transition-colors whitespace-nowrap"
          >
            <Languages className="w-3.5 h-3.5" />
            {targetLang === 'en' ? 'Dịch Việt → Anh' : 'Dịch Anh → Việt'}
          </button>

          <button
            type="button"
            disabled={savedCard || loading}
            onClick={() => {
              if (translated) {
                onSaveToFlashcard({
                  frontEn: targetLang === 'en' ? translated : selection.text,
                  backVi: targetLang === 'en' ? selection.text : translated,
                  phonetic,
                  exampleEn,
                  sourceUrl: pageUrl,
                });
                setSavedCard(true);
              } else {
                void runTranslate(targetLang, true);
              }
            }}
            title="Lưu vào bộ Flashcards học Tiếng Anh"
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap ${
              savedCard
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/10'
            }`}
          >
            {savedCard ? <Check className="w-3.5 h-3.5" /> : <GraduationCap className="w-3.5 h-3.5" />}
            {savedCard ? 'Đã lưu' : '+ Thẻ'}
          </button>

          <button
            type="button"
            onClick={() => {
              onSaveToNote(
                'Trích dẫn nhanh',
                translated ? `${selection.text}\n\n→ ${translated}` : selection.text,
                pageUrl
              );
              onClose();
            }}
            title="Lưu ghi chú"
            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <StickyNote className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              onSearchText(selection.text);
              onClose();
            }}
            title="Tìm kiếm trong tab mới"
            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Search className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(translated || selection.text).catch(() => {});
              setCopied(true);
              onCopySuccess?.('Đã sao chép đoạn văn bản');
              setTimeout(() => setCopied(false), 1200);
            }}
            title="Sao chép"
            className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Instant Currency / Unit Conversion Strip (auto-detected) */}
      {instantConversion && (
        <button
          type="button"
          onClick={() => {
            navigator.clipboard?.writeText(instantConversion.copyValue).catch(() => {});
            onCopySuccess?.(`Đã sao chép: ${instantConversion.result}`);
          }}
          className="w-full px-3 py-2 border-t border-slate-100 dark:border-slate-800 bg-amber-500/10 hover:bg-amber-500/15 flex items-center justify-between gap-2 text-left transition-colors"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Calculator className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                = {instantConversion.result}
              </p>
              <p className="text-[10px] text-slate-500 truncate">{instantConversion.subtitle}</p>
            </div>
          </div>
          <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-300 shrink-0">
            Chép
          </span>
        </button>
      )}

      {/* Inline Translation Result Box */}
      {(loading || translated) && (
        <div className="px-3 py-2.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-medium text-sky-600 dark:text-sky-400">
              {targetLang === 'en' ? 'English' : 'Tiếng Việt'}
              {phonetic ? ` · ${phonetic}` : ''}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => void runTranslate(targetLang === 'en' ? 'vi' : 'en', false)}
                title="Đảo chiều dịch Việt ⇄ Anh"
                className="p-1 rounded text-slate-500 hover:text-sky-600 hover:bg-sky-500/10"
              >
                <ArrowLeftRight className="w-3 h-3" />
              </button>
              {translated && (
                <button
                  type="button"
                  onClick={() => speak(translated, targetLang)}
                  title="Nghe phát âm"
                  className="p-1 rounded text-sky-600 dark:text-sky-400 hover:bg-sky-500/15"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
          {loading ? (
            <div className="flex items-center gap-2 py-1 text-xs text-sky-600 dark:text-sky-400">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Đang dịch...
            </div>
          ) : (
            <p className="text-xs font-medium text-slate-900 dark:text-white leading-relaxed max-h-28 overflow-y-auto">
              {translated}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
