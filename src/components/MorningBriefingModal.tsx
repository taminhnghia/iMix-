import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Headphones,
  Loader2,
  Pause,
  Play,
  Plus,
  Radio,
  RefreshCw,
  Rss,
  SkipBack,
  SkipForward,
  Square,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import {
  loadRssSubscriptions,
  saveRssSubscriptions,
  type BriefingArticle,
  type RssFeedSubscription,
} from '../lib/rssBriefing';

interface MorningBriefingModalProps {
  open: boolean;
  onClose: () => void;
  onOpenArticle: (url: string, preferReader?: boolean) => void;
}

export const MorningBriefingModal: React.FC<MorningBriefingModalProps> = ({
  open,
  onClose,
  onOpenArticle,
}) => {
  const [feeds, setFeeds] = useState<RssFeedSubscription[]>(() => loadRssSubscriptions());
  const [articles, setArticles] = useState<BriefingArticle[]>([]);
  const [loading, setLoading] = useState(false);
  const [showManageFeeds, setShowManageFeeds] = useState(false);
  const [newFeedName, setNewFeedName] = useState('');
  const [newFeedUrl, setNewFeedUrl] = useState('');
  const [feedError, setFeedError] = useState<string | null>(null);

  // Audio Briefing Podcast State
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [speechRate, setSpeechRate] = useState<number>(1.05);
  const isPlayingRef = useRef(false);
  const speechRateRef = useRef(speechRate);
  const articlesRef = useRef<BriefingArticle[]>(articles);

  isPlayingRef.current = isPlaying;
  speechRateRef.current = speechRate;
  articlesRef.current = articles;

  const stopAudio = useCallback(() => {
    setIsPlaying(false);
    isPlayingRef.current = false;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const speakAtIndex = useCallback((idx: number) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const list = articlesRef.current;
    if (idx < 0 || idx >= list.length) {
      setIsPlaying(false);
      isPlayingRef.current = false;
      return;
    }
    const item = list[idx];
    setCurrentIndex(idx);
    setIsPlaying(true);
    isPlayingRef.current = true;

    window.speechSynthesis.cancel();
    const intro = idx === 0 ? 'Bản tin sáng iMix. ' : `Tin số ${idx + 1}. `;
    const summaryPart = item.summary ? `. ${item.summary}` : '';
    const utterance = new SpeechSynthesisUtterance(`${intro}${item.title}${summaryPart}`);
    utterance.lang = 'vi-VN';
    utterance.rate = speechRateRef.current;
    utterance.onend = () => {
      if (!isPlayingRef.current) return;
      const next = idx + 1;
      if (next < articlesRef.current.length) {
        window.setTimeout(() => {
          if (isPlayingRef.current) speakAtIndex(next);
        }, 450);
      } else {
        setIsPlaying(false);
        isPlayingRef.current = false;
      }
    };
    utterance.onerror = () => {
      setIsPlaying(false);
      isPlayingRef.current = false;
    };
    window.speechSynthesis.speak(utterance);
  }, []);

  const fetchAllBriefing = useCallback(async (subs: RssFeedSubscription[]) => {
    setLoading(true);
    setFeedError(null);
    const activeSubs = subs.filter((f) => f.enabled);
    try {
      const requests: Array<Promise<BriefingArticle[]>> = activeSubs.map(async (sub) => {
        try {
          const resp = await fetch(`/api/rss?url=${encodeURIComponent(sub.url)}`);
          if (!resp.ok) return [];
          const data = (await resp.json()) as { items?: BriefingArticle[] };
          return (data.items || []).slice(0, 6).map((item) => ({
            ...item,
            source: sub.name || item.source,
          }));
        } catch {
          return [];
        }
      });

      // Always fallback to /api/newsstand if user turned off all custom feeds or feeds failed
      if (requests.length === 0) {
        requests.push(
          fetch('/api/newsstand?category=tonghop')
            .then((r) => (r.ok ? r.json() : { items: [] }))
            .then((d: { items?: BriefingArticle[] }) => d.items || [])
            .catch(() => [])
        );
      }

      const buckets = await Promise.all(requests);
      const merged: BriefingArticle[] = [];
      const seen = new Set<string>();
      const maxLen = Math.max(0, ...buckets.map((b) => b.length));
      for (let i = 0; i < maxLen; i += 1) {
        for (const b of buckets) {
          const entry = b[i];
          if (entry && !seen.has(entry.url) && merged.length < 24) {
            seen.add(entry.url);
            merged.push(entry);
          }
        }
      }
      setArticles(merged);
      setCurrentIndex(0);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open && articles.length === 0) {
      void fetchAllBriefing(feeds);
    }
    if (!open) {
      stopAudio();
    }
  }, [open, articles.length, feeds, fetchAllBriefing, stopAudio]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  if (!open) return null;

  const updateFeeds = (next: RssFeedSubscription[]) => {
    setFeeds(next);
    saveRssSubscriptions(next);
  };

  const handleAddFeed = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = newFeedUrl.trim();
    if (!raw) return;
    const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    try {
      const parsed = new URL(normalized);
      const next: RssFeedSubscription = {
        id: `feed-${Date.now()}`,
        name: newFeedName.trim() || parsed.hostname.replace(/^www\./, ''),
        url: parsed.toString(),
        category: 'Tùy chọn',
        enabled: true,
      };
      const updated = [next, ...feeds];
      updateFeeds(updated);
      setNewFeedName('');
      setNewFeedUrl('');
      setFeedError(null);
      void fetchAllBriefing(updated);
    } catch {
      setFeedError('Đường dẫn RSS không hợp lệ. VD: https://vnexpress.net/rss/tin-moi-nhat.rss');
    }
  };

  const activeArticle = articles[currentIndex] || null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
      onClick={() => {
        stopAudio();
        onClose();
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden text-slate-900 dark:text-slate-100"
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
              <Headphones className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-sm font-semibold truncate">
                Bản Tin Sáng & Đọc Báo RSS
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate tabular-nums">
                {feeds.filter((f) => f.enabled).length} nguồn theo dõi · {articles.length} tin mới nhất
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowManageFeeds((v) => !v)}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                showManageFeeds
                  ? 'bg-sky-600 text-white border-sky-600'
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <Rss className="w-3.5 h-3.5" />
              Nguồn RSS
            </button>
            <button
              type="button"
              onClick={() => void fetchAllBriefing(feeds)}
              disabled={loading}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
              title="Cập nhật bản tin mới"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => {
                stopAudio();
                onClose();
              }}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Podcast Audio Briefing Bar */}
        <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-950/70 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              type="button"
              disabled={articles.length === 0}
              onClick={() => {
                if (isPlaying) stopAudio();
                else speakAtIndex(currentIndex);
              }}
              className="w-10 h-10 rounded-full bg-amber-500 hover:bg-amber-600 disabled:opacity-40 text-white flex items-center justify-center shrink-0 transition-colors shadow-sm"
              title={isPlaying ? 'Tạm dừng đọc bản tin' : 'Nghe bản tin sáng liên tục'}
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
            </button>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                <Radio className={`w-3.5 h-3.5 ${isPlaying ? 'animate-pulse' : ''}`} />
                <span>
                  {isPlaying
                    ? `Đang đọc tin ${currentIndex + 1}/${articles.length}`
                    : 'Chế độ Nghe Tin Sáng (Podcast tự động)'}
                </span>
              </div>
              <p className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate mt-0.5">
                {activeArticle ? activeArticle.title : 'Nhấn Phát để nghe tóm tắt các tin nóng trong ngày'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={articles.length === 0 || currentIndex <= 0}
              onClick={() => speakAtIndex(Math.max(0, currentIndex - 1))}
              className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 disabled:opacity-35 hover:bg-slate-100 dark:hover:bg-slate-800"
              title="Tin trước"
            >
              <SkipBack className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={articles.length === 0 || currentIndex >= articles.length - 1}
              onClick={() => speakAtIndex(Math.min(articles.length - 1, currentIndex + 1))}
              className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 disabled:opacity-35 hover:bg-slate-100 dark:hover:bg-slate-800"
              title="Tin tiếp theo"
            >
              <SkipForward className="w-3.5 h-3.5" />
            </button>
            {isPlaying && (
              <button
                type="button"
                onClick={stopAudio}
                className="p-1.5 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20"
                title="Dừng hẳn"
              >
                <Square className="w-3.5 h-3.5" />
              </button>
            )}
            <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
              {[0.9, 1.05, 1.25].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    setSpeechRate(r);
                    speechRateRef.current = r;
                    if (isPlaying) speakAtIndex(currentIndex);
                  }}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${
                    speechRate === r
                      ? 'bg-amber-500 text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                  }`}
                >
                  {r === 1.05 ? '1x' : `${r}x`}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Optional Feed Manager Drawer */}
        {showManageFeeds && (
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-sky-50/40 dark:bg-slate-900/80 space-y-3">
            <form onSubmit={handleAddFeed} className="flex flex-wrap gap-2">
              <input
                type="text"
                value={newFeedName}
                onChange={(e) => setNewFeedName(e.target.value)}
                placeholder="Tên nguồn (VD: Vista24)"
                className="w-36 px-2.5 py-1.5 rounded-lg text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 focus:outline-none"
              />
              <input
                type="text"
                value={newFeedUrl}
                onChange={(e) => setNewFeedUrl(e.target.value)}
                placeholder="Dán link RSS/Atom (https://.../rss)"
                className="flex-1 min-w-[200px] px-2.5 py-1.5 rounded-lg text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-sky-600 hover:bg-sky-700 text-white"
              >
                <Plus className="w-3.5 h-3.5" />
                Thêm RSS
              </button>
            </form>
            {feedError && <p className="text-[11px] text-rose-500">{feedError}</p>}

            <div className="flex flex-wrap gap-1.5">
              {feeds.map((f) => (
                <div
                  key={f.id}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] ${
                    f.enabled
                      ? 'bg-white dark:bg-slate-800 border-sky-500/40 text-slate-900 dark:text-white'
                      : 'bg-slate-100/60 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-400'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      const updated = feeds.map((item) =>
                        item.id === f.id ? { ...item, enabled: !item.enabled } : item
                      );
                      updateFeeds(updated);
                      void fetchAllBriefing(updated);
                    }}
                    className="font-medium"
                  >
                    {f.enabled ? '● ' : '○ '}
                    {f.name}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const updated = feeds.filter((item) => item.id !== f.id);
                      updateFeeds(updated);
                      void fetchAllBriefing(updated);
                    }}
                    className="text-slate-400 hover:text-rose-500"
                    title="Xóa nguồn RSS"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Briefing Feed List */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 className="w-5 h-5 animate-spin text-amber-500" />
              Đang tổng hợp tin mới từ các nguồn RSS của bạn...
            </div>
          ) : articles.length === 0 ? (
            <div className="py-14 text-center text-xs text-slate-500">
              Chưa tải được tin nào. Bấm "Nguồn RSS" để bật hoặc thêm nguồn báo bạn thích.
            </div>
          ) : (
            articles.map((item, idx) => {
              const active = isPlaying && idx === currentIndex;
              return (
                <div
                  key={item.id}
                  className={`px-5 py-3.5 flex items-start justify-between gap-3 transition-colors ${
                    active
                      ? 'bg-amber-50/70 dark:bg-amber-500/10'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-amber-600 dark:text-amber-400">
                        {item.source}
                      </span>
                      <span>·</span>
                      <span className="tabular-nums">#{idx + 1}</span>
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white leading-snug">
                      {item.title}
                    </h3>
                    {item.summary && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                        {item.summary}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0 pt-1">
                    <button
                      type="button"
                      onClick={() => speakAtIndex(idx)}
                      title="Đọc từ tin này"
                      className={`p-2 rounded-lg transition-colors ${
                        active
                          ? 'bg-amber-500 text-white'
                          : 'text-slate-500 hover:text-amber-600 hover:bg-amber-500/10'
                      }`}
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        stopAudio();
                        onOpenArticle(item.url, true);
                        onClose();
                      }}
                      title="Mở đọc bài sạch không quảng cáo"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium bg-slate-100 dark:bg-slate-800 hover:bg-sky-600 hover:text-white transition-colors"
                    >
                      Đọc
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
