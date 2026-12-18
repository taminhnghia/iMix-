import React, { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  Copy,
  GraduationCap,
  Languages,
  Loader2,
  StickyNote,
  Volume2,
  X,
} from 'lucide-react';
import { detectIsVietnamese, lookupEnglishDictionary } from '../lib/flashcards';

interface QuickTranslateModalProps {
  sourceText: string | null;
  pageUrl: string;
  onClose: () => void;
  onSaveToNote: (title: string, content: string, sourceUrl: string) => void;
  onSaveToFlashcard?: (input: {
    frontEn: string;
    backVi: string;
    phonetic?: string;
    exampleEn?: string;
    sourceUrl?: string;
  }) => void;
  onOpenFlashcards?: () => void;
}

export const QuickTranslateModal: React.FC<QuickTranslateModalProps> = ({
  sourceText,
  pageUrl,
  onClose,
  onSaveToNote,
  onSaveToFlashcard,
  onOpenFlashcards,
}) => {
  const [targetLang, setTargetLang] = useState<'vi' | 'en'>('en');
  const [translated, setTranslated] = useState('');
  const [phonetic, setPhonetic] = useState<string | undefined>(undefined);
  const [exampleEn, setExampleEn] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [savedCard, setSavedCard] = useState(false);

  useEffect(() => {
    if (!sourceText) return;
    const isVi = detectIsVietnamese(sourceText);
    setTargetLang(isVi ? 'en' : 'vi');
    setSavedCard(false);
  }, [sourceText]);

  useEffect(() => {
    if (!sourceText) return;
    let cancelled = false;
    setLoading(true);
    setTranslated('');
    setPhonetic(undefined);
    setExampleEn(undefined);

    fetch(`/api/translate?text=${encodeURIComponent(sourceText)}&to=${targetLang}`)
      .then((r) => (r.ok ? r.json() : null))
      .then(async (data: { translated?: string } | null) => {
        if (cancelled) return;
        const result = (data?.translated || '').trim();
        setTranslated(result || 'Không thể dịch đoạn văn bản này lúc này.');
        const enTerm = targetLang === 'en' ? result : sourceText;
        if (enTerm) {
          const dict = await lookupEnglishDictionary(enTerm);
          if (!cancelled) {
            setPhonetic(dict.phonetic);
            setExampleEn(dict.exampleEn);
          }
        }
      })
      .catch(() => {
        if (!cancelled) setTranslated('Lỗi kết nối dịch vụ dịch.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [sourceText, targetLang]);

  if (!sourceText) return null;

  const speak = (text: string, lang: 'vi' | 'en') => {
    if (!text || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === 'vi' ? 'vi-VN' : 'en-US';
    window.speechSynthesis.speak(u);
  };

  const handleSaveCard = () => {
    if (!onSaveToFlashcard || !translated || loading) return;
    const frontEn = targetLang === 'en' ? translated : sourceText;
    const backVi = targetLang === 'en' ? sourceText : translated;
    onSaveToFlashcard({
      frontEn,
      backVi,
      phonetic,
      exampleEn,
      sourceUrl: pageUrl,
    });
    setSavedCard(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center">
              <Languages className="w-4 h-4" />
            </div>
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Dịch nhanh Việt ⇄ Anh
            </h3>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTargetLang((t) => (t === 'vi' ? 'en' : 'vi'))}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
            >
              <ArrowLeftRight className="w-3 h-3" />
              {targetLang === 'en' ? 'Việt → Anh' : 'Anh → Việt'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 space-y-3">
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 p-3">
            <div className="flex items-center justify-between mb-1">
              <p className="text-[11px] text-slate-500 font-medium">
                Văn bản gốc ({targetLang === 'en' ? 'Tiếng Việt' : 'English'})
              </p>
              <button
                type="button"
                onClick={() => speak(sourceText, targetLang === 'en' ? 'vi' : 'en')}
                title="Đọc văn bản gốc"
                className="p-1 rounded-md text-slate-500 hover:text-sky-600 hover:bg-sky-500/10"
              >
                <Volume2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed max-h-28 overflow-y-auto">
              {sourceText}
            </p>
          </div>

          <div className="rounded-xl bg-sky-50/70 dark:bg-sky-500/10 border border-sky-200/80 dark:border-sky-500/25 p-3">
            <div className="flex items-center justify-between mb-1">
              <p className="text-[11px] text-sky-600 dark:text-sky-400 font-medium">
                Bản dịch ({targetLang === 'vi' ? 'Tiếng Việt' : 'English'})
                {phonetic ? ` · ${phonetic}` : ''}
              </p>
              {!loading && translated && (
                <button
                  type="button"
                  onClick={() => speak(translated, targetLang)}
                  title="Đọc phát âm"
                  className="p-1 rounded-md text-sky-600 dark:text-sky-400 hover:bg-sky-500/15"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            {loading ? (
              <div className="flex items-center gap-2 py-3 text-xs text-sky-600 dark:text-sky-400">
                <Loader2 className="w-4 h-4 animate-spin" />
                Đang dịch tức thì...
              </div>
            ) : (
              <div className="space-y-1.5">
                <p className="text-sm font-medium text-slate-900 dark:text-white leading-relaxed max-h-40 overflow-y-auto">
                  {translated}
                </p>
                {exampleEn && (
                  <p className="text-xs italic text-slate-600 dark:text-slate-400">
                    Ví dụ: "{exampleEn}"
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          {onSaveToFlashcard ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={loading || !translated || savedCard}
                onClick={handleSaveCard}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors disabled:opacity-60 ${
                  savedCard
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                }`}
              >
                {savedCard ? <Check className="w-3.5 h-3.5" /> : <GraduationCap className="w-3.5 h-3.5" />}
                {savedCard ? 'Đã lưu Flashcard' : 'Lưu học Flashcard'}
              </button>
              {savedCard && onOpenFlashcards && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenFlashcards();
                  }}
                  className="text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline px-1"
                >
                  Học ngay
                </button>
              )}
            </div>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={loading || !translated}
              onClick={() => {
                onSaveToNote('Bản dịch nhanh', `${sourceText}\n\n→ ${translated}`, pageUrl);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-50"
            >
              <StickyNote className="w-3.5 h-3.5" />
              Ghi chú
            </button>
            <button
              type="button"
              disabled={loading || !translated}
              onClick={() => {
                navigator.clipboard?.writeText(translated).catch(() => {});
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-medium bg-sky-600 hover:bg-sky-700 text-white disabled:opacity-50"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Đã chép' : 'Sao chép'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
