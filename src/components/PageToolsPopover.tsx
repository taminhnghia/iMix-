import React, { useMemo, useState } from 'react';
import {
  AlarmClock,
  AppWindow,
  BarChart3,
  BellRing,
  BookOpen,
  Camera,
  Check,
  ChevronDown,
  Clapperboard,
  Copy,
  EyeOff,
  FileArchive,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  Flame,
  GraduationCap,
  Headphones,
  Languages,
  Layers,
  Lock,
  Mail,
  Moon,
  MousePointerClick,
  Package,
  PanelRight,
  PenLine,
  Pin,
  PinOff,
  Presentation,
  QrCode,
  Radio,
  RefreshCw,
  Search,
  Send,
  PanelLeft,
  Sparkles,
  Sun,
  Timer,
  Trash2,
  Users,
  WifiOff,
  X,
  Zap,
} from 'lucide-react';
import type { RenderMode } from '../types/browser';
import type { EyeCareConfig } from '../lib/eyeCare';
import { SESSION_CONTAINERS, type SessionContainerId } from '../lib/sessions';
import {
  cleanTrackingUrl,
  formatSnoozeTime,
  type FormDraftItem,
  type SnoozedTabItem,
  type SnoozePresetId,
} from '../lib/powerTools';
import { useLanguage } from '../contexts/LanguageContext';

export interface AutoRefreshConfig {
  intervalSec: number; // 0 = off
  watchChanges: boolean;
  nextTickAtMs: number;
  lastHash?: string;
}

interface PageToolsPopoverProps {
  open: boolean;
  pageUrl: string;
  pageTitle: string;
  liteMode?: boolean;
  renderMode?: RenderMode;
  canSwitchRenderMode?: boolean;
  canUseLiveRender?: boolean;
  miniAppRailVisible?: boolean;
  detectedMediaCount?: number;
  autoRefresh?: AutoRefreshConfig;
  formDrafts: FormDraftItem[];
  demoMode?: boolean;
  snoozedTabs?: SnoozedTabItem[];
  eyeCare?: EyeCareConfig;
  darkWeb?: boolean;
  duplicateTabCount?: number;
  flashcardDueCount?: number;
  sessionContainerId?: SessionContainerId;
  onChangeSessionContainer?: (containerId: SessionContainerId) => void;
  onBilingualRead?: () => void;
  onOpenPageExtractor?: () => void;
  onTriggerPinLock?: () => void;
  onOpenMorningBriefing?: () => void;
  onOpenScreenTime?: () => void;
  onOpenAutofillVault?: () => void;
  onOpenEmailWriter?: () => void;
  mouseGesturesEnabled?: boolean;
  onToggleMouseGestures?: () => void;
  onClose: () => void;
  onToggleLiteMode?: () => void;
  onSleepBackgroundTabs?: () => void;
  onUpdateEyeCare?: (next: EyeCareConfig) => void;
  onToggleDarkWeb?: () => void;
  onCleanDuplicateTabs?: () => void;
  onOpenFlashcards?: () => void;
  onSelectRenderMode?: (mode: RenderMode) => void;
  onCaptureScreenshot?: () => void;
  onOpenMediaDownloader?: () => void;
  onToggleMiniAppRail?: () => void;
  onSetAutoRefresh: (intervalSec: number, watchChanges: boolean) => void;
  onBurnCurrentSite: () => Promise<void>;
  onOpenQr: (url: string) => void;
  onTranslatePage?: () => void;
  onOpenSiteAsApp?: () => void;
  onTriggerBossKey: () => void;
  onOpenTempMail?: () => void;
  onToggleDemoMode?: () => void;
  onOpenTabPack?: () => void;
  onSnoozeCurrentTab?: (preset: SnoozePresetId) => void;
  onWakeSnoozedTab?: (id: string) => void;
  onDeleteSnoozedTab?: (id: string) => void;
  onPasteDraft: (text: string) => void;
  onDeleteDraft: (id: string) => void;
  onClearDrafts: () => void;
  onOpenAiDigest?: (tab?: 'digest' | 'vocab') => void;
  onOpenOfflineVault?: () => void;
  onSaveCurrentOffline?: () => void;
  offlineCount?: number;
  onToggleElementZapper?: () => void;
  zapperActive?: boolean;
  zapperCount?: number;
  onAddToListenQueue?: () => void;
  listenQueueCount?: number;
  onOpenSendTab?: () => void;
  onToggleVerticalTabs?: () => void;
  verticalTabs?: boolean;
  onOpenPomodoro?: () => void;
  pomodoroRunning?: boolean;
  onOpenBackup?: () => void;
}

const INTERVAL_OPTIONS: Array<{ sec: number; label: string }> = [
  { sec: 0, label: 'Tắt' },
  { sec: 10, label: '10s' },
  { sec: 30, label: '30s' },
  { sec: 60, label: '1 phút' },
  { sec: 300, label: '5 phút' },
];

const PINNED_TOOLS_KEY = 'imix_pinned_tools_v1';

interface QuickToolDef {
  id: string;
  label: string;
  subtitle: string;
  keywords: string;
  disabled?: boolean;
  icon: React.ReactNode;
  onRun: () => void;
}

function loadPinnedToolIds(): string[] {
  try {
    const raw = localStorage.getItem(PINNED_TOOLS_KEY);
    if (!raw) return ['screenshot', 'flashcards', 'translate', 'qr'];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return ['screenshot', 'flashcards', 'translate', 'qr'];
    return parsed.filter((x): x is string => typeof x === 'string').slice(0, 4);
  } catch {
    return ['screenshot', 'flashcards', 'translate', 'qr'];
  }
}

