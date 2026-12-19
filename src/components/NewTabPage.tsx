import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  EyeOff,
  Flame,
  Globe,
  GraduationCap,
  Headphones,
  Laptop,
  LayoutGrid,
  Lock,
  Mic,
  MicOff,
  MoreHorizontal,
  Newspaper,
  Pencil,
  Plus,
  QrCode,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Square,
  StickyNote,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import {
  BookmarkItem,
  BrowserSettings,
  NewsstandArticle,
  SyncedDeviceItem,
} from '../types/browser';
import type { FlashcardItem, FlashcardRating, FlashcardStreak } from '../lib/flashcards';
import {
  ACCENT_THEMES,
  BRAND_NAME,
  extractDomain,
  loadCustomWallpaper,
  WALLPAPERS,
} from '../lib/browserData';
import { SiteFavicon } from './SiteFavicon';
import { ImixLogo } from './ImixLogo';
import { LanguageSwitcher, useLanguage } from '../contexts/LanguageContext';

interface NewTabPageProps {
  isIncognito: boolean;
  settings: BrowserSettings;
  bookmarks: BookmarkItem[];
  devices: SyncedDeviceItem[];
  currentDeviceId: string;
  totalAdsBlocked: number;
  sleepingTabCount: number;
  flashcards?: FlashcardItem[];
  flashcardStreak?: FlashcardStreak;
  onRateFlashcard?: (id: string, rating: FlashcardRating) => void;
  onOpenFlashcards?: () => void;
  onOpenMorningBriefing?: () => void;
  onNavigate: (input: string, preferReader?: boolean) => void;
  onPrefetch?: (url: string) => void;
  onAddBookmark: (input: { title: string; url: string; folder?: string; isPinned?: boolean }) => void;
  onRemoveBookmark: (id: string) => void;
  onOpenCustomize: () => void;
  onOpenPasswords: () => void;
  onOpenNotes: () => void;
  onOpenProfile?: () => void;
  onOpenMenu?: () => void;
  onOpenIncognito?: () => void;
  onOpenHistory?: () => void;
  onOpenQrTools?: () => void;
  recentResumeItem?: { title: string; url: string } | null;
  profileAvatarUrl?: string | null;
  profileInitials?: string;
  onLittlePreview?: (url: string) => void;
  pomodoroFocusActive?: boolean;
}

type SearchTarget = 'kairo' | 'wiki' | 'github';
type NewsCategory = 'tonghop' | 'congnghe' | 'kinhdoanh' | 'thegioi';
type NewTabWidgetId = 'clock' | 'shortcuts' | 'tasks' | 'flashcards' | 'news';

interface NewTabWidgetConfig {
  order: NewTabWidgetId[];
  hidden: NewTabWidgetId[];
}

interface QuickTaskItem {
  id: string;
  text: string;
  done: boolean;
}

const WIDGET_CONFIG_KEY = 'imix_newtab_widgets_v1';
const QUICK_TASKS_KEY = 'imix_quick_tasks_v1';

const DEFAULT_WIDGET_ORDER: NewTabWidgetId[] = ['clock', 'shortcuts', 'tasks', 'flashcards', 'news'];
const WIDGET_META: Record<
  NewTabWidgetId,
  { label: string; labelEn: string; desc: string; descEn: string }
> = {
  clock: {
    label: 'Đồng hồ & Chào hỏi',
    labelEn: 'Clock & Greeting',
    desc: 'Giờ hiện tại và ngày tháng',
    descEn: 'Current time and date',
  },
  shortcuts: {
    label: 'Lối tắt truy cập nhanh',
    labelEn: 'Quick Shortcuts',
    desc: 'Các trang web yêu thích đã ghim',
    descEn: 'Pinned favorite websites',
  },
  tasks: {
    label: 'Việc cần làm hôm nay',
    labelEn: "Today's Quick Tasks",
    desc: 'Checklist ghi nhớ nhanh trên Tab mới',
    descEn: 'Lightweight daily checklist on New Tab',
  },
  flashcards: {
    label: 'Ôn tiếng Anh 3 giây',
    labelEn: '3-Second English Review',
    desc: 'Thẻ Flashcards SRS & chuỗi học tập',
    descEn: 'SRS vocabulary cards & streak',
  },
  news: {
    label: 'Bảng tin không quảng cáo',
    labelEn: 'Ad-free Newsstand',
    desc: 'Tin tổng hợp đọc nhanh mỗi ngày',
    descEn: 'Daily clean news feed',
  },
};

function loadWidgetConfig(): NewTabWidgetConfig {
  try {
    const raw = localStorage.getItem(WIDGET_CONFIG_KEY);
    if (!raw) return { order: [...DEFAULT_WIDGET_ORDER], hidden: [] };
    const parsed = JSON.parse(raw) as Partial<NewTabWidgetConfig>;
    const validOrder = Array.isArray(parsed.order)
      ? parsed.order.filter((id): id is NewTabWidgetId => DEFAULT_WIDGET_ORDER.includes(id as NewTabWidgetId))
      : [];
    const mergedOrder = [...validOrder];
    for (const id of DEFAULT_WIDGET_ORDER) {
      if (!mergedOrder.includes(id)) mergedOrder.push(id);
    }
    const validHidden = Array.isArray(parsed.hidden)
      ? parsed.hidden.filter((id): id is NewTabWidgetId => DEFAULT_WIDGET_ORDER.includes(id as NewTabWidgetId))
      : [];
    return { order: mergedOrder, hidden: validHidden };
  } catch {
    return { order: [...DEFAULT_WIDGET_ORDER], hidden: [] };
  }
}

