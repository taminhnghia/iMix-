import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  BookOpenCheck,
  Check,
  FilePlus2,
  Headphones,
  Loader2,
  RefreshCw,
  X,
  AlertCircle,
  CheckSquare,
  Square,
} from 'lucide-react';

export interface AiDigestResult {
  headline: string;
  summaryBullets: string[];
  actionItems: string[];
  keyTerms: Array<{ term: string; explanation: string }>;
}

export interface AiExtractedVocab {
  frontEn: string;
  backVi: string;
  phonetic?: string;
  exampleEn?: string;
}

interface AiDigestModalProps {
  open: boolean;
  isDark: boolean;
  initialTab?: 'digest' | 'vocab';
  pageTitle: string;
  pageUrl: string;
  pageText: string;
  onClose: () => void;
  onSaveToNotes: (title: string, content: string) => void;
  onAddToListenQueue: (title: string, url: string, text: string) => void;
  onImportFlashcards: (items: AiExtractedVocab[]) => void;
}

export const AiDigestModal: React.FC<AiDigestModalProps> = ({
  open,
  isDark,
  initialTab = 'digest',
  pageTitle,
  pageUrl,
  pageText,
  onClose,
  onSaveToNotes,
  onAddToListenQueue,
  onImportFlashcards,
}) => {
  const [activeTab, setActiveTab] = useState<'digest' | 'vocab'>(initialTab);
  const [digestLoading, setDigestLoading] = useState(false);
  const [digestError, setDigestError] = useState<string | null>(null);
  const [digestData, setDigestData] = useState<AiDigestResult | null>(null);
  const [noteSaved, setNoteSaved] = useState(false);

  const [vocabLoading, setVocabLoading] = useState(false);
  const [vocabError, setVocabError] = useState<string | null>(null);
  const [vocabItems, setVocabItems] = useState<AiExtractedVocab[]>([]);
  const [selectedIndices, setSelectedIndices] = useState<Set<number>>(new Set());
  const [importedCount, setImportedCount] = useState<number | null>(null);

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
      setNoteSaved(false);
      setImportedCount(null);
    }
  }, [open, initialTab]);

  // Reset cached results when URL changes
  useEffect(() => {
    setDigestData(null);
    setDigestError(null);
    setVocabItems([]);
    setVocabError(null);
    setSelectedIndices(new Set());
    setNoteSaved(false);
    setImportedCount(null);
  }, [pageUrl]);

  const runDigest = async () => {
    if (!pageText || pageText.trim().length < 40) {
      setDigestError('Trang hiện tại chưa đủ nội dung văn bản để tóm tắt. Hãy mở một bài báo hoặc trang tài liệu.');
      return;
    }
    setDigestLoading(true);
    setDigestError(null);
    setNoteSaved(false);
    try {
      const resp = await fetch('/api/ai/digest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: pageTitle,
          url: pageUrl,
          text: pageText.slice(0, 18000),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data?.error || 'Không thể tóm tắt nội dung lúc này.');
      }
      setDigestData(data as AiDigestResult);
    } catch (err) {
      setDigestError(err instanceof Error ? err.message : 'Lỗi kết nối máy chủ phân tích.');
    } finally {
      setDigestLoading(false);
    }
  };

  const runExtractVocab = async () => {
    if (!pageText || pageText.trim().length < 40) {
      setVocabError('Trang hiện tại chưa đủ nội dung văn bản để trích xuất từ vựng.');
      return;
    }
    setVocabLoading(true);
    setVocabError(null);
    setImportedCount(null);
    try {
      const resp = await fetch('/api/ai/extract-vocab', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: pageTitle,
          text: pageText.slice(0, 16000),
          count: 8,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data?.error || 'Không thể trích xuất từ vựng lúc này.');
      }
      const items = Array.isArray(data?.items) ? (data.items as AiExtractedVocab[]) : [];
      setVocabItems(items);
      setSelectedIndices(new Set(items.map((_, idx) => idx)));
    } catch (err) {
      setVocabError(err instanceof Error ? err.message : 'Lỗi kết nối máy chủ trích xuất.');
    } finally {
      setVocabLoading(false);
    }
  };

  // Auto-run active tab when modal opens and data not yet fetched
  useEffect(() => {
    if (!open) return;
    if (activeTab === 'digest' && !digestData && !digestLoading && !digestError) {
      void runDigest();
    } else if (activeTab === 'vocab' && vocabItems.length === 0 && !vocabLoading && !vocabError) {
      void runExtractVocab();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, activeTab, pageUrl]);

  if (!open) return null;

  const toggleIndex = (idx: number) => {
    setSelectedIndices((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const handleSaveDigestToNote = () => {
    if (!digestData) return;
    const lines = [
      digestData.headline,
      '',
      'Điểm chính:',
      ...digestData.summaryBullets.map((b) => `- ${b}`),
      ...(digestData.actionItems.length
        ? ['', 'Gợi ý áp dụng:', ...digestData.actionItems.map((a) => `- ${a}`)]
        : []),
      ...(digestData.keyTerms.length
        ? ['', 'Thuật ngữ quan trọng:', ...digestData.keyTerms.map((k) => `- ${k.term}: ${k.explanation}`)]
        : []),
      '',
      `Nguồn: ${pageUrl}`,
    ];
    onSaveToNotes(`Tóm tắt: ${pageTitle || digestData.headline}`.slice(0, 120), lines.join('\n'));
    setNoteSaved(true);
  };

  const handleListenDigest = () => {
    if (!digestData) return;
    const text = [
      digestData.headline,
      ...digestData.summaryBullets,
      ...digestData.actionItems,
    ].join('. ');
    onAddToListenQueue(`Tóm tắt: ${pageTitle || digestData.headline}`, pageUrl, text);
  };

  const handleImportSelected = () => {
    const picked = vocabItems.filter((_, idx) => selectedIndices.has(idx));
    if (picked.length === 0) return;
    onImportFlashcards(picked);
    setImportedCount(picked.length);
  };

  return (
    <div
      className="fixed inset-0 z-[78] flex items-center justify-center bg-black/50 backdrop-blur-sm p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-3xl max-h-[86vh] flex flex-col rounded-2xl border shadow-2xl overflow-hidden ${
          isDark
            ? 'bg-slate-900 border-slate-700/80 text-slate-100'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className={`flex items-center justify-between gap-3 px-5 py-3.5 border-b ${
            isDark ? 'border-slate-800 bg-slate-900' : 'border-slate-100 bg-slate-50/70'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold truncate">Tóm tắt & Học nhanh trang web</h2>
              <p className={`text-xs truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {pageTitle || pageUrl || 'Trang hiện tại'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`p-1.5 rounded-lg transition-colors ${
              isDark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-200 text-slate-500'
            }`}
            aria-label="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className={`flex items-center gap-1.5 px-5 py-2.5 border-b ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
          <button
            type="button"
            onClick={() => setActiveTab('digest')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === 'digest'
                ? 'bg-indigo-600 text-white shadow-sm'
                : isDark
                  ? 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Tóm tắt nhanh (Digest)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('vocab')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === 'vocab'
                ? 'bg-indigo-600 text-white shadow-sm'
                : isDark
                  ? 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <BookOpenCheck className="w-3.5 h-3.5" />
            Tạo Flashcards từ trang
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {activeTab === 'digest' ? (
            <>
              {digestLoading && (
                <div className="py-16 flex flex-col items-center justify-center gap-3 text-center">
                  <Loader2 className="w-7 h-7 animate-spin text-indigo-500" />
                  <p className="text-sm font-medium">Đang đọc và rút gọn ý chính của bài viết...</p>
                </div>
              )}

              {!digestLoading && digestError && (
                <div
                  className={`p-4 rounded-xl border flex items-start gap-3 ${
                    isDark
                      ? 'bg-rose-950/30 border-rose-800/60 text-rose-200'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
                >
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-500" />
                  <div className="flex-1">
                    <p className="text-sm font-semibold">Không thể tạo bản tóm tắt</p>
                    <p className="text-xs mt-1 opacity-90">{digestError}</p>
                    <button
                      type="button"
                      onClick={() => void runDigest()}
                      className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Thử lại
                    </button>
                  </div>
                </div>
              )}

              {!digestLoading && digestData && (
                <div className="space-y-5">
                  <div
                    className={`p-4 rounded-xl border ${
                      isDark
                        ? 'bg-indigo-950/30 border-indigo-800/50'
                        : 'bg-indigo-50/70 border-indigo-200/80'
                    }`}
                  >
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-indigo-500 mb-1">
                      Ý chính cốt lõi
                    </div>
                    <h3 className="text-base font-bold leading-snug">{digestData.headline}</h3>
                  </div>

                  {digestData.summaryBullets.length > 0 && (
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                        Điểm nổi bật
                      </h4>
                      <ul className="space-y-2">
                        {digestData.summaryBullets.map((item, idx) => (
                          <li
                            key={idx}
                            className={`flex items-start gap-2.5 text-sm leading-relaxed p-2.5 rounded-lg ${
                              isDark ? 'bg-slate-800/60' : 'bg-slate-50'
                            }`}
                          >
                            <span className="w-5 h-5 rounded-md bg-indigo-500/15 text-indigo-500 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                              {idx + 1}
                            </span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {digestData.actionItems.length > 0 && (
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                        Gợi ý hành động / Ứng dụng
                      </h4>
                      <ul className="space-y-1.5">
                        {digestData.actionItems.map((act, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-sm">
                            <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                            <span>{act}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {digestData.keyTerms.length > 0 && (
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                        Thuật ngữ quan trọng
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {digestData.keyTerms.map((kt, idx) => (
                          <div
                            key={idx}
                            className={`p-3 rounded-xl border ${
                              isDark ? 'bg-slate-800/50 border-slate-700/70' : 'bg-white border-slate-200'
                            }`}
                          >
                            <div className="text-xs font-bold text-indigo-500">{kt.term}</div>
                            <div className={`text-xs mt-1 leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                              {kt.explanation}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-current/10">
                    <button
                      type="button"
                      onClick={handleSaveDigestToNote}
                      disabled={noteSaved}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-70 text-white transition-colors"
                    >
                      {noteSaved ? <Check className="w-3.5 h-3.5" /> : <FilePlus2 className="w-3.5 h-3.5" />}
                      {noteSaved ? 'Đã lưu vào Ghi chú' : 'Lưu vào Ghi chú'}
                    </button>
                    <button
                      type="button"
                      onClick={handleListenDigest}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                        isDark
                          ? 'border-slate-700 hover:bg-slate-800 text-slate-200'
                          : 'border-slate-200 hover:bg-slate-100 text-slate-700'
                      }`}
                    >
                      <Headphones className="w-3.5 h-3.5 text-indigo-500" />
                      Thêm vào Hàng chờ nghe
                    </button>
                    <button
                      type="button"
                      onClick={() => void runDigest()}
                      className={`ml-auto inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium ${
                        isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Tóm tắt lại
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
              {vocabLoading && (
                <div className="py-16 flex flex-col items-center justify-center gap-3 text-center">
                  <Loader2 className="w-7 h-7 animate-spin text-indigo-500" />
                  <p className="text-sm font-medium">Đang trích xuất từ vựng & khái niệm đắt giá từ trang...</p>
                </div>
              )}

              {!vocabLoading && vocabError && (
                <div
                  className={`p-4 rounded-xl border flex items-start gap-3 ${
                    isDark
                      ? 'bg-rose-950/30 border-rose-800/60 text-rose-200'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
                >
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-500" />
                  <div className="flex-1">
                    <p className="text-sm font-semibold">Không thể trích xuất từ vựng</p>
                    <p className="text-xs mt-1 opacity-90">{vocabError}</p>
                    <button
                      type="button"
                      onClick={() => void runExtractVocab()}
                      className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Thử lại
                    </button>
                  </div>
                </div>
              )}

              {!vocabLoading && vocabItems.length > 0 && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                      Chọn các thẻ bạn muốn thêm trực tiếp vào bộ Flashcards ôn tập (SRS):
                    </p>
                    <button
                      type="button"
                      onClick={handleImportSelected}
                      disabled={selectedIndices.size === 0}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white transition-colors"
                    >
                      <BookOpenCheck className="w-3.5 h-3.5" />
                      Lưu {selectedIndices.size} thẻ vào Flashcards
                    </button>
                  </div>

                  {importedCount !== null && (
                    <div className="px-3.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 text-xs font-semibold flex items-center gap-2">
                      <Check className="w-4 h-4" />
                      Đã thêm thành công {importedCount} thẻ vào bộ Flashcards của bạn!
                    </div>
                  )}

                  <div className="space-y-2">
                    {vocabItems.map((item, idx) => {
                      const checked = selectedIndices.has(idx);
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => toggleIndex(idx)}
                          className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-start gap-3 ${
                            checked
                              ? isDark
                                ? 'bg-indigo-950/30 border-indigo-500/60'
                                : 'bg-indigo-50/70 border-indigo-400'
                              : isDark
                                ? 'bg-slate-800/40 border-slate-700/60 opacity-70'
                                : 'bg-slate-50 border-slate-200 opacity-75'
                          }`}
                        >
                          {checked ? (
                            <CheckSquare className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-baseline gap-2">
                              <span className="text-sm font-bold">{item.frontEn}</span>
                              {item.phonetic && (
                                <span className="text-xs font-mono text-indigo-400">{item.phonetic}</span>
                              )}
                            </div>
                            <div className={`text-xs mt-0.5 font-medium ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`}>
                              {item.backVi}
                            </div>
                            {item.exampleEn && (
                              <div className={`text-xs mt-1 italic ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                "{item.exampleEn}"
                              </div>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