export const PageToolsPopover: React.FC<PageToolsPopoverProps> = ({
  open,
  pageUrl,
  pageTitle,
  liteMode = false,
  renderMode = 'live',
  canSwitchRenderMode = false,
  canUseLiveRender = true,
  miniAppRailVisible = false,
  detectedMediaCount = 0,
  autoRefresh,
  formDrafts,
  demoMode = false,
  snoozedTabs = [],
  eyeCare,
  darkWeb = false,
  duplicateTabCount = 0,
  flashcardDueCount = 0,
  sessionContainerId = 'default',
  onChangeSessionContainer,
  onBilingualRead,
  onOpenPageExtractor,
  onTriggerPinLock,
  onOpenMorningBriefing,
  onOpenScreenTime,
  onOpenAutofillVault,
  onOpenEmailWriter,
  mouseGesturesEnabled = true,
  onToggleMouseGestures,
  onClose,
  onToggleLiteMode,
  onSleepBackgroundTabs,
  onUpdateEyeCare,
  onToggleDarkWeb,
  onCleanDuplicateTabs,
  onOpenFlashcards,
  onSelectRenderMode,
  onCaptureScreenshot,
  onOpenMediaDownloader,
  onToggleMiniAppRail,
  onSetAutoRefresh,
  onBurnCurrentSite,
  onOpenQr,
  onTranslatePage,
  onOpenSiteAsApp,
  onTriggerBossKey,
  onOpenTempMail,
  onToggleDemoMode,
  onOpenTabPack,
  onSnoozeCurrentTab,
  onWakeSnoozedTab,
  onDeleteSnoozedTab,
  onPasteDraft,
  onDeleteDraft,
  onClearDrafts,
  onOpenAiDigest,
  onOpenOfflineVault,
  onSaveCurrentOffline,
  offlineCount = 0,
  onToggleElementZapper,
  zapperActive = false,
  zapperCount = 0,
  onAddToListenQueue,
  listenQueueCount = 0,
  onOpenSendTab,
  onToggleVerticalTabs,
  verticalTabs = false,
  onOpenPomodoro,
  pomodoroRunning = false,
  onOpenBackup,
}) => {
  const { t } = useLanguage();
  const [burning, setBurning] = useState(false);
  const [copiedClean, setCopiedClean] = useState(false);
  const [burnMessage, setBurnMessage] = useState<string | null>(null);
  const [copiedDraftId, setCopiedDraftId] = useState<string | null>(null);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [toolSearch, setToolSearch] = useState('');
  const [pinnedIds, setPinnedIds] = useState<string[]>(() => loadPinnedToolIds());
  const [activeCategory, setActiveCategory] = useState<'reading' | 'clean' | 'work'>(() => {
    try {
      const saved = localStorage.getItem('imix_pagetools_cat_v1');
      if (saved === 'reading' || saved === 'clean' || saved === 'work') return saved;
    } catch {
      // ignore storage errors
    }
    return 'reading';
  });

  const handleSelectCategory = (cat: 'reading' | 'clean' | 'work') => {
    setActiveCategory(cat);
    try {
      localStorage.setItem('imix_pagetools_cat_v1', cat);
    } catch {
      // ignore
    }
  };

  const isWeb = /^https?:\/\//i.test(pageUrl);
  const cleaned = isWeb ? cleanTrackingUrl(pageUrl) : { cleanUrl: pageUrl, removedCount: 0 };

  const handleCopyCleanLink = () => {
    if (!isWeb) return;
    navigator.clipboard?.writeText(cleaned.cleanUrl).catch(() => {});
    setCopiedClean(true);
    setTimeout(() => setCopiedClean(false), 1800);
  };

  const handleBurn = async () => {
    if (!isWeb || burning) return;
    setBurning(true);
    setBurnMessage(null);
    try {
      await onBurnCurrentSite();
      setBurnMessage('Đã xóa sạch cookie & bộ nhớ đệm riêng trang này.');
      setTimeout(() => setBurnMessage(null), 2600);
    } finally {
      setBurning(false);
    }
  };

  const togglePinTool = (id: string) => {
    setPinnedIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [id, ...prev].slice(0, 4);
      try {
        localStorage.setItem(PINNED_TOOLS_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const quickToolsRegistry = useMemo<QuickToolDef[]>(() => {
    const list: QuickToolDef[] = [];
    if (onOpenAiDigest) {
      list.push({
        id: 'ai-digest',
        label: 'Tóm tắt nhanh AI',
        subtitle: 'Ý chính & Tạo Flashcards',
        keywords: 'tom tat ai digest flashcards hoc nhanh',
        disabled: !isWeb,
        icon: <Sparkles className="w-4 h-4 text-indigo-500 shrink-0" />,
        onRun: () => {
          onClose();
          onOpenAiDigest('digest');
        },
      });
    }
    if (onOpenOfflineVault) {
      list.push({
        id: 'offline-vault',
        label: `Kho Đọc Offline${offlineCount > 0 ? ` (${offlineCount})` : ''}`,
        subtitle: 'Đọc lại không cần mạng',
        keywords: 'offline kho doc luu trang mat mang',
        icon: <WifiOff className="w-4 h-4 text-emerald-500 shrink-0" />,
        onRun: () => {
          onClose();
          onOpenOfflineVault();
        },
      });
    }
    if (onToggleElementZapper) {
      list.push({
        id: 'element-zapper',
        label: zapperActive ? 'Tắt Xóa rác (Zapper)' : 'Xóa rác trang (Zapper)',
        subtitle: zapperCount > 0 ? `Đang ẩn ${zapperCount} mục` : 'Bấm ẩn banner/popup',
        keywords: 'xoa rac zapper an banner popup quang cao',
        disabled: !isWeb,
        icon: <Zap className="w-4 h-4 text-rose-500 shrink-0" />,
        onRun: () => {
          onClose();
          onToggleElementZapper();
        },
      });
    }
    if (onAddToListenQueue) {
      list.push({
        id: 'listen-queue',
        label: `Nghe liên tục${listenQueueCount > 0 ? ` (${listenQueueCount})` : ''}`,
        subtitle: 'Thêm trang vào Hàng chờ nghe',
        keywords: 'nghe lien tuc audio podcast hang cho doc to',
        disabled: !isWeb,
        icon: <Headphones className="w-4 h-4 text-indigo-500 shrink-0" />,
        onRun: () => {
          onClose();
          onAddToListenQueue();
        },
      });
    }
    if (onOpenSendTab) {
      list.push({
        id: 'send-tab',
        label: 'Gửi Tab sang máy khác',
        subtitle: 'Đồng bộ 1 chạm qua Cloud',
        keywords: 'gui tab thiet bi khac handoff dien thoai may tinh',
        icon: <Send className="w-4 h-4 text-blue-500 shrink-0" />,
        onRun: () => {
          onClose();
          onOpenSendTab();
        },
      });
    }
    if (onToggleVerticalTabs) {
      list.push({
        id: 'vertical-tabs',
        label: verticalTabs ? 'Đang bật Tab dọc' : 'Bật Tab dọc (Arc/Edge)',
        subtitle: 'Chuyển thanh tab trái/trên',
        keywords: 'tab doc vertical sidebar ben trai',
        icon: <PanelLeft className="w-4 h-4 text-sky-500 shrink-0" />,
        onRun: () => {
          onClose();
          onToggleVerticalTabs();
        },
      });
    }
    if (onCaptureScreenshot) {
      list.push({
        id: 'screenshot',
        label: 'Chụp màn hình',
        subtitle: 'Ctrl+Shift+S',
        keywords: 'chup man hinh screenshot anh capture',
        icon: <Camera className="w-4 h-4 text-sky-500 shrink-0" />,
        onRun: () => {
          onClose();
          onCaptureScreenshot();
        },
      });
    }
    list.push({
      id: 'clean-link',
      label: copiedClean ? 'Đã chép link!' : 'Chép Link Sạch',
      subtitle: cleaned.removedCount > 0 ? `Bỏ ${cleaned.removedCount} tracking` : 'Link gọn sạch',
      keywords: 'chep link sach copy url tracking utm',
      disabled: !isWeb,
      icon: copiedClean ? (
        <Check className="w-4 h-4 text-emerald-500 shrink-0" />
      ) : (
        <Copy className="w-4 h-4 text-sky-500 shrink-0" />
      ),
      onRun: handleCopyCleanLink,
    });
    if (onOpenMediaDownloader) {
      list.push({
        id: 'media',
        label: `Tải Video/MP3${detectedMediaCount > 0 ? ` (${detectedMediaCount})` : ''}`,
        subtitle: 'Bắt media trang',
        keywords: 'tai video mp3 nhac media download',
        disabled: !isWeb,
        icon: <Clapperboard className="w-4 h-4 text-emerald-500 shrink-0" />,
        onRun: () => {
          onClose();
          onOpenMediaDownloader();
        },
      });
    }
    list.push({
      id: 'qr',
      label: 'Mã QR trang',
      subtitle: 'Mở nhanh sang ĐT',
      keywords: 'ma qr code dien thoai quet',
      disabled: !isWeb,
      icon: <QrCode className="w-4 h-4 text-indigo-500 shrink-0" />,
      onRun: () => {
        onClose();
        onOpenQr(pageUrl);
      },
    });
    if (onOpenFlashcards) {
      list.push({
        id: 'flashcards',
        label: 'Flashcards Anh',
        subtitle: flashcardDueCount > 0 ? `${flashcardDueCount} thẻ cần ôn` : 'Luyện từ vựng',
        keywords: 'flashcard hoc tieng anh tu vung english',
        icon: <GraduationCap className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />,
        onRun: () => {
          onClose();
          onOpenFlashcards();
        },
      });
    }
    if (onTranslatePage) {
      list.push({
        id: 'translate',
        label: 'Dịch toàn trang',
        subtitle: 'Sang Tiếng Việt',
        keywords: 'dich toan trang translate tieng viet',
        disabled: !isWeb,
        icon: <Languages className="w-4 h-4 text-sky-500 shrink-0" />,
        onRun: () => {
          onClose();
          onTranslatePage();
        },
      });
    }
    if (onBilingualRead) {
      list.push({
        id: 'bilingual',
        label: 'Đọc song ngữ',
        subtitle: 'Dịch dưới từng đoạn',
        keywords: 'doc song ngu bilingual dich doan',
        disabled: !isWeb,
        icon: <Languages className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />,
        onRun: () => {
          onClose();
          onBilingualRead();
        },
      });
    }
    if (onOpenPageExtractor) {
      list.push({
        id: 'extractor',
        label: 'Trích xuất dữ liệu',
        subtitle: 'Bảng CSV · SĐT · Ảnh',
        keywords: 'trich xuat du lieu csv excel bang sdt anh',
        disabled: !isWeb,
        icon: <FileSpreadsheet className="w-4 h-4 text-emerald-500 shrink-0" />,
        onRun: () => {
          onClose();
          onOpenPageExtractor();
        },
      });
    }
    if (onOpenMorningBriefing) {
      list.push({
        id: 'briefing',
        label: 'Nghe Tin Sáng',
        subtitle: 'RSS & Podcast đọc',
        keywords: 'nghe tin sang podcast bao doc rss',
        icon: <Headphones className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />,
        onRun: () => {
          onClose();
          onOpenMorningBriefing();
        },
      });
    }
    if (onOpenScreenTime) {
      list.push({
        id: 'screentime',
        label: 'Screen Time',
        subtitle: 'Công việc · Giải trí',
        keywords: 'screen time thoi gian thong ke luot web',
        icon: <BarChart3 className="w-4 h-4 text-sky-500 shrink-0" />,
        onRun: () => {
          onClose();
          onOpenScreenTime();
        },
      });
    }
    if (onOpenAutofillVault) {
      list.push({
        id: 'autofill',
        label: 'Điền Form 1 chạm',
        subtitle: 'MST · Hóa đơn · STK',
        keywords: 'dien form mst hoa don stk ngan hang autofill',
        icon: <FileCheck2 className="w-4 h-4 text-indigo-500 shrink-0" />,
        onRun: () => {
          onClose();
          onOpenAutofillVault();
        },
      });
    }
    if (onOpenEmailWriter) {
      list.push({
        id: 'email-writer',
        label: 'Soạn Email Anh-Việt',
        subtitle: 'Mẫu chuẩn công sở',
        keywords: 'soan email anh viet cong so mau thu',
        icon: <PenLine className="w-4 h-4 text-sky-500 shrink-0" />,
        onRun: () => {
          onClose();
          onOpenEmailWriter();
        },
      });
    }
    if (onTriggerPinLock) {
      list.push({
        id: 'pin-lock',
        label: 'Khóa nhanh PIN',
        subtitle: 'Ctrl+Shift+L',
        keywords: 'khoa nhanh pin lock bao mat',
        icon: <Lock className="w-4 h-4 text-amber-500 shrink-0" />,
        onRun: () => {
          onClose();
          onTriggerPinLock();
        },
      });
    }
    if (onOpenTempMail) {
      list.push({
        id: 'tempmail',
        label: 'Email OTP ẩn',
        subtitle: 'Chống spam',
        keywords: 'email otp tam an danh chong spam',
        icon: <Mail className="w-4 h-4 text-sky-500 shrink-0" />,
        onRun: () => {
          onClose();
          onOpenTempMail();
        },
      });
    }
    if (onOpenTabPack) {
      list.push({
        id: 'tabpack',
        label: 'Gói Tab (.imix)',
        subtitle: 'Chia sẻ bộ tab',
        keywords: 'goi tab imix chia se xuat nhap',
        icon: <Package className="w-4 h-4 text-violet-500 shrink-0" />,
        onRun: () => {
          onClose();
          onOpenTabPack();
        },
      });
    }
    if (onToggleDemoMode) {
      list.push({
        id: 'demo',
        label: demoMode ? 'Đang bật Demo' : 'Che màn hình',
        subtitle: 'Alt+M',
        keywords: 'che man hinh demo trinh chieu hop',
        icon: <Presentation className="w-4 h-4 text-emerald-500 shrink-0" />,
        onRun: () => {
          onClose();
          onToggleDemoMode();
        },
      });
    }
    if (onOpenSiteAsApp) {
      list.push({
        id: 'site-app',
        label: 'Mở dạng App',
        subtitle: 'Cửa sổ riêng gọn',
        keywords: 'mo dang app cua so rieng pwa',
        disabled: !isWeb,
        icon: <AppWindow className="w-4 h-4 text-violet-500 shrink-0" />,
        onRun: () => {
          onClose();
          onOpenSiteAsApp();
        },
      });
    }
    if (onOpenPomodoro) {
      list.push({
        id: 'pomodoro',
        label: pomodoroRunning ? 'Pomodoro · Đang chạy' : 'Hẹn giờ Pomodoro',
        subtitle: 'Tập trung 25/5 phút',
        keywords: 'pomodoro hen gio tap trung dong ho timer focus',
        icon: <Timer className="w-4 h-4 text-rose-500 shrink-0" />,
        onRun: () => {
          onClose();
          onOpenPomodoro();
        },
      });
    }
    if (onOpenBackup) {
      list.push({
        id: 'backup',
        label: 'Sao lưu / Khôi phục',
        subtitle: 'Tệp .imix-backup.json',
        keywords: 'sao luu khoi phuc backup restore export import json',
        icon: <FileArchive className="w-4 h-4 text-sky-500 shrink-0" />,
        onRun: () => {
          onClose();
          onOpenBackup();
        },
      });
    }
    list.push({
      id: 'boss-key',
      label: 'Phím ẩn nhanh',
      subtitle: 'Boss Key · Alt+B',
      keywords: 'phim an nhanh boss key',
      icon: <EyeOff className="w-4 h-4 text-amber-500 shrink-0" />,
      onRun: () => {
        onClose();
        onTriggerBossKey();
      },
    });
    return list;
  }, [
    onCaptureScreenshot,
    copiedClean,
    cleaned.removedCount,
    isWeb,
    onOpenMediaDownloader,
    detectedMediaCount,
    pageUrl,
    onOpenFlashcards,
    flashcardDueCount,
    onTranslatePage,
    onBilingualRead,
    onOpenPageExtractor,
    onOpenMorningBriefing,
    onOpenScreenTime,
    onOpenAutofillVault,
    onOpenEmailWriter,
    onTriggerPinLock,
    onOpenTempMail,
    onOpenTabPack,
    onToggleDemoMode,
    demoMode,
    onOpenSiteAsApp,
    onClose,
    onOpenQr,
    onTriggerBossKey,
    onOpenAiDigest,
    onOpenOfflineVault,
    offlineCount,
    onToggleElementZapper,
    zapperActive,
    zapperCount,
    onAddToListenQueue,
    listenQueueCount,
    onOpenSendTab,
    onToggleVerticalTabs,
    verticalTabs,
    onOpenPomodoro,
    pomodoroRunning,
    onOpenBackup,
  ]);

  if (!open) return null;

  const activeInterval = autoRefresh?.intervalSec || 0;
  const watchChanges = Boolean(autoRefresh?.watchChanges);
  const hasActiveAdvanced =
    activeInterval > 0 || demoMode || snoozedTabs.length > 0 || formDrafts.length > 0;

  const normalizedQuery = toolSearch.trim().toLowerCase();
  const matchedTools = normalizedQuery
    ? quickToolsRegistry.filter(
        (t) =>
          t.label.toLowerCase().includes(normalizedQuery) ||
          t.subtitle.toLowerCase().includes(normalizedQuery) ||
          t.keywords.includes(normalizedQuery)
      )
    : [];

  const pinnedTools = pinnedIds
    .map((id) => quickToolsRegistry.find((t) => t.id === id))
    .filter((t): t is QuickToolDef => Boolean(t));

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/35 md:bg-transparent backdrop-blur-[1px] md:backdrop-blur-none"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="fixed inset-x-0 bottom-0 top-auto max-h-[82dvh] rounded-t-3xl pb-safe md:inset-x-auto md:bottom-auto md:top-20 md:right-14 md:w-[362px] md:max-w-[calc(100vw-1.5rem)] md:max-h-[calc(100vh-5.5rem)] md:rounded-2xl md:pb-0 flex flex-col bg-white/97 dark:bg-slate-900/97 backdrop-blur-xl border-t md:border border-slate-200/90 dark:border-slate-700/80 shadow-2xl overflow-hidden text-slate-900 dark:text-slate-100"
      >
        {/* Mobile Bottom-Sheet Drag Handle */}
        <div className="md:hidden flex justify-center pt-2 pb-0.5 shrink-0">
          <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 space-y-2.5 shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles className="w-4 h-4 text-sky-500 shrink-0" />
              <div className="min-w-0">
                <h3 className="font-display text-xs font-semibold truncate">
                  {t('Công cụ duyệt nhanh', 'Quick Page Tools')}
                </h3>
                <p className="text-[10px] text-slate-500 truncate">
                  {pageTitle || t('Tab hiện tại', 'Current Tab')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Instant Tool Search */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={toolSearch}
              onChange={(e) => setToolSearch(e.target.value)}
              placeholder={t(
                'Tìm nhanh công cụ (dịch, QR, flashcards, chụp...)',
                'Search tools (translate, QR, flashcards, capture...)'
              )}
              className="w-full h-8 pl-8 pr-7 rounded-xl text-xs bg-slate-100 dark:bg-slate-800/90 border border-transparent focus:border-sky-500/40 focus:outline-none placeholder:text-slate-400"
            />
            {toolSearch && (
              <button
                type="button"
                onClick={() => setToolSearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
          {/* Filtered Search Results View */}
          {normalizedQuery ? (
            <div className="space-y-1.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 px-1">
                {t(`Kết quả tìm kiếm (${matchedTools.length})`, `Search results (${matchedTools.length})`)}
              </p>
              {matchedTools.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-400">
                  {t(
                    `Không tìm thấy công cụ nào khớp "${toolSearch}".`,
                    `No tools found matching "${toolSearch}".`
                  )}
                </p>
              ) : (
                <div className="space-y-1">
                  {matchedTools.map((tool) => {
                    const isPinned = pinnedIds.includes(tool.id);
                    return (
                      <div
                        key={tool.id}
                        className="flex items-center gap-1.5 p-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800"
                      >
                        <button
                          type="button"
                          disabled={tool.disabled}
                          onClick={tool.onRun}
                          className="flex-1 min-w-0 flex items-center gap-2.5 px-1.5 py-1 text-left disabled:opacity-40 hover:opacity-90"
                        >
                          {tool.icon}
                          <div className="min-w-0">
                            <p className="text-xs font-semibold truncate">{tool.label}</p>
                            <p className="text-[10px] text-slate-500 truncate">{tool.subtitle}</p>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => togglePinTool(tool.id)}
                          title={
                            isPinned
                              ? t('Bỏ ghim khỏi đầu menu', 'Unpin from top')
                              : t('Ghim lên đầu menu (tối đa 4)', 'Pin to top (up to 4)')
                          }
                          className={`p-1.5 rounded-lg transition-colors shrink-0 ${
                            isPinned
                              ? 'text-sky-600 dark:text-sky-400 bg-sky-500/10'
                              : 'text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-700'
                          }`}
                        >
                          {isPinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <>
              {/* 0. Pinned Favorite 4 Quick-Launch Tools */}
              {pinnedTools.length > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between px-0.5">
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      <Pin className="w-2.5 h-2.5 text-sky-500" />
                      {t(`Yêu thích đã ghim (${pinnedTools.length}/4)`, `Pinned Favorites (${pinnedTools.length}/4)`)}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {t('Tìm kiếm để đổi ghim', 'Search to edit pins')}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {pinnedTools.map((tool) => (
                      <button
                        key={tool.id}
                        type="button"
                        disabled={tool.disabled}
                        onClick={tool.onRun}
                        title={`${tool.label} — ${tool.subtitle}`}
                        className="flex flex-col items-center justify-center gap-1 p-2 rounded-xl bg-sky-50/70 dark:bg-sky-500/10 border border-sky-200/70 dark:border-sky-500/20 hover:bg-sky-100/80 dark:hover:bg-sky-500/20 disabled:opacity-40 transition-colors text-center"
                      >
                        {tool.icon}
                        <span className="text-[10px] font-semibold leading-tight line-clamp-1 w-full">
                          {tool.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {/* 0b. Clean 3-Category Segmented Switcher */}
              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/90 text-[11px] font-medium">
                {(
                  [
                    { id: 'reading', label: t('Đọc & AI', 'Read & AI') },
                    { id: 'clean', label: t('Dọn & Bảo mật', 'Clean & Privacy') },
                    { id: 'work', label: t('Năng suất', 'Productivity') },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleSelectCategory(tab.id)}
                    className={`py-1.5 px-1.5 rounded-lg transition-colors whitespace-nowrap text-center ${
                      activeCategory === tab.id
                        ? 'bg-white dark:bg-slate-900 text-sky-600 dark:text-sky-400 shadow-xs font-semibold'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* TAB 1: ĐỌC & AI */}
              {activeCategory === 'reading' && (
                <div className="space-y-2.5">
                  {/* Compact Page Render Mode Switch (when on a webpage) */}
                  {canSwitchRenderMode && onSelectRenderMode && (
                    <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 p-1.5 grid grid-cols-3 gap-1">
                      {canUseLiveRender && (
                        <button
                          type="button"
                          onClick={() => {
                            onSelectRenderMode('live');
                            onClose();
                          }}
                          className={`inline-flex items-center justify-center gap-1 py-1.5 rounded-lg text-[11px] font-medium transition-colors ${
                            renderMode === 'live'
                              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          <Radio className="w-3 h-3 text-emerald-500" />
                          {t('Trực tiếp', 'Live')}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          onSelectRenderMode('clean');
                          onClose();
                        }}
                        className={`py-1.5 rounded-lg text-[11px] font-medium transition-colors ${
                          renderMode === 'clean'
                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {t('Web sạch', 'Clean Web')}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectRenderMode('reader');
                          onClose();
                        }}
                        className={`inline-flex items-center justify-center gap-1 py-1.5 rounded-lg text-[11px] font-medium transition-colors ${
                          renderMode === 'reader'
                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        <BookOpen className="w-3 h-3 text-sky-500" />
                        Chế độ đọc
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-1.5">
                    {onOpenAiDigest && (
                      <button
                        type="button"
                        disabled={!isWeb}
                        onClick={() => {
                          onClose();
                          onOpenAiDigest('digest');
                        }}
                        className="flex items-center gap-2 p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/25 hover:bg-indigo-500/15 text-left disabled:opacity-40 transition-colors"
                      >
                        <Sparkles className="w-4 h-4 text-indigo-500 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold text-indigo-800 dark:text-indigo-200 truncate">
                            Tóm tắt nhanh AI
                          </p>
                          <p className="text-[10px] text-indigo-600/80 dark:text-indigo-300/80 truncate">
                            Ý chính & Flashcards
                          </p>
                        </div>
                      </button>
                    )}

                    {onOpenOfflineVault && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          if (isWeb && onSaveCurrentOffline) {
                            onSaveCurrentOffline();
                          } else {
                            onOpenOfflineVault();
                          }
                        }}
                        className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 hover:bg-emerald-500/15 text-left transition-colors"
                      >
                        <WifiOff className="w-4 h-4 text-emerald-500 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-200 truncate">
                            {isWeb ? 'Lưu đọc Offline' : `Kho Offline (${offlineCount})`}
                          </p>
                          <p className="text-[10px] text-emerald-700/80 dark:text-emerald-300/80 truncate">
                            {offlineCount > 0 ? `${offlineCount} bài đã lưu` : 'Đọc không cần mạng'}
                          </p>
                        </div>
                      </button>
                    )}

                    {onAddToListenQueue && (
                      <button
                        type="button"
                        disabled={!isWeb}
                        onClick={() => {
                          onClose();
                          onAddToListenQueue();
                        }}
                        className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-left disabled:opacity-40 transition-colors"
                      >
                        <Headphones className="w-4 h-4 text-indigo-500 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold truncate">
                            Hàng chờ nghe{listenQueueCount > 0 ? ` (${listenQueueCount})` : ''}
                          </p>
                          <p className="text-[10px] text-slate-500 truncate">Phát nối tiếp</p>
                        </div>
                      </button>
                    )}

                    {onBilingualRead && (
                      <button
                        type="button"
                        disabled={!isWeb}
                        onClick={() => {
                          onClose();
                          onBilingualRead();
                        }}
                        className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 hover:bg-emerald-500/15 text-left disabled:opacity-40 transition-colors"
                      >
                        <Languages className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-200 truncate">
                            Đọc song ngữ
                          </p>
                          <p className="text-[10px] text-emerald-700/80 dark:text-emerald-400/80 truncate">
                            Dịch dưới từng đoạn
                          </p>
                        </div>
                      </button>
                    )}

                    {onTranslatePage && (
                      <button
                        type="button"
                        disabled={!isWeb}
                        onClick={() => {
                          onClose();
                          onTranslatePage();
                        }}
                        className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-left disabled:opacity-40 transition-colors"
                      >
                        <Languages className="w-4 h-4 text-sky-500 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold truncate">Dịch toàn trang</p>
                          <p className="text-[10px] text-slate-500 truncate">Sang Tiếng Việt</p>
                        </div>
                      </button>
                    )}

                    {onOpenFlashcards && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenFlashcards();
                        }}
                        className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 hover:bg-emerald-500/15 text-left transition-colors"
                      >
                        <GraduationCap className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-200 truncate">
                            Flashcards Anh
                          </p>
                          <p className="text-[10px] text-emerald-700/80 dark:text-emerald-400/80 truncate tabular-nums">
                            {flashcardDueCount > 0 ? `${flashcardDueCount} thẻ cần ôn` : 'Luyện từ vựng'}
                          </p>
                        </div>
                      </button>
                    )}

                    {onOpenMorningBriefing && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenMorningBriefing();
                        }}
                        className="col-span-2 flex items-center gap-2 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 hover:bg-amber-500/15 text-left transition-colors"
                      >
                        <Headphones className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold text-amber-900 dark:text-amber-200 truncate">
                            Nghe Tin Sáng (RSS & Podcast)
                          </p>
                          <p className="text-[10px] text-amber-700/80 dark:text-amber-400/80 truncate">
                            Tổng hợp tin nhanh & đọc tự động
                          </p>
                        </div>
                      </button>
                    )}
                  </div>

                  {/* Eye-Care Blue-Light Warm Filter & Per-Site Dark Web */}
                  {eyeCare && onUpdateEyeCare && (
                    <div className="rounded-xl bg-amber-50/70 dark:bg-amber-500/10 border border-amber-200/70 dark:border-amber-500/20 p-2.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-900 dark:text-amber-200">
                          <Sun className="w-3.5 h-3.5 text-amber-500" />
                          Bảo vệ mắt (Eye-Care)
                        </span>
                        <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-white/80 dark:bg-slate-900/80 border border-amber-200/60 dark:border-slate-700">
                          {(
                            [
                              { id: 'off', label: 'Tắt' },
                              { id: 'on', label: 'Bật' },
                              { id: 'schedule', label: '19h–6h' },
                            ] as const
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => onUpdateEyeCare({ ...eyeCare, mode: opt.id })}
                              className={`px-2 py-0.5 rounded-md text-[10px] font-semibold transition-colors ${
                                eyeCare.mode === opt.id
                                  ? 'bg-amber-500 text-white'
                                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <span className="text-[10px] text-amber-800/80 dark:text-amber-300/80 whitespace-nowrap tabular-nums">
                            Độ ấm {eyeCare.warmth}%
                          </span>
                          <input
                            type="range"
                            min={15}
                            max={55}
                            value={eyeCare.warmth}
                            onChange={(e) =>
                              onUpdateEyeCare({
                                ...eyeCare,
                                mode: eyeCare.mode === 'off' ? 'on' : eyeCare.mode,
                                warmth: Number(e.target.value),
                              })
                            }
                            className="flex-1 accent-amber-500 h-1"
                          />
                        </div>
                        {onToggleDarkWeb && (
                          <button
                            type="button"
                            onClick={onToggleDarkWeb}
                            className={`px-2 py-1 rounded-lg text-[10px] font-semibold border whitespace-nowrap transition-colors ${
                              darkWeb
                                ? 'bg-slate-900 text-white border-slate-700'
                                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            {darkWeb ? 'Nền tối: Bật' : 'Tối trang này'}
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: DỌN & BẢO MẬT */}
              {activeCategory === 'clean' && (
                <div className="space-y-2.5">
                  {/* Priority Performance Row: Lite Mode & Instant RAM Sleep */}
                  {onToggleLiteMode && (
                    <div
                      className={`rounded-xl border p-2.5 flex items-center justify-between gap-2 transition-colors ${
                        liteMode
                          ? 'bg-emerald-500/10 border-emerald-500/30'
                          : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200/80 dark:border-slate-800'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={onToggleLiteMode}
                        className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
                      >
                        <span
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                            liteMode
                              ? 'bg-emerald-500 text-white'
                              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-amber-500'
                          }`}
                        >
                          <Zap className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold truncate">
                            Chế độ Siêu nhẹ {liteMode ? '· Đang bật' : ''}
                          </p>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                            Ngủ đông tab nền, tối ưu RAM
                          </p>
                        </div>
                      </button>

                      {onSleepBackgroundTabs && (
                        <button
                          type="button"
                          onClick={() => {
                            onSleepBackgroundTabs();
                            onClose();
                          }}
                          title="Ngủ đông toàn bộ tab nền để giải phóng RAM ngay"
                          className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-[10px] font-semibold shrink-0"
                        >
                          <Moon className="w-3 h-3 text-indigo-500" />
                          Dọn RAM
                        </button>
                      )}
                    </div>
                  )}

                  {duplicateTabCount > 0 && onCleanDuplicateTabs && (
                    <button
                      type="button"
                      onClick={() => {
                        onCleanDuplicateTabs();
                        onClose();
                      }}
                      className="w-full px-3 py-2 rounded-xl bg-sky-500/10 hover:bg-sky-500/15 border border-sky-500/25 flex items-center justify-between gap-2 text-left transition-colors"
                    >
                      <span className="inline-flex items-center gap-2 text-xs font-semibold text-sky-700 dark:text-sky-300">
                        <Layers className="w-3.5 h-3.5 shrink-0" />
                        Gộp & đóng {duplicateTabCount} tab bị trùng
                      </span>
                      <span className="text-[10px] font-semibold text-sky-600 dark:text-sky-400">Dọn ngay</span>
                    </button>
                  )}

                  <div className="grid grid-cols-2 gap-1.5">
                    {onToggleElementZapper && (
                      <button
                        type="button"
                        disabled={!isWeb}
                        onClick={() => {
                          onClose();
                          onToggleElementZapper();
                        }}
                        className={`flex items-center gap-2 p-2.5 rounded-xl border text-left disabled:opacity-40 transition-colors ${
                          zapperActive
                            ? 'bg-rose-500/15 border-rose-500/40 text-rose-700 dark:text-rose-200'
                            : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <Zap className="w-4 h-4 text-rose-500 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold truncate">
                            {zapperActive ? 'Đang bật Zapper' : 'Xóa rác (Zapper)'}
                          </p>
                          <p className="text-[10px] text-slate-500 truncate">
                            {zapperCount > 0 ? `Đã ẩn ${zapperCount} mục` : 'Ẩn banner/popup'}
                          </p>
                        </div>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={!isWeb || burning}
                      onClick={() => void handleBurn()}
                      className="flex items-center gap-2 p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/15 text-left disabled:opacity-40 transition-colors"
                    >
                      <Flame className="w-4 h-4 text-rose-500 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold text-rose-700 dark:text-rose-300 truncate">
                          {burning ? 'Đang xóa...' : 'Đốt sạch trang'}
                        </p>
                        <p className="text-[10px] text-rose-600/80 dark:text-rose-400/80 truncate">
                          Xóa cookie trang này
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      disabled={!isWeb}
                      onClick={handleCopyCleanLink}
                      className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-left disabled:opacity-40 transition-colors"
                    >
                      {copiedClean ? (
                        <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                      ) : (
                        <Copy className="w-4 h-4 text-sky-500 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold truncate">
                          {copiedClean ? 'Đã chép link!' : 'Chép Link Sạch'}
                        </p>
                        <p className="text-[10px] text-slate-500 truncate">
                          {cleaned.removedCount > 0 ? `Bỏ ${cleaned.removedCount} tracking` : 'Link gọn sạch'}
                        </p>
                      </div>
                    </button>

                    {onTriggerPinLock && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onTriggerPinLock();
                        }}
                        className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-left transition-colors"
                      >
                        <Lock className="w-4 h-4 text-amber-500 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold truncate">Khóa nhanh PIN</p>
                          <p className="text-[10px] text-slate-500 truncate">Ctrl+Shift+L</p>
                        </div>
                      </button>
                    )}
                  </div>

                  {burnMessage && (
                    <div className="px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                      {burnMessage}
                    </div>
                  )}

                  {/* Multi-Account Session Container Switcher */}
                  {onChangeSessionContainer && (
                    <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 p-2.5 space-y-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold">
                        <Users className="w-3.5 h-3.5 text-sky-500" />
                        Phiên đăng nhập riêng (Multi-Account)
                      </span>
                      <div className="grid grid-cols-5 gap-1">
                        {SESSION_CONTAINERS.map((sc) => {
                          const active = sessionContainerId === sc.id;
                          return (
                            <button
                              key={sc.id}
                              type="button"
                              title={sc.description}
                              onClick={() => {
                                onChangeSessionContainer(sc.id);
                                onClose();
                              }}
                              className={`py-1.5 px-1 rounded-lg text-[10px] font-semibold flex flex-col items-center gap-1 transition-colors border ${
                                active
                                  ? 'bg-white dark:bg-slate-900 border-sky-500 text-slate-900 dark:text-white shadow-2xs'
                                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:bg-white/60 dark:hover:bg-slate-900/60'
                              }`}
                            >
                              <span className={`w-2 h-2 rounded-full ${sc.dotClass}`} />
                              <span className="truncate w-full text-center">{sc.shortLabel}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: NĂNG SUẤT */}
              {activeCategory === 'work' && (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 gap-1.5">
                    {onCaptureScreenshot && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onCaptureScreenshot();
                        }}
                        className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-left transition-colors"
                      >
                        <Camera className="w-4 h-4 text-sky-500 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold truncate">Chụp màn hình</p>
                          <p className="text-[10px] text-slate-500 truncate">Ctrl+Shift+S</p>
                        </div>
                      </button>
                    )}

                    {onOpenMediaDownloader && (
                      <button
                        type="button"
                        disabled={!isWeb}
                        onClick={() => {
                          onClose();
                          onOpenMediaDownloader();
                        }}
                        className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-left disabled:opacity-40 transition-colors"
                      >
                        <Clapperboard className="w-4 h-4 text-emerald-500 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold truncate">
                            Tải Video/MP3{detectedMediaCount > 0 ? ` (${detectedMediaCount})` : ''}
                          </p>
                          <p className="text-[10px] text-slate-500 truncate">Bắt media trang</p>
                        </div>
                      </button>
                    )}

                    {onOpenSendTab && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenSendTab();
                        }}
                        className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-left transition-colors"
                      >
                        <Send className="w-4 h-4 text-blue-500 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold truncate">Gửi Tab thiết bị</p>
                          <p className="text-[10px] text-slate-500 truncate">Mở tiếp ĐT / PC</p>
                        </div>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={!isWeb}
                      onClick={() => {
                        onClose();
                        onOpenQr(pageUrl);
                      }}
                      className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-left disabled:opacity-40 transition-colors"
                    >
                      <QrCode className="w-4 h-4 text-indigo-500 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold truncate">Mã QR trang</p>
                        <p className="text-[10px] text-slate-500 truncate">Mở nhanh sang ĐT</p>
                      </div>
                    </button>

                    {onOpenAutofillVault && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenAutofillVault();
                        }}
                        className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-left transition-colors"
                      >
                        <FileCheck2 className="w-4 h-4 text-indigo-500 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold truncate">Điền Form 1 chạm</p>
                          <p className="text-[10px] text-slate-500 truncate">MST · Hóa đơn · STK</p>
                        </div>
                      </button>
                    )}

                    {onOpenEmailWriter && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenEmailWriter();
                        }}
                        className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-left transition-colors"
                      >
                        <PenLine className="w-4 h-4 text-sky-500 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold truncate">Soạn Email Anh-Việt</p>
                          <p className="text-[10px] text-slate-500 truncate">Mẫu chuẩn công sở</p>
                        </div>
                      </button>
                    )}

                    {onOpenPageExtractor && (
                      <button
                        type="button"
                        disabled={!isWeb}
                        onClick={() => {
                          onClose();
                          onOpenPageExtractor();
                        }}
                        className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-left disabled:opacity-40 transition-colors"
                      >
                        <FileSpreadsheet className="w-4 h-4 text-emerald-500 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold truncate">Trích xuất dữ liệu</p>
                          <p className="text-[10px] text-slate-500 truncate">CSV · SĐT · Ảnh</p>
                        </div>
                      </button>
                    )}

                    {onOpenScreenTime && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenScreenTime();
                        }}
                        className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-left transition-colors"
                      >
                        <BarChart3 className="w-4 h-4 text-sky-500 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold truncate">Screen Time</p>
                          <p className="text-[10px] text-slate-500 truncate">Công việc · Giải trí</p>
                        </div>
                      </button>
                    )}

                    {onToggleVerticalTabs && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onToggleVerticalTabs();
                        }}
                        className={`flex items-center gap-2 p-2.5 rounded-xl border text-left transition-colors ${
                          verticalTabs
                            ? 'bg-sky-500/10 border-sky-500/30 text-sky-800 dark:text-sky-200'
                            : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <PanelLeft className="w-4 h-4 text-sky-500 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold truncate">
                            Tab dọc {verticalTabs ? '· Bật' : ''}
                          </p>
                          <p className="text-[10px] text-slate-500 truncate">Kiểu Arc / Edge</p>
                        </div>
                      </button>
                    )}

                    {onToggleMiniAppRail && (
                      <button
                        type="button"
                        onClick={() => {
                          onToggleMiniAppRail();
                          onClose();
                        }}
                        className={`flex items-center gap-2 p-2.5 rounded-xl border text-left transition-colors ${
                          miniAppRailVisible
                            ? 'bg-sky-500/10 border-sky-500/30 text-sky-700 dark:text-sky-300'
                            : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <PanelRight className="w-4 h-4 text-sky-500 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold truncate">Thanh Mini-App</p>
                          <p className="text-[10px] text-slate-500 truncate">
                            {miniAppRailVisible ? 'Đang hiện' : 'Đang ẩn gọn'}
                          </p>
                        </div>
                      </button>
                    )}

                    {onToggleMouseGestures && (
                      <button
                        type="button"
                        onClick={onToggleMouseGestures}
                        className={`flex items-center gap-2 p-2.5 rounded-xl border text-left transition-colors ${
                          mouseGesturesEnabled
                            ? 'bg-sky-500/10 border-sky-500/30 text-sky-800 dark:text-sky-200'
                            : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <MousePointerClick className="w-4 h-4 text-sky-500 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold truncate">
                            Cử chỉ chuột {mouseGesturesEnabled ? '· Bật' : ''}
                          </p>
                          <p className="text-[10px] text-slate-500 truncate">Chuột phải: ← → ↓→</p>
                        </div>
                      </button>
                    )}

                    {onOpenPomodoro && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenPomodoro();
                        }}
                        className={`flex items-center gap-2 p-2.5 rounded-xl border text-left transition-colors ${
                          pomodoroRunning
                            ? 'bg-rose-500/10 border-rose-500/35 text-rose-700 dark:text-rose-200'
                            : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <Timer className="w-4 h-4 text-rose-500 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold truncate">
                            Tập trung Pomodoro {pomodoroRunning ? '· Bật' : ''}
                          </p>
                          <p className="text-[10px] text-slate-500 truncate">25/5 phút · Ẩn tin tức</p>
                        </div>
                      </button>
                    )}

                    {onOpenBackup && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenBackup();
                        }}
                        className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-left transition-colors"
                      >
                        <FileArchive className="w-4 h-4 text-sky-500 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold truncate">Sao lưu / Khôi phục</p>
                          <p className="text-[10px] text-slate-500 truncate">1 tệp .imix-backup</p>
                        </div>
                      </button>
                    )}

                    {onOpenSiteAsApp && (
                      <button
                        type="button"
                        disabled={!isWeb}
                        onClick={() => {
                          onClose();
                          onOpenSiteAsApp();
                        }}
                        className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-left disabled:opacity-40 transition-colors"
                      >
                        <AppWindow className="w-4 h-4 text-violet-500 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold truncate">Mở dạng App</p>
                          <p className="text-[10px] text-slate-500 truncate">Cửa sổ riêng gọn</p>
                        </div>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* 4. Collapsible Secondary Power Tools (Hidden by default to stay super clean!) */}
              <button
                type="button"
                onClick={() => setAdvancedOpen((v) => !v)}
                className="w-full px-3 py-2 rounded-xl bg-slate-100/90 dark:bg-slate-800/70 hover:bg-slate-200/70 dark:hover:bg-slate-800 flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
              >
                <span className="inline-flex items-center gap-1.5">
                  Tự động F5 · Hẹn giờ · Nháp
                  {hasActiveAdvanced && (
                    <span className="text-[10px] font-medium text-sky-600 dark:text-sky-400">· Đang chạy</span>
                  )}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
                    advancedOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

          {advancedOpen && (
            <div className="space-y-2.5 pt-0.5">
              {/* Auto-Refresh & Page Change Watcher */}
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                    <RefreshCw
                      className={`w-3.5 h-3.5 text-sky-500 ${activeInterval > 0 ? 'animate-spin' : ''}`}
                    />
                    Tự động F5 trang
                  </span>
                  {activeInterval > 0 && (
                    <span className="px-1.5 py-0.5 rounded-md bg-sky-500/15 text-sky-600 dark:text-sky-400 text-[10px] font-semibold">
                      Đang chạy
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-5 gap-1">
                  {INTERVAL_OPTIONS.map((opt) => (
                    <button
                      key={opt.sec}
                      type="button"
                      disabled={!isWeb && opt.sec > 0}
                      onClick={() => onSetAutoRefresh(opt.sec, opt.sec > 0 ? watchChanges : false)}
                      className={`py-1.5 rounded-lg text-[11px] font-medium transition-colors disabled:opacity-40 ${
                        activeInterval === opt.sec
                          ? 'bg-sky-600 text-white'
                          : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <label className="flex items-center justify-between gap-2 pt-0.5 cursor-pointer">
                  <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                    <BellRing className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    Báo chuông khi nội dung đổi
                  </span>
                  <input
                    type="checkbox"
                    disabled={!isWeb}
                    checked={watchChanges}
                    onChange={(e) =>
                      onSetAutoRefresh(activeInterval > 0 ? activeInterval : 30, e.target.checked)
                    }
                    className="accent-sky-600"
                  />
                </label>
              </div>

              {/* Privacy & Sharing Mini-Grid */}
              <div className="grid grid-cols-2 gap-1.5">
                {onOpenTempMail && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenTempMail();
                    }}
                    className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-left transition-colors"
                  >
                    <Mail className="w-4 h-4 text-sky-500 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold truncate">Email OTP ẩn</p>
                      <p className="text-[10px] text-slate-500 truncate">Chống spam</p>
                    </div>
                  </button>
                )}

                {onToggleDemoMode && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onToggleDemoMode();
                    }}
                    className={`flex items-center gap-2 p-2.5 rounded-xl border text-left transition-colors ${
                      demoMode
                        ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-700 dark:text-emerald-300'
                        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Presentation className="w-4 h-4 text-emerald-500 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold truncate">
                        {demoMode ? 'Đang bật Demo' : 'Che màn hình'}
                      </p>
                      <p className="text-[10px] text-slate-500 truncate">Alt+M</p>
                    </div>
                  </button>
                )}

                {onOpenTabPack && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenTabPack();
                    }}
                    className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-left transition-colors"
                  >
                    <Package className="w-4 h-4 text-violet-500 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold truncate">Gói Tab (.imix)</p>
                      <p className="text-[10px] text-slate-500 truncate">Chia sẻ bộ tab</p>
                    </div>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onTriggerBossKey();
                  }}
                  className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-left transition-colors"
                >
                  <EyeOff className="w-4 h-4 text-amber-500 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold truncate">Phím ẩn nhanh</p>
                    <p className="text-[10px] text-slate-500 truncate">Boss Key · Alt+B</p>
                  </div>
                </button>
              </div>

              {/* Tab Snooze */}
              {onSnoozeCurrentTab && (
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                      <AlarmClock className="w-3.5 h-3.5 text-amber-500" />
                      Hẹn giờ mở lại Tab
                    </span>
                    {snoozedTabs.length > 0 && (
                      <span className="px-1.5 py-0.5 rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[10px] font-bold">
                        {snoozedTabs.length} chờ
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {(
                      [
                        { id: '30m', label: '30p' },
                        { id: '2h', label: '2 giờ' },
                        { id: 'tonight', label: 'Tối 19h' },
                        { id: 'tomorrow', label: 'Mai 9h' },
                        { id: 'next_monday', label: 'Thứ 2' },
                      ] as Array<{ id: SnoozePresetId; label: string }>
                    ).map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        disabled={!isWeb}
                        onClick={() => {
                          onSnoozeCurrentTab(preset.id);
                          onClose();
                        }}
                        className="py-1.5 rounded-lg text-[10px] font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-amber-500 hover:text-white hover:border-amber-500 disabled:opacity-40 transition-colors"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  {snoozedTabs.length > 0 && (
                    <div className="space-y-1 pt-1 max-h-28 overflow-y-auto">
                      {snoozedTabs.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-700/70"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-[11px] font-medium truncate">{item.title}</p>
                            <p className="text-[10px] text-amber-600 dark:text-amber-400 font-medium">
                              {formatSnoozeTime(item.wakeAtMs)}
                            </p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            {onWakeSnoozedTab && (
                              <button
                                type="button"
                                onClick={() => {
                                  onWakeSnoozedTab(item.id);
                                  onClose();
                                }}
                                className="px-1.5 py-0.5 rounded bg-sky-600 hover:bg-sky-700 text-white text-[10px] font-semibold"
                              >
                                Mở ngay
                              </button>
                            )}
                            {onDeleteSnoozedTab && (
                              <button
                                type="button"
                                onClick={() => onDeleteSnoozedTab(item.id)}
                                className="p-0.5 text-slate-400 hover:text-rose-500"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Auto Form Recovery Drafts */}
              {formDrafts.length > 0 && (
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                      <FileText className="w-3.5 h-3.5 text-emerald-500" />
                      Bản nháp Form ({formDrafts.length})
                    </span>
                    <button
                      type="button"
                      onClick={onClearDrafts}
                      className="text-[10px] text-rose-500 hover:underline"
                    >
                      Xóa hết
                    </button>
                  </div>
                  <div className="space-y-1.5 max-h-36 overflow-y-auto">
                    {formDrafts.slice(0, 5).map((draft) => (
                      <div
                        key={draft.id}
                        className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-semibold text-sky-600 dark:text-sky-400 truncate">
                            {draft.domain} · {draft.fieldLabel}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                onPasteDraft(draft.text);
                                setCopiedDraftId(draft.id);
                                setTimeout(() => setCopiedDraftId(null), 1500);
                              }}
                              className="px-1.5 py-0.5 rounded bg-sky-600 hover:bg-sky-700 text-white text-[10px] font-medium"
                            >
                              {copiedDraftId === draft.id ? 'Đã dán' : 'Khôi phục'}
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteDraft(draft.id)}
                              className="p-0.5 text-slate-400 hover:text-rose-500"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                        <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2">
                          {draft.text}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