function loadQuickTasks(): QuickTaskItem[] {
  try {
    const raw = localStorage.getItem(QUICK_TASKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((t): t is QuickTaskItem => Boolean(t && typeof t.id === 'string' && typeof t.text === 'string'))
      .slice(0, 20);
  } catch {
    return [];
  }
}

const NEWS_CATEGORIES: Array<{ id: NewsCategory; label: string; labelEn: string }> = [
  { id: 'tonghop', label: 'Tổng hợp', labelEn: 'Top' },
  { id: 'congnghe', label: 'Công nghệ', labelEn: 'Tech' },
  { id: 'kinhdoanh', label: 'Kinh doanh', labelEn: 'Business' },
  { id: 'thegioi', label: 'Thế giới', labelEn: 'World' },
];

export const NewTabPage: React.FC<NewTabPageProps> = ({
  isIncognito,
  settings,
  bookmarks,
  devices,
  currentDeviceId,
  totalAdsBlocked,
  sleepingTabCount,
  flashcards = [],
  flashcardStreak,
  onRateFlashcard,
  onOpenFlashcards,
  onOpenMorningBriefing,
  onNavigate,
  onPrefetch,
  onAddBookmark,
  onRemoveBookmark,
  onOpenCustomize,
  onOpenPasswords,
  onOpenNotes,
  onOpenProfile,
  onOpenMenu,
  onOpenIncognito,
  onOpenHistory,
  onOpenQrTools,
  recentResumeItem,
  profileAvatarUrl,
  profileInitials = 'IM',
  onLittlePreview,
  pomodoroFocusActive = false,
}) => {
  const { lang, t } = useLanguage();
  const [query, setQuery] = useState('');
  const [searchTarget, setSearchTarget] = useState<SearchTarget>('kairo');
  const [showAddQuickDial, setShowAddQuickDial] = useState(false);
  const [editingShortcuts, setEditingShortcuts] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [imgFailed, setImgFailed] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [newsCategory, setNewsCategory] = useState<NewsCategory>('tonghop');
  const [newsItems, setNewsItems] = useState<NewsstandArticle[]>([]);
  const [loadingNews, setLoadingNews] = useState(false);
  const [forceShowNewsInLite, setForceShowNewsInLite] = useState(false);
  const [microFlipped, setMicroFlipped] = useState(false);
  const [listeningVoice, setListeningVoice] = useState(false);
  const [widgetConfig, setWidgetConfig] = useState<NewTabWidgetConfig>(() => loadWidgetConfig());
  const [widgetPopoverOpen, setWidgetPopoverOpen] = useState(false);
  const [quickTasks, setQuickTasks] = useState<QuickTaskItem[]>(() => loadQuickTasks());
  const [newTaskText, setNewTaskText] = useState('');

  const updateWidgetConfig = (next: NewTabWidgetConfig) => {
    setWidgetConfig(next);
    try {
      localStorage.setItem(WIDGET_CONFIG_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const toggleWidgetVisible = (id: NewTabWidgetId) => {
    const isHidden = widgetConfig.hidden.includes(id);
    const nextHidden = isHidden
      ? widgetConfig.hidden.filter((h) => h !== id)
      : [...widgetConfig.hidden, id];
    updateWidgetConfig({ ...widgetConfig, hidden: nextHidden });
  };

  const moveWidgetOrder = (id: NewTabWidgetId, dir: -1 | 1) => {
    const idx = widgetConfig.order.indexOf(id);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= widgetConfig.order.length) return;
    const nextOrder = [...widgetConfig.order];
    const [item] = nextOrder.splice(idx, 1);
    nextOrder.splice(target, 0, item);
    updateWidgetConfig({ ...widgetConfig, order: nextOrder });
  };

  const saveQuickTasks = (next: QuickTaskItem[]) => {
    setQuickTasks(next);
    try {
      localStorage.setItem(QUICK_TASKS_KEY, JSON.stringify(next.slice(0, 20)));
    } catch {
      // ignore
    }
  };

  const handleAddQuickTask = (e: React.FormEvent) => {
    e.preventDefault();
    const text = newTaskText.trim();
    if (!text) return;
    saveQuickTasks([
      { id: `qt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, text: text.slice(0, 140), done: false },
      ...quickTasks,
    ]);
    setNewTaskText('');
  };

  const handleToggleQuickTask = (id: string) => {
    saveQuickTasks(quickTasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  };

  const handleDeleteQuickTask = (id: string) => {
    saveQuickTasks(quickTasks.filter((t) => t.id !== id));
  };

  const handleVoiceSearch = () => {
    if (typeof window === 'undefined') return;
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => { lang: string; interimResults: boolean; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null; start: () => void; stop: () => void } }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => { lang: string; interimResults: boolean; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null; start: () => void; stop: () => void } }).webkitSpeechRecognition;
    if (!SpeechRec) return;
    try {
      const rec = new SpeechRec();
      rec.lang = lang === 'en' ? 'en-US' : 'vi-VN';
      rec.interimResults = false;
      setListeningVoice(true);
      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          setQuery(transcript);
          onNavigate(transcript);
        }
      };
      rec.onend = () => setListeningVoice(false);
      rec.onerror = () => setListeningVoice(false);
      rec.start();
    } catch {
      setListeningVoice(false);
    }
  };

  const dueFlashcard = useMemo(() => {
    if (flashcards.length === 0) return null;
    const due = flashcards.find((c) => c.nextReviewAtMs <= Date.now());
    return due || flashcards[0];
  }, [flashcards]);

  const speakCardEn = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    u.rate = 0.95;
    window.speechSynthesis.speak(u);
  };

  const isLiteMode = Boolean(settings.liteMode);
  const shouldLoadNews = !isIncognito && (!isLiteMode || forceShowNewsInLite);

  const loadNewsstand = useCallback(async (cat: NewsCategory) => {
    setLoadingNews(true);
    try {
      const resp = await fetch(`/api/newsstand?category=${cat}`);
      if (resp.ok) {
        const json = (await resp.json()) as { items?: NewsstandArticle[] };
        if (Array.isArray(json.items)) setNewsItems(json.items);
      }
    } catch {
      // keep existing items
    } finally {
      setLoadingNews(false);
    }
  }, []);

  useEffect(() => {
    if (shouldLoadNews) {
      void loadNewsstand(newsCategory);
    }
  }, [shouldLoadNews, newsCategory, loadNewsstand]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const [customWallpaperUrl, setCustomWallpaperUrl] = useState<string | null>(() =>
    loadCustomWallpaper()
  );

  useEffect(() => {
    setImgFailed(false);
  }, [settings.wallpaper, customWallpaperUrl]);

  useEffect(() => {
    const syncCustom = () => setCustomWallpaperUrl(loadCustomWallpaper());
    window.addEventListener('kairo-custom-wallpaper-changed', syncCustom);
    return () => window.removeEventListener('kairo-custom-wallpaper-changed', syncCustom);
  }, []);

  const accent = ACCENT_THEMES[settings.accentColor];
  const wallpaper = WALLPAPERS[settings.wallpaper] || WALLPAPERS.alpine;
  const activeWallpaperImage =
    settings.wallpaper === 'custom' ? customWallpaperUrl : wallpaper.image;
  // In Lite Mode, skip heavy background wallpaper for 0ms instant New Tab rendering
  const hasWallpaper = !isIncognito && !isLiteMode && Boolean(activeWallpaperImage) && !imgFailed;

  const pinnedBookmarks = useMemo(
    () => bookmarks.filter((b) => b.isPinned).slice(0, 12),
    [bookmarks]
  );

  const otherDevices = useMemo(
    () =>
      devices.filter(
        (d) =>
          d.id !== currentDeviceId &&
          d.lastActiveTabUrl !== 'imix://newtab' &&
          d.lastActiveTabUrl !== 'kairo://newtab' &&
          d.lastActiveTabUrl !== 'veloce://newtab'
      ),
    [devices, currentDeviceId]
  );

  const timeString = useMemo(
    () =>
      now.toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }),
    [now]
  );

  const dateString = useMemo(
    () =>
      now.toLocaleDateString(lang === 'en' ? 'en-US' : 'vi-VN', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      }),
    [now, lang]
  );

  const greeting = useMemo(() => {
    const hour = now.getHours();
    if (hour < 12) return lang === 'en' ? 'Good morning' : 'Chào buổi sáng';
    if (hour < 18) return lang === 'en' ? 'Good afternoon' : 'Chào buổi chiều';
    return lang === 'en' ? 'Good evening' : 'Chào buổi tối';
  }, [now, lang]);

  const savedDataMb = useMemo(() => (totalAdsBlocked * 0.18).toFixed(1), [totalAdsBlocked]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;

    // If user typed a URL directly, always navigate directly
    if (/^https?:\/\//i.test(trimmed) || (!trimmed.includes(' ') && trimmed.includes('.'))) {
      onNavigate(trimmed);
      return;
    }

    if (searchTarget === 'wiki') {
      const wikiHost = lang === 'en' ? 'en.wikipedia.org' : 'vi.wikipedia.org';
      onNavigate(`https://${wikiHost}/w/index.php?search=${encodeURIComponent(trimmed)}`);
    } else if (searchTarget === 'github') {
      onNavigate(`https://github.com/search?q=${encodeURIComponent(trimmed)}`);
    } else {
      onNavigate(trimmed);
    }
  };

  const handleQuickAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newUrl.trim()) return;
    const formattedUrl = /^https?:\/\//i.test(newUrl.trim())
      ? newUrl.trim()
      : `https://${newUrl.trim()}`;
    onAddBookmark({ title: newTitle.trim(), url: formattedUrl, folder: t('Lối tắt', 'Shortcuts'), isPinned: true });
    setNewTitle('');
    setNewUrl('');
    setShowAddQuickDial(false);
  };

  if (isIncognito) {
    return (
      <div className="h-full w-full overflow-y-auto bg-[#13111C] text-slate-100 flex flex-col items-center justify-center px-6 py-12">
        <div className="w-full max-w-2xl space-y-8">
          <div className="space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-violet-500/15 border border-violet-400/25 flex items-center justify-center text-violet-300">
              <EyeOff className="w-6 h-6" />
            </div>
            <h1 className="font-display text-3xl font-semibold tracking-tight text-white">
              {t(`Phiên duyệt Ẩn danh ${BRAND_NAME}`, `${BRAND_NAME} Incognito Session`)}
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed max-w-xl">
              {t(
                'Mọi trang bạn truy cập trong tab này sẽ không bao giờ được lưu vào lịch sử duyệt web, bộ nhớ đệm đồng bộ đám mây hoặc dữ liệu biểu mẫu.',
                'Pages visited in this tab are never saved to browsing history, cloud sync cache, or form autofill data.'
              )}
            </p>
          </div>

          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t(
                'Tìm kiếm riêng tư không lưu dấu vết hoặc nhập địa chỉ web...',
                'Search privately without traces or enter a website URL...'
              )}
              className="w-full h-12 pl-11 pr-28 rounded-2xl bg-[#1C1829] border border-violet-400/20 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-violet-400 transition-colors"
            />
            <button
              type="submit"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 px-4 py-2 rounded-xl text-xs font-medium bg-violet-600 hover:bg-violet-500 text-white transition-colors"
            >
              {t('Truy cập', 'Go')}
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-5 border-t border-white/10 text-sm">
            <div className="space-y-2">
              <h2 className="font-medium text-white">
                {t(`${BRAND_NAME} không lưu lại`, `${BRAND_NAME} does not save`)}
              </h2>
              <ul className="space-y-1.5 text-slate-400 text-xs leading-relaxed">
                <li>• {t('Lịch sử duyệt web cục bộ và đồng bộ tài khoản', 'Local browsing history & account sync')}</li>
                <li>• {t('Cookie phiên và bộ nhớ tạm sau khi đóng tab', 'Session cookies & cache after closing tabs')}</li>
                <li>• {t('Dấu vân tay trình duyệt và trình theo dõi quảng cáo', 'Browser fingerprints & ad trackers')}</li>
              </ul>
            </div>
            <div className="space-y-2">
              <h2 className="font-medium text-white">
                {t('Bảo vệ chủ động đang bật', 'Active protection enabled')}
              </h2>
              <ul className="space-y-1.5 text-slate-400 text-xs leading-relaxed">
                <li>• {t('Chặn quảng cáo & trình theo dõi tự động', 'Automatic ad & tracker blocking')}</li>
                <li>• {t('Tự động nâng cấp kết nối HTTPS-Only', 'Automatic HTTPS-Only connection upgrades')}</li>
                <li>• {t('Cách ly hoàn toàn khỏi kho mật khẩu phiên thường', 'Fully isolated from regular password vault')}</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative h-full w-full overflow-hidden text-slate-900 dark:text-slate-100 ${
        hasWallpaper ? 'bg-slate-950' : 'bg-slate-50 dark:bg-[#0B1120]'
      }`}
    >
      {hasWallpaper && activeWallpaperImage && (
        <div className="absolute inset-0 pointer-events-none select-none overflow-hidden">
          <img
            src={activeWallpaperImage}
            alt={wallpaper.name}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover scale-[1.01]"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-slate-950/60 via-slate-950/45 to-slate-950/85" />
        </div>
      )}

      <div className="relative z-10 h-full w-full overflow-y-auto">
        {/* CHROME-STYLE MOBILE NEW TAB EXPERIENCE (< md) */}
        <div className="md:hidden min-h-full bg-[#F1F5FB] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 px-4 pt-safe pb-8 space-y-4">
          {/* Top Utility Row: Customize + Overflow Menu (left) & Profile Avatar (right) */}
          <div className="pt-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenCustomize}
                aria-label="Tùy biến giao diện"
                className="w-11 h-11 rounded-full bg-white dark:bg-slate-900 shadow-xs border border-slate-200/70 dark:border-slate-800 flex items-center justify-center text-sky-600 dark:text-sky-400 active:scale-95 transition-transform"
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onOpenMenu?.()}
                aria-label="Menu tiện ích"
                className="w-11 h-11 rounded-full bg-white dark:bg-slate-900 shadow-xs border border-slate-200/70 dark:border-slate-800 flex items-center justify-center text-sky-600 dark:text-sky-400 active:scale-95 transition-transform"
              >
                <MoreHorizontal className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <LanguageSwitcher variant="compact" />
              <button
                type="button"
                onClick={() => onOpenProfile?.()}
                aria-label={t('Tài khoản & Hồ sơ', 'Account & Profile')}
                className="w-11 h-11 rounded-full bg-white dark:bg-slate-900 p-0.5 shadow-xs border border-slate-200/70 dark:border-slate-800 flex items-center justify-center active:scale-95 transition-transform overflow-hidden"
              >
                {profileAvatarUrl ? (
                  <img
                    src={profileAvatarUrl}
                    alt={t('Hồ sơ', 'Profile')}
                    referrerPolicy="no-referrer"
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <span className="w-full h-full rounded-full bg-sky-600 text-white font-display text-xs font-bold flex items-center justify-center">
                    {profileInitials}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Centered Brand Wordmark */}
          <div className="pt-1 pb-1 flex flex-col items-center justify-center">
            <div className="inline-flex items-center gap-2.5">
              <ImixLogo className="w-9 h-9 shadow-sm" />
              <span className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                {BRAND_NAME}
              </span>
            </div>
          </div>

          {/* Large Rounded Pill Omnibox Search Bar (with Voice Mic & Quick Tools) */}
          <form onSubmit={handleSearchSubmit} className="space-y-3">
            <div className="h-14 rounded-full bg-[#DCE4F2] dark:bg-slate-800/95 px-4 flex items-center gap-2.5 shadow-2xs focus-within:ring-2 focus-within:ring-sky-500/40">
              <button
                type="button"
                onClick={() => setShowAddQuickDial((v) => !v)}
                aria-label={t('Thêm lối tắt nhanh', 'Add quick shortcut')}
                className="w-8 h-8 rounded-full flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-black/5 dark:hover:bg-white/10 shrink-0"
              >
                <Plus className="w-5 h-5" />
              </button>
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('Tìm trên iMix hoặc nhập URL', 'Search iMix or enter URL')}
                className="flex-1 min-w-0 bg-transparent text-[15px] text-slate-900 dark:text-white placeholder:text-slate-600 dark:placeholder:text-slate-400 focus:outline-none select-text"
              />
              <button
                type="button"
                onClick={handleVoiceSearch}
                aria-label={t('Tìm kiếm bằng giọng nói', 'Voice search')}
                className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                  listeningVoice
                    ? 'bg-rose-500 text-white'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-black/5 dark:hover:bg-white/10'
                }`}
              >
                {listeningVoice ? <MicOff className="w-4.5 h-4.5" /> : <Mic className="w-4.5 h-4.5" />}
              </button>
              {onOpenQrTools && (
                <button
                  type="button"
                  onClick={onOpenQrTools}
                  aria-label={t('Công cụ nhanh & Mã QR', 'Quick Tools & QR')}
                  className="w-9 h-9 rounded-full flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-black/5 dark:hover:bg-white/10 shrink-0"
                >
                  <QrCode className="w-4.5 h-4.5" />
                </button>
              )}
            </div>

            {/* 2-Column Quick Action Pill Buttons */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => (onOpenFlashcards ? onOpenFlashcards() : onOpenNotes())}
                className="h-12 rounded-full bg-[#DCE4F2] dark:bg-slate-800/95 hover:bg-[#D0DBF0] dark:hover:bg-slate-700/90 text-slate-900 dark:text-slate-100 text-sm font-medium inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
              >
                <GraduationCap className="w-4.5 h-4.5 text-sky-600 dark:text-sky-400" />
                <span>Flashcards</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenIncognito?.()}
                className="h-12 rounded-full bg-[#DCE4F2] dark:bg-slate-800/95 hover:bg-[#D0DBF0] dark:hover:bg-slate-700/90 text-slate-900 dark:text-slate-100 text-sm font-medium inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
              >
                <EyeOff className="w-4.5 h-4.5 text-slate-700 dark:text-slate-200" />
                <span>{t('Ẩn danh', 'Incognito')}</span>
              </button>
            </div>
          </form>

          {/* Add Shortcut Inline Sheet (Mobile) */}
          {showAddQuickDial && (
            <form
              onSubmit={handleQuickAddSubmit}
              className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-2.5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold">{t('Thêm trang vào lối tắt', 'Add Shortcut')}</span>
                <button
                  type="button"
                  onClick={() => setShowAddQuickDial(false)}
                  className="p-1 text-slate-400"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder={t('Tên trang (vd: Roar Coffee)', 'Site name (e.g. GitHub)')}
                className="w-full h-11 px-3.5 rounded-2xl text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:border-sky-500"
                required
              />
              <input
                type="text"
                value={newUrl}
                onChange={(e) => setNewUrl(e.target.value)}
                placeholder={t('Địa chỉ (vd: roarcoffee.vn)', 'URL (e.g. github.com)')}
                className="w-full h-11 px-3.5 rounded-2xl text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:border-sky-500"
                required
              />
              <button
                type="submit"
                className="w-full h-11 rounded-2xl text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700"
              >
                {t('Lưu lối tắt', 'Save Shortcut')}
              </button>
            </form>
          )}

          {/* Mobile Circular Shortcuts Card */}
          <div className="rounded-3xl bg-white dark:bg-slate-900 p-4 shadow-2xs border border-slate-200/60 dark:border-slate-800/80 space-y-2.5">
            <div className="flex items-center justify-between px-0.5">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {t('Trang hay truy cập', 'Top Sites')}
              </span>
              <button
                type="button"
                onClick={() => setEditingShortcuts((v) => !v)}
                className={`text-xs font-medium px-2 py-0.5 rounded-lg transition-colors ${
                  editingShortcuts
                    ? 'bg-sky-600 text-white'
                    : 'text-sky-600 dark:text-sky-400'
                }`}
              >
                {editingShortcuts ? t('Xong', 'Done') : t('Sửa / Xóa', 'Edit')}
              </button>
            </div>
            <div className="flex items-start gap-3 overflow-x-auto no-scrollbar pb-1">
              {pinnedBookmarks.map((bm) => (
                <div
                  key={bm.id}
                  className="relative flex flex-col items-center w-[72px] shrink-0"
                >
                  {editingShortcuts && (
                    <button
                      type="button"
                      aria-label={t(`Xóa ${bm.title}`, `Remove ${bm.title}`)}
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveBookmark(bm.id);
                      }}
                      className="absolute -top-1 right-1 z-10 w-6 h-6 rounded-full bg-rose-600 text-white flex items-center justify-center shadow-sm"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onNavigate(bm.url)}
                    className="flex flex-col items-center gap-2 w-full active:scale-95 transition-transform"
                  >
                    <div className="w-14 h-14 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center shadow-2xs">
                      <SiteFavicon url={bm.url} title={bm.title} size="md" />
                    </div>
                    <span className="text-[11px] font-medium text-slate-700 dark:text-slate-200 text-center leading-tight line-clamp-2 w-full">
                      {bm.title}
                    </span>
                  </button>
                </div>
              ))}

              {/* + Add site circle */}
              <button
                type="button"
                onClick={() => setShowAddQuickDial(true)}
                className="flex flex-col items-center gap-2 w-[72px] shrink-0 active:scale-95 transition-transform"
              >
                <div className="w-14 h-14 rounded-full bg-sky-50 dark:bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center">
                  <Plus className="w-6 h-6" />
                </div>
                <span className="text-[11px] font-medium text-slate-700 dark:text-slate-200 text-center leading-tight">
                  {t('Thêm trang', 'Add Site')}
                </span>
              </button>
            </div>
          </div>

          {/* Mobile Resume Card */}
          {recentResumeItem && (
            <div className="rounded-3xl bg-white dark:bg-slate-900 p-4 shadow-2xs border border-slate-200/60 dark:border-slate-800/80 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  {t('Tiếp tục duyệt xem thẻ này', 'Continue browsing')}
                </h2>
                {onOpenHistory && (
                  <button
                    type="button"
                    onClick={onOpenHistory}
                    className="text-xs font-medium text-sky-600 dark:text-sky-400"
                  >
                    {t('Xem thêm', 'More')}
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => onNavigate(recentResumeItem.url)}
                className="w-full flex items-center gap-3 text-left active:opacity-80 transition-opacity"
              >
                <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                  <SiteFavicon url={recentResumeItem.url} title={recentResumeItem.title} size="md" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {recentResumeItem.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {recentResumeItem.url}
                  </p>
                </div>
              </button>
            </div>
          )}

          {/* Mobile Discover Feed Card */}
          {(!isLiteMode || forceShowNewsInLite) && (
            <div className="rounded-3xl bg-white dark:bg-slate-900 p-4 shadow-2xs border border-slate-200/60 dark:border-slate-800/80 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  {t('Khám phá', 'Discover')}
                </h2>
                <div className="flex items-center gap-2">
                  {onOpenMorningBriefing && (
                    <button
                      type="button"
                      onClick={onOpenMorningBriefing}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-500/12 text-amber-700 dark:text-amber-300"
                    >
                      <Headphones className="w-3 h-3" />
                      {t('Nghe Tin', 'Audio Brief')}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void loadNewsstand(newsCategory)}
                    aria-label={t('Làm mới bảng tin', 'Refresh news')}
                    className="p-1.5 rounded-full text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingNews ? 'animate-spin' : ''}`} />
                  </button>
                </div>
              </div>

              {/* Mobile Discover Category Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {NEWS_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setNewsCategory(cat.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                      newsCategory === cat.id
                        ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {lang === 'en' ? cat.labelEn : cat.label}
                  </button>
                ))}
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {newsItems.slice(0, 8).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate(item.url, true)}
                    className="w-full py-3.5 first:pt-1 last:pb-1 text-left flex flex-col gap-2 active:opacity-80"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-[15px] font-medium leading-snug text-slate-900 dark:text-white line-clamp-3 flex-1">
                        {item.title}
                      </p>
                      {item.image && (
                        <img
                          src={item.image}
                          alt={item.title}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="w-24 h-20 rounded-2xl object-cover shrink-0 bg-slate-100 dark:bg-slate-800 transition-opacity duration-300"
                        />
                      )}
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <SiteFavicon url={item.url} title={item.source} size="sm" />
                        <span className="truncate font-medium">{item.source}</span>
                        <span aria-hidden="true">·</span>
                        <span>{t('Đọc nhanh', 'Quick Read')}</span>
                      </div>
                      <MoreHorizontal className="w-4 h-4 shrink-0 opacity-60" />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* FULL DESKTOP NEW TAB EXPERIENCE (>= md) */}
        <div className="hidden md:flex min-h-full max-w-4xl mx-auto px-6 py-5 md:py-7 flex-col justify-between gap-5">
        {/* Top quiet metrics & action buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            className={`flex items-center gap-2.5 text-xs tabular-nums ${
              hasWallpaper ? 'text-slate-200' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <span className="font-medium">
              {totalAdsBlocked.toLocaleString(lang === 'en' ? 'en-US' : 'vi-VN')}{' '}
              {t('quảng cáo đã chặn', 'ads blocked')}
            </span>
            <span aria-hidden="true">·</span>
            <span>{t(`Tiết kiệm ~${savedDataMb} MB`, `Saved ~${savedDataMb} MB`)}</span>
            {sleepingTabCount > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>{t(`${sleepingTabCount} tab ngủ đông`, `${sleepingTabCount} sleeping tabs`)}</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            <LanguageSwitcher variant={hasWallpaper ? 'dark-surface' : 'compact'} />
            <button
              type="button"
              onClick={onOpenNotes}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                hasWallpaper
                  ? 'bg-white/12 hover:bg-white/22 text-white backdrop-blur-md border border-white/10'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <StickyNote className="w-3.5 h-3.5" />
              {t('Ghi chú', 'Notes')}
            </button>
            <button
              type="button"
              onClick={onOpenPasswords}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                hasWallpaper
                  ? 'bg-white/12 hover:bg-white/22 text-white backdrop-blur-md border border-white/10'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Lock className="w-3.5 h-3.5" />
              {t('Mật khẩu', 'Passwords')}
            </button>
            <div className="relative">
              <button
                type="button"
                onClick={() => setWidgetPopoverOpen((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  widgetPopoverOpen
                    ? 'bg-sky-600 text-white'
                    : hasWallpaper
                    ? 'bg-white/12 hover:bg-white/22 text-white backdrop-blur-md border border-white/10'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                {t('Widget', 'Widgets')}
              </button>

              {widgetPopoverOpen && (
                <div
                  className="imix-pop-in absolute right-0 mt-2 w-72 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl p-3.5 z-40 text-slate-900 dark:text-slate-100 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">{t('Tùy biến Widget Tab mới', 'Customize New Tab Widgets')}</span>
                    <button
                      type="button"
                      onClick={() => updateWidgetConfig({ order: [...DEFAULT_WIDGET_ORDER], hidden: [] })}
                      className="text-[11px] font-medium text-sky-600 dark:text-sky-400 hover:underline"
                    >
                      {t('Mặc định', 'Reset')}
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {widgetConfig.order.map((id, idx) => {
                      const visible = !widgetConfig.hidden.includes(id);
                      const meta = WIDGET_META[id];
                      return (
                        <div
                          key={id}
                          className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70"
                        >
                          <button
                            type="button"
                            onClick={() => toggleWidgetVisible(id)}
                            className="flex items-center gap-2 min-w-0 flex-1 text-left"
                          >
                            {visible ? (
                              <CheckSquare className="w-4 h-4 text-sky-500 shrink-0" />
                            ) : (
                              <Square className="w-4 h-4 text-slate-400 shrink-0" />
                            )}
                            <div className="min-w-0">
                              <p className="text-xs font-semibold truncate">
                                {lang === 'en' ? meta.labelEn : meta.label}
                              </p>
                              <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                                {lang === 'en' ? meta.descEn : meta.desc}
                              </p>
                            </div>
                          </button>
                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveWidgetOrder(id, -1)}
                              className="p-1 rounded-md hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-30"
                              title={t('Đưa lên', 'Move up')}
                            >
                              <ChevronUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === widgetConfig.order.length - 1}
                              onClick={() => moveWidgetOrder(id, 1)}
                              className="p-1 rounded-md hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-30"
                              title={t('Đưa xuống', 'Move down')}
                            >
                              <ChevronDown className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={onOpenCustomize}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                hasWallpaper
                  ? 'bg-white/12 hover:bg-white/22 text-white backdrop-blur-md border border-white/10'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              {t('Tùy biến', 'Customize')}
            </button>
          </div>
        </div>

        {/* Center Focal Anchor: Search Omnibox + Customizable Widgets */}
        <div className="w-full max-w-2xl mx-auto space-y-4 my-auto">
          {!widgetConfig.hidden.includes('clock') && widgetConfig.order[0] === 'clock' && (
            <div className="text-center space-y-1.5">
              <div className="inline-flex items-center justify-center gap-2.5">
                <ImixLogo className="w-8 h-8 shadow-md" />
                <div className="flex items-baseline gap-1.5">
                  <span
                    className={`font-display text-xl font-bold tracking-tight ${
                      hasWallpaper ? 'text-white' : 'text-slate-900 dark:text-white'
                    }`}
                  >
                    {BRAND_NAME}
                  </span>
                  <span
                    className={`text-[11px] font-mono tracking-tight ${
                      hasWallpaper ? 'text-cyan-200/80' : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    imix.asia
                  </span>
                </div>
              </div>
              <p
                className={`font-display text-5xl md:text-6xl font-semibold tracking-tight tabular-nums leading-none pt-1 ${
                  hasWallpaper ? 'text-white' : 'text-slate-900 dark:text-white'
                }`}
              >
                {timeString}
              </p>
              <p
                className={`text-xs sm:text-sm ${
                  hasWallpaper ? 'text-slate-200/90' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {greeting} · {dateString}
              </p>
            </div>
          )}

          <form onSubmit={handleSearchSubmit} className="space-y-2.5">
            <div
              className={`flex items-center h-13 rounded-2xl px-4 transition-all ring-2 ring-transparent ${accent.ring} ${
                hasWallpaper
                  ? 'bg-white/95 dark:bg-slate-900/95 text-slate-900 dark:text-white shadow-xl'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white shadow-sm'
              }`}
            >
              <Search className="w-4 h-4 text-slate-400 shrink-0 mr-3" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t(
                  'Nhập địa chỉ web (viecai.asia, hochanh.asia, vista24.asia, nexoerp.asia...) hoặc tìm kiếm...',
                  'Enter a web address (imix.asia, github.com...) or search the web...'
                )}
                className="flex-1 bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none select-text"
              />
              <button
                type="submit"
                className={`ml-2 px-4 py-2 rounded-xl text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0 ${accent.bgSolid} ${accent.bgSolidHover}`}
              >
                {t('Đi tới', 'Go')}
              </button>
            </div>

            {/* Clean Search Target Switcher */}
            <div className="flex items-center justify-center gap-1.5">
              {(
                [
                  { id: 'kairo', label: t('Tìm không quảng cáo', 'Ad-Free Search') },
                  { id: 'wiki', label: 'Wikipedia' },
                  { id: 'github', label: 'GitHub' },
                ] as Array<{ id: SearchTarget; label: string }>
              ).map((engine) => (
                <button
                  key={engine.id}
                  type="button"
                  onClick={() => setSearchTarget(engine.id)}
                  className={`px-3 py-1 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap ${
                    searchTarget === engine.id
                      ? hasWallpaper
                        ? 'bg-white/20 text-white backdrop-blur-sm'
                        : 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                      : hasWallpaper
                      ? 'text-slate-200/80 hover:text-white hover:bg-white/10'
                      : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {engine.label}
                </button>
              ))}
            </div>
          </form>

          {/* Dynamic Ordered Widgets */}
          {widgetConfig.order.map((widgetId) => {
            if (widgetConfig.hidden.includes(widgetId)) return null;

            if (widgetId === 'clock') {
              if (widgetConfig.order[0] === 'clock') return null; // Already rendered above search
              return (
                <div key="clock" className="text-center space-y-1 py-2">
                  <p
                    className={`font-display text-4xl font-semibold tracking-tight tabular-nums leading-none ${
                      hasWallpaper ? 'text-white' : 'text-slate-900 dark:text-white'
                    }`}
                  >
                    {timeString}
                  </p>
                  <p
                    className={`text-xs ${
                      hasWallpaper ? 'text-slate-200/90' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {greeting} · {dateString}
                  </p>
                </div>
              );
            }

            if (widgetId === 'shortcuts') {
              return (
                <div key="shortcuts" className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs font-medium ${
                        hasWallpaper ? 'text-slate-200' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {t('Truy cập nhanh', 'Quick Access')}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowAddQuickDial((v) => !v)}
                      className={`inline-flex items-center gap-1 text-xs font-medium transition-colors ${
                        hasWallpaper
                          ? 'text-slate-200 hover:text-white'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      {t('Thêm lối tắt', 'Add Shortcut')}
                    </button>
                  </div>

                  {showAddQuickDial && (
                    <form
                      onSubmit={handleQuickAddSubmit}
                      className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row gap-2.5 shadow-sm"
                    >
                      <input
                        type="text"
                        value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                        placeholder={t('Tên trang (vd: Roar Coffee)', 'Site name (e.g. GitHub)')}
                        className="flex-1 h-9 px-3 rounded-xl text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
                        required
                      />
                      <input
                        type="text"
                        value={newUrl}
                        onChange={(e) => setNewUrl(e.target.value)}
                        placeholder={t('Địa chỉ (vd: roarcoffee.vn)', 'URL (e.g. github.com)')}
                        className="flex-1 h-9 px-3 rounded-xl text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
                        required
                      />
                      <button
                        type="submit"
                        className={`h-9 px-4 rounded-xl text-xs font-medium text-white whitespace-nowrap shrink-0 ${accent.bgSolid} ${accent.bgSolidHover}`}
                      >
                        {t('Lưu lối tắt', 'Save Shortcut')}
                      </button>
                    </form>
                  )}

                  <div
                    className={`grid gap-2.5 ${
                      pinnedBookmarks.length <= 3
                        ? 'grid-cols-1 sm:grid-cols-3'
                        : pinnedBookmarks.length <= 6
                        ? 'grid-cols-2 sm:grid-cols-3'
                        : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4'
                    }`}
                  >
                    {pinnedBookmarks.map((bm) => {
                      const domain = extractDomain(bm.url);
                      return (
                        <div
                          key={bm.id}
                          className={`group relative rounded-2xl p-3 transition-all duration-150 cursor-pointer hover:-translate-y-0.5 ${
                            hasWallpaper
                              ? 'bg-slate-950/45 hover:bg-slate-950/65 text-white backdrop-blur-md border border-white/15'
                              : 'bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/80 border border-slate-200 dark:border-slate-800 shadow-2xs'
                          }`}
                          onMouseEnter={() => onPrefetch?.(bm.url)}
                          onClick={(e) => {
                            if ((e.shiftKey || e.altKey) && onLittlePreview) {
                              e.preventDefault();
                              onLittlePreview(bm.url);
                            } else {
                              onNavigate(bm.url);
                            }
                          }}
                          title={t(
                            `${bm.title} (Shift+Bấm để xem trước nhanh)`,
                            `${bm.title} (Shift+Click for quick peek)`
                          )}
                        >
                          <button
                            type="button"
                            aria-label={t(`Xóa lối tắt ${bm.title}`, `Remove shortcut ${bm.title}`)}
                            title={t(`Xóa "${bm.title}"`, `Remove "${bm.title}"`)}
                            onClick={(e) => {
                              e.stopPropagation();
                              onRemoveBookmark(bm.id);
                            }}
                            className="opacity-35 group-hover:opacity-100 absolute top-2 right-2 p-1 rounded-md text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-all"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                          <div className="flex items-center gap-3">
                            <SiteFavicon
                              url={bm.url}
                              title={bm.title}
                              size="md"
                              inverted={hasWallpaper}
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-medium truncate">{bm.title}</p>
                              <p
                                className={`text-[11px] truncate ${
                                  hasWallpaper ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'
                                }`}
                              >
                                {domain}
                              </p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            }

            if (widgetId === 'tasks') {
              const doneCount = quickTasks.filter((task) => task.done).length;
              return (
                <div
                  key="tasks"
                  className={`rounded-2xl p-4 space-y-3 transition-colors ${
                    hasWallpaper
                      ? 'bg-slate-950/55 text-white backdrop-blur-md border border-white/15'
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-semibold">
                      <CheckSquare className="w-4 h-4 text-sky-500 shrink-0" />
                      <span>{t('Việc cần làm hôm nay', "Today's Tasks")}</span>
                      {quickTasks.length > 0 && (
                        <span className="text-[11px] opacity-65 tabular-nums">
                          ({doneCount}/{quickTasks.length})
                        </span>
                      )}
                    </div>
                    {doneCount > 0 && (
                      <button
                        type="button"
                        onClick={() => saveQuickTasks(quickTasks.filter((task) => !task.done))}
                        className="text-[11px] text-rose-500 hover:underline"
                      >
                        {t('Dọn việc đã xong', 'Clear completed')}
                      </button>
                    )}
                  </div>

                  <form onSubmit={handleAddQuickTask} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={newTaskText}
                      onChange={(e) => setNewTaskText(e.target.value)}
                      placeholder={t(
                        'Thêm nhanh việc cần làm rồi nhấn Enter...',
                        'Add a quick task and press Enter...'
                      )}
                      className={`flex-1 h-9 px-3 rounded-xl text-xs focus:outline-none border ${
                        hasWallpaper
                          ? 'bg-white/10 border-white/15 text-white placeholder:text-slate-300'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white'
                      }`}
                    />
                    <button
                      type="submit"
                      className={`h-9 px-3 rounded-xl text-xs font-medium text-white shrink-0 ${accent.bgSolid} ${accent.bgSolidHover}`}
                    >
                      {t('Thêm', 'Add')}
                    </button>
                  </form>

                  {quickTasks.length > 0 && (
                    <div className="space-y-1.5 max-h-40 overflow-y-auto pr-0.5">
                      {quickTasks.map((task) => (
                        <div
                          key={task.id}
                          className={`group flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-xs ${
                            hasWallpaper ? 'hover:bg-white/10' : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => handleToggleQuickTask(task.id)}
                            className="flex items-center gap-2 min-w-0 flex-1 text-left"
                          >
                            {task.done ? (
                              <CheckSquare className="w-4 h-4 text-emerald-500 shrink-0" />
                            ) : (
                              <Square className="w-4 h-4 opacity-50 shrink-0" />
                            )}
                            <span className={task.done ? 'line-through opacity-55 truncate' : 'truncate'}>
                              {task.text}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteQuickTask(task.id)}
                            className="opacity-40 group-hover:opacity-100 p-1 rounded text-rose-500"
                            title={t('Xóa việc này', 'Delete task')}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            }

            if (widgetId === 'flashcards') {
              if (!dueFlashcard || !onRateFlashcard) return null;
              return (
                <div
                  key="flashcards"
                  className={`rounded-2xl p-4 transition-colors ${
                    hasWallpaper
                      ? 'bg-slate-950/55 text-white backdrop-blur-md border border-white/15'
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-current/10">
                    <div className="flex items-center gap-2 text-xs">
                      <GraduationCap className="w-4 h-4 text-emerald-500 shrink-0" />
                      <span className="font-semibold">{t('Ôn nhanh tiếng Anh 3 giây', '3-Second English Review')}</span>
                      <span aria-hidden="true" className="opacity-40">·</span>
                      <span className="inline-flex items-center gap-1 text-[11px] tabular-nums opacity-80">
                        <Flame className="w-3 h-3 text-amber-500" />
                        {t(
                          `${flashcardStreak?.streakDays || 0} ngày · ${flashcardStreak?.reviewedToday || 0}/${flashcardStreak?.dailyGoal || 5} thẻ`,
                          `${flashcardStreak?.streakDays || 0}d streak · ${flashcardStreak?.reviewedToday || 0}/${flashcardStreak?.dailyGoal || 5} cards`
                        )}
                      </span>
                    </div>
                    {onOpenFlashcards && (
                      <button
                        type="button"
                        onClick={onOpenFlashcards}
                        className={`text-[11px] font-medium hover:underline ${
                          hasWallpaper ? 'text-sky-300' : 'text-sky-600 dark:text-sky-400'
                        }`}
                      >
                        {t(`Mở Studio (${flashcards.length} thẻ)`, `Open Studio (${flashcards.length} cards)`)}
                      </button>
                    )}
                  </div>

                  <div className="pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div
                      onClick={() => setMicroFlipped((v) => !v)}
                      className="flex-1 min-w-0 cursor-pointer space-y-0.5"
                    >
                      <div className="flex items-center gap-2">
                        <p className="font-display text-base font-semibold tracking-tight truncate">
                          {dueFlashcard.frontEn}
                        </p>
                        {dueFlashcard.phonetic && (
                          <span className="text-xs font-mono opacity-65 truncate">
                            {dueFlashcard.phonetic}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            speakCardEn(dueFlashcard.frontEn);
                          }}
                          title={t('Nghe phát âm tiếng Anh', 'Listen to pronunciation')}
                          className="p-1 rounded-lg hover:bg-current/10 opacity-80 hover:opacity-100 shrink-0"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      {microFlipped ? (
                        <div className="space-y-0.5">
                          <p className="text-xs font-medium text-emerald-500 dark:text-emerald-400">
                            {dueFlashcard.backVi}
                          </p>
                          {dueFlashcard.exampleEn && (
                            <p className="text-[11px] opacity-70 italic truncate">
                              “{dueFlashcard.exampleEn}”
                            </p>
                          )}
                        </div>
                      ) : (
                        <p className="text-[11px] opacity-65">
                          {t(
                            `Bấm để lật xem nghĩa tiếng Việt · Bộ ${dueFlashcard.deck}`,
                            `Click to flip meaning · Deck ${dueFlashcard.deck}`
                          )}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {!microFlipped ? (
                        <button
                          type="button"
                          onClick={() => setMicroFlipped(true)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-colors ${
                            hasWallpaper
                              ? 'bg-white/15 hover:bg-white/25 text-white'
                              : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700'
                          }`}
                        >
                          {t('Lật xem nghĩa', 'Flip Card')}
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              onRateFlashcard(dueFlashcard.id, 'again');
                              setMicroFlipped(false);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-rose-500/15 text-rose-600 dark:text-rose-300 hover:bg-rose-500/25 whitespace-nowrap"
                          >
                            <RotateCcw className="w-3 h-3" />
                            {t('Chưa nhớ', 'Again')}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onRateFlashcard(dueFlashcard.id, 'good');
                              setMicroFlipped(false);
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white whitespace-nowrap"
                          >
                            <Check className="w-3.5 h-3.5" />
                            {t('Đã thuộc', 'Got it')}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            }

            if (widgetId === 'news') {
              return (
                <React.Fragment key="news">
                  {isLiteMode && !forceShowNewsInLite ? (
                    <div className="pt-2 flex items-center justify-center">
                      <button
                        type="button"
                        onClick={() => setForceShowNewsInLite(true)}
                        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      >
                        <Newspaper className="w-3.5 h-3.5 text-emerald-500" />
                        {t(
                          'Chế độ Siêu nhẹ đang tạm ẩn bảng tin · Bấm để tải tin nhanh',
                          'Ultra-Lite Mode paused newsstand · Click to load news'
                        )}
                      </button>
                    </div>
                  ) : pomodoroFocusActive ? (
                    <div className="pt-2 flex justify-center">
                      <div
                        className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium border ${
                          hasWallpaper
                            ? 'bg-slate-950/55 border-white/15 text-slate-200 backdrop-blur-md'
                            : 'bg-rose-500/8 border-rose-500/20 text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        <span>
                          {t(
                            'Đang trong phiên tập trung Pomodoro — bảng tin được tạm ẩn',
                            'Pomodoro focus active — newsstand hidden for deep work'
                          )}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="imix-lazy-section space-y-2.5 pt-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div
                          className={`flex items-center gap-2 text-xs font-semibold ${
                            hasWallpaper ? 'text-white' : 'text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          <Newspaper className="w-3.5 h-3.5 text-blue-500" />
                          <span>{t('Bảng tin nhanh không quảng cáo', 'Ad-Free Newsstand')}</span>
                          {onOpenMorningBriefing && (
                            <button
                              type="button"
                              onClick={onOpenMorningBriefing}
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-semibold transition-colors ${
                                hasWallpaper
                                  ? 'bg-amber-500/90 hover:bg-amber-500 text-white'
                                  : 'bg-amber-500/12 hover:bg-amber-500/20 text-amber-700 dark:text-amber-300'
                              }`}
                            >
                              <Headphones className="w-3 h-3" />
                              {t('Nghe Tin Sáng', 'Morning Brief')}
                            </button>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          {NEWS_CATEGORIES.map((cat) => (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => setNewsCategory(cat.id)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                                newsCategory === cat.id
                                  ? hasWallpaper
                                    ? 'bg-white text-slate-900'
                                    : 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                                  : hasWallpaper
                                  ? 'bg-white/10 text-slate-200 hover:bg-white/20'
                                  : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                              }`}
                            >
                              {lang === 'en' ? cat.labelEn : cat.label}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() => void loadNewsstand(newsCategory)}
                            title={t('Làm mới tin tức', 'Refresh news')}
                            className={`p-1.5 rounded-lg transition-colors ${
                              hasWallpaper
                                ? 'text-slate-200 hover:bg-white/15'
                                : 'text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                            }`}
                          >
                            <RefreshCw className={`w-3.5 h-3.5 ${loadingNews ? 'animate-spin' : ''}`} />
                          </button>
                        </div>
                      </div>

                      {loadingNews && newsItems.length === 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {Array.from({ length: 4 }).map((_, i) => (
                            <div
                              key={i}
                              className="h-22 rounded-2xl imix-shimmer"
                            />
                          ))}
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {newsItems.slice(0, 8).map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onMouseEnter={() => onPrefetch?.(item.url)}
                              onClick={(e) => {
                                if ((e.shiftKey || e.altKey) && onLittlePreview) {
                                  e.preventDefault();
                                  onLittlePreview(item.url);
                                } else {
                                  onNavigate(item.url, true);
                                }
                              }}
                              className={`group flex items-start gap-3 p-2.5 rounded-2xl text-left transition-all duration-200 hover:-translate-y-0.5 ${
                                hasWallpaper
                                  ? 'bg-slate-950/55 hover:bg-slate-950/75 text-white backdrop-blur-md border border-white/15'
                                  : 'bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/80 border border-slate-200 dark:border-slate-800 shadow-2xs'
                              }`}
                              title={t(
                                'Bấm để đọc nhanh · Giữ Shift+Bấm để xem trước nổi',
                                'Click to read · Shift+Click for quick peek'
                              )}
                            >
                              {item.image && (
                                <img
                                  src={item.image}
                                  alt={item.title}
                                  loading="lazy"
                                  decoding="async"
                                  referrerPolicy="no-referrer"
                                  className="w-20 h-16 rounded-xl object-cover shrink-0 bg-slate-200 dark:bg-slate-800 transition-transform duration-300 group-hover:scale-[1.03]"
                                />
                              )}
                              <div className="min-w-0 flex-1 space-y-1">
                                <span
                                  className={`text-[10px] font-semibold uppercase tracking-wide ${
                                    hasWallpaper ? 'text-blue-300' : 'text-blue-600 dark:text-blue-400'
                                  }`}
                                >
                                  {item.source} · {t('Đọc nhanh', 'Quick Read')}
                                </span>
                                <p
                                  className={`text-xs font-semibold leading-snug line-clamp-2 transition-colors ${
                                    hasWallpaper
                                      ? 'group-hover:text-sky-300'
                                      : 'group-hover:text-blue-600 dark:group-hover:text-blue-400'
                                  }`}
                                >
                                  {item.title}
                                </p>
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </React.Fragment>
              );
            }
            return null;
          })}

          {otherDevices.length > 0 && (
            <div
              className={`rounded-2xl p-4 space-y-2.5 ${
                hasWallpaper
                  ? 'bg-slate-950/50 text-white backdrop-blur-md border border-white/15'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-medium">
                <Laptop className="w-3.5 h-3.5" />
                <span>{t('Tiếp tục từ thiết bị khác của bạn', 'Continue from your other devices')}</span>
              </div>
              <div className="divide-y divide-slate-200/20">
                {otherDevices.slice(0, 3).map((dev) => (
                  <button
                    key={dev.id}
                    type="button"
                    onClick={() => onNavigate(dev.lastActiveTabUrl)}
                    className="w-full py-2 flex items-center justify-between gap-3 text-left hover:opacity-85 transition-opacity"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium truncate">{dev.lastActiveTabTitle}</p>
                      <p
                        className={`text-[11px] truncate ${
                          hasWallpaper ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {dev.deviceName} · {t(`${dev.openTabCount} tab đang mở`, `${dev.openTabCount} open tabs`)}
                      </p>
                    </div>
                    <ArrowUpRight className="w-3.5 h-3.5 shrink-0 opacity-70" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Quiet bottom privacy strip */}
        <div
          className={`flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs ${
            hasWallpaper ? 'text-slate-200/90' : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            {t('Chặn quảng cáo:', 'Ad Shield:')}{' '}
            {settings.adBlockLevel === 'strict'
              ? t('Nghiêm ngặt', 'Strict')
              : settings.adBlockLevel === 'standard'
              ? t('Thông minh', 'Smart')
              : t('Đang tắt', 'Off')}
          </span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5" />
            HTTPS-Only {settings.httpsOnly ? t('Bật', 'On') : t('Tắt', 'Off')}
          </span>
          <span aria-hidden="true">·</span>
          <span>{t('Nhấn Ctrl+K để mở bảng lệnh nhanh', 'Press Ctrl+K for Command Palette')}</span>
        </div>
        </div>
      </div>
    </div>
  );
};
