import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Clock,
  ExternalLink,
  Headphones,
  Search,
  Trash2,
  WifiOff,
  X,
  ArrowLeft,
  BookmarkPlus,
} from 'lucide-react';
import type { OfflineArticle } from '../lib/offlineVault';

interface OfflineVaultModalProps {
  open: boolean;
  isDark: boolean;
  articles: OfflineArticle[];
  canSaveCurrentPage: boolean;
  currentPageTitle?: string;
  savingCurrent?: boolean;
  onClose: () => void;
  onSaveCurrentPage: () => void;
  onDeleteArticle: (id: string) => void;
  onOpenOriginalUrl: (url: string) => void;
  onAddToListenQueue: (article: OfflineArticle) => void;
}

export const OfflineVaultModal: React.FC<OfflineVaultModalProps> = ({
  open,
  isDark,
  articles,
  canSaveCurrentPage,
  currentPageTitle,
  savingCurrent,
  onClose,
  onSaveCurrentPage,
  onDeleteArticle,
  onOpenOriginalUrl,
  onAddToListenQueue,
}) => {
  const [query, setQuery] = useState('');
  const [readingArticleId, setReadingArticleId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return articles;
    return articles.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.domain.toLowerCase().includes(q) ||
        a.excerpt.toLowerCase().includes(q)
    );
  }, [articles, query]);

  const activeArticle = useMemo(
    () => articles.find((a) => a.id === readingArticleId) || null,
    [articles, readingArticleId]
  );

  if (!open) return null;

  const formatTime = (ts: number) => {
    try {
      return new Intl.DateTimeFormat('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(ts));
    } catch {
      return '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center bg-black/50 backdrop-blur-sm p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-4xl max-h-[88vh] flex flex-col rounded-2xl border shadow-2xl overflow-hidden ${
          isDark
            ? 'bg-slate-900 border-slate-700/80 text-slate-100'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className={`flex items-center justify-between gap-3 px-5 py-3.5 border-b ${
            isDark ? 'border-slate-800 bg-slate-900/90' : 'border-slate-100 bg-slate-50/70'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {activeArticle ? (
              <button
                type="button"
                onClick={() => setReadingArticleId(null)}
                className={`p-1.5 rounded-lg transition-colors ${
                  isDark ? 'hover:bg-slate-800 text-slate-300' : 'hover:bg-slate-200 text-slate-700'
                }`}
                title="Quay lại danh sách"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            ) : (
              <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
                <WifiOff className="w-4 h-4" />
              </div>
            )}
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold truncate">
                {activeArticle ? activeArticle.title : 'Kho Đọc Offline (IndexedDB)'}
              </h2>
              <p className={`text-xs truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {activeArticle
                  ? `${activeArticle.domain} · ~${activeArticle.readingMinutes} phút đọc · Lưu lúc ${formatTime(activeArticle.savedAt)}`
                  : `${articles.length} bài viết lưu cục bộ — đọc mượt ngay cả khi mất mạng`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!activeArticle && canSaveCurrentPage && (
              <button
                type="button"
                disabled={savingCurrent}
                onClick={onSaveCurrentPage}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white transition-colors"
                title={currentPageTitle ? `Lưu "${currentPageTitle}"` : 'Lưu trang hiện tại để đọc offline'}
              >
                <BookmarkPlus className="w-3.5 h-3.5" />
                {savingCurrent ? 'Đang lưu...' : 'Lưu trang hiện tại'}
              </button>
            )}
            {activeArticle && (
              <>
                <button
                  type="button"
                  onClick={() => onAddToListenQueue(activeArticle)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white transition-colors"
                >
                  <Headphones className="w-3.5 h-3.5" />
                  Nghe bài này
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onOpenOriginalUrl(activeArticle.url);
                    onClose();
                  }}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    isDark
                      ? 'border-slate-700 hover:bg-slate-800 text-slate-300'
                      : 'border-slate-200 hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Mở gốc
                </button>
              </>
            )}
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
        </div>

        {/* Body */}
        {activeArticle ? (
          <div className="flex-1 overflow-y-auto px-5 sm:px-8 py-6">
            <article className="max-w-2xl mx-auto">
              <div className="mb-5 pb-4 border-b border-current/10">
                <span className="text-xs font-semibold uppercase tracking-wider text-emerald-500">
                  {activeArticle.domain} · Bản lưu Offline
                </span>
                <h1 className="text-xl sm:text-2xl font-bold mt-1.5 leading-snug">
                  {activeArticle.title}
                </h1>
              </div>

              <div
                className={`space-y-4 text-[15px] leading-relaxed whitespace-pre-line ${
                  isDark ? 'text-slate-200' : 'text-slate-700'
                }`}
              >
                {activeArticle.textContent
                  .split(/(?<=[.!?])\s+(?=[A-ZÀ-Ỹ0-9])/g)
                  .reduce<string[]>((acc, sentence) => {
                    const last = acc[acc.length - 1];
                    if (!last || last.length > 360) {
                      acc.push(sentence);
                    } else {
                      acc[acc.length - 1] = `${last} ${sentence}`;
                    }
                    return acc;
                  }, [])
                  .map((para, idx) => (
                    <p key={idx}>{para}</p>
                  ))}
              </div>
            </article>
          </div>
        ) : (
          <div className="flex-1 flex flex-col min-h-0">
            {/* Search Bar */}
            <div className="px-5 py-3 border-b border-current/10">
              <div
                className={`flex items-center gap-2 px-3 py-2 rounded-xl border ${
                  isDark
                    ? 'bg-slate-800/70 border-slate-700 text-slate-100'
                    : 'bg-slate-50 border-slate-200 text-slate-900'
                }`}
              >
                <Search className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Tìm kiếm bài viết đã lưu offline..."
                  className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto p-5">
              {filtered.length === 0 ? (
                <div className="py-14 text-center">
                  <div className="w-12 h-12 mx-auto rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center mb-3">
                    <BookOpen className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-semibold">
                    {articles.length === 0
                      ? 'Chưa có bài viết nào trong Kho Offline'
                      : 'Không tìm thấy bài viết phù hợp'}
                  </p>
                  <p className={`text-xs mt-1 max-w-sm mx-auto ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    Mở bất kỳ trang báo hoặc tài liệu nào và bấm "Lưu trang hiện tại" để đọc lại bất kỳ lúc nào không cần Internet.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {filtered.map((article) => (
                    <div
                      key={article.id}
                      className={`group flex flex-col justify-between p-4 rounded-xl border transition-all ${
                        isDark
                          ? 'bg-slate-800/50 border-slate-700/70 hover:border-emerald-500/50'
                          : 'bg-slate-50/70 border-slate-200 hover:border-emerald-400 hover:bg-white'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setReadingArticleId(article.id)}
                        className="text-left"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-emerald-500 mb-1">
                          <span className="truncate">{article.domain}</span>
                          <span className="inline-flex items-center gap-1 shrink-0 text-slate-400">
                            <Clock className="w-3 h-3" />
                            {article.readingMinutes} phút
                          </span>
                        </div>
                        <h3 className="text-sm font-bold line-clamp-2 group-hover:text-emerald-500 transition-colors">
                          {article.title}
                        </h3>
                        <p
                          className={`text-xs mt-1.5 line-clamp-2 ${
                            isDark ? 'text-slate-400' : 'text-slate-600'
                          }`}
                        >
                          {article.excerpt || 'Nhấn để đọc toàn bộ nội dung offline.'}
                        </p>
                      </button>

                      <div className="flex items-center justify-between gap-2 mt-3 pt-2.5 border-t border-current/10">
                        <span className="text-[11px] text-slate-400">{formatTime(article.savedAt)}</span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onAddToListenQueue(article)}
                            className={`p-1.5 rounded-lg text-xs transition-colors ${
                              isDark
                                ? 'hover:bg-indigo-500/20 text-indigo-400'
                                : 'hover:bg-indigo-50 text-indigo-600'
                            }`}
                            title="Thêm vào Hàng chờ nghe"
                          >
                            <Headphones className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setReadingArticleId(article.id)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                              isDark
                                ? 'bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25'
                                : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            }`}
                          >
                            Đọc
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteArticle(article.id)}
                            className={`p-1.5 rounded-lg transition-colors ${
                              isDark
                                ? 'hover:bg-rose-500/20 text-slate-400 hover:text-rose-400'
                                : 'hover:bg-rose-50 text-slate-400 hover:text-rose-600'
                            }`}
                            title="Xóa khỏi Kho Offline"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
