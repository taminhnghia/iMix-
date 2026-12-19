import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlarmClock,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  Calculator,
  Check,
  ChevronDown,
  Clapperboard,
  ClipboardPaste,
  Columns2,
  Copy,
  Download,
  ExternalLink,
  EyeOff,
  Folder,
  FolderKanban,
  GraduationCap,
  Home,
  KeyRound,
  Layers,
  Link2,
  Lock,
  Minimize2,
  Minus,
  Moon,
  MoreVertical,
  PanelLeft,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Pin,
  Plus,
  RefreshCw,
  RotateCcw,
  Route,
  Search,
  Send,
  Share2,
  Shield,
  ShieldCheck,
  Sparkles,
  Square,
  Star,
  Sun,
  Tag,
  Timer,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import {
  BrowserTab,
  ClosedTabRecord,
  HighlightColor,
  PageContent,
  PipVideoState,
  QuickNoteItem,
  ReadLaterItem,
  RenderMode,
  SearchResultItem,
  SessionSnapshot,
  SidePanelMode,
  SiteRule,
  TabGroup,
  TabGroupColor,
  WebHighlight,
  WorkspaceId,
} from './types/browser';
import {
  ACCENT_THEMES,
  BRAND_NAME,
  createSafeId,
  DEFAULT_SETTINGS,
  extractDomain,
  normalizeOmniboxInput,
  WORKSPACES,
} from './lib/browserData';
import {
  fetchPageDeduplicated,
  getCachedPage,
  scheduleHoverPrefetch,
  warmBookmarksInBackground,
} from './lib/pageCache';
import {
  exportFullImixBackup,
  parseImixBackupFile,
  restoreLocalBackupExtras,
} from './lib/backupRestore';
import {
  clearBrowserPin,
  getStoredPinLock,
  saveBrowserPin,
  StoredPinLock,
} from './lib/pinLock';
import {
  evaluateOmniboxInstant,
  fetchOmniboxSuggestions,
} from './lib/smartOmnibox';
import { matchSlashCommands, type SlashCommandId } from './lib/slashCommands';
import {
  applyLocalBackupExtras,
  buildBrowserBackupPayload,
  getLocalZapperRuleCount,
  triggerBackupDownload,
  type ImixBrowserBackup,
} from './lib/browserBackup';
import {
  formatClockMMSS,
  playPomodoroChime,
  POMODORO_PRESETS,
  type PomodoroPresetId,
} from './components/PomodoroModal';
import { useCloudSync } from './hooks/useCloudSync';
import { WebViewport } from './components/WebViewport';
import { SiteFavicon } from './components/SiteFavicon';
import { ImixLogo, IMIX_AVATAR_URL } from './components/ImixLogo';
import { PanelSkeleton } from './components/PremiumMotion';
import { useLanguage } from './contexts/LanguageContext';
import { InstallAppButton, OfflineIndicator } from './components/InstallAppModal';
import type { TextSelectionPayload } from './components/SelectionSmartPopup';
import type { MiniAppId } from './components/MiniAppSidebar';
import { MobileBottomBar } from './components/MobileBottomBar';
import {
  loadFlashcards,
  loadFlashcardStreak,
  rateFlashcard,
  recordFlashcardStudy,
  saveFlashcards,
  type FlashcardDeck,
  type FlashcardItem,
  type FlashcardRating,
  type FlashcardStreak,
} from './lib/flashcards';
import {
  isEyeCareActiveNow,
  loadEyeCareConfig,
  saveEyeCareConfig,
  type EyeCareConfig,
} from './lib/eyeCare';
import {
  getSessionContainer,
  resolveTabPartition,
  type SessionContainerId,
} from './lib/sessions';
import {
  loadFocusShield,
  matchBlockedDomain,
  saveFocusShield,
  type FocusShieldConfig,
} from './lib/focusShield';
import {
  addScreenTimeSeconds,
  classifyDomain,
  computeDayBreakdown,
  getTodayStamp,
  loadScreenTime,
  saveScreenTime,
  type ScreenTimeStore,
} from './lib/screenTime';
import {
  formatInvoiceBlock,
  loadAutofillProfiles,
  saveAutofillProfiles,
  type AutofillProfile,
} from './lib/autofillVault';
import { MouseGestureOverlay } from './components/MouseGestureOverlay';
import {
  loadMouseGesturesEnabled,
  matchGestureCode,
  saveMouseGesturesEnabled,
  type GestureActionId,
} from './lib/mouseGestures';
import type { MediaControlPayload } from './components/MiniToolsPanel';
import type {
  SearchEngineId,
  SettingsSectionId,
  StartupBehavior,
} from './components/BrowserSettingsView';
import {
  buildTaskbarBadgeDataUrl,
  WindowLabelPopover,
} from './components/WindowLabelPopover';
import type { AutoRefreshConfig } from './components/PageToolsPopover';
import {
  deleteOfflineArticle,
  listOfflineArticles,
  saveOfflineArticle,
  stripHtmlToCleanText,
  type OfflineArticle,
} from './lib/offlineVault';
import {
  addDomainZapperRule,
  clearDomainZapperRules,
  getDomainZapperRules,
  undoLastDomainZapperRule,
} from './lib/elementZapper';
import {
  createListenQueueItem,
  loadListenQueue,
  saveListenQueue,
  type ListenQueueItem,
} from './lib/listenQueue';

// Code-split on-demand modals, drawers, and secondary views for instant browser startup
const BrowserSettingsView = lazy(() =>
  import('./components/BrowserSettingsView').then((m) => ({ default: m.BrowserSettingsView }))
);
const SidePanels = lazy(() =>
  import('./components/SidePanels').then((m) => ({ default: m.SidePanels }))
);
const MiniAppSidebar = lazy(() =>
  import('./components/MiniAppSidebar').then((m) => ({ default: m.MiniAppSidebar }))
);
const MobileTabSwitcher = lazy(() =>
  import('./components/MobileTabSwitcher').then((m) => ({ default: m.MobileTabSwitcher }))
);
const SelectionSmartPopup = lazy(() =>
  import('./components/SelectionSmartPopup').then((m) => ({ default: m.SelectionSmartPopup }))
);
const CommandPalette = lazy(() =>
  import('./components/CommandPalette').then((m) => ({ default: m.CommandPalette }))
);
const PipPlayerOverlay = lazy(() =>
  import('./components/PipPlayerOverlay').then((m) => ({ default: m.PipPlayerOverlay }))
);
const PinLockOverlay = lazy(() =>
  import('./components/PinLockOverlay').then((m) => ({ default: m.PinLockOverlay }))
);
const DownloadTray = lazy(() =>
  import('./components/DownloadTray').then((m) => ({ default: m.DownloadTray }))
);
const ScreenshotModal = lazy(() =>
  import('./components/ScreenshotModal').then((m) => ({ default: m.ScreenshotModal }))
);
const QuickTranslateModal = lazy(() =>
  import('./components/QuickTranslateModal').then((m) => ({ default: m.QuickTranslateModal }))
);
const FlashcardsModal = lazy(() =>
  import('./components/FlashcardsModal').then((m) => ({ default: m.FlashcardsModal }))
);
const PageExtractorModal = lazy(() =>
  import('./components/PageExtractorModal').then((m) => ({ default: m.PageExtractorModal }))
);
const MorningBriefingModal = lazy(() =>
  import('./components/MorningBriefingModal').then((m) => ({ default: m.MorningBriefingModal }))
);
const ScreenTimeModal = lazy(() =>
  import('./components/ScreenTimeModal').then((m) => ({ default: m.ScreenTimeModal }))
);
const AutofillVaultModal = lazy(() =>
  import('./components/AutofillVaultModal').then((m) => ({ default: m.AutofillVaultModal }))
);
const ProfileHubPopover = lazy(() =>
  import('./components/ProfileHubPopover').then((m) => ({ default: m.ProfileHubPopover }))
);
const BrowserMenuPopover = lazy(() =>
  import('./components/BrowserMenuPopover').then((m) => ({ default: m.BrowserMenuPopover }))
);
const MediaDownloaderPopover = lazy(() =>
  import('./components/MediaDownloaderPopover').then((m) => ({ default: m.MediaDownloaderPopover }))
);
const LittlePreviewModal = lazy(() =>
  import('./components/LittlePreviewModal').then((m) => ({ default: m.LittlePreviewModal }))
);
const SnippetsVaultModal = lazy(() =>
  import('./components/SnippetsVaultModal').then((m) => ({ default: m.SnippetsVaultModal }))
);
const DropShelfModal = lazy(() =>
  import('./components/DropShelfModal').then((m) => ({ default: m.DropShelfModal }))
);
const QuickQrModal = lazy(() =>
  import('./components/QuickQrModal').then((m) => ({ default: m.QuickQrModal }))
);
const BossKeyOverlay = lazy(() =>
  import('./components/BossKeyOverlay').then((m) => ({ default: m.BossKeyOverlay }))
);
const PageToolsPopover = lazy(() =>
  import('./components/PageToolsPopover').then((m) => ({ default: m.PageToolsPopover }))
);
const TempMailModal = lazy(() =>
  import('./components/TempMailModal').then((m) => ({ default: m.TempMailModal }))
);
const TabPackModal = lazy(() =>
  import('./components/TabPackModal').then((m) => ({ default: m.TabPackModal }))
);
const TabSearchPopover = lazy(() =>
  import('./components/TabSearchPopover').then((m) => ({ default: m.TabSearchPopover }))
);
const DemoPrivacyOverlay = lazy(() =>
  import('./components/DemoPrivacyOverlay').then((m) => ({ default: m.DemoPrivacyOverlay }))
);
const LandingPage = lazy(() =>
  import('./components/LandingPage').then((m) => ({ default: m.LandingPage }))
);
const OfflineVaultModal = lazy(() =>
  import('./components/OfflineVaultModal').then((m) => ({ default: m.OfflineVaultModal }))
);
const AiDigestModal = lazy(() =>
  import('./components/AiDigestModal').then((m) => ({ default: m.AiDigestModal }))
);
const SendTabPopover = lazy(() =>
  import('./components/SendTabPopover').then((m) => ({ default: m.SendTabPopover }))
);
const ListenQueueBar = lazy(() =>
  import('./components/ListenQueueBar').then((m) => ({ default: m.ListenQueueBar }))
);
const PomodoroModal = lazy(() =>
  import('./components/PomodoroModal').then((m) => ({ default: m.PomodoroModal }))
);
const BackupRestoreModal = lazy(() =>
  import('./components/BackupRestoreModal').then((m) => ({ default: m.BackupRestoreModal }))
);
import {
  type BrowserProfile,
  type ProfileProxyConfig,
  getInitials,
  getProfileColorClass,
  loadActiveProfileId,
  loadProfiles,
  saveActiveProfileId,
  saveProfiles,
} from './lib/profiles';
import {
  type ClipboardEntry,
  computeSnoozeWakeTime,
  decodeTabPackInput,
  type DetectedMediaItem,
  type DropShelfItem,
  type FormDraftItem,
  formatSnoozeTime,
  loadClipboardHistory,
  loadDropShelf,
  loadFormDrafts,
  loadRoutingRules,
  loadSnippets,
  loadSnoozedTabs,
  matchUrlRoutingRule,
  playAlertChime,
  saveClipboardHistory,
  saveDropShelf,
  saveFormDrafts,
  saveRoutingRules,
  saveSnippets,
  saveSnoozedTabs,
  type SnippetItem,
  type SnoozedTabItem,
  type SnoozePresetId,
  type TabPackPayload,
  upsertFormDraft,
  type UrlRoutingRule,
} from './lib/powerTools';
import {
  type DesktopDownloadItem,
  type DesktopUpdateStatus,
  dispatchWebViewCommand,
  getDesktopBridge,
  isElectronDesktop,
} from './lib/desktopBridge';

const NOTES_LOCAL_KEY = 'kairo_quick_notes_v1';
const READ_LATER_LOCAL_KEY = 'kairo_read_later_v1';
const SITE_RULES_LOCAL_KEY = 'kairo_site_rules_v1';
const HIGHLIGHTS_LOCAL_KEY = 'kairo_highlights_v1';
const SESSIONS_LOCAL_KEY = 'kairo_sessions_v1';
const LAST_SESSION_LOCAL_KEY = 'kairo_last_session_v1';
const SEARCH_ENGINE_LOCAL_KEY = 'kairo_search_engine_v1';
const STARTUP_BEHAVIOR_LOCAL_KEY = 'kairo_startup_behavior_v1';
const STARTUP_URLS_LOCAL_KEY = 'kairo_startup_urls_v1';
const WINDOW_LABEL_LOCAL_KEY = 'kairo_window_label_v1';

const TAB_GROUP_STYLES: Record<
  TabGroupColor,
  { name: string; dot: string; badge: string; border: string }
> = {
  blue: {
    name: 'Xanh dương',
    dot: 'bg-blue-500',
    badge: 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30',
    border: 'border-t-2 border-t-blue-500',
  },
  emerald: {
    name: 'Xanh lục',
    dot: 'bg-emerald-500',
    badge: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
    border: 'border-t-2 border-t-emerald-500',
  },
  amber: {
    name: 'Hổ phách',
    dot: 'bg-amber-500',
    badge: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
    border: 'border-t-2 border-t-amber-500',
  },
  rose: {
    name: 'Hồng đỏ',
    dot: 'bg-rose-500',
    badge: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
    border: 'border-t-2 border-t-rose-500',
  },
  violet: {
    name: 'Tím',
    dot: 'bg-violet-500',
    badge: 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30',
    border: 'border-t-2 border-t-violet-500',
  },
  cyan: {
    name: 'Xanh ngọc',
    dot: 'bg-cyan-500',
    badge: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/30',
    border: 'border-t-2 border-t-cyan-500',
  },
};

const GROUP_COLOR_LIST: TabGroupColor[] = ['blue', 'emerald', 'amber', 'rose', 'violet', 'cyan'];

function createInitialTab(workspaceId: WorkspaceId, isIncognito = false): BrowserTab {
  return {
    id: createSafeId('tab'),
    workspaceId,
    title: isIncognito ? 'Tab Ẩn danh mới' : 'Tab mới',
    url: 'imix://newtab',
    faviconUrl: null,
    isIncognito,
    isPinned: false,
    isSleeping: false,
    renderMode: 'live',
    isLoading: false,
    error: null,
    historyStack: ['imix://newtab'],
    historyIndex: 0,
    pageContent: null,
    searchResults: null,
    searchQuery: null,
    searchLoadTimeMs: null,
    adsBlockedCount: 0,
    lastActiveAt: Date.now(),
  };
}

interface PersistedTabSnapshot {
  id: string;
  workspaceId: WorkspaceId;
  title: string;
  url: string;
  faviconUrl?: string | null;
  isPinned: boolean;
  groupId?: string | null;
}

function loadRestoredSession(): {
  workspaceId: WorkspaceId;
  tabs: BrowserTab[];
  activeTabId: string;
} {
  try {
    const startupPref = localStorage.getItem(STARTUP_BEHAVIOR_LOCAL_KEY);
    if (startupPref === 'newtab') {
      const freshTab = createInitialTab('personal', false);
      return { workspaceId: 'personal', tabs: [freshTab], activeTabId: freshTab.id };
    }
    const raw = localStorage.getItem(LAST_SESSION_LOCAL_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as {
        workspaceId?: WorkspaceId;
        activeTabId?: string;
        tabs?: PersistedTabSnapshot[];
      };
      const validWs: WorkspaceId =
        parsed.workspaceId === 'work' || parsed.workspaceId === 'research'
          ? parsed.workspaceId
          : 'personal';
      if (Array.isArray(parsed.tabs) && parsed.tabs.length > 0) {
        const restoredTabs: BrowserTab[] = parsed.tabs
          .filter(
            (t) =>
              t &&
              typeof t.url === 'string' &&
              (t.url === 'imix://newtab' ||
                t.url === 'imix://settings' ||
                t.url === 'kairo://newtab' ||
                t.url === 'kairo://settings' ||
                /^https?:\/\//i.test(t.url))
          )
          .slice(0, 20)
          .map((t) => ({
            ...createInitialTab(
              t.workspaceId === 'work' || t.workspaceId === 'research' ? t.workspaceId : 'personal',
              false
            ),
            id: typeof t.id === 'string' && t.id ? t.id : createSafeId('tab'),
            title:
              t.url === 'imix://settings' || t.url === 'kairo://settings'
                ? 'Cài đặt — iMix'
                : typeof t.title === 'string' && t.title
                ? t.title
                : extractDomain(t.url) || 'Tab mới',
            url: t.url,
            faviconUrl: t.faviconUrl || null,
            isPinned: Boolean(t.isPinned),
            groupId: t.groupId ?? undefined,
            historyStack: [t.url],
            historyIndex: 0,
          }));
        if (restoredTabs.length > 0) {
          const matchedActive =
            restoredTabs.find((t) => t.id === parsed.activeTabId)?.id || restoredTabs[0].id;
          return { workspaceId: validWs, tabs: restoredTabs, activeTabId: matchedActive };
        }
      }
    }
  } catch {
    // ignore corrupt session storage
  }
  const initialTab = createInitialTab('personal', false);
  return { workspaceId: 'personal', tabs: [initialTab], activeTabId: initialTab.id };
}

export default function App() {
  const { lang, t, toggleLang } = useLanguage();
  const cloud = useCloudSync();
  const { settings } = cloud;
  const accent = ACCENT_THEMES[settings.accentColor];
  const initialSessionRef = useRef<ReturnType<typeof loadRestoredSession> | null>(null);
  if (!initialSessionRef.current) {
    initialSessionRef.current = loadRestoredSession();
  }

  const [workspaceId, setWorkspaceId] = useState<WorkspaceId>(initialSessionRef.current.workspaceId);
  const [tabs, setTabs] = useState<BrowserTab[]>(initialSessionRef.current.tabs);
  const [activeTabId, setActiveTabId] = useState<string>(initialSessionRef.current.activeTabId);
  const [splitTabId, setSplitTabId] = useState<string | null>(null);
  const [closedTabs, setClosedTabs] = useState<ClosedTabRecord[]>([]);

  // Desktop & Pro Tools State (Download Manager, Screenshot, Quick Translate, Mini-App Sidebar, Frameless & Auto-Update)
  const [downloads, setDownloads] = useState<DesktopDownloadItem[]>([]);
  const [downloadsOpen, setDownloadsOpen] = useState(false);
  const [screenshotDataUrl, setScreenshotDataUrl] = useState<string | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [quickTranslateText, setQuickTranslateText] = useState<string | null>(null);
  const [miniAppRailVisible, setMiniAppRailVisible] = useState(false);
  const [activeMiniApp, setActiveMiniApp] = useState<MiniAppId | null>(null);
  const [isWindowMaximized, setIsWindowMaximized] = useState(false);
  const [updateStatus, setUpdateStatus] = useState<DesktopUpdateStatus | null>(null);
  const [updateBannerDismissed, setUpdateBannerDismissed] = useState(false);
  const [quickToast, setQuickToast] = useState<string | null>(null);
  const [omniboxContextMenu, setOmniboxContextMenu] = useState<{ x: number; y: number } | null>(null);
  const pasteEventFiredRef = useRef(false);
  const justFocusedOmniboxRef = useRef(false);
  const quickToastTimerRef = useRef<number | null>(null);

  // Profiles, Compact Menu, Chrome-Style Settings & Taskbar Window Annotation State
  const [profiles, setProfiles] = useState<BrowserProfile[]>(() => loadProfiles());
  const [activeProfileId, setActiveProfileId] = useState<string>(() =>
    loadActiveProfileId(loadProfiles())
  );
  const [profileHubOpen, setProfileHubOpen] = useState(false);
  const [mobileTabSwitcherOpen, setMobileTabSwitcherOpen] = useState(false);
  const tabStripRef = useRef<HTMLDivElement | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [bookmarkBarMode, setBookmarkBarMode] = useState<'newtab' | 'always' | 'hidden'>(() => {
    try {
      const saved = localStorage.getItem('imix_bookmark_bar_mode_v1');
      if (saved === 'newtab' || saved === 'always' || saved === 'hidden') return saved;
    } catch {
      // ignore
    }
    return 'newtab';
  });
  const [windowLabelOpen, setWindowLabelOpen] = useState(false);
  const [windowLabel, setWindowLabel] = useState<string>(() => {
    try {
      const fromUrl = new URLSearchParams(window.location.search).get('winLabel');
      if (fromUrl && fromUrl.trim()) return fromUrl.trim().slice(0, 48);
      return localStorage.getItem(WINDOW_LABEL_LOCAL_KEY) || '';
    } catch {
      return '';
    }
  });
  const [windowLabelColor, setWindowLabelColor] = useState<BrowserProfile['color']>('blue');
  const [searchEngine, setSearchEngine] = useState<SearchEngineId>(() => {
    try {
      const saved = localStorage.getItem(SEARCH_ENGINE_LOCAL_KEY) as SearchEngineId | null;
      if (saved === 'google' || saved === 'duckduckgo' || saved === 'bing' || saved === 'kairo') {
        return saved;
      }
    } catch {
      // ignore
    }
    return 'google';
  });
  const [startupBehavior, setStartupBehavior] = useState<StartupBehavior>(() => {
    try {
      const saved = localStorage.getItem(STARTUP_BEHAVIOR_LOCAL_KEY);
      if (saved === 'newtab' || saved === 'specific' || saved === 'restore') return saved;
    } catch {
      // ignore
    }
    return 'restore';
  });
  const [startupUrls, setStartupUrls] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STARTUP_URLS_LOCAL_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) {
          return parsed.filter((u): u is string => typeof u === 'string' && /^https?:\/\//i.test(u));
        }
      }
    } catch {
      // ignore
    }
    return [];
  });

  const activeProfile = useMemo(
    () => profiles.find((p) => p.id === activeProfileId) || profiles[0],
    [profiles, activeProfileId]
  );

  // Breakthrough Power Features State (Media Downloader, Little Preview, URL Auto-Routing, Snippets/Clipboard, Extensions, Drop Shelf, QR, Auto-Refresh, Form Recovery, Boss Key)
  const [settingsInitialSection, setSettingsInitialSection] = useState<SettingsSectionId | undefined>(
    undefined
  );
  const [routingRules, setRoutingRules] = useState<UrlRoutingRule[]>(() => loadRoutingRules());
  const [snippets, setSnippets] = useState<SnippetItem[]>(() => loadSnippets());
  const [clipboardHistory, setClipboardHistory] = useState<ClipboardEntry[]>(() =>
    loadClipboardHistory()
  );
  const [detectedMedia, setDetectedMedia] = useState<DetectedMediaItem[]>([]);
  const [mediaPopoverOpen, setMediaPopoverOpen] = useState(false);
  const [snippetsOpen, setSnippetsOpen] = useState(false);
  const [littlePreviewUrl, setLittlePreviewUrl] = useState<string | null>(null);
  const [routingToast, setRoutingToast] = useState<string | null>(null);
  const [dropShelfItems, setDropShelfItems] = useState<DropShelfItem[]>(() => loadDropShelf());
  const [dropShelfOpen, setDropShelfOpen] = useState(false);
  const [formDrafts, setFormDrafts] = useState<FormDraftItem[]>(() => loadFormDrafts());
  const [pageToolsOpen, setPageToolsOpen] = useState(false);
  const [quickQr, setQuickQr] = useState<{ value: string; title?: string } | null>(null);
  const [bossKeyOpen, setBossKeyOpen] = useState(false);
  const [tempMailOpen, setTempMailOpen] = useState(false);
  const [tabPackOpen, setTabPackOpen] = useState(false);
  const [incomingTabPack, setIncomingTabPack] = useState<TabPackPayload | null>(null);
  const [demoMode, setDemoMode] = useState(false);
  const [showLanding, setShowLanding] = useState<boolean>(() => {
    if (isElectronDesktop()) return false;
    try {
      const isStandalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as { standalone?: boolean }).standalone === true;
      if (isStandalone) return false;
      const path = window.location.pathname.toLowerCase();
      const params = new URLSearchParams(window.location.search);
      if (path.startsWith('/landing') || path.startsWith('/download')) return true;
      if (
        path.startsWith('/app') ||
        params.has('pack') ||
        params.get('app') === '1' ||
        params.get('newtab') === '1'
      ) {
        return false;
      }
      return true;
    } catch {
      return true;
    }
  });
  const [snoozedTabs, setSnoozedTabs] = useState<SnoozedTabItem[]>(() => loadSnoozedTabs());
  const [syncScrollSplit, setSyncScrollSplit] = useState(false);
  const [splitScrollEvent, setSplitScrollEvent] = useState<{
    source: 'left' | 'right';
    ratio: number;
    seq: number;
  } | null>(null);
  const splitScrollSeqRef = useRef(0);
  const [autoRefreshMap, setAutoRefreshMap] = useState<Record<string, AutoRefreshConfig>>({});
  const [autoRefreshNowMs, setAutoRefreshNowMs] = useState(() => Date.now());

  const [addressInput, setAddressInput] = useState('');
  const [omniboxFocused, setOmniboxFocused] = useState(false);
  const [slashActiveIdx, setSlashActiveIdx] = useState(0);
  const [backupModalOpen, setBackupModalOpen] = useState(false);
  const [pomodoroOpen, setPomodoroOpen] = useState(false);
  const [pomodoroPhase, setPomodoroPhase] = useState<'focus' | 'break'>('focus');
  const [pomodoroPreset, setPomodoroPreset] = useState<PomodoroPresetId>('25_5');
  const [pomodoroSecondsLeft, setPomodoroSecondsLeft] = useState(25 * 60);
  const [pomodoroRunning, setPomodoroRunning] = useState(false);
  const [pomodoroHideDistractions, setPomodoroHideDistractions] = useState(true);
  const [pomodoroCompletedToday, setPomodoroCompletedToday] = useState<number>(() => {
    try {
      const todayKey = new Date().toISOString().slice(0, 10);
      const raw = localStorage.getItem('imix_pomodoro_today_v1');
      if (!raw) return 0;
      const parsed = JSON.parse(raw) as { date?: string; count?: number };
      return parsed.date === todayKey && typeof parsed.count === 'number' ? parsed.count : 0;
    } catch {
      return 0;
    }
  });
  const [sidePanel, setSidePanel] = useState<SidePanelMode>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [zoomPercent, setZoomPercent] = useState(100);
  const [darkWeb, setDarkWeb] = useState(false);
  const [findOpen, setFindOpen] = useState(false);
  const [splitRatio, setSplitRatio] = useState(50);
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);
  const [tabContextMenu, setTabContextMenu] = useState<{
    tabId: string;
    x: number;
    y: number;
  } | null>(null);
  const [draggedTabId, setDraggedTabId] = useState<string | null>(null);
  const [dragOverTabId, setDragOverTabId] = useState<string | null>(null);
  const [hoveredTabPreview, setHoveredTabPreview] = useState<{
    tabId: string;
    x: number;
    y: number;
  } | null>(null);
  const hoverPreviewTimerRef = useRef<number | null>(null);
  const [liveSearchSuggestions, setLiveSearchSuggestions] = useState<string[]>([]);
  const [flashcards, setFlashcards] = useState<FlashcardItem[]>(() => loadFlashcards());
  const [flashcardStreak, setFlashcardStreak] = useState<FlashcardStreak>(() =>
    loadFlashcardStreak()
  );
  const [flashcardsOpen, setFlashcardsOpen] = useState(false);
  const [tabSearchOpen, setTabSearchOpen] = useState(false);
  const [draggedBookmarkId, setDraggedBookmarkId] = useState<string | null>(null);
  const [openBookmarkFolder, setOpenBookmarkFolder] = useState<string | null>(null);
  const [editingBookmark, setEditingBookmark] = useState<{
    id: string;
    title: string;
    url: string;
    folder: string;
  } | null>(null);
  const [eyeCare, setEyeCare] = useState<EyeCareConfig>(() => loadEyeCareConfig());
  const [eyeCareNowTick, setEyeCareNowTick] = useState(() => Date.now());
  const [smartSelection, setSmartSelection] = useState<TextSelectionPayload | null>(null);
  const [pageExtractorOpen, setPageExtractorOpen] = useState(false);
  const [focusShield, setFocusShield] = useState<FocusShieldConfig>(() => loadFocusShield());
  const [eyeBreakOpen, setEyeBreakOpen] = useState(false);
  const [pinSetupOpen, setPinSetupOpen] = useState(false);
  const [morningBriefingOpen, setMorningBriefingOpen] = useState(false);
  const [screenTimeOpen, setScreenTimeOpen] = useState(false);
  const [screenTime, setScreenTime] = useState<ScreenTimeStore>(() => loadScreenTime());
  const [entLimitDismissedDate, setEntLimitDismissedDate] = useState<string | null>(null);
  const [autofillVaultOpen, setAutofillVaultOpen] = useState(false);
  const [autofillProfiles, setAutofillProfiles] = useState<AutofillProfile[]>(() =>
    loadAutofillProfiles()
  );
  const [mouseGesturesEnabled, setMouseGesturesEnabled] = useState<boolean>(() =>
    loadMouseGesturesEnabled()
  );
  const [vaultKey, setVaultKey] = useState<CryptoKey | null>(null);

  const [tabGroups, setTabGroups] = useState<TabGroup[]>([]);
  const [pipVideo, setPipVideo] = useState<PipVideoState | null>(null);
  const [storedPin, setStoredPin] = useState<StoredPinLock | null>(() => getStoredPinLock());
  const [isBrowserLocked, setIsBrowserLocked] = useState(false);

  const [readLater, setReadLater] = useState<ReadLaterItem[]>(() => {
    try {
      const raw = localStorage.getItem(READ_LATER_LOCAL_KEY);
      return raw ? (JSON.parse(raw) as ReadLaterItem[]) : [];
    } catch {
      return [];
    }
  });

  const [siteRules, setSiteRules] = useState<Record<string, SiteRule>>(() => {
    try {
      const raw = localStorage.getItem(SITE_RULES_LOCAL_KEY);
      return raw ? (JSON.parse(raw) as Record<string, SiteRule>) : {};
    } catch {
      return {};
    }
  });

  const [notes, setNotes] = useState<QuickNoteItem[]>(() => {
    try {
      const raw = localStorage.getItem(NOTES_LOCAL_KEY);
      return raw ? (JSON.parse(raw) as QuickNoteItem[]) : [];
    } catch {
      return [];
    }
  });

  // Upgrade v2.3 states: Vertical Tabs Collapse, Offline Vault, Element Zapper, AI Digest, Send Tab, Listen Queue
  const [verticalSidebarCollapsed, setVerticalSidebarCollapsed] = useState(false);
  const [offlineVaultOpen, setOfflineVaultOpen] = useState(false);
  const [offlineArticles, setOfflineArticles] = useState<OfflineArticle[]>([]);
  const [savingOffline, setSavingOffline] = useState(false);
  const [zapperActive, setZapperActive] = useState(false);
  const [zapperRevision, setZapperRevision] = useState(0);
  const [aiDigestOpen, setAiDigestOpen] = useState(false);
  const [aiDigestTab, setAiDigestTab] = useState<'digest' | 'vocab'>('digest');
  const [aiDigestText, setAiDigestText] = useState('');
  const [sendTabOpen, setSendTabOpen] = useState(false);
  const [listenQueue, setListenQueue] = useState<ListenQueueItem[]>(() => loadListenQueue());

  useEffect(() => {
    void listOfflineArticles().then(setOfflineArticles);
  }, []);

  useEffect(() => {
    saveListenQueue(listenQueue);
  }, [listenQueue]);

  // 2-Way Cloud Sync Merge (One-way cloud -> local merge on login/updates; never writes inside listener)
  useEffect(() => {
    if (!cloud.user || cloud.workspaceRecords.length === 0) return;

    const remoteCards = cloud.workspaceRecords.filter((r) => r.kind === 'flashcard');
    if (remoteCards.length > 0) {
      setFlashcards((prev) => {
        const map = new Map(prev.map((c) => [c.id, c]));
        let changed = false;
        for (const rec of remoteCards) {
          const meta = (rec.meta || {}) as Record<string, unknown>;
          const existing = map.get(rec.id);
          if (!existing || rec.updatedAtMs > (existing.createdAtMs || 0)) {
            map.set(rec.id, {
              id: rec.id,
              frontEn: rec.title,
              backVi: rec.subtitle || existing?.backVi || '',
              phonetic: typeof meta.phonetic === 'string' ? meta.phonetic : existing?.phonetic,
              exampleEn: rec.body || existing?.exampleEn,
              deck: (typeof meta.deck === 'string' ? meta.deck : existing?.deck || 'Từ web') as FlashcardDeck,
              sourceUrl: typeof meta.sourceUrl === 'string' ? meta.sourceUrl : existing?.sourceUrl,
              box: existing?.box ?? 0,
              intervalDays: existing?.intervalDays ?? 0,
              nextReviewAtMs: existing?.nextReviewAtMs ?? Date.now(),
              reviewCount: existing?.reviewCount ?? 0,
              createdAtMs: rec.updatedAtMs || rec.createdAtMs || Date.now(),
            });
            changed = true;
          }
        }
        return changed ? Array.from(map.values()).sort((a, b) => b.createdAtMs - a.createdAtMs) : prev;
      });
    }

    const remoteNotes = cloud.workspaceRecords.filter((r) => r.kind === 'note');
    if (remoteNotes.length > 0) {
      setNotes((prev) => {
        const map = new Map(prev.map((n) => [n.id, n]));
        let changed = false;
        for (const rec of remoteNotes) {
          const meta = (rec.meta || {}) as Record<string, unknown>;
          const existing = map.get(rec.id);
          if (!existing || rec.updatedAtMs > existing.updatedAtMs) {
            map.set(rec.id, {
              id: rec.id,
              title: rec.title,
              content: rec.body || '',
              sourceUrl: typeof meta.sourceUrl === 'string' ? meta.sourceUrl : undefined,
              sourceTitle: typeof meta.sourceTitle === 'string' ? meta.sourceTitle : undefined,
              updatedAtMs: rec.updatedAtMs || Date.now(),
            });
            changed = true;
          }
        }
        return changed ? Array.from(map.values()).sort((a, b) => b.updatedAtMs - a.updatedAtMs) : prev;
      });
    }

    const remoteAutofills = cloud.workspaceRecords.filter((r) => r.kind === 'autofill');
    if (remoteAutofills.length > 0) {
      setAutofillProfiles((prev) => {
        const map = new Map(prev.map((p) => [p.id, p]));
        let changed = false;
        for (const rec of remoteAutofills) {
          if (!rec.body) continue;
          try {
            const parsed = JSON.parse(rec.body) as AutofillProfile;
            if (parsed && typeof parsed.id === 'string' && typeof parsed.label === 'string') {
              if (!map.has(parsed.id)) {
                map.set(parsed.id, parsed);
                changed = true;
              }
            }
          } catch {
            // ignore malformed JSON
          }
        }
        return changed ? Array.from(map.values()) : prev;
      });
    }
  }, [cloud.user, cloud.workspaceRecords]);

  const [highlights, setHighlights] = useState<WebHighlight[]>(() => {
    try {
      const raw = localStorage.getItem(HIGHLIGHTS_LOCAL_KEY);
      return raw ? (JSON.parse(raw) as WebHighlight[]) : [];
    } catch {
      return [];
    }
  });

  const [sessions, setSessions] = useState<SessionSnapshot[]>(() => {
    try {
      const raw = localStorage.getItem(SESSIONS_LOCAL_KEY);
      return raw ? (JSON.parse(raw) as SessionSnapshot[]) : [];
    } catch {
      return [];
    }
  });

  const omniboxRef = useRef<HTMLInputElement>(null);
  const mainViewportRef = useRef<HTMLElement>(null);

  useEffect(() => {
    localStorage.setItem(NOTES_LOCAL_KEY, JSON.stringify(notes));
  }, [notes]);

  useEffect(() => {
    localStorage.setItem(READ_LATER_LOCAL_KEY, JSON.stringify(readLater));
  }, [readLater]);

  useEffect(() => {
    localStorage.setItem(SITE_RULES_LOCAL_KEY, JSON.stringify(siteRules));
  }, [siteRules]);

  useEffect(() => {
    localStorage.setItem(HIGHLIGHTS_LOCAL_KEY, JSON.stringify(highlights));
  }, [highlights]);

  useEffect(() => {
    localStorage.setItem(SESSIONS_LOCAL_KEY, JSON.stringify(sessions));
  }, [sessions]);

  useEffect(() => {
    saveFlashcards(flashcards);
  }, [flashcards]);

  useEffect(() => {
    saveEyeCareConfig(eyeCare);
  }, [eyeCare]);

  useEffect(() => {
    saveFocusShield(focusShield);
  }, [focusShield]);

  useEffect(() => {
    saveAutofillProfiles(autofillProfiles);
  }, [autofillProfiles]);

  useEffect(() => {
    saveMouseGesturesEnabled(mouseGesturesEnabled);
  }, [mouseGesturesEnabled]);

  useEffect(() => {
    saveScreenTime(screenTime);
  }, [screenTime]);

  // 20-20-20 Eye-Break gentle reminder every 20 minutes when enabled
  useEffect(() => {
    if (!focusShield.eyeBreak202020) {
      setEyeBreakOpen(false);
      return;
    }
    const id = window.setInterval(() => {
      setEyeBreakOpen(true);
    }, 20 * 60_000);
    return () => window.clearInterval(id);
  }, [focusShield.eyeBreak202020]);

  // Re-evaluate Eye-Care 19h-6h schedule every 60 seconds
  useEffect(() => {
    if (eyeCare.mode !== 'schedule') return;
    const id = window.setInterval(() => setEyeCareNowTick(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, [eyeCare.mode]);

  // Host-page text selection listener (for Web-mode Reader/Clean/Search pages)
  useEffect(() => {
    const onMouseUp = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target || !mainViewportRef.current?.contains(target)) return;
      if (target.closest('input, textarea, button, [contenteditable="true"]')) return;
      window.setTimeout(() => {
        const text = (window.getSelection?.()?.toString() || '').trim();
        if (text.length >= 2 && text.length <= 360) {
          setSmartSelection({ text, x: e.clientX, y: e.clientY });
        }
      }, 20);
    };
    const onMouseDown = () => {
      setSmartSelection(null);
    };
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('mousedown', onMouseDown);
    return () => {
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('mousedown', onMouseDown);
    };
  }, []);

  useEffect(() => {
    saveProfiles(profiles);
  }, [profiles]);

  useEffect(() => {
    saveActiveProfileId(activeProfileId);
  }, [activeProfileId]);

  useEffect(() => {
    localStorage.setItem(SEARCH_ENGINE_LOCAL_KEY, searchEngine);
  }, [searchEngine]);

  useEffect(() => {
    localStorage.setItem(STARTUP_BEHAVIOR_LOCAL_KEY, startupBehavior);
  }, [startupBehavior]);

  useEffect(() => {
    saveRoutingRules(routingRules);
  }, [routingRules]);

  useEffect(() => {
    saveSnippets(snippets);
  }, [snippets]);

  useEffect(() => {
    saveClipboardHistory(clipboardHistory);
  }, [clipboardHistory]);

  // Auto-apply saved Per-Profile Proxy configs to Electron sessions on startup
  useEffect(() => {
    const desktop = getDesktopBridge();
    if (!desktop?.setProfileProxy) return;
    for (const prof of profiles) {
      if (prof.proxy?.enabled && prof.proxy.host && prof.proxy.port) {
        void desktop.setProfileProxy(prof.partition, prof.proxy);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Capture copied text into Clipboard Vault & support Shift+Click Little Preview in Web mode
  useEffect(() => {
    const onCopy = () => {
      const text = window.getSelection()?.toString().trim();
      if (!text || text.length < 2) return;
      setClipboardHistory((prev) => {
        const deduped = prev.filter((item) => item.text !== text);
        return [
          {
            id: createSafeId('clip'),
            text: text.slice(0, 2000),
            copiedAtMs: Date.now(),
          },
          ...deduped,
        ].slice(0, 30);
      });
    };
    const onShiftLinkClick = (e: MouseEvent) => {
      if (!e.shiftKey || e.defaultPrevented) return;
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (anchor?.href && /^https?:\/\//i.test(anchor.href)) {
        e.preventDefault();
        e.stopPropagation();
        setLittlePreviewUrl(anchor.href);
      }
    };
    document.addEventListener('copy', onCopy);
    document.addEventListener('click', onShiftLinkClick, true);
    return () => {
      document.removeEventListener('copy', onCopy);
      document.removeEventListener('click', onShiftLinkClick, true);
    };
  }, []);

  // Link signed-in Google account metadata to active browser profile
  useEffect(() => {
    if (!cloud.user?.email) return;
    setProfiles((prev) =>
      prev.map((p) =>
        p.id === activeProfileId
          ? {
              ...p,
              linkedEmail: cloud.user!.email,
              photoURL: cloud.user!.photoURL || p.photoURL || null,
            }
          : p
      )
    );
  }, [cloud.user?.email, cloud.user?.photoURL, activeProfileId]);

  // Automatic Session Persistence: restore open non-incognito tabs next time iMix opens
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const persistable: PersistedTabSnapshot[] = tabs
          .filter(
            (t) =>
              !t.isIncognito &&
              (t.url === 'imix://newtab' ||
                t.url === 'imix://settings' ||
                t.url === 'kairo://newtab' ||
                t.url === 'kairo://settings' ||
                /^https?:\/\//i.test(t.url))
          )
          .slice(0, 20)
          .map((t) => ({
            id: t.id,
            workspaceId: t.workspaceId,
            title: t.title,
            url: t.url,
            faviconUrl: t.faviconUrl,
            isPinned: t.isPinned,
            groupId: t.groupId,
          }));
        localStorage.setItem(
          LAST_SESSION_LOCAL_KEY,
          JSON.stringify({ workspaceId, activeTabId, tabs: persistable })
        );
      } catch {
        // ignore quota errors
      }
    }, 450);
    return () => window.clearTimeout(timer);
  }, [tabs, activeTabId, workspaceId]);

  // Sync theme class (.dark) and battery-saver class on <html>
  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const shouldBeDark =
        settings.theme === 'dark' || (settings.theme === 'system' && media.matches);
      root.classList.toggle('dark', shouldBeDark);
    };

    applyTheme();
    media.addEventListener('change', applyTheme);
    return () => media.removeEventListener('change', applyTheme);
  }, [settings.theme]);

  useEffect(() => {
    document.documentElement.classList.toggle('battery-saver', settings.batterySaver);
  }, [settings.batterySaver]);

  useEffect(() => {
    document.documentElement.classList.toggle('lite-mode', Boolean(settings.liteMode));
  }, [settings.liteMode]);

  const showQuickToast = useCallback((message: string) => {
    setQuickToast(message);
    if (quickToastTimerRef.current) {
      window.clearTimeout(quickToastTimerRef.current);
    }
    quickToastTimerRef.current = window.setTimeout(() => {
      setQuickToast(null);
      quickToastTimerRef.current = null;
    }, 2600);
  }, []);

  const workspaceTabs = useMemo(
    () => tabs.filter((t) => t.workspaceId === workspaceId),
    [tabs, workspaceId]
  );

  const activeTab = useMemo(() => {
    return tabs.find((t) => t.id === activeTabId) || workspaceTabs[0] || tabs[0];
  }, [tabs, activeTabId, workspaceTabs]);

  const splitTab = useMemo(() => {
    if (!splitTabId || splitTabId === activeTab.id) return null;
    return tabs.find((t) => t.id === splitTabId) || null;
  }, [tabs, splitTabId, activeTab.id]);

  // Keep omnibox synced with active tab URL & sync Taskbar Window Title + Windows Overlay Badge!
  useEffect(() => {
    if (!activeTab) return;
    if (
      activeTab.url === 'imix://newtab' ||
      activeTab.url === 'kairo://newtab' ||
      activeTab.url === 'veloce://newtab'
    ) {
      setAddressInput('');
    } else if (
      activeTab.url.startsWith('imix://search?q=') ||
      activeTab.url.startsWith('kairo://search?q=') ||
      activeTab.url.startsWith('veloce://search?q=')
    ) {
      setAddressInput(activeTab.searchQuery || '');
    } else {
      setAddressInput(activeTab.url);
    }
  }, [activeTab?.id, activeTab?.url, activeTab?.searchQuery]);

  useEffect(() => {
    const cleanLabel = windowLabel.trim();
    const tabTitle = activeTab?.title || 'Tab mới';
    const fullTitle = cleanLabel
      ? `[${cleanLabel}] ${tabTitle} — ${BRAND_NAME}`
      : `${tabTitle} — ${BRAND_NAME} (${activeProfile.name})`;
    document.title = fullTitle;

    const desktop = getDesktopBridge();
    if (desktop?.setWindowMeta) {
      const badgeLabel = cleanLabel || (activeProfile.id !== 'profile-personal' ? activeProfile.name : '');
      const badgeColor = cleanLabel ? windowLabelColor : activeProfile.color;
      const badgeDataUrl = badgeLabel ? buildTaskbarBadgeDataUrl(badgeLabel, badgeColor) : null;
      void desktop.setWindowMeta({
        title: fullTitle,
        label: badgeLabel || BRAND_NAME,
        badgeDataUrl,
      });
    }
  }, [windowLabel, windowLabelColor, activeTab?.title, activeProfile.id, activeProfile.name, activeProfile.color]);

  // Auto-hibernation timer for inactive background tabs (aggressive in Lite Mode or Battery Saver)
  useEffect(() => {
    const interval = window.setInterval(() => {
      const baseMinutes = settings.liteMode
        ? Math.max(1, Math.min(2, settings.sleepAfterMinutes / 2))
        : settings.batterySaver
          ? Math.max(1, settings.sleepAfterMinutes / 2)
          : settings.sleepAfterMinutes;
      const thresholdMs = baseMinutes * 60_000;
      const now = Date.now();
      setTabs((prev) =>
        prev.map((tab) => {
          if (
            tab.id === activeTab.id ||
            tab.id === splitTabId ||
            tab.isSleeping ||
            tab.url === 'imix://newtab' ||
            tab.url === 'kairo://newtab'
          ) {
            return tab;
          }
          if (now - tab.lastActiveAt >= thresholdMs) {
            return { ...tab, isSleeping: true };
          }
          return tab;
        })
      );
    }, 30_000);
    return () => window.clearInterval(interval);
  }, [activeTab.id, splitTabId, settings.batterySaver, settings.liteMode, settings.sleepAfterMinutes]);

  // Sync device session metadata when active tab changes (never incognito)
  useEffect(() => {
    if (!cloud.user || !cloud.accountReady || activeTab.isIncognito) return;
    const timer = window.setTimeout(() => {
      void cloud.syncDeviceState(
        tabs.filter((t) => !t.isIncognito).length,
        activeTab.title,
        activeTab.url
      );
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [
    cloud.user,
    cloud.accountReady,
    activeTab.title,
    activeTab.url,
    activeTab.isIncognito,
    tabs.length,
    cloud.syncDeviceState,
  ]);

  // Silent background prefetch on hover (120ms debounce + deduplication)
  const prefetchUrl = useCallback(
    (rawUrl: string) => {
      if (!rawUrl.startsWith('http://') && !rawUrl.startsWith('https://')) return;
      const desktop = getDesktopBridge();
      if (desktop) {
        void desktop.preconnect?.(rawUrl, workspaceId);
        return;
      }
      const targetDomain = extractDomain(rawUrl);
      const effectiveAdBlock =
        (targetDomain && siteRules[targetDomain]?.adBlockLevel) || settings.adBlockLevel;
      scheduleHoverPrefetch(rawUrl, {
        adBlockLevel: effectiveAdBlock,
        httpsOnly: settings.httpsOnly,
        antiFingerprint: settings.antiFingerprint,
        liteMode: Boolean(settings.liteMode),
      });
    },
    [
      workspaceId,
      siteRules,
      settings.adBlockLevel,
      settings.httpsOnly,
      settings.antiFingerprint,
      settings.liteMode,
    ]
  );

  // Idle background warming of top bookmarks so clicking them feels instant
  const warmedBookmarksRef = useRef(false);
  useEffect(() => {
    if (warmedBookmarksRef.current || isElectronDesktop() || cloud.bookmarks.length === 0) return;
    warmedBookmarksRef.current = true;
    const urls = [
      ...cloud.bookmarks.filter((b) => b.isPinned).map((b) => b.url),
      ...cloud.bookmarks.filter((b) => !b.isPinned).map((b) => b.url),
    ].slice(0, 6);
    warmBookmarksInBackground(urls, {
      adBlockLevel: settings.adBlockLevel,
      httpsOnly: settings.httpsOnly,
      antiFingerprint: settings.antiFingerprint,
      liteMode: Boolean(settings.liteMode),
    });
  }, [
    cloud.bookmarks,
    settings.adBlockLevel,
    settings.httpsOnly,
    settings.antiFingerprint,
    settings.liteMode,
  ]);

  const tabsRef = useRef(tabs);
  tabsRef.current = tabs;
  const workspaceIdRef = useRef(workspaceId);
  workspaceIdRef.current = workspaceId;

  // Core Fast Navigation Engine (Stale-While-Revalidate instant cache + Lite Mode + Per-Site Rules)
  const navigateTab = useCallback(
    async (
      tabId: string,
      rawInput: string,
      options?: { pushHistory?: boolean; bypassCache?: boolean; preferredRenderMode?: RenderMode }
    ) => {
      const pushHistory = options?.pushHistory ?? true;
      const trimmedLower = rawInput.trim().toLowerCase();

      // Built-in Chrome-style Browser Settings page (imix://settings)
      if (
        trimmedLower === 'imix://settings' ||
        trimmedLower === 'kairo://settings' ||
        trimmedLower === 'chrome://settings'
      ) {
        setTabs((prev) =>
          prev.map((tab) => {
            if (tab.id !== tabId) return tab;
            const nextStack = pushHistory
              ? [...tab.historyStack.slice(0, tab.historyIndex + 1), 'imix://settings']
              : tab.historyStack;
            return {
              ...tab,
              title: 'Cài đặt — iMix',
              url: 'imix://settings',
              faviconUrl: null,
              isSleeping: false,
              isLoading: false,
              error: null,
              historyStack: nextStack,
              historyIndex: pushHistory ? nextStack.length - 1 : tab.historyIndex,
              pageContent: null,
              searchResults: null,
              searchQuery: null,
              lastActiveAt: Date.now(),
            };
          })
        );
        return;
      }

      const normalized = normalizeOmniboxInput(rawInput);

      // Duplicate Tab Guard: jump straight to an existing open tab with the exact same URL instead of duplicating
      if (normalized.type === 'url' && pushHistory && !options?.bypassCache) {
        const canon = (u: string) => {
          try {
            const p = new URL(u);
            return `${p.hostname.replace(/^www\./, '').toLowerCase()}${p.pathname.replace(/\/+$/, '')}${p.search}`;
          } catch {
            return u.trim().toLowerCase();
          }
        };
        const currentTabs = tabsRef.current;
        const currentWs = workspaceIdRef.current;
        const targetCanon = canon(normalized.target);
        const existingTab = currentTabs.find(
          (t) =>
            t.id !== tabId &&
            t.workspaceId === currentWs &&
            /^https?:\/\//i.test(t.url) &&
            canon(t.url) === targetCanon
        );
        if (existingTab) {
          const originTab = currentTabs.find((t) => t.id === tabId);
          setActiveTabId(existingTab.id);
          setTabs((prev) => {
            const woke = prev.map((t) =>
              t.id === existingTab.id ? { ...t, isSleeping: false, lastActiveAt: Date.now() } : t
            );
            if (
              originTab &&
              !originTab.isPinned &&
              (originTab.url === 'imix://newtab' || originTab.url === 'kairo://newtab') &&
              woke.filter((t) => t.workspaceId === currentWs).length > 1
            ) {
              return woke.filter((t) => t.id !== tabId);
            }
            return woke;
          });
          setQuickToast('Đã chuyển sang tab đang mở (chống mở trùng)');
          window.setTimeout(() => setQuickToast(null), 2200);
          return;
        }
      }

      const targetDomain = normalized.type === 'url' ? extractDomain(normalized.target) : '';

      const buildSearchUrl = (queryText: string) => {
        const q = encodeURIComponent(queryText);
        if (searchEngine === 'duckduckgo') return `https://duckduckgo.com/?q=${q}`;
        if (searchEngine === 'bing') return `https://www.bing.com/search?q=${q}`;
        return `https://www.google.com/search?q=${q}`;
      };

      const searchEngineTitle =
        searchEngine === 'duckduckgo'
          ? 'DuckDuckGo'
          : searchEngine === 'bing'
          ? 'Bing'
          : 'Google';

      // Auto-Routing Rules: automatically switch to the matching Browser Profile & cookie container!
      if (normalized.type === 'url') {
        const matchedRule = matchUrlRoutingRule(normalized.target, routingRules);
        if (matchedRule && matchedRule.profileId !== activeProfileId) {
          const targetProf = profiles.find((p) => p.id === matchedRule.profileId);
          if (targetProf) {
            setActiveProfileId(targetProf.id);
            setWorkspaceId(targetProf.workspaceId);
            cloud.updateSettings({ accentColor: targetProf.color });
            setTabs((prev) =>
              prev.map((t) =>
                t.id === tabId ? { ...t, workspaceId: targetProf.workspaceId } : t
              )
            );
            setRoutingToast(
              `Tự động chuyển sang hồ sơ “${targetProf.name}” (${matchedRule.pattern})`
            );
            window.setTimeout(() => setRoutingToast(null), 3500);
          }
        }
      }

      // Native Electron Desktop Fast-Path: open 100% of websites & selected Search Engine directly in real Chromium <webview>!
      if (
        isElectronDesktop() &&
        (normalized.type === 'url' || (normalized.type === 'search' && searchEngine !== 'kairo')) &&
        options?.preferredRenderMode !== 'reader' &&
        options?.preferredRenderMode !== 'clean'
      ) {
        const desktopUrl =
          normalized.type === 'search' ? buildSearchUrl(normalized.target) : normalized.target;
        const desktopDomain = extractDomain(desktopUrl);
        const desktopTitle =
          normalized.type === 'search'
            ? `${normalized.target} - ${searchEngineTitle}`
            : desktopDomain || desktopUrl;
        let isTabIncognito = false;
        setTabs((prev) =>
          prev.map((tab) => {
            if (tab.id !== tabId) return tab;
            isTabIncognito = tab.isIncognito;
            const nextStack = pushHistory
              ? [...tab.historyStack.slice(0, tab.historyIndex + 1), desktopUrl]
              : tab.historyStack;
            const nextIndex = pushHistory ? nextStack.length - 1 : tab.historyIndex;
            return {
              ...tab,
              title: desktopTitle,
              url: desktopUrl,
              faviconUrl: desktopDomain
                ? `https://www.google.com/s2/favicons?sz=64&domain=${encodeURIComponent(desktopDomain)}`
                : null,
              renderMode: 'live',
              isSleeping: false,
              isLoading: true,
              error: null,
              historyStack: nextStack,
              historyIndex: nextIndex,
              pageContent: null,
              searchResults: null,
              searchQuery: null,
              lastActiveAt: Date.now(),
            };
          })
        );
        if (!isTabIncognito && desktopDomain) {
          void cloud.recordHistory({
            title: desktopTitle,
            url: desktopUrl,
            domain: desktopDomain,
            adsBlockedCount: 0,
            loadTimeMs: 1,
          });
        }
        return;
      }

      const effectiveAdBlock =
        (targetDomain && siteRules[targetDomain]?.adBlockLevel) || settings.adBlockLevel;
      const fetchOpts = {
        adBlockLevel: effectiveAdBlock,
        httpsOnly: settings.httpsOnly,
        antiFingerprint: settings.antiFingerprint,
        liteMode: Boolean(settings.liteMode),
      };

      // Instant Stale-While-Revalidate client cache hit (~0-4ms render!)
      const cachedHit =
        normalized.type === 'url' && !options?.bypassCache
          ? getCachedPage(normalized.target, fetchOpts)
          : null;

      if (cachedHit) {
        const data = cachedHit.data;
        const preferredMode: RenderMode =
          options?.preferredRenderMode || (data.canEmbedDirect ? 'live' : 'clean');
        let isTabIncognito = false;

        setTabs((prev) =>
          prev.map((tab) => {
            if (tab.id !== tabId) return tab;
            isTabIncognito = tab.isIncognito;
            const nextStack = pushHistory
              ? [...tab.historyStack.slice(0, tab.historyIndex + 1), data.finalUrl || normalized.target]
              : tab.historyStack;
            const nextIndex = pushHistory ? nextStack.length - 1 : tab.historyIndex;
            return {
              ...tab,
              title: data.title || data.domain,
              url: data.finalUrl || normalized.target,
              faviconUrl: data.faviconUrl,
              renderMode: preferredMode,
              isSleeping: false,
              isLoading: false,
              error: null,
              historyStack: nextStack,
              historyIndex: nextIndex,
              pageContent: data,
              searchResults: null,
              searchQuery: null,
              adsBlockedCount: data.adsBlockedCount || 0,
              lastActiveAt: Date.now(),
            };
          })
        );

        if (!isTabIncognito) {
          void cloud.recordHistory({
            title: data.title || data.domain,
            url: data.finalUrl || normalized.target,
            domain: data.domain,
            adsBlockedCount: data.adsBlockedCount || 0,
            loadTimeMs: data.loadTimeMs || 3,
          });
        }

        // If cached copy is stale (>45s), silently revalidate fresh content in background!
        if (cachedHit.isStale) {
          void fetchPageDeduplicated(normalized.target, fetchOpts, true)
            .then((fresh) => {
              setTabs((prev) =>
                prev.map((t) =>
                  t.id === tabId && t.url === (data.finalUrl || normalized.target)
                    ? {
                        ...t,
                        title: fresh.title || fresh.domain,
                        pageContent: fresh,
                        adsBlockedCount: fresh.adsBlockedCount || 0,
                      }
                    : t
                )
              );
            })
            .catch(() => {
              // ignore background refresh error
            });
        }
        return;
      }

      // Immediate loading & history update
      setTabs((prev) =>
        prev.map((tab) => {
          if (tab.id !== tabId) return tab;
          const nextStack = pushHistory
            ? [...tab.historyStack.slice(0, tab.historyIndex + 1), normalized.target]
            : tab.historyStack;
          const nextIndex = pushHistory ? nextStack.length - 1 : tab.historyIndex;

          if (normalized.type === 'newtab') {
            return {
              ...tab,
              title: tab.isIncognito ? 'Tab Ẩn danh mới' : 'Tab mới',
              url: 'imix://newtab',
              faviconUrl: null,
              isSleeping: false,
              isLoading: false,
              error: null,
              historyStack: nextStack,
              historyIndex: nextIndex,
              pageContent: null,
              searchResults: null,
              searchQuery: null,
              adsBlockedCount: 0,
              lastActiveAt: Date.now(),
            };
          }

          return {
            ...tab,
            url: normalized.target,
            title:
              normalized.type === 'search'
                ? `${normalized.query} — Tìm kiếm`
                : extractDomain(normalized.target),
            isSleeping: false,
            isLoading: true,
            error: null,
            historyStack: nextStack,
            historyIndex: nextIndex,
            searchQuery: normalized.query ?? null,
            lastActiveAt: Date.now(),
          };
        })
      );

      if (normalized.type === 'newtab') return;

      // Ad-Free Search
      if (normalized.type === 'search' && normalized.query) {
        try {
          const resp = await fetch(`/api/search?q=${encodeURIComponent(normalized.query)}`);
          const data = (await resp.json()) as {
            results?: SearchResultItem[];
            adsBlockedCount?: number;
            loadTimeMs?: number;
            error?: string;
          };
          if (!resp.ok) {
            throw new Error(data.error || 'Tìm kiếm thất bại.');
          }
          const blocked = data.adsBlockedCount || 0;
          cloud.incrementAdsBlocked(blocked);

          setTabs((prev) =>
            prev.map((tab) =>
              tab.id === tabId
                ? {
                    ...tab,
                    isLoading: false,
                    error: null,
                    pageContent: null,
                    searchResults: data.results || [],
                    searchQuery: normalized.query || '',
                    searchLoadTimeMs: data.loadTimeMs ?? 40,
                    adsBlockedCount: blocked,
                  }
                : tab
            )
          );
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Không thể thực hiện tìm kiếm.';
          setTabs((prev) =>
            prev.map((tab) =>
              tab.id === tabId ? { ...tab, isLoading: false, error: message } : tab
            )
          );
        }
        return;
      }

      // Live Webpage Fetch via Deduplicated SSRF-Protected Ad-Blocking Engine + Gzip
      try {
        const data = await fetchPageDeduplicated(
          normalized.target,
          fetchOpts,
          Boolean(options?.bypassCache)
        );

        cloud.incrementAdsBlocked(data.adsBlockedCount || 0);

        // Automatically pick Live Native mode for embeddable apps or Clean Web for XFO-blocked sites
        const autoMode: RenderMode =
          options?.preferredRenderMode || (data.canEmbedDirect ? 'live' : 'clean');

        let isTabIncognito = false;
        setTabs((prev) =>
          prev.map((tab) => {
            if (tab.id !== tabId) return tab;
            isTabIncognito = tab.isIncognito;
            return {
              ...tab,
              title: data.title || data.domain,
              url: data.finalUrl || normalized.target,
              faviconUrl: data.faviconUrl,
              renderMode: autoMode,
              isLoading: false,
              error: null,
              pageContent: data,
              searchResults: null,
              searchQuery: null,
              adsBlockedCount: data.adsBlockedCount || 0,
              lastActiveAt: Date.now(),
            };
          })
        );

        if (!isTabIncognito) {
          void cloud.recordHistory({
            title: data.title || data.domain,
            url: data.finalUrl || normalized.target,
            domain: data.domain,
            adsBlockedCount: data.adsBlockedCount || 0,
            loadTimeMs: data.loadTimeMs || 0,
          });
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Không thể kết nối đến trang web.';
        setTabs((prev) =>
          prev.map((tab) =>
            tab.id === tabId ? { ...tab, isLoading: false, error: message } : tab
          )
        );
      }
    },
    [
      siteRules,
      searchEngine,
      routingRules,
      profiles,
      activeProfileId,
      settings.adBlockLevel,
      settings.httpsOnly,
      settings.antiFingerprint,
      cloud.incrementAdsBlocked,
      cloud.recordHistory,
      cloud.updateSettings,
    ]
  );

  // Tab lifecycle helpers
  const createNewTab = useCallback(
    (isIncognito = false, initialUrl?: string) => {
      const next = createInitialTab(workspaceId, isIncognito);
      setTabs((prev) => [...prev, next]);
      setActiveTabId(next.id);
      if (initialUrl) {
        void navigateTab(next.id, initialUrl);
      } else {
        window.setTimeout(() => omniboxRef.current?.focus(), 30);
      }
    },
    [workspaceId, navigateTab]
  );

  const closeTab = useCallback(
    (tabId: string) => {
      setTabs((prev) => {
        const target = prev.find((t) => t.id === tabId);
        if (
          target &&
          !target.isIncognito &&
          target.url !== 'imix://newtab' &&
          target.url !== 'kairo://newtab'
        ) {
          setClosedTabs((old) => [
            {
              title: target.title,
              url: target.url,
              workspaceId: target.workspaceId,
              closedAt: Date.now(),
            },
            ...old.slice(0, 9),
          ]);
        }

        const remaining = prev.filter((t) => t.id !== tabId);
        if (remaining.length === 0) {
          const fresh = createInitialTab(workspaceId, false);
          setActiveTabId(fresh.id);
          setSplitTabId(null);
          return [fresh];
        }
        if (splitTabId === tabId) {
          setSplitTabId(null);
        }
        if (activeTabId === tabId) {
          const inWorkspace = remaining.filter((t) => t.workspaceId === workspaceId);
          const nextActive = inWorkspace[inWorkspace.length - 1] || remaining[remaining.length - 1];
          setActiveTabId(nextActive.id);
          setWorkspaceId(nextActive.workspaceId);
        }
        return remaining;
      });
    },
    [activeTabId, splitTabId, workspaceId]
  );

  const reopenClosedTab = useCallback(() => {
    setClosedTabs((prev) => {
      if (prev.length === 0) return prev;
      const [latest, ...rest] = prev;
      const reopened = createInitialTab(latest.workspaceId, false);
      setTabs((cur) => [...cur, reopened]);
      setWorkspaceId(latest.workspaceId);
      setActiveTabId(reopened.id);
      void navigateTab(reopened.id, latest.url);
      return rest;
    });
  }, [navigateTab]);

  const selectTab = useCallback((tabId: string) => {
    setActiveTabId(tabId);
    setTabs((prev) =>
      prev.map((t) =>
        t.id === tabId ? { ...t, isSleeping: false, lastActiveAt: Date.now() } : t
      )
    );
  }, []);

  const switchWorkspace = useCallback(
    (nextWorkspace: WorkspaceId) => {
      setWorkspaceId(nextWorkspace);
      const existing = tabs.filter((t) => t.workspaceId === nextWorkspace);
      if (existing.length > 0) {
        setActiveTabId(existing[0].id);
      } else {
        const created = createInitialTab(nextWorkspace, false);
        setTabs((prev) => [...prev, created]);
        setActiveTabId(created.id);
      }
    },
    [tabs]
  );

  // Open Chrome-style imix://settings tab (reuses existing Settings tab if already open)
  const openSettingsTab = useCallback(
    (section?: string) => {
      if (section) {
        setSettingsInitialSection(section as SettingsSectionId);
      }
      const existing = tabs.find(
        (t) => t.url === 'imix://settings' || t.url === 'kairo://settings'
      );
      if (existing) {
        setWorkspaceId(existing.workspaceId);
        setActiveTabId(existing.id);
        return;
      }
      const next = createInitialTab(workspaceId, false);
      setTabs((prev) => [...prev, next]);
      setActiveTabId(next.id);
      void navigateTab(next.id, 'imix://settings');
    },
    [tabs, workspaceId, navigateTab]
  );

  // Per-Profile Proxy, URL Auto-Routing & Snippets Handlers
  const handleUpdateProfileProxy = useCallback(
    async (profileId: string, proxy: ProfileProxyConfig) => {
      let targetPartition = '';
      setProfiles((prev) =>
        prev.map((p) => {
          if (p.id !== profileId) return p;
          targetPartition = p.partition;
          return { ...p, proxy };
        })
      );
      const desktop = getDesktopBridge();
      const matched = targetPartition || profiles.find((p) => p.id === profileId)?.partition;
      if (desktop?.setProfileProxy && matched) {
        await desktop.setProfileProxy(matched, proxy);
      }
    },
    [profiles]
  );

  const handleAddRoutingRule = useCallback(
    (input: { pattern: string; profileId: string; note?: string }) => {
      setRoutingRules((prev) => [
        {
          id: createSafeId('rule'),
          pattern: input.pattern,
          profileId: input.profileId,
          enabled: true,
          note: input.note,
        },
        ...prev,
      ]);
    },
    []
  );

  const handleToggleRoutingRule = useCallback((id: string) => {
    setRoutingRules((prev) =>
      prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
    );
  }, []);

  const handleDeleteRoutingRule = useCallback((id: string) => {
    setRoutingRules((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const handleAddSnippet = useCallback(
    (input: {
      shortcut: string;
      title: string;
      content: string;
      category: SnippetItem['category'];
    }) => {
      setSnippets((prev) => [
        {
          id: createSafeId('snip'),
          shortcut: input.shortcut,
          title: input.title,
          content: input.content,
          category: input.category,
          createdAtMs: Date.now(),
        },
        ...prev,
      ]);
    },
    []
  );

  const handleDeleteSnippet = useCallback((id: string) => {
    setSnippets((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const handleCaptureClipboardNow = useCallback(async () => {
    try {
      const text = (await navigator.clipboard.readText()).trim();
      if (!text) return;
      setClipboardHistory((prev) => {
        const deduped = prev.filter((c) => c.text !== text);
        return [
          {
            id: createSafeId('clip'),
            text: text.slice(0, 2000),
            copiedAtMs: Date.now(),
            sourceDomain: activeTab.url.startsWith('http') ? extractDomain(activeTab.url) : undefined,
          },
          ...deduped,
        ].slice(0, 30);
      });
    } catch {
      // clipboard permission denied
    }
  }, [activeTab.url]);

  const handleInsertSnippetIntoPage = useCallback(
    (text: string) => {
      if (isElectronDesktop() && activeTab.renderMode === 'live' && /^https?:\/\//i.test(activeTab.url)) {
        dispatchWebViewCommand(activeTab.id, 'insertText', text);
      }
    },
    [activeTab.id, activeTab.renderMode, activeTab.url]
  );

  // Persist & restore isolated tab sessions per browser profile
  const saveTabsForProfile = useCallback(
    (profileId: string, tabList: BrowserTab[], currentActiveId: string) => {
      try {
        const cleanTabs = tabList
          .filter((t) => !t.isIncognito)
          .slice(0, 24)
          .map((t) => ({
            ...t,
            pageContent: null,
            searchResults: [],
            isLoading: false,
            error: null,
          }));
        localStorage.setItem(
          `imix_profile_tabs_v1_${profileId}`,
          JSON.stringify({ tabs: cleanTabs, activeTabId: currentActiveId })
        );
      } catch {
        // ignore storage quota errors
      }
    },
    []
  );

  const loadTabsForProfile = useCallback(
    (profileId: string, fallbackWorkspace: WorkspaceId): { tabs: BrowserTab[]; activeTabId: string } | null => {
      try {
        const raw = localStorage.getItem(`imix_profile_tabs_v1_${profileId}`);
        if (!raw) return null;
        const parsed = JSON.parse(raw) as { tabs?: BrowserTab[]; activeTabId?: string };
        if (!Array.isArray(parsed.tabs) || parsed.tabs.length === 0) return null;
        const restored = parsed.tabs.map((t) => ({
          ...t,
          workspaceId: t.workspaceId || fallbackWorkspace,
          pageContent: null,
          searchResults: [],
          isLoading: false,
          error: null,
        }));
        const validActive = restored.some((t) => t.id === parsed.activeTabId)
          ? (parsed.activeTabId as string)
          : restored[0].id;
        return { tabs: restored, activeTabId: validActive };
      } catch {
        return null;
      }
    },
    []
  );

  // Multi-profile management (each profile has its own isolated Electron cookie partition + tab session)
  const handleSelectProfile = useCallback(
    (profileId: string) => {
      const target = profiles.find((p) => p.id === profileId);
      if (!target || target.id === activeProfileId) return;
      saveTabsForProfile(activeProfileId, tabsRef.current, activeTab.id);
      const restored = loadTabsForProfile(target.id, target.workspaceId);
      if (restored) {
        setTabs(restored.tabs);
        setActiveTabId(restored.activeTabId);
      } else {
        const fresh = createInitialTab(target.workspaceId, false);
        setTabs([fresh]);
        setActiveTabId(fresh.id);
      }
      setActiveProfileId(target.id);
      setWorkspaceId(target.workspaceId);
      cloud.updateSettings({ accentColor: target.color });
      showQuickToast(`Đã chuyển sang hồ sơ "${target.name}" (tab & cookie riêng)`);
    },
    [
      profiles,
      activeProfileId,
      activeTab.id,
      saveTabsForProfile,
      loadTabsForProfile,
      cloud.updateSettings,
      showQuickToast,
    ]
  );

  const handleCreateProfile = useCallback(
    (input: { name: string; subtitle: string; color: BrowserProfile['color'] }) => {
      const id = `profile-${Date.now().toString(36)}`;
      const cleanName = input.name.trim() || 'Hồ sơ mới';
      const created: BrowserProfile = {
        id,
        name: cleanName,
        subtitle: input.subtitle.trim() || 'Không gian tách cookie riêng',
        color: input.color,
        avatarText: getInitials(cleanName),
        workspaceId: 'work',
        partition: `persist:kairo-${id}`,
        createdAtMs: Date.now(),
      };
      saveTabsForProfile(activeProfileId, tabsRef.current, activeTab.id);
      const freshTab = createInitialTab('work', false);
      setProfiles((prev) => [...prev, created]);
      setTabs([freshTab]);
      setActiveTabId(freshTab.id);
      setActiveProfileId(created.id);
      setWorkspaceId('work');
      cloud.updateSettings({ accentColor: created.color });
      showQuickToast(`Đã tạo & chuyển sang hồ sơ "${created.name}"`);
    },
    [activeProfileId, activeTab.id, saveTabsForProfile, cloud.updateSettings, showQuickToast]
  );

  // Smart Tab Search & Mobile Gesture / Share Handlers
  const handleCloseTabsByDomain = useCallback(
    (domain: string) => {
      const cleanDomain = domain.toLowerCase();
      setTabs((prev) => {
        const remaining = prev.filter((t) => {
          if (t.isPinned) return true;
          const d = extractDomain(t.url)?.toLowerCase();
          return d !== cleanDomain;
        });
        if (remaining.length === 0) {
          const fresh = createInitialTab(workspaceId, false);
          setActiveTabId(fresh.id);
          return [fresh];
        }
        if (!remaining.some((t) => t.id === activeTab.id)) {
          setActiveTabId(remaining[0].id);
        }
        return remaining;
      });
      showQuickToast(`Đã đóng các tab thuộc ${domain}`);
    },
    [workspaceId, activeTab.id, showQuickToast]
  );

  const handleReopenSpecificClosedTab = useCallback(
    (record: ClosedTabRecord) => {
      setClosedTabs((prev) => prev.filter((c) => !(c.url === record.url && c.closedAt === record.closedAt)));
      const next = createInitialTab(record.workspaceId || workspaceId, false);
      setTabs((prev) => [...prev, next]);
      setActiveTabId(next.id);
      void navigateTab(next.id, record.url);
    },
    [workspaceId, navigateTab]
  );

  const handleCycleMobileTab = useCallback(
    (delta: -1 | 1) => {
      const sameMode = tabs.filter((t) => Boolean(t.isIncognito) === Boolean(activeTab.isIncognito));
      if (sameMode.length <= 1) return;
      const idx = sameMode.findIndex((t) => t.id === activeTab.id);
      const nextIdx = (idx + delta + sameMode.length) % sameMode.length;
      const target = sameMode[nextIdx];
      if (target) {
        setActiveTabId(target.id);
        showQuickToast(`Tab ${nextIdx + 1}/${sameMode.length}: ${target.title}`);
      }
    },
    [tabs, activeTab.id, activeTab.isIncognito, showQuickToast]
  );

  const handleShareActivePage = useCallback(async () => {
    if (!/^https?:\/\//i.test(activeTab.url)) return;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: activeTab.title || 'iMix Browser',
          url: activeTab.url,
        });
        return;
      } catch {
        // user cancelled share sheet or unsupported
      }
    }
    try {
      await navigator.clipboard.writeText(activeTab.url);
      showQuickToast('Đã sao chép đường dẫn để chia sẻ!');
    } catch {
      showQuickToast('Không thể sao chép liên kết.');
    }
  }, [activeTab.title, activeTab.url, showQuickToast]);

  const handleExportFullBackup = useCallback(() => {
    const res = exportFullImixBackup({
      settings,
      bookmarks: cloud.bookmarks,
      flashcards,
      flashcardStreak,
      notes,
      profiles,
    });
    showQuickToast(`Đã xuất ${res.totalRecords} mục vào ${res.fileName}`);
  }, [settings, cloud.bookmarks, flashcards, flashcardStreak, notes, profiles, showQuickToast]);

  const handleImportFullBackup = useCallback(
    async (file: File) => {
      try {
        const raw = await file.text();
        const data = parseImixBackupFile(raw);
        restoreLocalBackupExtras(data);
        if (data.settings) {
          cloud.updateSettings(data.settings);
        }
        if (Array.isArray(data.bookmarks) && data.bookmarks.length > 0) {
          for (const bm of data.bookmarks.slice(0, 80)) {
            if (bm?.url && /^https?:\/\//i.test(bm.url)) {
              const exists = cloud.bookmarks.some((b) => b.url === bm.url);
              if (!exists) {
                await cloud.addBookmark({
                  title: bm.title || bm.url,
                  url: bm.url,
                  folder: bm.folder || 'Lối tắt',
                  isPinned: Boolean(bm.isPinned),
                });
              }
            }
          }
        }
        if (Array.isArray(data.flashcards) && data.flashcards.length > 0) {
          setFlashcards(data.flashcards);
          saveFlashcards(data.flashcards);
        }
        if (data.flashcardStreak) {
          setFlashcardStreak(data.flashcardStreak);
        }
        if (Array.isArray(data.notes) && data.notes.length > 0) {
          setNotes(data.notes);
        }
        if (Array.isArray(data.profiles) && data.profiles.length > 0) {
          setProfiles(data.profiles);
        }
        showQuickToast('Đã khôi phục toàn bộ dữ liệu từ file sao lưu iMix!');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'File sao lưu không hợp lệ.';
        showQuickToast(msg);
      }
    },
    [cloud, showQuickToast]
  );

  const handleUpdateProfile = useCallback(
    (
      profileId: string,
      patch: Partial<Pick<BrowserProfile, 'name' | 'subtitle' | 'color'>>
    ) => {
      setProfiles((prev) =>
        prev.map((p) => {
          if (p.id !== profileId) return p;
          const nextName = patch.name !== undefined ? patch.name.trim() || p.name : p.name;
          return {
            ...p,
            ...patch,
            name: nextName,
            avatarText: patch.name !== undefined ? getInitials(nextName) : p.avatarText,
          };
        })
      );
      if (profileId === activeProfileId && patch.color) {
        cloud.updateSettings({ accentColor: patch.color });
      }
    },
    [activeProfileId, cloud.updateSettings]
  );

  const handleDeleteProfile = useCallback(
    (profileId: string) => {
      setProfiles((prev) => {
        if (prev.length <= 1) return prev;
        const remaining = prev.filter((p) => p.id !== profileId);
        if (profileId === activeProfileId && remaining.length > 0) {
          setActiveProfileId(remaining[0].id);
        }
        return remaining;
      });
    },
    [activeProfileId]
  );

  const handleSaveWindowLabel = useCallback(
    (nextLabel: string, nextColor: BrowserProfile['color']) => {
      const cleaned = nextLabel.trim().slice(0, 48);
      setWindowLabel(cleaned);
      setWindowLabelColor(nextColor);
      try {
        if (cleaned) localStorage.setItem(WINDOW_LABEL_LOCAL_KEY, cleaned);
        else localStorage.removeItem(WINDOW_LABEL_LOCAL_KEY);
      } catch {
        // ignore storage quota
      }
    },
    []
  );

  const handleOpenNewWindow = useCallback((newWinLabel?: string) => {
    const desktop = getDesktopBridge();
    if (desktop?.openNewWindow) {
      void desktop.openNewWindow(newWinLabel || undefined);
      return;
    }
    if (newWinLabel) {
      setWindowLabel(newWinLabel.trim().slice(0, 48));
    }
  }, []);

  const wipeIncognitoTabs = useCallback(() => {
    setTabs((prev) => {
      const normalTabs = prev.filter((t) => !t.isIncognito);
      if (normalTabs.length === 0) {
        const fresh = createInitialTab(workspaceId, false);
        setActiveTabId(fresh.id);
        setSplitTabId(null);
        return [fresh];
      }
      if (activeTab.isIncognito) {
        setActiveTabId(normalTabs[normalTabs.length - 1].id);
      }
      return normalTabs;
    });
  }, [activeTab.isIncognito, workspaceId]);

  const handleToggleSplitView = useCallback(() => {
    if (splitTabId) {
      setSplitTabId(null);
      return;
    }
    const candidate = workspaceTabs.find((t) => t.id !== activeTab.id);
    if (candidate) {
      setSplitTabId(candidate.id);
    } else {
      const fresh = createInitialTab(workspaceId, activeTab.isIncognito);
      setTabs((prev) => [...prev, fresh]);
      setSplitTabId(fresh.id);
    }
  }, [splitTabId, workspaceTabs, activeTab.id, activeTab.isIncognito, workspaceId]);

  const swapSplitPanes = useCallback(() => {
    if (!splitTabId) return;
    const prevActive = activeTab.id;
    setActiveTabId(splitTabId);
    setSplitTabId(prevActive);
  }, [activeTab.id, splitTabId]);

  const sleepBackgroundTabs = useCallback(() => {
    let sleptCount = 0;
    setTabs((prev) =>
      prev.map((t) => {
        if (
          t.id !== activeTab.id &&
          t.id !== splitTabId &&
          !t.isSleeping &&
          t.url !== 'imix://newtab' &&
          t.url !== 'kairo://newtab'
        ) {
          sleptCount += 1;
          return { ...t, isSleeping: true };
        }
        return t;
      })
    );
    return sleptCount;
  }, [activeTab.id, splitTabId]);

  const handleToggleLiteMode = useCallback(() => {
    const next = !settings.liteMode;
    cloud.updateSettings({ liteMode: next });
    if (next) {
      const slept = sleepBackgroundTabs();
      setMiniAppRailVisible(false);
      setActiveMiniApp(null);
      showQuickToast(
        slept > 0
          ? `Đã bật Chế độ Siêu nhẹ — Ngủ đông ${slept} tab nền & tối ưu tốc độ`
          : 'Đã bật Chế độ Siêu nhẹ — Tối ưu RAM & tốc độ duyệt web'
      );
    } else {
      showQuickToast('Đã tắt Chế độ Siêu nhẹ');
    }
  }, [settings.liteMode, cloud.updateSettings, sleepBackgroundTabs, showQuickToast]);

  const toggleTabSleep = useCallback((tabId: string) => {
    setTabs((prev) =>
      prev.map((t) =>
        t.id === tabId ? { ...t, isSleeping: !t.isSleeping, lastActiveAt: Date.now() } : t
      )
    );
  }, []);

  const toggleTabPin = useCallback((tabId: string) => {
    setTabs((prev) =>
      prev.map((t) => (t.id === tabId ? { ...t, isPinned: !t.isPinned } : t))
    );
  }, []);

  const duplicateTab = useCallback(
    (tabId: string) => {
      const source = tabs.find((t) => t.id === tabId);
      if (!source) return;
      const cloned: BrowserTab = {
        ...source,
        id: createSafeId('tab'),
        isPinned: false,
        isSleeping: false,
        lastActiveAt: Date.now(),
      };
      setTabs((prev) => [...prev, cloned]);
      setActiveTabId(cloned.id);
    },
    [tabs]
  );

  const closeOtherTabs = useCallback(
    (keepTabId: string) => {
      setTabs((prev) => {
        const kept = prev.filter((t) => t.id === keepTabId || t.isPinned || t.workspaceId !== workspaceId);
        return kept.length > 0 ? kept : prev;
      });
      setActiveTabId(keepTabId);
      if (splitTabId && splitTabId !== keepTabId) {
        setSplitTabId(null);
      }
    },
    [workspaceId, splitTabId]
  );

  const syncDesktopTabMeta = useCallback(
    (
      tabId: string,
      patch: {
        url?: string;
        title?: string;
        faviconUrl?: string;
        isLoading?: boolean;
        isAudible?: boolean;
      }
    ) => {
      setTabs((prev) => {
        const target = prev.find((t) => t.id === tabId);
        if (!target) return prev;
        const nextUrl = patch.url || target.url;
        const nextTitle = patch.title || target.title;
        const nextFavicon = patch.faviconUrl || target.faviconUrl;
        const nextLoading = patch.isLoading ?? target.isLoading;
        const nextAudible = patch.isAudible ?? target.isAudible;
        const historyChanged = Boolean(patch.url && patch.url !== target.historyStack[target.historyIndex]);
        if (
          nextUrl === target.url &&
          nextTitle === target.title &&
          nextFavicon === target.faviconUrl &&
          nextLoading === target.isLoading &&
          nextAudible === target.isAudible &&
          !historyChanged
        ) {
          return prev;
        }
        return prev.map((t) => {
          if (t.id !== tabId) return t;
          const nextStack = historyChanged
            ? [...t.historyStack.slice(0, t.historyIndex + 1), patch.url!]
            : t.historyStack;
          const nextIndex = historyChanged ? nextStack.length - 1 : t.historyIndex;
          return {
            ...t,
            url: nextUrl,
            title: nextTitle,
            faviconUrl: nextFavicon,
            isLoading: nextLoading,
            isAudible: nextAudible,
            historyStack: nextStack,
            historyIndex: nextIndex,
          };
        });
      });
    },
    []
  );

  const getEffectiveAdBlockLevel = useCallback(
    (url: string) => {
      if (!/^https?:\/\//i.test(url)) return settings.adBlockLevel;
      const domain = extractDomain(url);
      const override = siteRules[domain]?.adBlockLevel;
      return override ?? settings.adBlockLevel;
    },
    [settings.adBlockLevel, siteRules]
  );

  // Electron Desktop: sync effective per-site/global AdBlock level
  useEffect(() => {
    const desktop = getDesktopBridge();
    if (!desktop) return;
    const activeUrl = tabs.find((t) => t.id === activeTabId)?.url || '';
    void desktop.setAdBlockLevel(getEffectiveAdBlockLevel(activeUrl));
  }, [activeTabId, tabs, getEffectiveAdBlockLevel]);

  useEffect(() => {
    const desktop = getDesktopBridge();
    if (!desktop) return;
    const unsubOpen = desktop.onOpenTab((url) => {
      const nextTab = createInitialTab(workspaceId, false);
      setTabs((prev) => [...prev, nextTab]);
      setActiveTabId(nextTab.id);
      void navigateTab(nextTab.id, url);
    });
    const unsubAd = desktop.onAdBlocked((payload) => {
      const delta = typeof payload?.delta === 'number' ? payload.delta : 1;
      setTabs((prev) =>
        prev.map((t) =>
          t.id === activeTabId ? { ...t, adsBlockedCount: (t.adsBlockedCount || 0) + delta } : t
        )
      );
    });
    const unsubDownload = desktop.onDownloadUpdated?.((item) => {
      setDownloads((prev) => {
        const exists = prev.some((d) => d.id === item.id);
        if (!exists) {
          setDownloadsOpen(true);
          return [item, ...prev].slice(0, 30);
        }
        return prev.map((d) => (d.id === item.id ? item : d));
      });
    });
    const unsubTranslate = desktop.onQuickTranslate?.((text) => {
      setQuickTranslateText(text);
    });
    const unsubMax = desktop.onWindowMaximized?.((isMax) => {
      setIsWindowMaximized(isMax);
    });
    const unsubUpdate = desktop.onUpdateStatus?.((status) => {
      setUpdateStatus(status);
      if (
        status.status === 'downloading' ||
        status.status === 'downloaded' ||
        status.status === 'release-available'
      ) {
        setUpdateBannerDismissed(false);
      }
    });
    const unsubMedia = desktop.onMediaDetected?.((media) => {
      setDetectedMedia((prev) => {
        if (prev.some((m) => m.url === media.url)) return prev;
        return [
          {
            id: createSafeId('med'),
            url: media.url,
            title: media.title,
            type: media.type,
            mime: media.mime,
            sizeBytes: media.sizeBytes,
            pageUrl: media.pageUrl,
            detectedAtMs: Date.now(),
          },
          ...prev,
        ].slice(0, 20);
      });
    });
    const unsubPreview = desktop.onLittlePreview?.((previewUrl) => {
      setLittlePreviewUrl(previewUrl);
    });
    const unsubPasteAndGo = desktop.onPasteAndGo?.((pastedText) => {
      const clean = pastedText.replace(/[\r\n]+/g, ' ').trim();
      if (!clean) return;
      setAddressInput(clean);
      setOmniboxFocused(false);
      void navigateTab(activeTabId, clean);
      omniboxRef.current?.blur();
    });
    const unsubShortcut = desktop.onShortcut?.((payload) => {
      shortcutHandlerRef.current?.(payload.action, payload.index);
    });
    void desktop.windowControl?.('isMaximized').then((res) => {
      if (res && typeof res.isMaximized === 'boolean') setIsWindowMaximized(res.isMaximized);
    });

    return () => {
      unsubOpen();
      unsubAd();
      unsubDownload?.();
      unsubTranslate?.();
      unsubMax?.();
      unsubUpdate?.();
      unsubMedia?.();
      unsubPreview?.();
      unsubPasteAndGo?.();
      unsubShortcut?.();
    };
  }, [workspaceId, activeTabId, navigateTab]);

  // Hydrate restored Web-mode active tab if loaded from previous session (Electron loads <webview> automatically)
  const hydratedInitialRef = useRef(false);
  useEffect(() => {
    if (hydratedInitialRef.current) return;
    hydratedInitialRef.current = true;
    if (!isElectronDesktop() && /^https?:\/\//i.test(activeTab.url) && !activeTab.pageContent) {
      void navigateTab(activeTab.id, activeTab.url, { pushHistory: false });
    }
  }, [activeTab.id, activeTab.url, activeTab.pageContent, navigateTab]);

  const handleCaptureScreenshot = useCallback(async () => {
    if (isCapturing) return;
    setIsCapturing(true);
    try {
      const desktop = getDesktopBridge();
      const rect = mainViewportRef.current?.getBoundingClientRect();
      if (desktop?.captureScreenshot) {
        const res = await desktop.captureScreenshot(
          rect
            ? {
                x: Math.round(rect.left),
                y: Math.round(rect.top),
                width: Math.round(rect.width),
                height: Math.round(rect.height),
              }
            : undefined
        );
        if (res.ok && res.dataUrl) {
          setScreenshotDataUrl(res.dataUrl);
        }
        return;
      }

      // Clean Web fallback: render an instant visual summary card PNG of the current page
      const canvas = document.createElement('canvas');
      canvas.width = 1280;
      canvas.height = 720;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#0B1120';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(48, 48, canvas.width - 96, canvas.height - 96);
        ctx.fillStyle = '#38BDF8';
        ctx.font = 'bold 28px sans-serif';
        ctx.fillText('iMix Browser (imix.asia) — Quick Snapshot', 92, 128);
        ctx.fillStyle = '#F8FAFC';
        ctx.font = 'bold 38px sans-serif';
        ctx.fillText((activeTab.title || 'Trang hiện tại').slice(0, 56), 92, 210);
        ctx.fillStyle = '#94A3B8';
        ctx.font = '22px monospace';
        ctx.fillText(activeTab.url.slice(0, 84), 92, 268);
        ctx.fillStyle = '#CBD5E1';
        ctx.font = '22px sans-serif';
        ctx.fillText(
          'Mẹo: Cài iMix Desktop (.exe / .dmg) tại imix.asia để chụp trực tiếp toàn bộ giao diện trang web gốc.',
          92,
          360
        );
        setScreenshotDataUrl(canvas.toDataURL('image/png'));
      }
    } finally {
      setIsCapturing(false);
    }
  }, [isCapturing, activeTab.title, activeTab.url]);

  const handleDownloadAction = useCallback(
    (action: 'open' | 'show-in-folder' | 'cancel', item: DesktopDownloadItem) => {
      const desktop = getDesktopBridge();
      if (!desktop?.downloadAction) return;
      void desktop.downloadAction({ action, id: item.id, savePath: item.savePath });
    },
    []
  );

  const toggleRenderMode = useCallback(
    (tabId: string, mode: RenderMode) => {
      const target = tabs.find((t) => t.id === tabId);
      setTabs((prev) => prev.map((t) => (t.id === tabId ? { ...t, renderMode: mode } : t)));
      if (
        isElectronDesktop() &&
        target &&
        (mode === 'reader' || mode === 'clean') &&
        /^https?:\/\//i.test(target.url) &&
        target.pageContent?.finalUrl !== target.url
      ) {
        void navigateTab(tabId, target.url, { pushHistory: false, preferredRenderMode: mode });
      }
    },
    [tabs, navigateTab]
  );

  // Tab Group actions (Color groups + Auto-Group by Domain)
  const assignTabColorGroup = useCallback(
    (tabId: string, color: TabGroupColor | null) => {
      if (!color) {
        setTabs((prev) => prev.map((t) => (t.id === tabId ? { ...t, groupId: null } : t)));
        return;
      }
      let group = tabGroups.find((g) => g.color === color);
      if (!group) {
        group = {
          id: createSafeId('grp'),
          label: TAB_GROUP_STYLES[color].name,
          color,
          collapsed: false,
        };
        setTabGroups((prev) => [...prev, group!]);
      }
      const targetGroupId = group.id;
      setTabs((prev) =>
        prev.map((t) => (t.id === tabId ? { ...t, groupId: targetGroupId } : t))
      );
    },
    [tabGroups]
  );

  const toggleTabGroupCollapsed = useCallback((groupId: string) => {
    setTabGroups((prev) =>
      prev.map((g) => (g.id === groupId ? { ...g, collapsed: !g.collapsed } : g))
    );
  }, []);

  const autoGroupTabsByDomain = useCallback(() => {
    const byDomain = new Map<string, string[]>();
    for (const tab of workspaceTabs) {
      if (!tab.url.startsWith('http')) continue;
      const dom = extractDomain(tab.url);
      if (!dom) continue;
      const list = byDomain.get(dom) || [];
      list.push(tab.id);
      byDomain.set(dom, list);
    }

    const nextGroups: TabGroup[] = [...tabGroups];
    const tabGroupUpdates = new Map<string, string>();
    let colorIdx = nextGroups.length;

    byDomain.forEach((tabIds, domain) => {
      if (tabIds.length < 1) return;
      // Group any domain with >= 2 tabs, or if every domain has 1 tab group all web domains into clean chips
      const hasMulti = Array.from(byDomain.values()).some((ids) => ids.length >= 2);
      if (hasMulti && tabIds.length < 2) return;

      let existing = nextGroups.find(
        (g) => g.label.toLowerCase() === domain.split('.')[0].toLowerCase()
      );
      if (!existing) {
        const shortName = domain.split('.')[0];
        existing = {
          id: createSafeId('grp'),
          label: shortName.charAt(0).toUpperCase() + shortName.slice(1),
          color: GROUP_COLOR_LIST[colorIdx % GROUP_COLOR_LIST.length],
          collapsed: false,
        };
        colorIdx += 1;
        nextGroups.push(existing);
      }
      for (const id of tabIds) {
        tabGroupUpdates.set(id, existing.id);
      }
    });

    if (tabGroupUpdates.size === 0) return;
    setTabGroups(nextGroups);
    setTabs((prev) =>
      prev.map((t) =>
        tabGroupUpdates.has(t.id) ? { ...t, groupId: tabGroupUpdates.get(t.id)! } : t
      )
    );
  }, [workspaceTabs, tabGroups]);

  // Read Later actions
  const saveToReadLater = useCallback((page: PageContent) => {
    setReadLater((prev) => {
      if (prev.some((r) => r.url === page.finalUrl)) return prev;
      return [
        {
          id: createSafeId('rl'),
          title: page.title || page.domain,
          url: page.finalUrl,
          domain: page.domain,
          description: page.description,
          readingMinutes: page.readingMinutes || 1,
          isRead: false,
          savedAtMs: Date.now(),
        },
        ...prev,
      ];
    });
  }, []);

  const toggleReadLaterDone = useCallback((id: string) => {
    setReadLater((prev) => prev.map((r) => (r.id === id ? { ...r, isRead: !r.isRead } : r)));
  }, []);

  const deleteReadLater = useCallback((id: string) => {
    setReadLater((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const openReadLaterArticle = useCallback(
    (url: string) => {
      void navigateTab(activeTab.id, url, { preferredRenderMode: 'reader' });
    },
    [activeTab.id, navigateTab]
  );

  // Per-Site Rules actions
  const updateSiteRule = useCallback(
    (domain: string, patch: Partial<SiteRule>) => {
      setSiteRules((prev) => {
        const current = prev[domain] || { domain };
        const merged: SiteRule = { ...current, ...patch, domain };
        if (
          merged.adBlockLevel === undefined &&
          merged.darkWeb === undefined &&
          merged.zoomPercent === undefined
        ) {
          const copy = { ...prev };
          delete copy[domain];
          return copy;
        }
        return { ...prev, [domain]: merged };
      });

      if (patch.darkWeb !== undefined) {
        setDarkWeb(patch.darkWeb);
      }
      if (patch.zoomPercent !== undefined) {
        setZoomPercent(patch.zoomPercent);
      }
    },
    []
  );

  const clearSiteRule = useCallback((domain: string) => {
    setSiteRules((prev) => {
      const copy = { ...prev };
      delete copy[domain];
      return copy;
    });
    setDarkWeb(false);
    setZoomPercent(100);
  }, []);

  // Auto-apply saved Per-Site Rule (Dark Web & Zoom) whenever switching active tab / URL
  useEffect(() => {
    if (!activeTab.url.startsWith('http')) return;
    const domain = extractDomain(activeTab.url);
    const rule = siteRules[domain];
    if (rule) {
      if (typeof rule.darkWeb === 'boolean') setDarkWeb(rule.darkWeb);
      if (typeof rule.zoomPercent === 'number') setZoomPercent(rule.zoomPercent);
    } else {
      setDarkWeb(false);
      setZoomPercent(100);
    }
  }, [activeTab.id, activeTab.url, siteRules]);

  // Quick Browser PIN Lock actions
  const handleSetupPin = useCallback(async (pin: string) => {
    const saved = await saveBrowserPin(pin);
    setStoredPin(saved);
  }, []);

  const handleRemovePin = useCallback(() => {
    clearBrowserPin();
    setStoredPin(null);
    setIsBrowserLocked(false);
  }, []);

  const handleTriggerLock = useCallback(() => {
    if (storedPin) {
      setIsBrowserLocked(true);
    } else {
      setPinSetupOpen(true);
    }
  }, [storedPin]);

  const handleQuickCreateAndLock = useCallback(async (pin: string) => {
    const saved = await saveBrowserPin(pin);
    setStoredPin(saved);
    setPinSetupOpen(false);
    setIsBrowserLocked(true);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STARTUP_URLS_LOCAL_KEY, JSON.stringify(startupUrls));
    } catch {
      // ignore
    }
  }, [startupUrls]);

  useEffect(() => {
    saveDropShelf(dropShelfItems);
  }, [dropShelfItems]);

  // Open configured startup URLs once on initial launch when startupBehavior === 'specific'
  const startupAppliedRef = useRef(false);
  useEffect(() => {
    if (startupAppliedRef.current) return;
    startupAppliedRef.current = true;
    if (startupBehavior !== 'specific' || startupUrls.length === 0) return;
    const onlyFreshNewTab =
      tabs.length === 1 &&
      (tabs[0].url === 'imix://newtab' ||
        tabs[0].url === 'kairo://newtab' ||
        tabs[0].url === 'veloce://newtab');
    if (!onlyFreshNewTab) return;
    const firstTabId = tabs[0].id;
    void navigateTab(firstTabId, startupUrls[0]);
    startupUrls.slice(1, 6).forEach((u) => {
      createNewTab(false, u);
    });
  }, [startupBehavior, startupUrls, tabs, navigateTab, createNewTab]);

  const reloadTabRef = useRef<(tabId: string) => void>(() => {});

  // Auto-Refresh & Page Change Watcher 1s heartbeat (only active when at least 1 tab has a timer)
  const hasActiveAutoRefresh = useMemo(
    () => Object.values(autoRefreshMap).some((cfg) => cfg && cfg.intervalSec > 0),
    [autoRefreshMap]
  );

  useEffect(() => {
    if (!hasActiveAutoRefresh) return;
    const timer = window.setInterval(() => {
      const now = Date.now();
      setAutoRefreshNowMs(now);
      const dueTabIds: string[] = [];
      setAutoRefreshMap((prev) => {
        let changed = false;
        const next: Record<string, AutoRefreshConfig> = { ...prev };
        for (const [tId, cfg] of Object.entries(prev)) {
          if (!cfg || cfg.intervalSec <= 0) continue;
          if (now >= cfg.nextTickAtMs) {
            changed = true;
            next[tId] = { ...cfg, nextTickAtMs: now + cfg.intervalSec * 1000 };
            dueTabIds.push(tId);
          }
        }
        return changed ? next : prev;
      });
      if (dueTabIds.length > 0) {
        queueMicrotask(() => {
          dueTabIds.forEach((tId) => reloadTabRef.current(tId));
        });
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [hasActiveAutoRefresh]);

  const handleSetAutoRefresh = useCallback(
    (intervalSec: number, watchChanges: boolean) => {
      setAutoRefreshMap((prev) => {
        if (intervalSec <= 0) {
          const copy = { ...prev };
          delete copy[activeTab.id];
          return copy;
        }
        return {
          ...prev,
          [activeTab.id]: {
            intervalSec,
            watchChanges,
            nextTickAtMs: Date.now() + intervalSec * 1000,
            lastHash: prev[activeTab.id]?.lastHash,
          },
        };
      });
    },
    [activeTab.id]
  );

  const handlePageDigest = useCallback((tabId: string, digest: string) => {
    setAutoRefreshMap((prev) => {
      const cfg = prev[tabId];
      if (!cfg || !cfg.watchChanges) return prev;
      if (cfg.lastHash && cfg.lastHash !== digest) {
        playAlertChime();
        setRoutingToast('Phát hiện thay đổi nội dung mới trên trang đang theo dõi!');
        setTimeout(() => setRoutingToast(null), 4500);
      }
      if (cfg.lastHash === digest) return prev;
      return { ...prev, [tabId]: { ...cfg, lastHash: digest } };
    });
  }, []);

  const handleFormDraft = useCallback(
    (draft: { url: string; pageTitle: string; fieldLabel: string; text: string }) => {
      const next = upsertFormDraft({
        domain: extractDomain(draft.url) || 'web',
        url: draft.url,
        pageTitle: draft.pageTitle,
        fieldLabel: draft.fieldLabel,
        text: draft.text,
      });
      setFormDrafts(next);
    },
    []
  );

  const handleBurnCurrentSite = useCallback(async () => {
    const url = activeTab.url;
    if (!/^https?:\/\//i.test(url)) return;
    const bridge = getDesktopBridge();
    if (bridge?.burnSite) {
      await bridge.burnSite(url, activeProfile.partition);
    }
    reloadTabRef.current(activeTab.id);
    setRoutingToast(`Đã đốt sạch cookie & bộ nhớ đệm của ${extractDomain(url)}`);
    setTimeout(() => setRoutingToast(null), 3000);
  }, [activeTab.id, activeTab.url, activeProfile.partition]);

  const handleAddDropShelfItem = useCallback(
    (item: Omit<DropShelfItem, 'id' | 'createdAtMs'>) => {
      setDropShelfItems((prev) => [
        { ...item, id: createSafeId('drop'), createdAtMs: Date.now() },
        ...prev,
      ]);
    },
    []
  );

  const handlePinTextToDropShelf = useCallback(
    (text: string, sourceUrl?: string) => {
      handleAddDropShelfItem({
        kind: /^https?:\/\//i.test(text.trim()) ? 'link' : 'text',
        title: text.trim().slice(0, 48),
        content: text.trim(),
        sourceUrl,
        category: 'work',
      });
      setRoutingToast('Đã ghim đoạn chọn vào Kệ Kéo-Thả Tạm!');
      setTimeout(() => setRoutingToast(null), 2200);
    },
    [handleAddDropShelfItem]
  );

  // Sync-Scroll Split View helper
  const handleSplitScrollEmit = useCallback((source: 'left' | 'right', ratio: number) => {
    splitScrollSeqRef.current += 1;
    setSplitScrollEvent({ source, ratio, seq: splitScrollSeqRef.current });
  }, []);

  // Tab Snooze handlers (close tab now to save RAM, reopen automatically when due)
  const handleSnoozeTab = useCallback(
    (tabId: string, preset: SnoozePresetId) => {
      const target = tabs.find((t) => t.id === tabId);
      if (!target || !/^https?:\/\//i.test(target.url)) return;
      const wakeAtMs = computeSnoozeWakeTime(preset);
      const item: SnoozedTabItem = {
        id: `snz_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        title: target.title || target.url,
        url: target.url,
        faviconUrl: target.faviconUrl,
        workspaceId: target.workspaceId,
        wakeAtMs,
        createdAtMs: Date.now(),
      };
      setSnoozedTabs((prev) => {
        const next = [item, ...prev].sort((a, b) => a.wakeAtMs - b.wakeAtMs).slice(0, 50);
        saveSnoozedTabs(next);
        return next;
      });
      closeTab(tabId);
      setRoutingToast(`Đã hẹn giờ mở lại “${item.title.slice(0, 32)}” lúc ${formatSnoozeTime(wakeAtMs)}`);
      setTimeout(() => setRoutingToast(null), 3200);
    },
    [tabs, closeTab]
  );

  const handleWakeSnoozedTab = useCallback(
    (snoozeId: string) => {
      const target = snoozedTabs.find((s) => s.id === snoozeId);
      if (!target) return;
      setSnoozedTabs((prev) => {
        const next = prev.filter((s) => s.id !== snoozeId);
        saveSnoozedTabs(next);
        return next;
      });
      const nextTab = createInitialTab(target.workspaceId || workspaceId, false);
      setWorkspaceId(target.workspaceId || workspaceId);
      setTabs((prev) => [...prev, nextTab]);
      setActiveTabId(nextTab.id);
      void navigateTab(nextTab.id, target.url);
    },
    [snoozedTabs, workspaceId, navigateTab]
  );

  const handleDeleteSnoozedTab = useCallback((snoozeId: string) => {
    setSnoozedTabs((prev) => {
      const next = prev.filter((s) => s.id !== snoozeId);
      saveSnoozedTabs(next);
      return next;
    });
  }, []);

  // Auto-check due Snoozed Tabs every 15 seconds
  useEffect(() => {
    const checkDue = () => {
      const now = Date.now();
      const due = snoozedTabs.filter((item) => item.wakeAtMs <= now);
      if (due.length === 0) return;
      const remaining = snoozedTabs.filter((item) => item.wakeAtMs > now);
      setSnoozedTabs(remaining);
      saveSnoozedTabs(remaining);
      playAlertChime();

      const createdTabs: BrowserTab[] = [];
      for (const item of due) {
        const nextTab = createInitialTab(item.workspaceId || workspaceId, false);
        createdTabs.push(nextTab);
      }
      if (createdTabs.length > 0) {
        setTabs((prev) => [...prev, ...createdTabs]);
        setActiveTabId(createdTabs[0].id);
        due.forEach((item, idx) => {
          void navigateTab(createdTabs[idx].id, item.url);
        });
        setRoutingToast(`⏰ Đã tự mở lại ${due.length} tab hẹn giờ: ${due[0].title.slice(0, 36)}`);
        setTimeout(() => setRoutingToast(null), 4000);
      }
    };
    const interval = window.setInterval(checkDue, 15_000);
    return () => window.clearInterval(interval);
  }, [snoozedTabs, workspaceId, navigateTab]);

  // Shareable Tab Pack (.imix / ?pack=...) launcher & URL auto-detector
  const handleLaunchTabPack = useCallback(
    (pack: TabPackPayload, asTabGroup: boolean) => {
      if (!pack.tabs.length) return;
      let groupId: string | undefined;
      if (asTabGroup) {
        const color = GROUP_COLOR_LIST[tabGroups.length % GROUP_COLOR_LIST.length];
        groupId = `grp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        setTabGroups((prev) => [
          ...prev,
          { id: groupId!, label: pack.name.slice(0, 26), color, collapsed: false },
        ]);
      }
      const newTabs: BrowserTab[] = pack.tabs.map((link) => {
        const t = createInitialTab(workspaceId, false);
        t.title = link.title;
        if (groupId) t.groupId = groupId;
        return t;
      });
      setTabs((prev) => [...prev, ...newTabs]);
      setActiveTabId(newTabs[0].id);
      pack.tabs.forEach((link, idx) => {
        void navigateTab(newTabs[idx].id, link.url);
      });
      setIncomingTabPack(null);
      setRoutingToast(`Đã mở gói “${pack.name}” (${pack.tabs.length} trang)`);
      setTimeout(() => setRoutingToast(null), 3000);
    },
    [tabGroups.length, workspaceId, navigateTab]
  );

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const rawPack = params.get('pack');
      if (!rawPack) return;
      const decoded = decodeTabPackInput(rawPack);
      if (decoded) {
        setIncomingTabPack(decoded);
        setTabPackOpen(true);
      }
      params.delete('pack');
      const cleanSearch = params.toString();
      const nextUrl = `${window.location.pathname}${cleanSearch ? `?${cleanSearch}` : ''}${window.location.hash}`;
      window.history.replaceState({}, '', nextUrl);
    } catch {
      // ignore malformed URL query
    }
  }, []);

  const handleUseCurrentTabsAsStartup = useCallback(() => {
    const urls = tabs
      .map((t) => t.url)
      .filter((u) => /^https?:\/\//i.test(u));
    const unique = Array.from(new Set(urls));
    if (unique.length > 0) {
      setStartupUrls(unique);
    }
  }, [tabs]);

  const handleImportBookmarks = useCallback(
    async (items: Array<{ title: string; url: string }>) => {
      const existingUrls = new Set(cloud.bookmarks.map((b) => b.url));
      let added = 0;
      for (const item of items) {
        if (existingUrls.has(item.url)) continue;
        existingUrls.add(item.url);
        await cloud.addBookmark({
          title: item.title,
          url: item.url,
          folder: 'Đã nhập',
          isPinned: false,
        });
        added += 1;
      }
      return added;
    },
    [cloud]
  );

  const handleResetSettings = useCallback(() => {
    cloud.updateSettings(DEFAULT_SETTINGS);
    setSearchEngine('google');
    setStartupBehavior('restore');
    setMiniAppRailVisible(true);
  }, [cloud]);

  const handlePrintActivePage = useCallback(() => {
    if (isElectronDesktop() && /^https?:\/\//i.test(activeTab.url)) {
      dispatchWebViewCommand(activeTab.id, 'print');
    } else {
      window.print();
    }
  }, [activeTab.id, activeTab.url]);

  const handleOpenDevTools = useCallback(() => {
    if (isElectronDesktop() && /^https?:\/\//i.test(activeTab.url)) {
      dispatchWebViewCommand(activeTab.id, 'devtools');
    }
  }, [activeTab.id, activeTab.url]);

  const renderSettingsView = useCallback(
    () => (
      <Suspense fallback={<PanelSkeleton variant="settings" />}>
        <BrowserSettingsView
          settings={settings}
          user={cloud.user}
          syncStatus={cloud.syncStatus}
          devices={cloud.devices}
          profiles={profiles}
          activeProfile={activeProfile}
          totalAdsBlocked={cloud.totalAdsBlocked}
          hasPin={Boolean(storedPin)}
          miniAppRailVisible={miniAppRailVisible}
          searchEngine={searchEngine}
          startupBehavior={startupBehavior}
          startupUrls={startupUrls}
          initialSection={settingsInitialSection}
          routingRules={routingRules}
          bookmarks={cloud.bookmarks}
          onUpdateSettings={cloud.updateSettings}
          onSetMiniAppRailVisible={setMiniAppRailVisible}
          onSetSearchEngine={setSearchEngine}
          onSetStartupBehavior={setStartupBehavior}
          onSetStartupUrls={setStartupUrls}
          onUseCurrentTabsAsStartup={handleUseCurrentTabsAsStartup}
          onImportBookmarks={handleImportBookmarks}
          onResetSettings={handleResetSettings}
          onSelectProfile={handleSelectProfile}
          onCreateProfile={handleCreateProfile}
          onDeleteProfile={handleDeleteProfile}
          onUpdateProfileProxy={handleUpdateProfileProxy}
          onAddRoutingRule={handleAddRoutingRule}
          onToggleRoutingRule={handleToggleRoutingRule}
          onDeleteRoutingRule={handleDeleteRoutingRule}
          onSignInGoogle={cloud.signInWithGoogle}
          onSwitchGoogleAccount={cloud.switchGoogleAccount}
          onSignOut={cloud.signOutAccount}
          onClearHistory={cloud.clearHistory}
          onTriggerLock={handleTriggerLock}
          onOpenPasswords={() => setSidePanel('passwords')}
          onOpenDownloads={() => setDownloadsOpen(true)}
          onExportFullBackup={handleExportFullBackup}
          onImportFullBackup={handleImportFullBackup}
        />
      </Suspense>
    ),
    [
      settings,
      cloud.user,
      cloud.syncStatus,
      cloud.devices,
      cloud.bookmarks,
      cloud.totalAdsBlocked,
      cloud.updateSettings,
      cloud.signInWithGoogle,
      cloud.switchGoogleAccount,
      cloud.signOutAccount,
      cloud.clearHistory,
      profiles,
      activeProfile,
      storedPin,
      miniAppRailVisible,
      searchEngine,
      startupBehavior,
      startupUrls,
      settingsInitialSection,
      routingRules,
      handleUseCurrentTabsAsStartup,
      handleImportBookmarks,
      handleResetSettings,
      handleSelectProfile,
      handleCreateProfile,
      handleDeleteProfile,
      handleUpdateProfileProxy,
      handleAddRoutingRule,
      handleToggleRoutingRule,
      handleDeleteRoutingRule,
      handleTriggerLock,
      handleExportFullBackup,
      handleImportFullBackup,
    ]
  );

  const addQuickNote = useCallback(
    (input: { title: string; content: string; sourceUrl?: string; sourceTitle?: string }) => {
      const id = createSafeId('note');
      const nowMs = Date.now();
      setNotes((prev) => [
        {
          id,
          title: input.title,
          content: input.content,
          sourceUrl: input.sourceUrl,
          sourceTitle: input.sourceTitle,
          updatedAtMs: nowMs,
        },
        ...prev,
      ]);
      if (cloud.user) {
        void cloud.syncWorkspaceRecord({
          id,
          kind: 'note',
          title: input.title || 'Ghi chú nhanh',
          body: input.content,
          meta: {
            ...(input.sourceUrl ? { sourceUrl: input.sourceUrl.slice(0, 400) } : {}),
            ...(input.sourceTitle ? { sourceTitle: input.sourceTitle.slice(0, 160) } : {}),
          },
        });
      }
    },
    [cloud]
  );

  const deleteQuickNote = useCallback(
    (id: string) => {
      setNotes((prev) => prev.filter((n) => n.id !== id));
      if (cloud.user) {
        void cloud.deleteWorkspaceRecord(id);
      }
    },
    [cloud]
  );

  // Back / Forward / Reload
  const canGoBack = activeTab.historyIndex > 0;
  const canGoForward = activeTab.historyIndex < activeTab.historyStack.length - 1;

  const goBack = () => {
    if (isElectronDesktop() && activeTab.renderMode === 'live' && /^https?:\/\//i.test(activeTab.url)) {
      dispatchWebViewCommand(activeTab.id, 'back');
      return;
    }
    if (!canGoBack) return;
    const nextIdx = activeTab.historyIndex - 1;
    const targetUrl = activeTab.historyStack[nextIdx];
    setTabs((prev) =>
      prev.map((t) => (t.id === activeTab.id ? { ...t, historyIndex: nextIdx } : t))
    );
    void navigateTab(activeTab.id, targetUrl, { pushHistory: false });
  };

  const goForward = () => {
    if (isElectronDesktop() && activeTab.renderMode === 'live' && /^https?:\/\//i.test(activeTab.url)) {
      dispatchWebViewCommand(activeTab.id, 'forward');
      return;
    }
    if (!canGoForward) return;
    const nextIdx = activeTab.historyIndex + 1;
    const targetUrl = activeTab.historyStack[nextIdx];
    setTabs((prev) =>
      prev.map((t) => (t.id === activeTab.id ? { ...t, historyIndex: nextIdx } : t))
    );
    void navigateTab(activeTab.id, targetUrl, { pushHistory: false });
  };

  const reloadTab = (tabId: string) => {
    const target = tabs.find((t) => t.id === tabId);
    if (!target || target.url === 'imix://newtab' || target.url === 'kairo://newtab') return;
    if (isElectronDesktop() && target.renderMode === 'live' && /^https?:\/\//i.test(target.url)) {
      dispatchWebViewCommand(tabId, 'reload');
      return;
    }
    void navigateTab(tabId, target.url, { pushHistory: false, bypassCache: true });
  };
  reloadTabRef.current = reloadTab;

  // Close context menus on any outside click
  useEffect(() => {
    if (!tabContextMenu && !omniboxContextMenu) return;
    const dismiss = () => {
      setTabContextMenu(null);
      setOmniboxContextMenu(null);
    };
    window.addEventListener('click', dismiss);
    return () => window.removeEventListener('click', dismiss);
  }, [tabContextMenu, omniboxContextMenu]);

  // Smooth draggable Split View divider
  useEffect(() => {
    if (!isDraggingSplit) return;
    const onPointerMove = (e: PointerEvent) => {
      const container = mainViewportRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0) return;
      const nextRatio = ((e.clientX - rect.left) / rect.width) * 100;
      setSplitRatio(Math.min(75, Math.max(25, Math.round(nextRatio))));
    };
    const onPointerUp = () => setIsDraggingSplit(false);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [isDraggingSplit]);

  // Sync landing vs live browser on browser Back/Forward
  useEffect(() => {
    if (isElectronDesktop()) return;
    const onPopState = () => {
      const path = window.location.pathname.toLowerCase();
      const params = new URLSearchParams(window.location.search);
      if (path.startsWith('/app') || params.has('pack') || params.get('app') === '1') {
        setShowLanding(false);
      } else {
        setShowLanding(true);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleLaunchBrowser = useCallback(
    (initialAction?: 'tempmail' | 'tabpack' | 'demo') => {
      setShowLanding(false);
      try {
        if (window.location.pathname !== '/app') {
          window.history.pushState({ view: 'browser' }, '', '/app');
        }
      } catch {
        // ignore sandboxed iframe history errors
      }
      if (initialAction === 'tempmail') {
        setTempMailOpen(true);
      } else if (initialAction === 'tabpack') {
        setIncomingTabPack(null);
        setTabPackOpen(true);
      } else if (initialAction === 'demo') {
        setDemoMode(true);
      }
    },
    []
  );

  const handleOpenLanding = useCallback(() => {
    setShowLanding(true);
    try {
      if (window.location.pathname !== '/') {
        window.history.pushState({ view: 'landing' }, '', '/');
      }
    } catch {
      // ignore
    }
  }, []);

  const toggleTabMute = useCallback(
    (tabId: string) => {
      const target = tabs.find((t) => t.id === tabId);
      if (!target) return;
      const nextMuted = !Boolean(target.isMuted);
      setTabs((prev) => prev.map((t) => (t.id === tabId ? { ...t, isMuted: nextMuted } : t)));
      if (isElectronDesktop()) {
        dispatchWebViewCommand(tabId, nextMuted ? 'mute' : 'unmute');
      }
      showQuickToast(nextMuted ? `Đã tắt tiếng tab "${target.title}"` : `Đã bật tiếng tab "${target.title}"`);
    },
    [tabs, showQuickToast]
  );

  // Passive Screen Time Analytics ticker (5-second resolution while browser window is visible)
  useEffect(() => {
    if (showLanding || isBrowserLocked || activeTab.isIncognito) return;
    if (!/^https?:\/\//i.test(activeTab.url)) return;
    const domain = extractDomain(activeTab.url);
    if (!domain) return;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      setScreenTime((prev) => addScreenTimeSeconds(prev, domain, 5));
    }, 5000);
    return () => window.clearInterval(timer);
  }, [showLanding, isBrowserLocked, activeTab.isIncognito, activeTab.url]);

  const handleSaveAutofillProfile = useCallback(
    (profile: AutofillProfile) => {
      setAutofillProfiles((prev) => {
        const exists = prev.some((p) => p.id === profile.id);
        return exists ? prev.map((p) => (p.id === profile.id ? profile : p)) : [profile, ...prev];
      });
      if (cloud.user) {
        void cloud.syncWorkspaceRecord({
          id: profile.id,
          kind: 'autofill',
          title: profile.label,
          subtitle: profile.type,
          body: JSON.stringify(profile),
        });
      }
      showQuickToast(`Đã lưu hồ sơ "${profile.label}"`);
    },
    [showQuickToast, cloud]
  );

  const handleDeleteAutofillProfile = useCallback(
    (id: string) => {
      setAutofillProfiles((prev) => prev.filter((p) => p.id !== id));
      if (cloud.user) {
        void cloud.deleteWorkspaceRecord(id);
      }
    },
    [cloud]
  );

  const handleAutoFillPage = useCallback(
    (profile: AutofillProfile) => {
      if (isElectronDesktop() && /^https?:\/\//i.test(activeTab.url)) {
        dispatchWebViewCommand(activeTab.id, 'autofill', JSON.stringify(profile));
        showQuickToast(`Đã điền nhanh hồ sơ "${profile.label}" vào biểu mẫu trang!`);
      } else {
        navigator.clipboard?.writeText(formatInvoiceBlock(profile)).catch(() => {});
        showQuickToast(`Đã sao chép trọn bộ "${profile.label}" — nhấn Ctrl+V để dán`);
      }
    },
    [activeTab.id, activeTab.url, showQuickToast]
  );

  const handleMouseGestureAction = useCallback(
    (action: GestureActionId) => {
      if (action === 'back') {
        goBack();
      } else if (action === 'forward') {
        goForward();
      } else if (action === 'close-tab') {
        closeTab(activeTab.id);
      } else if (action === 'new-tab') {
        const nextTab = createInitialTab(workspaceId, false);
        setTabs((prev) => [...prev, nextTab]);
        setActiveTabId(nextTab.id);
        showQuickToast('Cử chỉ chuột: Mở Tab mới');
      } else if (action === 'reload') {
        reloadTab(activeTab.id);
        showQuickToast('Cử chỉ chuột: Tải lại trang');
      } else if (action === 'scroll-top') {
        if (isElectronDesktop() && /^https?:\/\//i.test(activeTab.url)) {
          dispatchWebViewCommand(activeTab.id, 'scrollTop');
        } else {
          mainViewportRef.current?.querySelectorAll('*').forEach((el) => {
            if (el.scrollTop > 0) el.scrollTo({ top: 0, behavior: 'smooth' });
          });
        }
      } else if (action === 'scroll-bottom') {
        if (isElectronDesktop() && /^https?:\/\//i.test(activeTab.url)) {
          dispatchWebViewCommand(activeTab.id, 'scrollBottom');
        } else {
          mainViewportRef.current?.querySelectorAll('*').forEach((el) => {
            if (el.scrollHeight > el.clientHeight + 20) {
              el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
            }
          });
        }
      }
    },
    [activeTab.id, activeTab.url, closeTab, goBack, goForward, reloadTab, showQuickToast, workspaceId]
  );

  const handleWebViewGestureCode = useCallback(
    (code: string) => {
      if (!mouseGesturesEnabled) return;
      const matched = matchGestureCode(code);
      if (matched) {
        handleMouseGestureAction(matched.action);
      }
    },
    [mouseGesturesEnabled, handleMouseGestureAction]
  );

  const reorderTabs = useCallback((sourceId: string, targetId: string) => {
    if (!sourceId || !targetId || sourceId === targetId) return;
    setTabs((prev) => {
      const fromIdx = prev.findIndex((t) => t.id === sourceId);
      const toIdx = prev.findIndex((t) => t.id === targetId);
      if (fromIdx === -1 || toIdx === -1) return prev;
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
  }, []);

  const handleTranslateActivePage = useCallback(() => {
    if (!/^https?:\/\//i.test(activeTab.url)) {
      showQuickToast('Hãy mở một trang web để dịch toàn trang');
      return;
    }
    if (activeTab.url.includes('translate.google.com/translate')) {
      showQuickToast('Trang này đang ở chế độ dịch rồi');
      return;
    }
    const translatedUrl = `https://translate.google.com/translate?sl=auto&tl=vi&u=${encodeURIComponent(
      activeTab.url
    )}`;
    void navigateTab(activeTab.id, translatedUrl);
    showQuickToast('Đang dịch toàn trang sang Tiếng Việt...');
  }, [activeTab.id, activeTab.url, navigateTab, showQuickToast]);

  const handleOpenSiteAsApp = useCallback(() => {
    if (!/^https?:\/\//i.test(activeTab.url)) {
      showQuickToast('Hãy mở một trang web trước khi mở dạng App riêng');
      return;
    }
    const desktop = getDesktopBridge();
    if (desktop?.openAppWindow) {
      void desktop
        .openAppWindow({
          url: activeTab.url,
          title: activeTab.title || extractDomain(activeTab.url),
          partition: activeProfile.partition,
        })
        .then((res) => {
          if (res?.ok) {
            showQuickToast(`Đã mở ${extractDomain(activeTab.url)} trong cửa sổ App riêng`);
          }
        });
    } else {
      showQuickToast('Tính năng Cửa sổ App riêng khả dụng trên ứng dụng iMix Desktop');
    }
  }, [activeTab.url, activeTab.title, activeProfile.partition, showQuickToast]);

  const handleAddFlashcard = useCallback(
    (input: {
      frontEn: string;
      backVi: string;
      phonetic?: string;
      exampleEn?: string;
      deck?: FlashcardDeck;
      sourceUrl?: string;
    }) => {
      const en = input.frontEn.trim();
      const vi = input.backVi.trim();
      if (!en || !vi) return;
      const newId = createSafeId('fc');
      let insertedCard: FlashcardItem | null = null;
      setFlashcards((prev) => {
        if (prev.some((c) => c.frontEn.toLowerCase() === en.toLowerCase())) {
          return prev;
        }
        const nextCard: FlashcardItem = {
          id: newId,
          frontEn: en,
          backVi: vi,
          phonetic: input.phonetic,
          exampleEn: input.exampleEn,
          deck: input.deck || 'Từ web',
          sourceUrl: input.sourceUrl,
          box: 0,
          intervalDays: 0,
          nextReviewAtMs: Date.now(),
          reviewCount: 0,
          createdAtMs: Date.now(),
        };
        insertedCard = nextCard;
        return [nextCard, ...prev];
      });
      if (cloud.user && insertedCard) {
        const cardToSync = insertedCard as FlashcardItem;
        void cloud.syncWorkspaceRecord({
          id: cardToSync.id,
          kind: 'flashcard',
          title: cardToSync.frontEn,
          subtitle: cardToSync.backVi,
          body: cardToSync.exampleEn || '',
          meta: {
            deck: cardToSync.deck,
            ...(cardToSync.phonetic ? { phonetic: cardToSync.phonetic } : {}),
            ...(cardToSync.sourceUrl ? { sourceUrl: cardToSync.sourceUrl.slice(0, 400) } : {}),
          },
        });
      }
      showQuickToast(`Đã lưu thẻ Flashcard: "${en}"`);
    },
    [showQuickToast, cloud]
  );

  const handleRateFlashcard = useCallback((id: string, rating: FlashcardRating) => {
    setFlashcards((prev) => prev.map((c) => (c.id === id ? rateFlashcard(c, rating) : c)));
    setFlashcardStreak((prev) => recordFlashcardStudy(prev));
  }, []);

  const handleUpdateFlashcard = useCallback(
    (
      id: string,
      patch: Partial<Pick<FlashcardItem, 'frontEn' | 'backVi' | 'phonetic' | 'exampleEn' | 'deck'>>
    ) => {
      let updatedCard: FlashcardItem | null = null;
      setFlashcards((prev) =>
        prev.map((c) => {
          if (c.id !== id) return c;
          updatedCard = {
            ...c,
            frontEn: patch.frontEn !== undefined ? patch.frontEn.trim() || c.frontEn : c.frontEn,
            backVi: patch.backVi !== undefined ? patch.backVi.trim() || c.backVi : c.backVi,
            phonetic: patch.phonetic,
            exampleEn: patch.exampleEn,
            deck: patch.deck || c.deck,
          };
          return updatedCard;
        })
      );
      if (cloud.user && updatedCard) {
        const cSync = updatedCard as FlashcardItem;
        void cloud.syncWorkspaceRecord({
          id: cSync.id,
          kind: 'flashcard',
          title: cSync.frontEn,
          subtitle: cSync.backVi,
          body: cSync.exampleEn || '',
          meta: {
            deck: cSync.deck,
            ...(cSync.phonetic ? { phonetic: cSync.phonetic } : {}),
          },
        });
      }
      showQuickToast('Đã cập nhật thẻ Flashcard');
    },
    [showQuickToast, cloud]
  );

  const handleDeleteFlashcard = useCallback(
    (id: string) => {
      setFlashcards((prev) => prev.filter((c) => c.id !== id));
      if (cloud.user) {
        void cloud.deleteWorkspaceRecord(id);
      }
      showQuickToast('Đã xóa thẻ Flashcard');
    },
    [showQuickToast, cloud]
  );

  // Extract plain article text for Offline Vault, AI Digest/Vocab, and Continuous Listen Queue
  const extractActivePageText = useCallback(async (): Promise<{ text: string; html: string; title: string }> => {
    const page = activeTab.pageContent;
    if (page) {
      const blocksText = (page.readerBlocks || [])
        .map((b) => [b.text, ...(b.items || [])].filter(Boolean).join('. '))
        .filter(Boolean)
        .join('\n\n');
      const fallbackText = blocksText.length > 80 ? blocksText : stripHtmlToCleanText(page.sanitizedHtml || '');
      if (fallbackText.length > 40) {
        return {
          text: fallbackText,
          html: page.sanitizedHtml || '',
          title: page.title || activeTab.title || activeTab.url,
        };
      }
    }
    if (/^https?:\/\//i.test(activeTab.url)) {
      try {
        const fetched = await fetchPageDeduplicated(activeTab.url, {
          adBlockLevel: settings.adBlockLevel,
          httpsOnly: settings.httpsOnly,
          antiFingerprint: Boolean(settings.antiFingerprint),
          liteMode: Boolean(settings.liteMode),
        });
        const blocksText = (fetched.readerBlocks || [])
          .map((b) => [b.text, ...(b.items || [])].filter(Boolean).join('. '))
          .filter(Boolean)
          .join('\n\n');
        const text = blocksText.length > 80 ? blocksText : stripHtmlToCleanText(fetched.sanitizedHtml || '');
        return {
          text,
          html: fetched.sanitizedHtml || '',
          title: fetched.title || activeTab.title || activeTab.url,
        };
      } catch {
        // fallback empty
      }
    }
    return { text: '', html: '', title: activeTab.title || '' };
  }, [
    activeTab.pageContent,
    activeTab.title,
    activeTab.url,
    settings.adBlockLevel,
    settings.httpsOnly,
    settings.antiFingerprint,
    settings.liteMode,
  ]);

  const handleOpenAiDigest = useCallback(
    async (tab: 'digest' | 'vocab' = 'digest') => {
      if (!/^https?:\/\//i.test(activeTab.url)) {
        showQuickToast('Hãy mở một bài báo hoặc trang web trước khi dùng Tóm tắt AI');
        return;
      }
      setAiDigestTab(tab);
      setAiDigestOpen(true);
      const { text } = await extractActivePageText();
      setAiDigestText(text);
    },
    [activeTab.url, extractActivePageText, showQuickToast]
  );

  const handleSaveCurrentPageOffline = useCallback(async () => {
    if (!/^https?:\/\//i.test(activeTab.url)) {
      showQuickToast('Hãy mở một trang web để lưu vào Kho Đọc Offline');
      return;
    }
    setSavingOffline(true);
    try {
      const { text, html, title } = await extractActivePageText();
      if (!text || text.length < 30) {
        showQuickToast('Không trích xuất được nội dung văn bản từ trang này');
        return;
      }
      const saved = await saveOfflineArticle({
        url: activeTab.url,
        title,
        htmlContent: html,
        textContent: text,
      });
      setOfflineArticles((prev) => [saved, ...prev.filter((a) => a.id !== saved.id)]);
      showQuickToast(`Đã lưu "${saved.title}" vào Kho Đọc Offline`);
    } catch {
      showQuickToast('Không thể lưu bài viết offline lúc này');
    } finally {
      setSavingOffline(false);
    }
  }, [activeTab.url, extractActivePageText, showQuickToast]);

  const handleDeleteOfflineArticle = useCallback(
    async (id: string) => {
      await deleteOfflineArticle(id);
      setOfflineArticles((prev) => prev.filter((a) => a.id !== id));
      showQuickToast('Đã xóa bài viết khỏi Kho Offline');
    },
    [showQuickToast]
  );

  const activeZapperRules = useMemo(() => {
    void zapperRevision;
    return /^https?:\/\//i.test(activeTab.url) ? getDomainZapperRules(activeTab.url) : [];
  }, [activeTab.url, zapperRevision]);

  useEffect(() => {
    setZapperActive(false);
  }, [activeTab.id, activeTab.url]);

  const handleToggleElementZapper = useCallback(() => {
    if (!/^https?:\/\//i.test(activeTab.url)) {
      showQuickToast('Hãy mở một trang web trước khi dùng Xóa rác (Zapper)');
      return;
    }
    if (!zapperActive && activeTab.renderMode !== 'clean') {
      toggleRenderMode(activeTab.id, 'clean');
    }
    setZapperActive((prev) => {
      const next = !prev;
      showQuickToast(
        next
          ? 'Đã bật Chế độ Xóa rác (Zapper) — Bấm vào banner/popup muốn ẩn'
          : 'Đã thoát Chế độ Xóa rác (Zapper)'
      );
      return next;
    });
  }, [activeTab.id, activeTab.renderMode, activeTab.url, zapperActive, toggleRenderMode, showQuickToast]);

  const handleZappedSelector = useCallback(
    (selector: string) => {
      if (!/^https?:\/\//i.test(activeTab.url)) return;
      addDomainZapperRule(activeTab.url, selector);
      setZapperRevision((v) => v + 1);
      showQuickToast('Đã ẩn vĩnh viễn phần tử rác trên trang này');
    },
    [activeTab.url, showQuickToast]
  );

  const handleUndoZapper = useCallback(() => {
    if (!/^https?:\/\//i.test(activeTab.url)) return;
    undoLastDomainZapperRule(activeTab.url);
    setZapperRevision((v) => v + 1);
    showQuickToast('Đã hoàn tác 1 quy tắc ẩn');
  }, [activeTab.url, showQuickToast]);

  const handleClearZapper = useCallback(() => {
    if (!/^https?:\/\//i.test(activeTab.url)) return;
    clearDomainZapperRules(activeTab.url);
    setZapperRevision((v) => v + 1);
    showQuickToast('Đã khôi phục toàn bộ phần tử ẩn trên tên miền này');
  }, [activeTab.url, showQuickToast]);

  const handleAddToListenQueueRaw = useCallback(
    (title: string, url: string, text: string) => {
      const item = createListenQueueItem({ title, url, text });
      if (!item) {
        showQuickToast('Nội dung quá ngắn để thêm vào Hàng chờ nghe');
        return;
      }
      setListenQueue((prev) => [...prev, item]);
      showQuickToast(`Đã thêm "${item.title}" vào Hàng chờ nghe`);
    },
    [showQuickToast]
  );

  const handleAddCurrentPageToListenQueue = useCallback(async () => {
    const { text, title } = await extractActivePageText();
    handleAddToListenQueueRaw(title || activeTab.title, activeTab.url, text);
  }, [extractActivePageText, handleAddToListenQueueRaw, activeTab.title, activeTab.url]);

  const isDarkUi =
    settings.theme === 'dark' ||
    (settings.theme === 'system' &&
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-color-scheme: dark)').matches));

  const handleCloseAllTabsInMode = useCallback(
    (incognito: boolean) => {
      setTabs((prev) => {
        const remaining = prev.filter((t) => Boolean(t.isIncognito) !== incognito);
        if (remaining.length === 0) {
          const fresh = createInitialTab(workspaceId, false);
          setActiveTabId(fresh.id);
          setSplitTabId(null);
          return [fresh];
        }
        if (!remaining.some((t) => t.id === activeTabId)) {
          setActiveTabId(remaining[remaining.length - 1].id);
        }
        return remaining;
      });
      showQuickToast(incognito ? 'Đã đóng tất cả tab Ẩn danh' : 'Đã đóng tất cả tab thường');
    },
    [activeTabId, workspaceId, showQuickToast]
  );

  const handleChangeTabSession = useCallback(
    (containerId: SessionContainerId) => {
      const meta = getSessionContainer(containerId);
      setTabs((prev) =>
        prev.map((t) =>
          t.id === activeTab.id ? { ...t, sessionContainerId: containerId } : t
        )
      );
      showQuickToast(
        containerId === 'default'
          ? 'Tab đã trở về Phiên chính'
          : `Tab đang chạy phiên riêng "${meta.label}" — không đụng tài khoản tab khác!`
      );
    },
    [activeTab.id, showQuickToast]
  );

  const handleBilingualRead = useCallback(() => {
    if (!/^https?:\/\//i.test(activeTab.url)) return;
    if (isElectronDesktop() && activeTab.renderMode === 'live') {
      dispatchWebViewCommand(activeTab.id, 'bilingual');
      showQuickToast('Đã bật/tắt Đọc song ngữ (dịch ngay dưới từng đoạn gốc)');
    } else {
      toggleRenderMode(activeTab.id, 'reader');
      showQuickToast('Đã mở Chế độ đọc — bấm nút "Song ngữ" trên thanh bài viết để dịch từng đoạn');
    }
  }, [activeTab.id, activeTab.url, activeTab.renderMode, toggleRenderMode, showQuickToast]);

  const handleDispatchMediaControl = useCallback(
    (payload: MediaControlPayload) => {
      if (isElectronDesktop() && activeTab.renderMode === 'live') {
        dispatchWebViewCommand(activeTab.id, 'mediaControl', JSON.stringify(payload));
      } else {
        // Also apply directly to any host-page HTML5 video/audio elements
        const mediaEls = Array.from(document.querySelectorAll('video, audio')) as HTMLMediaElement[];
        mediaEls.forEach((m) => {
          if (typeof payload.speed === 'number') {
            try {
              m.playbackRate = payload.speed;
            } catch {
              // ignore
            }
          }
        });
        if (payload.pip) {
          const vid = document.querySelector('video') as HTMLVideoElement | null;
          if (vid && document.pictureInPictureEnabled && vid.requestPictureInPicture) {
            vid.requestPictureInPicture().catch(() => {});
          }
        }
      }
      if (payload.pip) {
        showQuickToast('Đã gửi lệnh tách Video nổi (Picture-in-Picture)');
      } else if (typeof payload.speed === 'number') {
        showQuickToast(`Tốc độ phát video: ${payload.speed}x`);
      } else if (typeof payload.gain === 'number') {
        showQuickToast(`Khuếch đại âm lượng: ${Math.round(payload.gain * 100)}%`);
      }
    },
    [activeTab.id, activeTab.renderMode, showQuickToast]
  );

  const flashcardDueCount = useMemo(() => {
    const now = Date.now();
    return flashcards.filter((c) => c.nextReviewAtMs <= now).length;
  }, [flashcards]);

  const duplicateTabCount = useMemo(() => {
    const seen = new Set<string>();
    let dupes = 0;
    for (const t of workspaceTabs) {
      if (!/^https?:\/\//i.test(t.url)) continue;
      let key = t.url.toLowerCase();
      try {
        const p = new URL(t.url);
        key = `${p.hostname.replace(/^www\./, '').toLowerCase()}${p.pathname.replace(/\/+$/, '')}${p.search}`;
      } catch {
        // fallback raw url
      }
      if (seen.has(key)) dupes += 1;
      else seen.add(key);
    }
    return dupes;
  }, [workspaceTabs]);

  const cleanDuplicateTabs = useCallback(() => {
    const seen = new Set<string>();
    const toRemove = new Set<string>();
    // Prioritize keeping active tab and pinned tabs first
    const ordered = [...workspaceTabs].sort((a, b) => {
      if (a.id === activeTab.id) return -1;
      if (b.id === activeTab.id) return 1;
      return Number(b.isPinned) - Number(a.isPinned);
    });
    for (const t of ordered) {
      if (!/^https?:\/\//i.test(t.url)) continue;
      let key = t.url.toLowerCase();
      try {
        const p = new URL(t.url);
        key = `${p.hostname.replace(/^www\./, '').toLowerCase()}${p.pathname.replace(/\/+$/, '')}${p.search}`;
      } catch {
        // fallback
      }
      if (seen.has(key)) {
        if (!t.isPinned) toRemove.add(t.id);
      } else {
        seen.add(key);
      }
    }
    if (toRemove.size === 0) {
      showQuickToast('Không có tab trùng lặp nào cần dọn');
      return;
    }
    setTabs((prev) => prev.filter((t) => !toRemove.has(t.id)));
    showQuickToast(`Đã gộp & đóng ${toRemove.size} tab bị trùng để tiết kiệm RAM`);
  }, [workspaceTabs, activeTab.id, showQuickToast]);

  const eyeCareActive = useMemo(() => {
    void eyeCareNowTick;
    return isEyeCareActiveNow(eyeCare);
  }, [eyeCare, eyeCareNowTick]);

  const toggleCurrentBookmark = useCallback(() => {
    if (!/^https?:\/\//i.test(activeTab.url)) return;
    const existing = cloud.bookmarks.find((b) => b.url === activeTab.url);
    if (existing) {
      void cloud.removeBookmark(existing.id);
      showQuickToast(`Đã bỏ dấu trang "${existing.title}"`);
    } else {
      void cloud.addBookmark({
        title: activeTab.title || extractDomain(activeTab.url),
        url: activeTab.url,
        folder: 'Chung',
        isPinned: true,
      });
      showQuickToast(`Đã lưu dấu trang "${activeTab.title || extractDomain(activeTab.url)}"`);
    }
  }, [activeTab.url, activeTab.title, cloud, showQuickToast]);

  const adjustZoom = useCallback(
    (delta: number | 'reset') => {
      setZoomPercent((prev) => {
        const next = delta === 'reset' ? 100 : Math.min(200, Math.max(50, prev + delta));
        showQuickToast(`Thu phóng trang: ${next}%`);
        return next;
      });
    },
    [showQuickToast]
  );

  // Unified shortcut dispatcher shared between host window & Electron <webview> relay
  const shortcutHandlerRef = useRef<((action: string, index?: number) => void) | null>(null);
  shortcutHandlerRef.current = (action: string, index?: number) => {
    if (showLanding) return;
    const ordered = [...workspaceTabs].sort((a, b) => Number(b.isPinned) - Number(a.isPinned));
    switch (action) {
      case 'new-tab':
        createNewTab(false);
        break;
      case 'reopen-tab':
        reopenClosedTab();
        break;
      case 'close-tab':
        closeTab(activeTab.id);
        break;
      case 'focus-omnibox':
        omniboxRef.current?.focus();
        omniboxRef.current?.select();
        break;
      case 'reload':
        reloadTab(activeTab.id);
        break;
      case 'back':
        goBack();
        break;
      case 'forward':
        goForward();
        break;
      case 'next-tab': {
        if (ordered.length > 1) {
          const idx = ordered.findIndex((t) => t.id === activeTab.id);
          const next = ordered[(idx + 1 + ordered.length) % ordered.length];
          if (next) selectTab(next.id);
        }
        break;
      }
      case 'prev-tab': {
        if (ordered.length > 1) {
          const idx = ordered.findIndex((t) => t.id === activeTab.id);
          const prev = ordered[(idx - 1 + ordered.length) % ordered.length];
          if (prev) selectTab(prev.id);
        }
        break;
      }
      case 'goto-tab': {
        if (ordered.length > 0 && typeof index === 'number') {
          const target = index === 9 ? ordered[ordered.length - 1] : ordered[index - 1];
          if (target) selectTab(target.id);
        }
        break;
      }
      case 'bookmark':
        toggleCurrentBookmark();
        break;
      case 'history':
        setSidePanel((cur) => (cur === 'history' ? null : 'history'));
        break;
      case 'downloads':
        setDownloadsOpen((v) => !v);
        break;
      case 'find':
        setFindOpen(true);
        break;
      case 'zoom-in':
        adjustZoom(10);
        break;
      case 'zoom-out':
        adjustZoom(-10);
        break;
      case 'zoom-reset':
        adjustZoom('reset');
        break;
      case 'command-palette':
        setPaletteOpen((v) => !v);
        break;
      case 'settings':
        openSettingsTab();
        break;
      case 'print':
        handlePrintActivePage();
        break;
      case 'devtools':
        handleOpenDevTools();
        break;
      case 'screenshot':
        void handleCaptureScreenshot();
        break;
      case 'lock-pin':
        handleTriggerLock();
        break;
      default:
        break;
    }
  };

  // Global keyboard shortcuts (Full standard Chrome/Edge/iMix browser shortcuts)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showLanding) return;
      const key = e.key.toLowerCase();
      const mod = e.ctrlKey || e.metaKey;
      const isDesktopApp = isElectronDesktop();
      const targetEl = e.target as HTMLElement | null;
      const isTypingInInput = Boolean(
        targetEl &&
          (targetEl.tagName === 'INPUT' ||
            targetEl.tagName === 'TEXTAREA' ||
            targetEl.isContentEditable)
      );

      if (mod && key === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      } else if (mod && key === ',') {
        e.preventDefault();
        openSettingsTab();
      } else if (mod && e.shiftKey && key === 't') {
        e.preventDefault();
        reopenClosedTab();
      } else if (mod && e.shiftKey && key === 's') {
        e.preventDefault();
        void handleCaptureScreenshot();
      } else if (isDesktopApp && mod && !e.shiftKey && key === 't') {
        e.preventDefault();
        createNewTab(false);
      } else if (isDesktopApp && mod && !e.shiftKey && key === 'w') {
        e.preventDefault();
        closeTab(activeTab.id);
      } else if (mod && !e.shiftKey && key === 'l') {
        e.preventDefault();
        omniboxRef.current?.focus();
        omniboxRef.current?.select();
      } else if (mod && !e.shiftKey && !e.altKey && /^[1-9]$/.test(key)) {
        e.preventDefault();
        shortcutHandlerRef.current?.('goto-tab', Number(key));
      } else if (e.ctrlKey && e.key === 'Tab') {
        e.preventDefault();
        shortcutHandlerRef.current?.(e.shiftKey ? 'prev-tab' : 'next-tab');
      } else if (e.key === 'F5' || (mod && !e.shiftKey && key === 'r')) {
        if (isDesktopApp || !isTypingInInput) {
          e.preventDefault();
          reloadTab(activeTab.id);
        }
      } else if (e.altKey && e.key === 'ArrowLeft') {
        e.preventDefault();
        goBack();
      } else if (e.altKey && e.key === 'ArrowRight') {
        e.preventDefault();
        goForward();
      } else if (mod && !e.shiftKey && key === 'd') {
        e.preventDefault();
        toggleCurrentBookmark();
      } else if (mod && e.shiftKey && key === 'b') {
        e.preventDefault();
        setBookmarkBarMode((prev) => {
          const next = prev === 'always' ? 'newtab' : 'always';
          try {
            localStorage.setItem('imix_bookmark_bar_mode_v1', next);
          } catch {
            // ignore
          }
          if (!settings.showBookmarkBar) {
            void cloud.updateSettings({ showBookmarkBar: true });
          }
          showQuickToast(
            next === 'always'
              ? 'Thanh Dấu trang: Luôn hiện (Ctrl+Shift+B để thu gọn)'
              : 'Thanh Dấu trang: Tự ẩn khi xem web, chỉ hiện ở Tab mới'
          );
          return next;
        });
      } else if (mod && !e.shiftKey && key === 'h') {
        e.preventDefault();
        setSidePanel((cur) => (cur === 'history' ? null : 'history'));
      } else if (mod && !e.shiftKey && key === 'j') {
        e.preventDefault();
        setDownloadsOpen((v) => !v);
      } else if (mod && (e.key === '=' || e.key === '+')) {
        e.preventDefault();
        adjustZoom(10);
      } else if (mod && e.key === '-') {
        e.preventDefault();
        adjustZoom(-10);
      } else if (mod && e.key === '0') {
        e.preventDefault();
        adjustZoom('reset');
      } else if (mod && key === 'f') {
        if (isDesktopApp || (activeTab.pageContent && !activeTab.pageContent.youtube)) {
          e.preventDefault();
          setFindOpen(true);
        }
      } else if (e.altKey && key === 'v') {
        e.preventDefault();
        setSnippetsOpen((v) => !v);
      } else if (e.altKey && key === 'b') {
        e.preventDefault();
        setBossKeyOpen((v) => !v);
      } else if (e.altKey && key === 'm') {
        e.preventDefault();
        setDemoMode((v) => !v);
      } else if (mod && e.shiftKey && key === 'l') {
        e.preventDefault();
        handleTriggerLock();
      } else if (e.altKey && key === 'l') {
        e.preventDefault();
        handleTriggerLock();
      } else if (e.shiftKey && e.key === 'Escape') {
        e.preventDefault();
        setSidePanel('performance');
      } else if (mod && !e.shiftKey && key === 'p') {
        e.preventDefault();
        handlePrintActivePage();
      } else if (mod && e.shiftKey && key === 'a') {
        e.preventDefault();
        setTabSearchOpen((v) => !v);
      } else if (isDesktopApp && mod && e.shiftKey && key === 'i') {
        e.preventDefault();
        handleOpenDevTools();
      } else if (e.altKey && key === 't' && !e.shiftKey) {
        e.preventDefault();
        createNewTab(false);
      } else if (e.altKey && e.shiftKey && key === 't') {
        e.preventDefault();
        reopenClosedTab();
      } else if (e.altKey && e.shiftKey && key === 'n') {
        e.preventDefault();
        createNewTab(true);
      } else if (e.key === 'Escape') {
        if (smartSelection) setSmartSelection(null);
        else if (editingBookmark) setEditingBookmark(null);
        else if (openBookmarkFolder) setOpenBookmarkFolder(null);
        else if (tabSearchOpen) setTabSearchOpen(false);
        else if (pageExtractorOpen) setPageExtractorOpen(false);
        else if (pinSetupOpen) setPinSetupOpen(false);
        else if (flashcardsOpen) setFlashcardsOpen(false);
        else if (tempMailOpen) setTempMailOpen(false);
        else if (tabPackOpen) {
          setTabPackOpen(false);
          setIncomingTabPack(null);
        } else if (quickQr) setQuickQr(null);
        else if (pomodoroOpen) setPomodoroOpen(false);
        else if (backupModalOpen) setBackupModalOpen(false);
        else if (pageToolsOpen) setPageToolsOpen(false);
        else if (dropShelfOpen) setDropShelfOpen(false);
        else if (littlePreviewUrl) setLittlePreviewUrl(null);
        else if (mediaPopoverOpen) setMediaPopoverOpen(false);
        else if (snippetsOpen) setSnippetsOpen(false);
        else if (windowLabelOpen) setWindowLabelOpen(false);
        else if (profileHubOpen) setProfileHubOpen(false);
        else if (menuOpen) setMenuOpen(false);
        else if (quickTranslateText) setQuickTranslateText(null);
        else if (screenshotDataUrl) setScreenshotDataUrl(null);
        else if (downloadsOpen) setDownloadsOpen(false);
        else if (findOpen) setFindOpen(false);
        else if (paletteOpen) setPaletteOpen(false);
        else if (focusMode) setFocusMode(false);
        else if (tabContextMenu) setTabContextMenu(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    createNewTab,
    closeTab,
    openSettingsTab,
    reopenClosedTab,
    handleTriggerLock,
    handleCaptureScreenshot,
    handlePrintActivePage,
    handleOpenDevTools,
    toggleCurrentBookmark,
    adjustZoom,
    showLanding,
    smartSelection,
    pageExtractorOpen,
    pinSetupOpen,
    flashcardsOpen,
    tempMailOpen,
    tabPackOpen,
    quickQr,
    pomodoroOpen,
    backupModalOpen,
    pageToolsOpen,
    dropShelfOpen,
    littlePreviewUrl,
    mediaPopoverOpen,
    snippetsOpen,
    windowLabelOpen,
    profileHubOpen,
    menuOpen,
    paletteOpen,
    focusMode,
    findOpen,
    downloadsOpen,
    screenshotDataUrl,
    quickTranslateText,
    tabContextMenu,
    activeTab.id,
    activeTab.pageContent,
    settings.showBookmarkBar,
    cloud,
    showQuickToast,
  ]);

  // Smart Omnibox Instant Answer (Calculator, Currency, Unit Converter)
  const omniboxInstantAnswer = useMemo(
    () => (omniboxFocused ? evaluateOmniboxInstant(addressInput) : null),
    [omniboxFocused, addressInput]
  );

  // Debounced Live Search Autocomplete via /api/suggest
  useEffect(() => {
    if (!omniboxFocused) {
      setLiveSearchSuggestions([]);
      return;
    }
    const q = addressInput.trim();
    if (q.length < 2 || /^https?:\/\//i.test(q) || /^imix:\/\//i.test(q)) {
      setLiveSearchSuggestions([]);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void fetchOmniboxSuggestions(q, controller.signal).then((items) => {
        if (!controller.signal.aborted) {
          setLiveSearchSuggestions(items.slice(0, 5));
        }
      });
    }, 180);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [omniboxFocused, addressInput]);

  // Omnibox Live Autocomplete Suggestions (Bookmarks & History)
  const omniboxSuggestions = useMemo(() => {
    if (!omniboxFocused) return [];
    const q = addressInput.trim().toLowerCase();
    if (!q) return [];
    const matches: Array<{ kind: 'bookmark' | 'history'; title: string; url: string }> = [];
    const seen = new Set<string>();

    for (const bm of cloud.bookmarks) {
      if (bm.title.toLowerCase().includes(q) || bm.url.toLowerCase().includes(q)) {
        if (!seen.has(bm.url)) {
          seen.add(bm.url);
          matches.push({ kind: 'bookmark', title: bm.title, url: bm.url });
        }
      }
      if (matches.length >= 4) break;
    }
    for (const h of cloud.history) {
      if (h.title.toLowerCase().includes(q) || h.url.toLowerCase().includes(q)) {
        if (!seen.has(h.url)) {
          seen.add(h.url);
          matches.push({ kind: 'history', title: h.title, url: h.url });
        }
      }
      if (matches.length >= 6) break;
    }
    return matches;
  }, [omniboxFocused, addressInput, cloud.bookmarks, cloud.history]);

  const currentBookmark = useMemo(
    () => cloud.bookmarks.find((b) => b.url === activeTab.url),
    [cloud.bookmarks, activeTab.url]
  );

  const matchingVaultCount = useMemo(() => {
    if (!activeTab.url.startsWith('http') || activeTab.isIncognito) return 0;
    const domain = extractDomain(activeTab.url);
    return cloud.passwords.filter(
      (p) => domain === p.domain || domain.endsWith(`.${p.domain}`) || p.domain.endsWith(`.${domain}`)
    ).length;
  }, [cloud.passwords, activeTab.url, activeTab.isIncognito]);

  const incognitoCount = useMemo(() => tabs.filter((t) => t.isIncognito).length, [tabs]);
  const sleepingTabCount = useMemo(() => tabs.filter((t) => t.isSleeping).length, [tabs]);

  const addHighlight = useCallback((url: string, text: string, color: HighlightColor) => {
    const clean = text.trim();
    if (!clean) return;
    setHighlights((prev) => {
      if (prev.some((h) => h.url === url && h.text.toLowerCase() === clean.toLowerCase())) {
        return prev;
      }
      return [
        {
          id: createSafeId('hl'),
          url,
          text: clean,
          color,
          createdAtMs: Date.now(),
        },
        ...prev,
      ];
    });
  }, []);

  const deleteHighlight = useCallback((id: string) => {
    setHighlights((prev) => prev.filter((h) => h.id !== id));
  }, []);

  const saveSelectionToNote = useCallback(
    (title: string, content: string, sourceUrl: string) => {
      setNotes((prev) => [
        {
          id: createSafeId('note'),
          title,
          content,
          sourceUrl,
          sourceTitle: extractDomain(sourceUrl),
          updatedAtMs: Date.now(),
        },
        ...prev,
      ]);
      setSidePanel('notes');
    },
    []
  );

  const saveSessionSnapshot = useCallback(
    (name: string, closeTabsAfter: boolean) => {
      const webTabs = tabs.filter(
        (t) => t.workspaceId === workspaceId && !t.isIncognito && t.url.startsWith('http')
      );
      if (webTabs.length === 0) return;

      const snapshot: SessionSnapshot = {
        id: createSafeId('sess'),
        name,
        workspaceId,
        tabs: webTabs.map((t) => ({
          title: t.title,
          url: t.url,
          renderMode: t.renderMode,
        })),
        createdAtMs: Date.now(),
      };
      setSessions((prev) => [snapshot, ...prev]);

      if (closeTabsAfter) {
        const freshTab = createInitialTab(workspaceId, false);
        setTabs((prev) => [
          ...prev.filter((t) => t.workspaceId !== workspaceId || t.isIncognito),
          freshTab,
        ]);
        setActiveTabId(freshTab.id);
        setSplitTabId(null);
      }
    },
    [tabs, workspaceId]
  );

  const restoreSessionSnapshot = useCallback(
    (snapshot: SessionSnapshot) => {
      if (snapshot.tabs.length === 0) return;
      const newTabs: BrowserTab[] = snapshot.tabs.map((item) => ({
        ...createInitialTab(workspaceId, false),
        title: item.title,
        url: item.url,
        renderMode: item.renderMode,
      }));
      setTabs((prev) => [...prev, ...newTabs]);
      setActiveTabId(newTabs[0].id);
      newTabs.forEach((nt, i) => {
        void navigateTab(nt.id, snapshot.tabs[i].url, {
          pushHistory: false,
          preferredRenderMode: snapshot.tabs[i].renderMode,
        });
      });
    },
    [workspaceId, navigateTab]
  );

  const deleteSessionSnapshot = useCallback((id: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const readExternalClipboardText = useCallback(async (): Promise<string> => {
    const desktop = getDesktopBridge();
    if (desktop?.readClipboardText) {
      try {
        const res = await desktop.readClipboardText();
        if (res?.ok && typeof res.text === 'string' && res.text.length > 0) {
          return res.text;
        }
      } catch {
        // fallback below
      }
    }
    try {
      if (navigator.clipboard?.readText) {
        return await navigator.clipboard.readText();
      }
    } catch {
      // ignore permission denial
    }
    return '';
  }, []);

  const insertTextIntoOmnibox = useCallback((rawText: string, andGo = false) => {
    const cleaned = rawText.replace(/[\r\n]+/g, ' ').replace(/[\u200B-\u200D\uFEFF]/g, '').trim();
    if (!cleaned) return;
    if (andGo) {
      setAddressInput(cleaned);
      setOmniboxFocused(false);
      void navigateTab(activeTab.id, cleaned);
      omniboxRef.current?.blur();
      return;
    }
    const el = omniboxRef.current;
    if (el && document.activeElement === el) {
      const start = el.selectionStart ?? el.value.length;
      const end = el.selectionEnd ?? el.value.length;
      const nextVal = el.value.slice(0, start) + cleaned + el.value.slice(end);
      setAddressInput(nextVal);
      const caret = start + cleaned.length;
      window.requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(caret, caret);
      });
    } else {
      setAddressInput(cleaned);
      window.requestAnimationFrame(() => {
        omniboxRef.current?.focus();
      });
    }
  }, [activeTab.id, navigateTab]);

  const handleOmniboxPaste = useCallback(
    (e: React.ClipboardEvent<HTMLInputElement>) => {
      pasteEventFiredRef.current = true;
      const raw =
        e.clipboardData?.getData('text/plain') || e.clipboardData?.getData('text') || '';
      if (raw) {
        e.preventDefault();
        const cleaned = raw.replace(/[\r\n]+/g, ' ').replace(/[\u200B-\u200D\uFEFF]/g, '');
        const el = e.currentTarget;
        const start = el.selectionStart ?? el.value.length;
        const end = el.selectionEnd ?? el.value.length;
        const isReplacingAll = start === 0 && end === el.value.length;
        const textToInsert = isReplacingAll ? cleaned.trim() : cleaned;
        const nextVal = el.value.slice(0, start) + textToInsert + el.value.slice(end);
        setAddressInput(nextVal);
        const caret = start + textToInsert.length;
        window.requestAnimationFrame(() => {
          el.setSelectionRange(caret, caret);
        });
        return;
      }
      // Fallback for Electron Desktop if event clipboardData was empty
      e.preventDefault();
      void readExternalClipboardText().then((txt) => {
        if (txt) insertTextIntoOmnibox(txt, false);
      });
    },
    [readExternalClipboardText, insertTextIntoOmnibox]
  );

  // Pomodoro Focus Timer 1s Countdown Ticker
  useEffect(() => {
    if (!pomodoroRunning) return;
    const id = window.setInterval(() => {
      setPomodoroSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;
        setPomodoroRunning(false);
        playPomodoroChime();
        if (pomodoroPhase === 'focus') {
          setPomodoroCompletedToday((c) => {
            const next = c + 1;
            try {
              localStorage.setItem(
                'imix_pomodoro_today_v1',
                JSON.stringify({ date: new Date().toISOString().slice(0, 10), count: next })
              );
            } catch {
              // ignore storage errors
            }
            return next;
          });
          setPomodoroPhase('break');
          showQuickToast('Hoàn thành 1 phiên tập trung! Hãy nghỉ ngơi vài phút nhé.');
          return POMODORO_PRESETS[pomodoroPreset].breakMin * 60;
        }
        setPomodoroPhase('focus');
        showQuickToast('Hết giờ nghỉ ngắn — sẵn sàng cho phiên tập trung tiếp theo!');
        return POMODORO_PRESETS[pomodoroPreset].focusMin * 60;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [pomodoroRunning, pomodoroPhase, pomodoroPreset, showQuickToast]);

  const handleExportBrowserBackup = useCallback(() => {
    const payload = buildBrowserBackupPayload({
      bookmarks: cloud.bookmarks,
      flashcards,
      notes,
      autofillProfiles,
      settings,
    });
    triggerBackupDownload(payload);
    showQuickToast(
      `Đã xuất sao lưu (${payload.bookmarks.length} dấu trang, ${payload.flashcards.length} flashcards, ${payload.notes.length} ghi chú)`
    );
  }, [cloud.bookmarks, flashcards, notes, autofillProfiles, settings, showQuickToast]);

  const handleImportBrowserBackup = useCallback(
    async (data: ImixBrowserBackup, mode: 'merge' | 'replace') => {
      if (mode === 'replace') {
        for (const existing of cloud.bookmarks) {
          await cloud.removeBookmark(existing.id);
        }
        for (const bm of data.bookmarks) {
          await cloud.addBookmark({
            title: bm.title,
            url: bm.url,
            folder: bm.folder,
            isPinned: false,
          });
        }
        setFlashcards(data.flashcards);
        saveFlashcards(data.flashcards);
        setNotes(data.notes);
        setAutofillProfiles(data.autofillProfiles);
        saveAutofillProfiles(data.autofillProfiles);
      } else {
        const existingUrls = new Set(cloud.bookmarks.map((b) => b.url));
        for (const bm of data.bookmarks) {
          if (!existingUrls.has(bm.url)) {
            await cloud.addBookmark({
              title: bm.title,
              url: bm.url,
              folder: bm.folder,
              isPinned: false,
            });
          }
        }
        setFlashcards((prev) => {
          const seen = new Set(prev.map((c) => c.frontEn.toLowerCase()));
          const merged = [
            ...prev,
            ...data.flashcards.filter((c) => !seen.has(c.frontEn.toLowerCase())),
          ].slice(0, 1000);
          saveFlashcards(merged);
          return merged;
        });
        setNotes((prev) => {
          const seen = new Set(prev.map((n) => n.id));
          return [...prev, ...data.notes.filter((n) => !seen.has(n.id))].slice(0, 500);
        });
        setAutofillProfiles((prev) => {
          const seen = new Set(prev.map((p) => p.label.toLowerCase()));
          const merged = [
            ...prev,
            ...data.autofillProfiles.filter((p) => !seen.has(p.label.toLowerCase())),
          ].slice(0, 100);
          saveAutofillProfiles(merged);
          return merged;
        });
      }

      applyLocalBackupExtras(data.zapperRules, data.quickTasks, mode);
      showQuickToast(
        mode === 'replace'
          ? 'Đã ghi đè và khôi phục toàn bộ cấu hình iMix Browser!'
          : 'Đã gộp dữ liệu sao lưu vào trình duyệt thành công!'
      );
    },
    [cloud, showQuickToast]
  );

  const matchedSlashCommands = useMemo(
    () => (omniboxFocused ? matchSlashCommands(addressInput) : []),
    [omniboxFocused, addressInput]
  );

  const executeSlashCommand = useCallback(
    (cmdId: SlashCommandId) => {
      setOmniboxFocused(false);
      setSlashActiveIdx(0);
      setAddressInput(
        activeTab.url.startsWith('imix://') ||
          activeTab.url.startsWith('kairo://') ||
          activeTab.url.startsWith('veloce://')
          ? ''
          : activeTab.url
      );
      omniboxRef.current?.blur();

      switch (cmdId) {
        case 'ai':
          void handleOpenAiDigest('digest');
          break;
        case 'vocab':
          void handleOpenAiDigest('vocab');
          break;
        case 'offline':
          if (/^https?:\/\//i.test(activeTab.url)) {
            void handleSaveCurrentPageOffline();
          } else {
            setOfflineVaultOpen(true);
          }
          break;
        case 'zapper':
          handleToggleElementZapper();
          break;
        case 'note':
          setSidePanel('notes');
          break;
        case 'listen':
          void handleAddCurrentPageToListenQueue();
          break;
        case 'send':
          setSendTabOpen(true);
          break;
        case 'pomodoro':
          setPomodoroOpen(true);
          break;
        case 'backup':
          setBackupModalOpen(true);
          break;
        case 'lang':
          toggleLang();
          showQuickToast(
            lang === 'vi'
              ? 'Switched interface to English (EN)'
              : 'Đã chuyển giao diện sang Tiếng Việt (VI)'
          );
          break;
        case 'split':
          handleToggleSplitView();
          break;
        case 'vertical':
          void cloud.updateSettings({
            tabLayout: settings.tabLayout === 'vertical' ? 'horizontal' : 'vertical',
          });
          showQuickToast(
            settings.tabLayout === 'vertical'
              ? t('Đã chuyển sang Tab ngang', 'Switched to Horizontal Tabs')
              : t('Đã chuyển sang Tab dọc', 'Switched to Vertical Tabs')
          );
          break;
        case 'compact': {
          const next = settings.density === 'compact' ? 'comfortable' : 'compact';
          void cloud.updateSettings({ density: next });
          showQuickToast(
            next === 'compact'
              ? t('Đã bật Giao diện siêu gọn', 'Compact UI enabled')
              : t('Đã chuyển về Giao diện tiêu chuẩn', 'Standard UI restored')
          );
          break;
        }
        case 'focus':
          setFocusMode((v) => !v);
          break;
        case 'incognito':
          createNewTab(true);
          break;
        case 'pdf':
          handlePrintActivePage();
          break;
      }
    },
    [
      activeTab.url,
      cloud,
      createNewTab,
      handleAddCurrentPageToListenQueue,
      handleOpenAiDigest,
      handlePrintActivePage,
      handleSaveCurrentPageOffline,
      handleToggleElementZapper,
      handleToggleSplitView,
      lang,
      settings.density,
      settings.tabLayout,
      showQuickToast,
      t,
      toggleLang,
    ]
  );

  const handleOmniboxKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (matchedSlashCommands.length > 0) {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          setSlashActiveIdx((idx) => (idx + 1) % matchedSlashCommands.length);
          return;
        }
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          setSlashActiveIdx((idx) => (idx - 1 + matchedSlashCommands.length) % matchedSlashCommands.length);
          return;
        }
        if (e.key === 'Enter') {
          e.preventDefault();
          const chosen = matchedSlashCommands[slashActiveIdx] || matchedSlashCommands[0];
          if (chosen) executeSlashCommand(chosen.id);
          return;
        }
      }

      const key = e.key.toLowerCase();
      const mod = e.ctrlKey || e.metaKey;
      if (!mod || key !== 'v') return;

      if (e.shiftKey) {
        e.preventDefault();
        void readExternalClipboardText().then((txt) => {
          if (txt) insertTextIntoOmnibox(txt, true);
        });
        return;
      }

      // On Desktop Electron, verify native onPaste fires; if OS/webview focus swallowed it, fallback to direct native clipboard read
      if (isElectronDesktop()) {
        pasteEventFiredRef.current = false;
        window.setTimeout(() => {
          if (!pasteEventFiredRef.current) {
            void readExternalClipboardText().then((txt) => {
              if (txt) insertTextIntoOmnibox(txt, false);
            });
          }
        }, 35);
      }
    },
    [
      matchedSlashCommands,
      slashActiveIdx,
      executeSlashCommand,
      readExternalClipboardText,
      insertTextIntoOmnibox,
    ]
  );

  const handleAddressSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = addressInput.replace(/[\u200B-\u200D\uFEFF]/g, '').trim();
    if (!clean) return;
    if (clean.startsWith('/')) {
      const matches = matchSlashCommands(clean);
      const chosen = matches[slashActiveIdx] || matches[0];
      if (chosen) {
        executeSlashCommand(chosen.id);
        return;
      }
    }
    setOmniboxFocused(false);
    void navigateTab(activeTab.id, clean);
    omniboxRef.current?.blur();
  };

  const isIncognitoActive = activeTab.isIncognito;
  const chromeTopClass = isIncognitoActive
    ? 'bg-[#151221] text-slate-100 border-violet-500/20'
    : 'bg-slate-100/95 dark:bg-slate-950 text-slate-900 dark:text-slate-100 border-slate-200/90 dark:border-slate-800';
  const toolbarClass = isIncognitoActive
    ? 'bg-[#1D182E] text-slate-100 border-violet-500/20'
    : 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border-slate-200 dark:border-slate-800';

  const sortedWorkspaceTabs = useMemo(() => {
    return [...workspaceTabs].sort((a, b) => Number(b.isPinned) - Number(a.isPinned));
  }, [workspaceTabs]);

  const activePage = activeTab.pageContent;
  const isNewTabActive =
    activeTab.url === 'imix://newtab' ||
    activeTab.url === 'kairo://newtab' ||
    activeTab.url === 'veloce://newtab';

  const recentResumeItem = useMemo(() => {
    const recentWebTab = [...tabs]
      .filter(
        (t) =>
          !t.isIncognito &&
          t.id !== activeTab.id &&
          /^https?:\/\//i.test(t.url)
      )
      .sort((a, b) => b.lastActiveAt - a.lastActiveAt)[0];
    if (recentWebTab) {
      return { title: recentWebTab.title || extractDomain(recentWebTab.url), url: recentWebTab.url };
    }
    const recentHist = cloud.history.find((h) => /^https?:\/\//i.test(h.url));
    if (recentHist) {
      return { title: recentHist.title || extractDomain(recentHist.url), url: recentHist.url };
    }
    return null;
  }, [tabs, activeTab.id, cloud.history]);

  const desktopBridge = getDesktopBridge();
  const isDesktopApp = Boolean(desktopBridge);
  const isMacDesktop = desktopBridge?.platform === 'darwin';
  const activeDownloadCount = downloads.filter((d) => d.state === 'progressing').length;

  useEffect(() => {
    const strip = tabStripRef.current;
    if (!strip) return;
    const activeEl = strip.querySelector<HTMLElement>('[data-active-tab="true"]');
    if (activeEl) {
      activeEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    }
  }, [activeTab.id, workspaceTabs.length]);

  return (
    <div className="h-[100dvh] w-screen overflow-hidden flex flex-col bg-slate-50 dark:bg-[#0B1120] select-none">
      {/* 1. SLEEK FRAMELESS HORIZONTAL TAB BAR (Desktop >= md; Mobile uses Chrome-style Tab Switcher) */}
      {!focusMode && settings.tabLayout === 'horizontal' && (
        <header
          className={`hidden md:flex ${
            settings.density === 'compact' ? 'h-8.5' : 'h-10'
          } ${isMacDesktop ? 'pl-20 pr-2.5' : isDesktopApp ? 'pl-2.5 pr-0' : 'px-2.5'} items-center gap-1.5 border-b ${
            isDesktopApp ? 'app-drag' : ''
          } ${chromeTopClass}`}
        >
          {/* Compact Brand Mark & Single Unified Workspace + Window Hub Button */}
          <div className="flex items-center gap-1.5 shrink-0 pr-2 border-r border-slate-300/60 dark:border-slate-800 app-no-drag">
            <button
              type="button"
              onClick={handleOpenLanding}
              title={`${BRAND_NAME} Browser — Trang giới thiệu & Tải bộ cài`}
              className="p-1 rounded-lg hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors shrink-0"
            >
              <ImixLogo className="w-5 h-5" />
            </button>

            {(() => {
              const activeWs = WORKSPACES.find((w) => w.id === workspaceId) || WORKSPACES[0];
              const displayLabel = windowLabel || activeWs.label;
              return (
                <button
                  type="button"
                  onClick={() => setWindowLabelOpen((v) => !v)}
                  title={`Không gian: ${activeWs.label}${windowLabel ? ` · Nhãn: ${windowLabel}` : ''} (Bấm để đổi không gian hoặc gắn chú thích cửa sổ)`}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap max-w-[140px] ${
                    windowLabel
                      ? `${getProfileColorClass(windowLabelColor)} text-white shadow-2xs`
                      : windowLabelOpen
                      ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                      : 'bg-slate-200/75 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="truncate">{displayLabel}</span>
                  <ChevronDown className="w-3 h-3 shrink-0 opacity-70" />
                </button>
              );
            })()}
          </div>

          {/* Horizontal Tab Strip with Smooth Shrinking, Horizontal Wheel Scroll & Pinned New Tab Button */}
          <div className="flex-1 flex items-center min-w-0 h-full overflow-hidden">
            <div
              ref={tabStripRef}
              onWheel={(e) => {
                if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                  e.currentTarget.scrollLeft += e.deltaY;
                }
              }}
              className="flex-1 flex items-end gap-1 overflow-x-auto no-scrollbar min-w-0 h-full pt-1 pr-1"
            >
            {(() => {
              const renderedGroupHeaders = new Set<string>();
              const orderedTabs = [...sortedWorkspaceTabs].sort((a, b) => {
                if (a.isPinned !== b.isPinned) return Number(b.isPinned) - Number(a.isPinned);
                return (a.groupId || '').localeCompare(b.groupId || '');
              });

              return orderedTabs.map((tab) => {
                const isActive = tab.id === activeTab.id;
                const isSplit = tab.id === splitTabId;
                const group = tab.groupId ? tabGroups.find((g) => g.id === tab.groupId) : undefined;
                const groupStyle = group ? TAB_GROUP_STYLES[group.color] : null;
                const showGroupChip = Boolean(group && !renderedGroupHeaders.has(group.id));
                if (group) renderedGroupHeaders.add(group.id);

                const groupTabCount = group
                  ? orderedTabs.filter((t) => t.groupId === group.id).length
                  : 0;
                const hideTabDueToCollapse = Boolean(group?.collapsed && !isActive);

                return (
                  <React.Fragment key={tab.id}>
                    {showGroupChip && group && groupStyle && (
                      <button
                        type="button"
                        onClick={() => toggleTabGroupCollapsed(group.id)}
                        title={
                          group.collapsed
                            ? `Mở rộng nhóm ${group.label} (${groupTabCount} tab)`
                            : `Thu gọn nhóm ${group.label}`
                        }
                        className={`mb-0.5 px-2 py-1 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors ${groupStyle.badge}`}
                      >
                        <span className={`w-2 h-2 rounded-full ${groupStyle.dot}`} />
                        <span>{group.label}</span>
                        {group.collapsed && (
                          <span className="font-mono text-[10px] opacity-80">{groupTabCount}</span>
                        )}
                      </button>
                    )}

                    {!hideTabDueToCollapse && (
                      <div
                        draggable
                        onDragStart={(e) => {
                          setDraggedTabId(tab.id);
                          setHoveredTabPreview(null);
                          e.dataTransfer.effectAllowed = 'move';
                          e.dataTransfer.setData('text/plain', tab.id);
                        }}
                        onDragOver={(e) => {
                          e.preventDefault();
                          if (draggedTabId && draggedTabId !== tab.id) {
                            setDragOverTabId(tab.id);
                          }
                        }}
                        onDragLeave={() => {
                          if (dragOverTabId === tab.id) setDragOverTabId(null);
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          const sourceId = draggedTabId || e.dataTransfer.getData('text/plain');
                          if (sourceId && sourceId !== tab.id) {
                            reorderTabs(sourceId, tab.id);
                          }
                          setDraggedTabId(null);
                          setDragOverTabId(null);
                        }}
                        onDragEnd={() => {
                          setDraggedTabId(null);
                          setDragOverTabId(null);
                        }}
                        onClick={() => {
                          setHoveredTabPreview(null);
                          selectTab(tab.id);
                        }}
                        onAuxClick={(e) => {
                          if (e.button === 1 && !tab.isPinned) {
                            e.preventDefault();
                            setHoveredTabPreview(null);
                            closeTab(tab.id);
                          }
                        }}
                        onMouseEnter={(e) => {
                          if (draggedTabId) return;
                          const rect = e.currentTarget.getBoundingClientRect();
                          if (hoverPreviewTimerRef.current) {
                            window.clearTimeout(hoverPreviewTimerRef.current);
                          }
                          hoverPreviewTimerRef.current = window.setTimeout(() => {
                            setHoveredTabPreview({
                              tabId: tab.id,
                              x: Math.max(12, Math.min(rect.left, window.innerWidth - 280)),
                              y: rect.bottom + 6,
                            });
                          }, 220);
                        }}
                        onMouseLeave={() => {
                          if (hoverPreviewTimerRef.current) {
                            window.clearTimeout(hoverPreviewTimerRef.current);
                            hoverPreviewTimerRef.current = null;
                          }
                          setHoveredTabPreview((cur) => (cur?.tabId === tab.id ? null : cur));
                        }}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          setHoveredTabPreview(null);
                          setTabContextMenu({
                            tabId: tab.id,
                            x: Math.min(e.clientX, window.innerWidth - 220),
                            y: Math.min(e.clientY, window.innerHeight - 280),
                          });
                        }}
                        data-active-tab={isActive ? 'true' : undefined}
                        className={`group app-no-drag ${
                          settings.density === 'compact' ? 'h-7.5' : 'h-8.5'
                        } px-2.5 rounded-t-xl flex items-center gap-1.5 text-xs cursor-pointer transition-colors ${
                          tab.isPinned
                            ? 'w-10 shrink-0 justify-center px-1.5'
                            : 'flex-1 basis-[155px] min-w-[96px] max-w-[205px] shrink'
                        } ${groupStyle ? groupStyle.border : ''} ${
                          dragOverTabId === tab.id ? 'ring-2 ring-sky-500/70' : ''
                        } ${draggedTabId === tab.id ? 'opacity-50' : ''} ${
                          isActive
                            ? tab.isIncognito
                              ? 'bg-[#1D182E] text-white border-t border-x border-violet-400/30 z-10'
                              : 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white border-t border-x border-slate-200/90 dark:border-slate-800 z-10'
                            : isSplit
                            ? 'bg-blue-600/10 text-blue-700 dark:text-blue-300'
                            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800/70'
                        }`}
                      >
                        {tab.isIncognito ? (
                          <EyeOff className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                        ) : tab.isSleeping ? (
                          <Moon className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        ) : (
                          <SiteFavicon
                            url={tab.url}
                            explicitSrc={tab.faviconUrl}
                            title={tab.title}
                            size="sm"
                          />
                        )}
                        {tab.sessionContainerId && tab.sessionContainerId !== 'default' && (
                          <span
                            title={`Phiên riêng: ${getSessionContainer(tab.sessionContainerId).label}`}
                            className={`px-1 py-0.2 rounded text-[9px] font-semibold border whitespace-nowrap shrink-0 ${
                              getSessionContainer(tab.sessionContainerId).badgeClass
                            }`}
                          >
                            {getSessionContainer(tab.sessionContainerId).shortLabel}
                          </span>
                        )}

                        <span className="truncate flex-1 font-medium">
                          {demoMode && !isActive ? 'Tab riêng tư' : tab.title}
                        </span>

                        {(tab.isAudible || tab.isMuted) && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleTabMute(tab.id);
                            }}
                            title={tab.isMuted ? 'Bật lại âm thanh tab' : 'Tắt tiếng tab này'}
                            className={`p-0.5 rounded hover:bg-slate-200/70 dark:hover:bg-slate-700 shrink-0 ${
                              tab.isMuted ? 'text-rose-500' : 'text-sky-500'
                            }`}
                          >
                            {tab.isMuted ? (
                              <VolumeX className="w-3.5 h-3.5" />
                            ) : (
                              <Volume2 className="w-3.5 h-3.5" />
                            )}
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleTabPin(tab.id);
                          }}
                          title={tab.isPinned ? 'Bỏ ghim tab' : 'Ghim tab'}
                          className={`p-0.5 rounded hover:bg-slate-200/70 dark:hover:bg-slate-700 ${
                            tab.isPinned ? 'opacity-100 text-blue-500' : 'opacity-0 group-hover:opacity-70'
                          }`}
                        >
                          <Pin className="w-3 h-3" />
                        </button>

                        {!tab.isPinned && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              closeTab(tab.id);
                            }}
                            aria-label={`Đóng tab ${tab.title}`}
                            className="p-0.5 rounded opacity-60 hover:opacity-100 hover:bg-slate-200 dark:hover:bg-slate-700"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    )}
                  </React.Fragment>
                );
              });
            })()}

            </div>

            {/* Minimal Pinned Tab Controls: Only New Tab (+) & Unified Tab Manager (▾) */}
            <div className="flex items-center gap-0.5 pl-1 shrink-0 app-no-drag">
              <button
                type="button"
                onClick={() => createNewTab(false)}
                title="Mở tab mới (Ctrl+T / Alt+T)"
                className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-800 transition-colors shrink-0"
              >
                <Plus className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setTabSearchOpen((v) => !v)}
                title="Quản lý & tìm kiếm tab, Tab dọc, gom tab, mở lại tab vừa đóng (Ctrl+Shift+A)"
                className={`relative p-1.5 rounded-lg transition-colors shrink-0 inline-flex items-center gap-1 ${
                  tabSearchOpen || duplicateTabCount > 0
                    ? 'bg-sky-500/15 text-sky-600 dark:text-sky-400'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/80 dark:hover:bg-slate-800'
                }`}
              >
                <ChevronDown className="w-3.5 h-3.5" />
                {duplicateTabCount > 0 && (
                  <span className="text-[10px] font-bold tabular-nums">{duplicateTabCount}</span>
                )}
              </button>
            </div>
          </div>

          {/* Right Compact Incognito & Native Frameless Window Controls */}
          <div className="flex items-center gap-1 shrink-0 app-no-drag h-full pl-1.5 border-l border-slate-300/60 dark:border-slate-800">
            {incognitoCount > 0 && (
              <button
                type="button"
                onClick={wipeIncognitoTabs}
                title={`Đóng & xóa sạch ${incognitoCount} tab ẩn danh`}
                className="px-2 py-1 rounded-lg text-[11px] font-medium bg-violet-600/20 text-violet-600 dark:text-violet-300 hover:bg-violet-600/30 transition-colors whitespace-nowrap tabular-nums"
              >
                Xóa {incognitoCount}
              </button>
            )}
            <button
              type="button"
              onClick={() => createNewTab(true)}
              title="Mở tab Ẩn danh mới (Alt+Shift+N)"
              className={`p-1.5 rounded-lg transition-colors shrink-0 ${
                isIncognitoActive
                  ? 'bg-violet-600 text-white hover:bg-violet-500'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
              }`}
            >
              <EyeOff className="w-3.5 h-3.5" />
            </button>

            {isDesktopApp && !isMacDesktop && (
              <div className="flex items-center h-full ml-1 border-l border-slate-300/60 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => void desktopBridge?.windowControl?.('minimize')}
                  title="Thu nhỏ"
                  className="h-full w-11 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-800 transition-colors"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => void desktopBridge?.windowControl?.('maximize')}
                  title={isWindowMaximized ? 'Khôi phục cửa sổ' : 'Phóng to'}
                  className="h-full w-11 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-800 transition-colors"
                >
                  <Square className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => void desktopBridge?.windowControl?.('close')}
                  title="Đóng iMix Browser"
                  className="h-full w-11 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-rose-600 hover:text-white transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </header>
      )}

      {/* 2. ULTRA-COMPACT MODERN NAVIGATION & SMART OMNIBOX TOOLBAR (Auto-hides on Mobile New Tab like Chrome!) */}
      {!focusMode && (
        <div
          className={`relative px-2.5 ${
            settings.density === 'compact' ? 'py-0.5' : 'py-1 md:py-1.5'
          } border-b items-center gap-2 ${
            isNewTabActive ? 'hidden md:flex' : 'flex pt-safe'
          } ${toolbarClass}`}
        >
          {/* Navigation Controls (Desktop full controls; Mobile uses compact Home/Reload here + Back/Forward in Bottom Bar) */}
          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={goBack}
              disabled={!canGoBack}
              title="Quay lại"
              className="hidden md:inline-flex p-1.5 rounded-full text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={goForward}
              disabled={!canGoForward}
              title="Tiến tới"
              className="hidden md:inline-flex p-1.5 rounded-full text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 transition-colors"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => void navigateTab(activeTab.id, 'imix://newtab')}
              title="Trang chủ Tab mới"
              className="p-2 md:p-1.5 rounded-full text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors inline-flex"
            >
              <Home className="w-4 h-4 md:w-3.5 md:h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => reloadTab(activeTab.id)}
              title="Tải lại trang"
              className="hidden sm:inline-flex p-1.5 rounded-full text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${activeTab.isLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {/* Unified Floating Pill Smart Omnibox */}
          <div className="relative flex-1 min-w-0">
            <form onSubmit={handleAddressSubmit}>
              <div
                className={`${
                  settings.density === 'compact' ? 'h-7.5' : 'h-8 md:h-8.5'
                } rounded-full px-3.5 flex items-center gap-2 border transition-all ring-2 ring-transparent ${accent.ring} ${
                  isIncognitoActive
                    ? 'bg-[#13111C] border-violet-400/25 text-white'
                    : 'bg-slate-100/95 dark:bg-slate-950/90 border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-900 text-slate-900 dark:text-white'
                }`}
              >
                {isIncognitoActive ? (
                  <EyeOff className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                ) : activeTab.url.startsWith('https://') ? (
                  <Lock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                ) : (
                  <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                )}

                <input
                  ref={omniboxRef}
                  type="text"
                  value={addressInput}
                  autoComplete="off"
                  spellCheck={false}
                  onFocus={(e) => {
                    justFocusedOmniboxRef.current = true;
                    setOmniboxFocused(true);
                    e.currentTarget.select();
                  }}
                  onMouseUp={(e) => {
                    // Keep full selection intact on initial focus click while allowing cursor placement on subsequent clicks
                    if (justFocusedOmniboxRef.current && e.button === 0) {
                      justFocusedOmniboxRef.current = false;
                      e.preventDefault();
                    }
                  }}
                  onBlur={() => window.setTimeout(() => setOmniboxFocused(false), 160)}
                  onChange={(e) => {
                    setAddressInput(e.target.value);
                    setSlashActiveIdx(0);
                  }}
                  onPaste={handleOmniboxPaste}
                  onKeyDown={handleOmniboxKeyDown}
                  onContextMenu={(e) => {
                    if (!isDesktopApp) {
                      e.preventDefault();
                      setOmniboxContextMenu({ x: e.clientX, y: e.clientY });
                    }
                  }}
                  placeholder={
                    isIncognitoActive
                      ? t('Duyệt ẩn danh không lưu dấu vết...', 'Incognito browsing — no traces saved...')
                      : t(
                          'Nhập địa chỉ web, tìm kiếm hoặc gõ / để chạy lệnh nhanh...',
                          'Enter URL, search, or type / for quick commands...'
                        )
                  }
                  className="flex-1 min-w-0 bg-transparent text-xs sm:text-sm focus:outline-none placeholder:text-slate-400 select-text app-no-drag"
                />

                {/* Inline Contextual Controls (Only essential indicators shown!) */}
                <div className="flex items-center gap-1 shrink-0 app-no-drag">
                  {omniboxFocused && (
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        void readExternalClipboardText().then((txt) => {
                          if (txt) {
                            insertTextIntoOmnibox(txt, true);
                          } else {
                            showQuickToast(
                              t(
                                'Clipboard đang trống hoặc chưa cấp quyền đọc.',
                                'Clipboard is empty or permission not granted.'
                              )
                            );
                          }
                        });
                      }}
                      title={t(
                        'Dán link từ bên ngoài và truy cập ngay (Ctrl+Shift+V)',
                        'Paste URL from clipboard and go (Ctrl+Shift+V)'
                      )}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-sky-500/15 text-sky-700 dark:text-sky-300 hover:bg-sky-500/25 transition-colors whitespace-nowrap"
                    >
                      <ClipboardPaste className="w-3 h-3" />
                      <span className="hidden sm:inline">{t('Dán & đi', 'Paste & Go')}</span>
                    </button>
                  )}

                  {matchingVaultCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setSidePanel('passwords')}
                      title={`Có ${matchingVaultCount} mật khẩu đã lưu cho trang này`}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-blue-600/15 text-blue-600 dark:text-blue-400 hover:bg-blue-600/25"
                    >
                      <KeyRound className="w-3 h-3" />
                      <span className="tabular-nums">{matchingVaultCount}</span>
                    </button>
                  )}

                  {activeTab.url.startsWith('http') &&
                    (detectedMedia.length > 0 ||
                      /youtube\.com|youtu\.be|tiktok\.com/i.test(activeTab.url)) && (
                      <button
                        type="button"
                        onClick={() => setMediaPopoverOpen((v) => !v)}
                        title="Tải Video / MP3 phát hiện trên trang này"
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[11px] font-medium bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/25 transition-colors"
                      >
                        <Clapperboard className="w-3.5 h-3.5" />
                        {detectedMedia.length > 0 && (
                          <span className="tabular-nums">{detectedMedia.length}</span>
                        )}
                      </button>
                    )}

                  {activeTab.url.startsWith('http') && (
                    <button
                      type="button"
                      onClick={() => void handleShareActivePage()}
                      title="Chia sẻ nhanh trang này"
                      className="md:hidden p-1 rounded-md text-slate-500 hover:text-sky-500 transition-colors"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                    </button>
                  )}

                  {activeTab.url.startsWith('http') && (
                    <button
                      type="button"
                      onClick={toggleCurrentBookmark}
                      title={currentBookmark ? 'Bỏ dấu trang' : 'Lưu dấu trang'}
                      className="p-1 rounded-md text-slate-500 hover:text-amber-500 transition-colors"
                    >
                      <Star
                        className={`w-3.5 h-3.5 ${
                          currentBookmark ? 'fill-amber-400 text-amber-500' : ''
                        }`}
                      />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setSidePanel(sidePanel === 'shield' ? null : 'shield')}
                    title={
                      activeTab.adsBlockedCount > 0
                        ? `Lá chắn chặn quảng cáo: đã chặn ${activeTab.adsBlockedCount} phần tử`
                        : 'Lá chắn chặn quảng cáo thông minh'
                    }
                    className={`inline-flex items-center gap-1 p-1 rounded-md text-[11px] font-medium transition-colors tabular-nums ${
                      settings.adBlockLevel === 'off'
                        ? 'text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                        : activeTab.adsBlockedCount > 0
                        ? 'px-1.5 text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20'
                        : 'text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10'
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {activeTab.adsBlockedCount > 0 && <span>{activeTab.adsBlockedCount}</span>}
                  </button>
                </div>
              </div>
            </form>

            {/* Web-mode Omnibox Right-Click Menu (Electron Desktop uses native OS menu) */}
            {omniboxContextMenu && !isDesktopApp && (
              <div
                style={{ left: omniboxContextMenu.x, top: omniboxContextMenu.y }}
                onClick={(e) => e.stopPropagation()}
                className="fixed z-50 w-48 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl py-1 text-xs text-slate-800 dark:text-slate-100"
              >
                <button
                  type="button"
                  onClick={() => {
                    setOmniboxContextMenu(null);
                    void readExternalClipboardText().then((txt) => {
                      if (txt) insertTextIntoOmnibox(txt, false);
                      else
                        showQuickToast(
                          t(
                            'Trình duyệt web chưa cấp quyền đọc Clipboard. Dùng Ctrl+V.',
                            'Clipboard access blocked. Press Ctrl+V.'
                          )
                        );
                    });
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between"
                >
                  <span>{t('Dán', 'Paste')}</span>
                  <span className="text-[10px] font-mono text-slate-400">Ctrl+V</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOmniboxContextMenu(null);
                    void readExternalClipboardText().then((txt) => {
                      if (txt) insertTextIntoOmnibox(txt, true);
                      else
                        showQuickToast(
                          t(
                            'Trình duyệt web chưa cấp quyền đọc Clipboard.',
                            'Clipboard access not granted.'
                          )
                        );
                    });
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-slate-100 dark:hover:bg-slate-800 font-medium text-sky-600 dark:text-sky-400"
                >
                  {t('Dán và đi tới', 'Paste & Go')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOmniboxContextMenu(null);
                    if (addressInput) navigator.clipboard?.writeText(addressInput).catch(() => {});
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  {t('Sao chép địa chỉ', 'Copy URL')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOmniboxContextMenu(null);
                    omniboxRef.current?.focus();
                    omniboxRef.current?.select();
                  }}
                  className="w-full px-3 py-1.5 text-left hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  {t('Chọn tất cả', 'Select All')}
                </button>
              </div>
            )}

            {/* Smart Omnibox Autocomplete Dropdown (Slash Commands + Instant Math/Currency + Bookmarks/History + Live Search Suggest) */}
            {omniboxFocused &&
              (matchedSlashCommands.length > 0 ||
                omniboxInstantAnswer ||
                omniboxSuggestions.length > 0 ||
                liveSearchSuggestions.length > 0) && (
                <div className="absolute left-0 right-0 top-10.5 z-40 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl py-1.5 overflow-hidden">
                  {matchedSlashCommands.length > 0 && (
                    <div className="border-b border-slate-100 dark:border-slate-800 pb-1 mb-1">
                      <div className="px-3 py-1 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        <span>{t('Lệnh nhanh Omnibox', 'Omnibox Commands')}</span>
                        <span className="font-mono">↑ ↓ · Enter</span>
                      </div>
                      {matchedSlashCommands.map((cmd, idx) => (
                        <button
                          key={cmd.id}
                          type="button"
                          onMouseEnter={() => setSlashActiveIdx(idx)}
                          onMouseDown={(e) => {
                            e.preventDefault();
                            executeSlashCommand(cmd.id);
                          }}
                          className={`w-full px-3 py-2 flex items-center justify-between gap-3 text-left transition-colors ${
                            idx === slashActiveIdx
                              ? 'bg-sky-500/12 text-sky-900 dark:text-sky-100'
                              : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="px-1.5 py-0.5 rounded-md bg-sky-600 text-white font-mono text-[11px] font-semibold shrink-0">
                              {cmd.command}
                            </span>
                            <div className="min-w-0">
                              <p className="text-xs font-semibold truncate">
                                {lang === 'en' ? cmd.labelEn : cmd.label}
                              </p>
                              <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                                {lang === 'en' ? cmd.descriptionEn : cmd.description}
                              </p>
                            </div>
                          </div>
                          <span className="text-[10px] font-mono text-slate-400 shrink-0">
                            {t('Chạy', 'Run')}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {omniboxInstantAnswer && (
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        navigator.clipboard?.writeText(omniboxInstantAnswer.copyValue).catch(() => {});
                        showQuickToast(
                          t(
                            `Đã sao chép kết quả: ${omniboxInstantAnswer.result}`,
                            `Copied result: ${omniboxInstantAnswer.result}`
                          )
                        );
                        setOmniboxFocused(false);
                      }}
                      className="w-full px-3 py-2.5 flex items-center justify-between gap-3 text-left bg-sky-500/10 hover:bg-sky-500/15 border-b border-slate-200/80 dark:border-slate-800 transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-6 h-6 rounded-lg bg-sky-600 text-white flex items-center justify-center shrink-0">
                          <Calculator className="w-3.5 h-3.5" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                            = {omniboxInstantAnswer.result}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {omniboxInstantAnswer.subtitle}
                          </p>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px] font-semibold text-sky-600 dark:text-sky-400 shrink-0">
                        <Copy className="w-3 h-3" />
                        {t('Sao chép', 'Copy')}
                      </span>
                    </button>
                  )}

                  {omniboxSuggestions.map((sug) => (
                    <button
                      key={sug.url}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setOmniboxFocused(false);
                        void navigateTab(activeTab.id, sug.url);
                      }}
                      className="w-full px-3 py-2 flex items-center justify-between gap-3 text-left text-xs hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <SiteFavicon url={sug.url} title={sug.title} size="sm" />
                        <span className="font-medium text-slate-900 dark:text-white truncate">
                          {sug.title}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-500 truncate max-w-[200px]">
                        {extractDomain(sug.url)}
                      </span>
                    </button>
                  ))}

                  {liveSearchSuggestions.length > 0 && (
                    <div
                      className={
                        omniboxSuggestions.length > 0
                          ? 'border-t border-slate-100 dark:border-slate-800 mt-1 pt-1'
                          : ''
                      }
                    >
                      {liveSearchSuggestions.map((phrase) => (
                        <button
                          key={phrase}
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setAddressInput(phrase);
                            setOmniboxFocused(false);
                            void navigateTab(activeTab.id, phrase);
                          }}
                          className="w-full px-3 py-1.5 flex items-center gap-2.5 text-left text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                          <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">{phrase}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
          </div>

          {/* Streamlined Compact Right Controls (Icon-first so Omnibox stays spacious) */}
          <div className="flex items-center gap-1 shrink-0 app-no-drag">
            {/* Compact Pomodoro Countdown Badge — appears ONLY when active or mid-session */}
            {(pomodoroRunning ||
              pomodoroPhase === 'break' ||
              pomodoroSecondsLeft < POMODORO_PRESETS[pomodoroPreset].focusMin * 60) && (
              <button
                type="button"
                onClick={() => setPomodoroOpen((v) => !v)}
                title={t('Đồng hồ tập trung Pomodoro — Bấm để điều khiển', 'Pomodoro Focus Timer — Click to control')}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-mono font-semibold tabular-nums transition-colors ${
                  pomodoroPhase === 'focus'
                    ? pomodoroRunning
                      ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400 hover:bg-rose-500/25'
                      : 'bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/25'
                }`}
              >
                <Timer className="w-3.5 h-3.5 shrink-0" />
                <span>{formatClockMMSS(pomodoroSecondsLeft)}</span>
              </button>
            )}

            {/* Compact 1-Click Lite Mode Toggle */}
            <button
              type="button"
              onClick={handleToggleLiteMode}
              title={
                settings.liteMode
                  ? t(
                      'Chế độ Siêu nhẹ: ĐANG BẬT (Ngủ đông tab nền & tối ưu RAM) — Bấm để tắt',
                      'Ultra-Lite Mode: ON (Sleeps background tabs & saves RAM) — Click to turn off'
                    )
                  : t(
                      'Bật Chế độ Siêu nhẹ — Ngủ đông tab nền & tối ưu tốc độ',
                      'Enable Ultra-Lite Mode — Sleep background tabs & boost speed'
                    )
              }
              className={`hidden md:inline-flex items-center justify-center p-1.5 rounded-full transition-colors ${
                settings.liteMode
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/25'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Zap
                className={`w-4 h-4 ${
                  settings.liteMode ? 'text-emerald-500 fill-emerald-500' : ''
                }`}
              />
            </button>

            <button
              type="button"
              onClick={handleToggleSplitView}
              title={t('Chia đôi màn hình (Split View)', 'Split View')}
              className={`p-1.5 rounded-full transition-colors hidden md:inline-flex ${
                splitTab
                  ? accent.softBg
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Columns2 className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setPageToolsOpen((v) => !v)}
              title={t(
                'Tiện ích nhanh (Tóm tắt AI · Lưu Offline · Xóa quảng cáo thừa · Nghe bài · Gửi tab · QR)',
                'Quick Page Tools (AI Summary · Offline Vault · Zapper · Listen Queue · Send Tab · QR)'
              )}
              className={`relative p-1.5 rounded-full transition-colors inline-flex items-center gap-1 ${
                pageToolsOpen || Boolean(autoRefreshMap[activeTab.id]?.intervalSec)
                  ? 'bg-sky-500/15 text-sky-600 dark:text-sky-400 px-2'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              {autoRefreshMap[activeTab.id]?.intervalSec ? (
                <span className="text-[10px] font-mono font-bold tabular-nums">
                  {Math.max(
                    1,
                    Math.ceil((autoRefreshMap[activeTab.id].nextTickAtMs - autoRefreshNowMs) / 1000)
                  )}
                  s
                </span>
              ) : null}
            </button>

            {(downloads.length > 0 || activeDownloadCount > 0 || downloadsOpen) && (
              <button
                type="button"
                onClick={() => setDownloadsOpen((v) => !v)}
                title={t('Tệp tải xuống', 'Downloads')}
                className={`relative p-1.5 rounded-full transition-colors ${
                  downloadsOpen || activeDownloadCount > 0
                    ? accent.softBg
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Download className={`w-4 h-4 ${activeDownloadCount > 0 ? 'animate-bounce' : ''}`} />
                {downloads.length > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-3.5 h-3.5 px-1 rounded-full bg-sky-600 text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                    {activeDownloadCount > 0 ? activeDownloadCount : downloads.length}
                  </span>
                )}
              </button>
            )}

            <InstallAppButton />

            {/* Clean Circular Avatar Profile Switcher */}
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setProfileHubOpen((v) => !v);
              }}
              title={`Hồ sơ: ${demoMode ? 'Demo' : activeProfile.name}${cloud.user?.email ? ` (${cloud.user.email})` : ''}`}
              className={`ml-0.5 p-0.5 rounded-full transition-all shrink-0 ring-2 ${
                profileHubOpen
                  ? 'ring-sky-500'
                  : 'ring-transparent hover:ring-slate-300 dark:hover:ring-slate-700'
              }`}
            >
              <img
                src={cloud.user?.photoURL || IMIX_AVATAR_URL}
                alt={activeProfile.name || getInitials(activeProfile.name)}
                referrerPolicy="no-referrer"
                className="w-6.5 h-6.5 rounded-full object-cover"
              />
            </button>

            {/* Chrome-style Unified Overflow Menu (⋮) */}
            <button
              type="button"
              onClick={() => {
                setProfileHubOpen(false);
                setMenuOpen((v) => !v);
              }}
              title="Tùy chỉnh và điều khiển iMix Browser"
              className={`p-1.5 rounded-full transition-colors ${
                menuOpen
                  ? accent.softBg
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <MoreVertical className="w-4 h-4" />
            </button>
          </div>

          {/* 2px Sleek Loading Progress Bar */}
          {activeTab.isLoading && (
            <div className="absolute left-0 right-0 bottom-0 h-0.5 bg-slate-200/60 dark:bg-slate-800 overflow-hidden">
              <div className={`h-full w-2/3 ${accent.barBg} animate-pulse`} />
            </div>
          )}
        </div>
      )}

      {/* 3. UPGRADED BOOKMARK BAR: CHROME-STYLE AUTO-HIDE ON WEBPAGES + DRAG-DROP + 1-CLICK EDIT/DELETE (Ctrl+Shift+B) */}
      {!focusMode &&
        !demoMode &&
        settings.showBookmarkBar &&
        bookmarkBarMode !== 'hidden' &&
        (bookmarkBarMode === 'always' || isNewTabActive) &&
        !isIncognitoActive &&
        cloud.bookmarks.length > 0 && (() => {
        const defaultFolders = new Set(['', 'Lối tắt', 'Chung', 'Trang chủ']);
        const topLevelBookmarks = cloud.bookmarks.filter((b) => defaultFolders.has((b.folder || '').trim()));
        const folderGroups = new Map<string, typeof cloud.bookmarks>();
        for (const bm of cloud.bookmarks) {
          const folderName = (bm.folder || '').trim();
          if (!defaultFolders.has(folderName)) {
            const list = folderGroups.get(folderName) || [];
            list.push(bm);
            folderGroups.set(folderName, list);
          }
        }
        return (
          <div
            className={`hidden md:flex relative px-3 ${
              settings.density === 'compact' ? 'py-0.5' : 'py-1'
            } bg-slate-50 dark:bg-slate-900/95 border-b border-slate-200 dark:border-slate-800 items-center gap-1 overflow-x-auto no-scrollbar text-xs`}
          >
            {/* Custom Folder Dropdown Pills */}
            {Array.from(folderGroups.entries()).map(([folderName, items]) => {
              const isOpen = openBookmarkFolder === folderName;
              return (
                <div key={folderName} className="relative shrink-0">
                  <button
                    type="button"
                    onClick={() => setOpenBookmarkFolder(isOpen ? null : folderName)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-medium transition-colors whitespace-nowrap ${
                      isOpen
                        ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Folder className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    <span className="max-w-[120px] truncate">{folderName}</span>
                    <span className="text-[10px] text-slate-400 tabular-nums">{items.length}</span>
                  </button>
                </div>
              );
            })}

            {/* Top-Level Bookmarks (Draggable + Quick Edit + Easy Delete) */}
            {topLevelBookmarks.map((bm) => (
              <div
                key={bm.id}
                draggable
                onDragStart={() => setDraggedBookmarkId(bm.id)}
                onDragOver={(e) => {
                  e.preventDefault();
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (draggedBookmarkId && draggedBookmarkId !== bm.id) {
                    void cloud.reorderBookmarks(draggedBookmarkId, bm.id);
                  }
                  setDraggedBookmarkId(null);
                }}
                onDragEnd={() => setDraggedBookmarkId(null)}
                className={`group inline-flex items-center rounded-lg hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors shrink-0 max-w-[215px] ${
                  draggedBookmarkId === bm.id ? 'opacity-40' : ''
                }`}
              >
                <button
                  type="button"
                  onMouseEnter={() => prefetchUrl(bm.url)}
                  onClick={() => void navigateTab(activeTab.id, bm.url)}
                  className="inline-flex items-center gap-1.5 pl-2.5 pr-1 py-1 text-slate-600 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-white whitespace-nowrap min-w-0 cursor-pointer"
                >
                  <SiteFavicon url={bm.url} title={bm.title} size="sm" />
                  <span className="truncate">{bm.title}</span>
                </button>
                <button
                  type="button"
                  aria-label={`Sửa dấu trang ${bm.title}`}
                  title={`Sửa tên / thư mục "${bm.title}"`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditingBookmark({
                      id: bm.id,
                      title: bm.title,
                      url: bm.url,
                      folder: bm.folder || 'Lối tắt',
                    });
                  }}
                  className="p-1 rounded-md text-slate-400 opacity-0 group-hover:opacity-100 hover:text-sky-600 hover:bg-sky-500/15 transition-all shrink-0"
                >
                  <Pencil className="w-2.5 h-2.5" />
                </button>
                <button
                  type="button"
                  aria-label={`Xóa dấu trang ${bm.title}`}
                  title={`Xóa "${bm.title}" khỏi thanh dấu trang`}
                  onClick={(e) => {
                    e.stopPropagation();
                    void cloud.removeBookmark(bm.id);
                    showQuickToast(`Đã xóa "${bm.title}" khỏi dấu trang`);
                  }}
                  className="p-1 mr-0.5 rounded-md text-slate-400 opacity-45 group-hover:opacity-100 hover:text-rose-600 hover:bg-rose-500/15 transition-all shrink-0"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        );
      })()}

      {/* Bookmark Folder Dropdown Overlay (Desktop) */}
      {openBookmarkFolder && (() => {
        const folderItems = cloud.bookmarks.filter(
          (b) => (b.folder || '').trim() === openBookmarkFolder
        );
        if (folderItems.length === 0) return null;
        return (
          <div className="fixed inset-0 z-40" onClick={() => setOpenBookmarkFolder(null)}>
            <div
              onClick={(e) => e.stopPropagation()}
              className="fixed top-[116px] left-4 w-72 max-h-80 overflow-y-auto rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-slate-200 dark:border-slate-700 shadow-2xl p-2 space-y-1 text-xs"
            >
              <div className="px-2 py-1 flex items-center justify-between border-b border-slate-100 dark:border-slate-800">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
                  <Folder className="w-3.5 h-3.5 text-amber-500" />
                  {openBookmarkFolder}
                </span>
                <button
                  type="button"
                  onClick={() => setOpenBookmarkFolder(null)}
                  className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-white"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
              {folderItems.map((bm) => (
                <div
                  key={bm.id}
                  className="group flex items-center gap-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <button
                    type="button"
                    onMouseEnter={() => prefetchUrl(bm.url)}
                    onClick={() => {
                      setOpenBookmarkFolder(null);
                      void navigateTab(activeTab.id, bm.url);
                    }}
                    className="flex-1 min-w-0 flex items-center gap-2 px-2 py-1.5 text-left"
                  >
                    <SiteFavicon url={bm.url} title={bm.title} size="sm" />
                    <span className="truncate font-medium text-slate-700 dark:text-slate-200">
                      {bm.title}
                    </span>
                  </button>
                  <button
                    type="button"
                    title="Sửa dấu trang"
                    onClick={() => {
                      setOpenBookmarkFolder(null);
                      setEditingBookmark({
                        id: bm.id,
                        title: bm.title,
                        url: bm.url,
                        folder: bm.folder || 'Lối tắt',
                      });
                    }}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-sky-600"
                  >
                    <Pencil className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    title="Xóa dấu trang"
                    onClick={() => {
                      void cloud.removeBookmark(bm.id);
                      showQuickToast(`Đã xóa "${bm.title}" khỏi dấu trang`);
                    }}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      {/* 3b. NON-INTRUSIVE NATIVE ENGINE AUTO-UPDATE BANNER (with live % progress bar) */}
      {!focusMode &&
        !updateBannerDismissed &&
        updateStatus &&
        (updateStatus.status === 'downloading' ||
          updateStatus.status === 'downloaded' ||
          updateStatus.status === 'release-available') && (
          <div className="px-4 py-1.5 bg-sky-600 text-white text-xs flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate font-medium">
                {updateStatus.status === 'downloading'
                  ? `Đang tải bản cập nhật iMix Desktop ${updateStatus.version || 'mới'} (${Math.round(
                      updateStatus.percent || 0
                    )}%)...`
                  : updateStatus.status === 'downloaded'
                  ? `Phiên bản iMix Desktop ${updateStatus.version || 'mới'} đã sẵn sàng cài đặt!`
                  : `Có bản cập nhật iMix Desktop ${updateStatus.version || 'mới'} trên GitHub.`}
              </span>
              {updateStatus.status === 'downloading' && (
                <div className="hidden sm:block w-28 h-1.5 rounded-full bg-white/25 overflow-hidden shrink-0">
                  <div
                    className="h-full bg-white rounded-full transition-all duration-300"
                    style={{ width: `${Math.min(100, Math.max(4, Math.round(updateStatus.percent || 0)))}%` }}
                  />
                </div>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {updateStatus.status !== 'downloading' && (
                <button
                  type="button"
                  onClick={() => void desktopBridge?.installUpdate?.()}
                  className="px-2.5 py-1 rounded-lg bg-white text-sky-700 font-semibold hover:bg-sky-50 transition-colors"
                >
                  {updateStatus.status === 'downloaded' ? 'Khởi động lại & Cập nhật' : 'Tải bản mới'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setUpdateBannerDismissed(true)}
                className="p-1 rounded hover:bg-white/15"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

      {/* 4. MAIN WORKSPACE AREA */}
      <div className="relative flex-1 flex min-h-0 overflow-hidden">
        {/* Subtle Floating Exit Focus Mode Control */}
        {focusMode && (
          <button
            type="button"
            onClick={() => setFocusMode(false)}
            className="fixed top-3 right-3 z-50 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-900/85 hover:bg-slate-900 text-white shadow-lg backdrop-blur-md transition-colors"
          >
            <Minimize2 className="w-3.5 h-3.5" />
            Thoát Tập trung (ESC)
          </button>
        )}

        {/* Vertical Tab Sidebar (Arc/Edge Style — Collapsible Expanded vs Icon-Only) */}
        {!focusMode && settings.tabLayout === 'vertical' && (
          <aside
            className={`${
              verticalSidebarCollapsed ? 'w-16 items-center px-1.5' : 'w-60 px-2.5'
            } shrink-0 border-r flex flex-col py-2.5 gap-2.5 transition-all duration-150 ${chromeTopClass}`}
          >
            <div className={`flex items-center ${verticalSidebarCollapsed ? 'flex-col gap-1.5' : 'justify-between px-1'} w-full`}>
              <button
                type="button"
                onClick={handleOpenLanding}
                title="Trang giới thiệu iMix Browser"
                className="flex items-center gap-1.5 rounded-lg p-1 hover:bg-slate-200/70 dark:hover:bg-slate-800"
              >
                <ImixLogo className="w-5 h-5 shrink-0" />
                {!verticalSidebarCollapsed && (
                  <span className="font-display text-sm font-bold tracking-tight">{BRAND_NAME}</span>
                )}
              </button>
              <div className={`flex items-center ${verticalSidebarCollapsed ? 'flex-col gap-1' : 'gap-0.5'}`}>
                <button
                  type="button"
                  onClick={() => setVerticalSidebarCollapsed((v) => !v)}
                  title={verticalSidebarCollapsed ? 'Mở rộng thanh Tab dọc' : 'Thu gọn thành dải icon'}
                  className="p-1.5 rounded-lg hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white"
                >
                  {verticalSidebarCollapsed ? (
                    <PanelLeftOpen className="w-3.5 h-3.5" />
                  ) : (
                    <PanelLeftClose className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => cloud.updateSettings({ tabLayout: 'horizontal' })}
                  title="Chuyển về thanh Tab ngang ở trên"
                  className="p-1.5 rounded-lg hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-500 hover:text-sky-500"
                >
                  <PanelLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => createNewTab(false)}
                  title="Tab mới (Ctrl+T)"
                  className="p-1.5 rounded-lg hover:bg-slate-200/70 dark:hover:bg-slate-800"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
                {!verticalSidebarCollapsed && (
                  <button
                    type="button"
                    onClick={() => createNewTab(true)}
                    title="Tab Ẩn danh mới"
                    className="p-1.5 rounded-lg hover:bg-slate-200/70 dark:hover:bg-slate-800 text-violet-500"
                  >
                    <EyeOff className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {!verticalSidebarCollapsed && (
              <>
                <button
                  type="button"
                  onClick={() => setTabSearchOpen(true)}
                  className="w-full px-2.5 py-1.5 rounded-xl bg-slate-200/60 dark:bg-slate-900/80 hover:bg-slate-200 dark:hover:bg-slate-800 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2 transition-colors"
                >
                  <Search className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate flex-1 text-left">Tìm tab nhanh...</span>
                  <span className="text-[10px] font-mono opacity-70">{workspaceTabs.length}</span>
                </button>

                <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-900">
                  {WORKSPACES.map((ws) => (
                    <button
                      key={ws.id}
                      type="button"
                      onClick={() => switchWorkspace(ws.id)}
                      className={`py-1 rounded-md text-[11px] font-medium transition-colors ${
                        workspaceId === ws.id
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {ws.label}
                    </button>
                  ))}
                </div>
              </>
            )}

            <div className="flex-1 w-full overflow-y-auto space-y-1">
              {sortedWorkspaceTabs.map((tab) => {
                const isActive = tab.id === activeTab.id;
                return (
                  <div
                    key={tab.id}
                    draggable
                    title={demoMode && !isActive ? 'Tab riêng tư' : tab.title}
                    onDragStart={(e) => {
                      setDraggedTabId(tab.id);
                      e.dataTransfer.effectAllowed = 'move';
                      e.dataTransfer.setData('text/plain', tab.id);
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (draggedTabId && draggedTabId !== tab.id) setDragOverTabId(tab.id);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      const sourceId = draggedTabId || e.dataTransfer.getData('text/plain');
                      if (sourceId && sourceId !== tab.id) reorderTabs(sourceId, tab.id);
                      setDraggedTabId(null);
                      setDragOverTabId(null);
                    }}
                    onDragEnd={() => {
                      setDraggedTabId(null);
                      setDragOverTabId(null);
                    }}
                    onClick={() => selectTab(tab.id)}
                    onAuxClick={(e) => {
                      if (e.button === 1 && !tab.isPinned) {
                        e.preventDefault();
                        closeTab(tab.id);
                      }
                    }}
                    className={`group ${
                      verticalSidebarCollapsed ? 'justify-center px-1.5 py-2' : 'px-2.5 py-2'
                    } rounded-xl flex items-center gap-2 text-xs cursor-pointer transition-colors ${
                      dragOverTabId === tab.id ? 'ring-2 ring-sky-500/70' : ''
                    } ${
                      isActive
                        ? tab.isIncognito
                          ? 'bg-violet-600/25 text-white'
                          : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    {tab.isIncognito ? (
                      <EyeOff className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                    ) : tab.isSleeping ? (
                      <Moon className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    ) : (
                      <SiteFavicon url={tab.url} explicitSrc={tab.faviconUrl} title={tab.title} size="sm" />
                    )}
                    {!verticalSidebarCollapsed && (
                      <>
                        <span className="truncate flex-1 font-medium">
                          {demoMode && !isActive ? 'Tab riêng tư' : tab.title}
                        </span>
                        {(tab.isAudible || tab.isMuted) && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleTabMute(tab.id);
                            }}
                            title={tab.isMuted ? 'Bật lại âm thanh tab' : 'Tắt tiếng tab này'}
                            className={`p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700 ${
                              tab.isMuted ? 'text-rose-500' : 'text-sky-500'
                            }`}
                          >
                            {tab.isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            closeTab(tab.id);
                          }}
                          className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </>
                    )}
                  </div>
                );
              })}
            </div>

            {incognitoCount > 0 && !verticalSidebarCollapsed && (
              <button
                type="button"
                onClick={wipeIncognitoTabs}
                className="w-full py-1.5 px-3 rounded-lg text-xs font-medium bg-violet-600/20 text-violet-400 hover:bg-violet-600/30 transition-colors"
              >
                Xóa {incognitoCount} tab ẩn danh
              </button>
            )}
          </aside>
        )}

        {/* Single or Draggable Resizable Split Web Viewports */}
        <main
          ref={mainViewportRef}
          className="relative flex-1 flex min-w-0 min-h-0 overflow-hidden select-text"
        >
          {/* Invisible drag shield so iframes don't steal pointer events while resizing split view */}
          {isDraggingSplit && <div className="absolute inset-0 z-40 cursor-col-resize" />}

          <div
            className="h-full min-w-0 relative"
            style={{ width: splitTab ? `${splitRatio}%` : '100%' }}
          >
            {isElectronDesktop() ? (
              (() => {
                // Keep up to 8 most-recently-active live tabs mounted warm for 0ms instant tab switching & background audio!
                const warmDesktopTabs = workspaceTabs
                  .filter(
                    (t) =>
                      t.id === activeTab.id ||
                      (!t.isSleeping &&
                        t.id !== splitTab?.id &&
                        t.renderMode === 'live' &&
                        /^https?:\/\//i.test(t.url))
                  )
                  .sort((a, b) =>
                    a.id === activeTab.id
                      ? -1
                      : b.id === activeTab.id
                      ? 1
                      : b.lastActiveAt - a.lastActiveAt
                  )
                  .slice(0, 8);

                return warmDesktopTabs.map((tabItem) => {
                  const isCurrent = tabItem.id === activeTab.id;
                  return (
                    <div
                      key={tabItem.id}
                      className={isCurrent ? 'h-full w-full' : 'hidden'}
                    >
                      <WebViewport
                        tab={tabItem}
                        isPrimary={isCurrent}
                        zoomPercent={zoomPercent}
                        darkWeb={darkWeb}
                        findOpen={isCurrent && findOpen}
                        onCloseFind={() => setFindOpen(false)}
                        settings={settings}
                        bookmarks={cloud.bookmarks}
                        devices={cloud.devices}
                        currentDeviceId={cloud.currentDeviceId}
                        totalAdsBlocked={cloud.totalAdsBlocked}
                        sleepingTabCount={sleepingTabCount}
                        highlights={highlights}
                        flashcards={flashcards}
                        flashcardStreak={flashcardStreak}
                        onRateFlashcard={handleRateFlashcard}
                        onOpenFlashcards={() => setFlashcardsOpen(true)}
                        onOpenMorningBriefing={() => setMorningBriefingOpen(true)}
                        onMouseGesture={handleWebViewGestureCode}
                        onAddHighlight={addHighlight}
                        onDeleteHighlight={deleteHighlight}
                        onSaveSelectionToNote={saveSelectionToNote}
                        onNavigate={(id, input, preferReader) =>
                          void navigateTab(
                            id,
                            input,
                            preferReader ? { preferredRenderMode: 'reader' } : undefined
                          )
                        }
                        onPrefetch={prefetchUrl}
                        onReload={reloadTab}
                        onWakeTab={(id) => toggleTabSleep(id)}
                        onToggleRenderMode={toggleRenderMode}
                        onOpenPip={setPipVideo}
                        onSaveReadLater={saveToReadLater}
                        isSavedReadLater={Boolean(
                          tabItem.pageContent &&
                            readLater.some((r) => r.url === tabItem.pageContent!.finalUrl)
                        )}
                        onAddBookmark={(item) => void cloud.addBookmark(item)}
                        onRemoveBookmark={(id) => void cloud.removeBookmark(id)}
                        onOpenCustomize={() => setSidePanel('customize')}
                        onOpenPasswords={() => setSidePanel('passwords')}
                        onOpenNotes={() => setSidePanel('notes')}
                        onOpenProfile={() => setProfileHubOpen(true)}
                        onOpenMenu={() => setMenuOpen(true)}
                        onOpenIncognito={() => createNewTab(true)}
                        onOpenHistory={() => setSidePanel('history')}
                        onOpenQrTools={() => setPageToolsOpen(true)}
                        recentResumeItem={recentResumeItem}
                        profileAvatarUrl={cloud.user?.photoURL || IMIX_AVATAR_URL}
                        profileInitials={activeProfile.avatarText || getInitials(activeProfile.name)}
                        onSyncDesktopTab={syncDesktopTabMeta}
                        onLittlePreview={setLittlePreviewUrl}
                        pomodoroFocusActive={
                          pomodoroRunning && pomodoroPhase === 'focus' && pomodoroHideDistractions
                        }
                        onTextSelected={setSmartSelection}
                        onOpenQr={(value, title) => setQuickQr({ value, title })}
                        onPinToDropShelf={handlePinTextToDropShelf}
                        onFormDraft={handleFormDraft}
                        onPageDigest={handlePageDigest}
                        syncScrollEnabled={Boolean(splitTab && syncScrollSplit && isCurrent)}
                        onScrollRatio={(ratio) => handleSplitScrollEmit('left', ratio)}
                        externalScrollRatio={
                          splitScrollEvent && splitScrollEvent.source === 'right'
                            ? { ratio: splitScrollEvent.ratio, seq: splitScrollEvent.seq }
                            : null
                        }
                        activePartition={resolveTabPartition(
                          tabItem.sessionContainerId,
                          activeProfile.partition,
                          tabItem.workspaceId,
                          tabItem.isIncognito
                        )}
                        effectiveAdBlockLevel={getEffectiveAdBlockLevel(tabItem.url)}
                        renderSettingsView={renderSettingsView}
                      />
                    </div>
                  );
                });
              })()
            ) : (
              <WebViewport
                tab={activeTab}
                isPrimary={true}
                zoomPercent={zoomPercent}
                darkWeb={darkWeb}
                zapperActive={zapperActive}
                zapperRules={activeZapperRules}
                onZappedSelector={handleZappedSelector}
                onUndoZapper={handleUndoZapper}
                onClearZapper={handleClearZapper}
                onExitZapper={() => setZapperActive(false)}
                findOpen={findOpen}
                onCloseFind={() => setFindOpen(false)}
                settings={settings}
                bookmarks={cloud.bookmarks}
                devices={cloud.devices}
                currentDeviceId={cloud.currentDeviceId}
                totalAdsBlocked={cloud.totalAdsBlocked}
                sleepingTabCount={sleepingTabCount}
                highlights={highlights}
                flashcards={flashcards}
                flashcardStreak={flashcardStreak}
                onRateFlashcard={handleRateFlashcard}
                onOpenFlashcards={() => setFlashcardsOpen(true)}
                onOpenMorningBriefing={() => setMorningBriefingOpen(true)}
                onMouseGesture={handleWebViewGestureCode}
                onAddHighlight={addHighlight}
                onDeleteHighlight={deleteHighlight}
                onSaveSelectionToNote={saveSelectionToNote}
                onNavigate={(id, input, preferReader) =>
                  void navigateTab(
                    id,
                    input,
                    preferReader ? { preferredRenderMode: 'reader' } : undefined
                  )
                }
                onPrefetch={prefetchUrl}
                onReload={reloadTab}
                onWakeTab={(id) => toggleTabSleep(id)}
                onToggleRenderMode={toggleRenderMode}
                onOpenPip={setPipVideo}
                onSaveReadLater={saveToReadLater}
                isSavedReadLater={Boolean(
                  activeTab.pageContent &&
                    readLater.some((r) => r.url === activeTab.pageContent!.finalUrl)
                )}
                onAddBookmark={(item) => void cloud.addBookmark(item)}
                onRemoveBookmark={(id) => void cloud.removeBookmark(id)}
                onOpenCustomize={() => setSidePanel('customize')}
                onOpenPasswords={() => setSidePanel('passwords')}
                onOpenNotes={() => setSidePanel('notes')}
                onOpenProfile={() => setProfileHubOpen(true)}
                onOpenMenu={() => setMenuOpen(true)}
                onOpenIncognito={() => createNewTab(true)}
                onOpenHistory={() => setSidePanel('history')}
                onOpenQrTools={() => setPageToolsOpen(true)}
                recentResumeItem={recentResumeItem}
                profileAvatarUrl={cloud.user?.photoURL || IMIX_AVATAR_URL}
                profileInitials={activeProfile.avatarText || getInitials(activeProfile.name)}
                onSyncDesktopTab={syncDesktopTabMeta}
                onLittlePreview={setLittlePreviewUrl}
                pomodoroFocusActive={
                  pomodoroRunning && pomodoroPhase === 'focus' && pomodoroHideDistractions
                }
                onTextSelected={setSmartSelection}
                onOpenQr={(value, title) => setQuickQr({ value, title })}
                onPinToDropShelf={handlePinTextToDropShelf}
                onFormDraft={handleFormDraft}
                onPageDigest={handlePageDigest}
                syncScrollEnabled={Boolean(splitTab && syncScrollSplit)}
                onScrollRatio={(ratio) => handleSplitScrollEmit('left', ratio)}
                externalScrollRatio={
                  splitScrollEvent && splitScrollEvent.source === 'right'
                    ? { ratio: splitScrollEvent.ratio, seq: splitScrollEvent.seq }
                    : null
                }
                activePartition={resolveTabPartition(
                  activeTab.sessionContainerId,
                  activeProfile.partition,
                  activeTab.workspaceId,
                  activeTab.isIncognito
                )}
                effectiveAdBlockLevel={getEffectiveAdBlockLevel(activeTab.url)}
                renderSettingsView={renderSettingsView}
              />
            )}

            {/* Focus Shield Distraction Blocker Overlay */}
            {(() => {
              const blockedDom = matchBlockedDomain(activeTab.url, focusShield);
              if (!blockedDom) return null;
              return (
                <div className="absolute inset-0 z-30 bg-slate-950/92 backdrop-blur-xl flex items-center justify-center p-6 text-white">
                  <div className="max-w-md w-full rounded-3xl bg-slate-900 border border-slate-800 p-7 text-center space-y-5 shadow-2xl">
                    <div className="w-12 h-12 rounded-2xl mx-auto bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
                      <Shield className="w-6 h-6" />
                    </div>
                    <div className="space-y-1.5">
                      <h2 className="font-display text-lg font-semibold">
                        Khiên Tập Trung đang bảo vệ bạn
                      </h2>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        Trang <strong className="font-mono text-emerald-300">{blockedDom}</strong> đang nằm trong danh sách tạm chặn để giữ mạch làm việc sâu.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => void navigateTab(activeTab.id, 'imix://newtab')}
                        className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition-colors"
                      >
                        Quay lại làm việc
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setFocusShield((prev) => ({
                            ...prev,
                            bypassUntilByDomain: {
                              ...prev.bypassUntilByDomain,
                              [blockedDom]: Date.now() + 5 * 60_000,
                            },
                          }))
                        }
                        className="px-3.5 py-2 rounded-xl text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
                      >
                        Mở tạm 5 phút
                      </button>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>

          {splitTab && (
            <>
              <div
                role="separator"
                aria-orientation="vertical"
                title="Kéo để chỉnh tỉ lệ 2 màn hình (nhấp đúp để chia đều 50/50)"
                onPointerDown={() => setIsDraggingSplit(true)}
                onDoubleClick={() => setSplitRatio(50)}
                className={`w-1.5 shrink-0 cursor-col-resize transition-colors flex items-center justify-center ${
                  isDraggingSplit
                    ? accent.barBg
                    : 'bg-slate-200 dark:bg-slate-800 hover:bg-blue-500/50'
                }`}
              >
                <span className="w-0.5 h-8 rounded-full bg-slate-400/70" />
              </div>

              <div
                className="h-full min-w-0 flex flex-col"
                style={{ width: `${100 - splitRatio}%` }}
              >
                <div className="px-3 py-1 bg-slate-100 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => selectTab(splitTab.id)}
                    className="font-medium text-slate-700 dark:text-slate-300 truncate hover:underline text-left flex items-center gap-1.5"
                  >
                    <SiteFavicon url={splitTab.url} explicitSrc={splitTab.faviconUrl} size="sm" />
                    <span className="truncate">{splitTab.title}</span>
                  </button>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setSyncScrollSplit((v) => !v)}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-semibold transition-colors ${
                        syncScrollSplit
                          ? 'bg-sky-600 text-white shadow-2xs'
                          : 'bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-300/70 dark:hover:bg-slate-700'
                      }`}
                      title="Đồng bộ cuộn 2 trang song song để so sánh hợp đồng, báo giá hoặc tài liệu"
                    >
                      <Link2 className="w-3 h-3" />
                      <span>{syncScrollSplit ? 'Đang đồng bộ cuộn' : 'Đồng bộ cuộn'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={swapSplitPanes}
                      className="p-1 rounded text-slate-500 hover:text-slate-900 dark:hover:text-white"
                      title="Đổi vị trí 2 màn hình"
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSplitTabId(null)}
                      className="p-1 rounded text-slate-500 hover:text-slate-900 dark:hover:text-white"
                      title="Đóng chế độ chia đôi"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="flex-1 min-h-0">
                  <WebViewport
                    tab={splitTab}
                    isPrimary={false}
                    zoomPercent={zoomPercent}
                    darkWeb={darkWeb}
                    findOpen={false}
                    onCloseFind={() => setFindOpen(false)}
                    settings={settings}
                    bookmarks={cloud.bookmarks}
                    devices={cloud.devices}
                    currentDeviceId={cloud.currentDeviceId}
                    totalAdsBlocked={cloud.totalAdsBlocked}
                    sleepingTabCount={sleepingTabCount}
                    highlights={highlights}
                    flashcards={flashcards}
                    flashcardStreak={flashcardStreak}
                    onRateFlashcard={handleRateFlashcard}
                    onOpenFlashcards={() => setFlashcardsOpen(true)}
                    onOpenMorningBriefing={() => setMorningBriefingOpen(true)}
                    onMouseGesture={handleWebViewGestureCode}
                    onAddHighlight={addHighlight}
                    onDeleteHighlight={deleteHighlight}
                    onSaveSelectionToNote={saveSelectionToNote}
                    onNavigate={(id, input, preferReader) =>
                      void navigateTab(
                        id,
                        input,
                        preferReader ? { preferredRenderMode: 'reader' } : undefined
                      )
                    }
                    onPrefetch={prefetchUrl}
                    onReload={reloadTab}
                    onWakeTab={(id) => toggleTabSleep(id)}
                    onToggleRenderMode={toggleRenderMode}
                    onOpenPip={setPipVideo}
                    onSaveReadLater={saveToReadLater}
                    isSavedReadLater={Boolean(
                      splitTab.pageContent &&
                        readLater.some((r) => r.url === splitTab.pageContent!.finalUrl)
                    )}
                    onAddBookmark={(item) => void cloud.addBookmark(item)}
                    onRemoveBookmark={(id) => void cloud.removeBookmark(id)}
                    onOpenCustomize={() => setSidePanel('customize')}
                    onOpenPasswords={() => setSidePanel('passwords')}
                    onOpenNotes={() => setSidePanel('notes')}
                    onSyncDesktopTab={syncDesktopTabMeta}
                    onLittlePreview={setLittlePreviewUrl}
                    onTextSelected={setSmartSelection}
                    onOpenQr={(value, title) => setQuickQr({ value, title })}
                    onPinToDropShelf={handlePinTextToDropShelf}
                    onFormDraft={handleFormDraft}
                    onPageDigest={handlePageDigest}
                    syncScrollEnabled={syncScrollSplit}
                    onScrollRatio={(ratio) => handleSplitScrollEmit('right', ratio)}
                    externalScrollRatio={
                      splitScrollEvent && splitScrollEvent.source === 'left'
                        ? { ratio: splitScrollEvent.ratio, seq: splitScrollEvent.seq }
                        : null
                    }
                    activePartition={resolveTabPartition(
                      splitTab.sessionContainerId,
                      activeProfile.partition,
                      splitTab.workspaceId,
                      splitTab.isIncognito
                    )}
                    effectiveAdBlockLevel={getEffectiveAdBlockLevel(splitTab.url)}
                    renderSettingsView={renderSettingsView}
                  />
                </div>
              </div>
            </>
          )}
        </main>

        {/* Contextual Right Side Panel (Lazy-loaded on demand) */}
        {!focusMode && sidePanel !== null && (
          <Suspense fallback={<PanelSkeleton variant="drawer" />}>
            <SidePanels
              mode={sidePanel}
              onClose={() => setSidePanel(null)}
              onChangeMode={setSidePanel}
              settings={settings}
              onUpdateSettings={cloud.updateSettings}
              activeTab={activeTab}
              tabs={tabs}
              bookmarks={cloud.bookmarks}
              history={cloud.history}
              readLater={readLater}
              onSaveReadLater={saveToReadLater}
              onToggleReadLaterDone={toggleReadLaterDone}
              onDeleteReadLater={deleteReadLater}
              onOpenReadLaterArticle={openReadLaterArticle}
              sessions={sessions}
              onSaveSession={saveSessionSnapshot}
              onRestoreSession={restoreSessionSnapshot}
              onDeleteSession={deleteSessionSnapshot}
              siteRules={siteRules}
              onUpdateSiteRule={updateSiteRule}
              onClearSiteRule={clearSiteRule}
              storedPin={storedPin}
              onSetupPin={handleSetupPin}
              onRemovePin={handleRemovePin}
              onLockNow={() => setIsBrowserLocked(true)}
              focusShield={focusShield}
              onUpdateFocusShield={setFocusShield}
              onDispatchMediaControl={handleDispatchMediaControl}
              canInsertIntoPage={/^https?:\/\//i.test(activeTab.url)}
              onInsertTextIntoPage={handleInsertSnippetIntoPage}
              notes={notes}
              onAddNote={addQuickNote}
              onDeleteNote={deleteQuickNote}
              passwords={cloud.passwords}
              vaultMeta={cloud.vaultMeta}
              vaultKey={vaultKey}
              onSetVaultKey={setVaultKey}
              onSaveVaultMeta={cloud.saveVaultMasterMeta}
              onSavePassword={cloud.savePasswordItem}
              onDeletePassword={cloud.deletePasswordItem}
              totalAdsBlocked={cloud.totalAdsBlocked}
              user={cloud.user}
              syncStatus={cloud.syncStatus}
              authError={cloud.authError}
              devices={cloud.devices}
              currentDeviceId={cloud.currentDeviceId}
              onSignIn={cloud.signInWithGoogle}
              onSignOut={cloud.signOutAccount}
              onNavigate={(url) => void navigateTab(activeTab.id, url)}
              onPrefetch={prefetchUrl}
              onRemoveBookmark={(id) => void cloud.removeBookmark(id)}
              onImportBookmarks={handleImportBookmarks}
              onClearHistory={cloud.clearHistory}
              onSleepBackgroundTabs={sleepBackgroundTabs}
              onToggleTabSleep={toggleTabSleep}
            />
          </Suspense>
        )}

        {/* Right-Edge Mini-App Quick Sidebar (Desktop >= md; lazy-loaded & auto-hidden in Demo Mode) */}
        {!focusMode && !demoMode && (miniAppRailVisible || activeMiniApp !== null) && (
          <div className="hidden md:flex shrink-0">
            <Suspense fallback={null}>
              <MiniAppSidebar
                visible={miniAppRailVisible}
                activeApp={activeMiniApp}
                workspaceId={workspaceId}
                partitionOverride={activeProfile.partition}
                flashcardDueCount={flashcardDueCount}
                onSelectApp={setActiveMiniApp}
                onOpenFlashcards={() => setFlashcardsOpen(true)}
                onSaveToFlashcard={(card) =>
                  handleAddFlashcard({
                    ...card,
                    deck: 'Từ web',
                    sourceUrl: activeTab.url,
                  })
                }
                onOpenNotes={() => setSidePanel(sidePanel === 'notes' ? null : 'notes')}
                onOpenSnippets={() => setSnippetsOpen(true)}
                onOpenDropShelf={() => setDropShelfOpen(true)}
                onOpenTempMail={() => setTempMailOpen(true)}
                onOpenInTab={(url) => {
                  const nextTab = createInitialTab(workspaceId, false);
                  setTabs((prev) => [...prev, nextTab]);
                  setActiveTabId(nextTab.id);
                  void navigateTab(nextTab.id, url);
                }}
              />
            </Suspense>
          </div>
        )}
      </div>

      {/* Chrome-Style Mobile Bottom Navigation Bar (< md) with Swipe Left/Right Tab Switching */}
      {!focusMode && (
        <MobileBottomBar
          canGoBack={canGoBack}
          canGoForward={canGoForward}
          tabCount={tabs.filter((t) => Boolean(t.isIncognito) === isIncognitoActive).length}
          isIncognito={isIncognitoActive}
          onGoBack={goBack}
          onGoForward={goForward}
          onNewTab={() => createNewTab(isIncognitoActive)}
          onOpenTabSwitcher={() => setMobileTabSwitcherOpen(true)}
          onOpenToolsMenu={() => setPageToolsOpen((v) => !v)}
          onPrevTab={() => handleCycleMobileTab(-1)}
          onNextTab={() => handleCycleMobileTab(1)}
        />
      )}

      {/* Chrome-Style Full-Screen Mobile Tab Switcher Grid (< md; lazy-loaded) */}
      {mobileTabSwitcherOpen && (
        <Suspense fallback={null}>
          <MobileTabSwitcher
            open={mobileTabSwitcherOpen}
            tabs={tabs}
            activeTabId={activeTab.id}
            onClose={() => setMobileTabSwitcherOpen(false)}
            onSelectTab={selectTab}
            onCloseTab={closeTab}
            onNewTab={(incognito) => createNewTab(incognito)}
            onCloseAllInMode={handleCloseAllTabsInMode}
          />
        </Suspense>
      )}

      {/* Right-Click Smart Tab Context Menu (with Color Tab Group Picker) */}
      {tabContextMenu &&
        (() => {
          const targetTab = tabs.find((t) => t.id === tabContextMenu.tabId);
          if (!targetTab) return null;
          return (
            <div
              style={{ left: tabContextMenu.x, top: tabContextMenu.y }}
              onClick={(e) => e.stopPropagation()}
              className="fixed z-50 w-56 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl py-1.5 text-xs text-slate-800 dark:text-slate-200"
            >
              <div className="px-3 py-1.5 space-y-1.5">
                <p className="text-[11px] font-medium text-slate-500">Gán nhóm màu</p>
                <div className="flex items-center gap-1.5">
                  {GROUP_COLOR_LIST.map((col) => (
                    <button
                      key={col}
                      type="button"
                      onClick={() => {
                        assignTabColorGroup(targetTab.id, col);
                        setTabContextMenu(null);
                      }}
                      title={TAB_GROUP_STYLES[col].name}
                      className={`w-4.5 h-4.5 rounded-full ${TAB_GROUP_STYLES[col].dot} hover:scale-110 transition-transform`}
                    />
                  ))}
                  {targetTab.groupId && (
                    <button
                      type="button"
                      onClick={() => {
                        assignTabColorGroup(targetTab.id, null);
                        setTabContextMenu(null);
                      }}
                      title="Gỡ khỏi nhóm"
                      className="ml-auto text-[10px] text-slate-500 hover:text-rose-500"
                    >
                      Gỡ
                    </button>
                  )}
                </div>
              </div>
              <div className="my-1 border-t border-slate-200 dark:border-slate-800" />
              <button
                type="button"
                onClick={() => {
                  duplicateTab(targetTab.id);
                  setTabContextMenu(null);
                }}
                className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
              >
                <Copy className="w-3.5 h-3.5 text-slate-500" />
                Nhân đôi tab
              </button>
              <button
                type="button"
                onClick={() => {
                  toggleTabPin(targetTab.id);
                  setTabContextMenu(null);
                }}
                className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
              >
                <Pin className="w-3.5 h-3.5 text-slate-500" />
                {targetTab.isPinned ? 'Bỏ ghim tab' : 'Ghim tab lên đầu'}
              </button>
              {targetTab.id !== activeTab.id && (
                <button
                  type="button"
                  onClick={() => {
                    setSplitTabId(targetTab.id);
                    setTabContextMenu(null);
                  }}
                  className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
                >
                  <Columns2 className="w-3.5 h-3.5 text-slate-500" />
                  Mở song song ở Split View
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  toggleTabSleep(targetTab.id);
                  setTabContextMenu(null);
                }}
                className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
              >
                <Moon className="w-3.5 h-3.5 text-emerald-500" />
                {targetTab.isSleeping ? 'Đánh thức tab' : 'Ngủ đông tiết kiệm pin'}
              </button>
              {/^https?:\/\//i.test(targetTab.url) && (
                <div className="px-3 py-1.5 space-y-1.5 border-t border-slate-200 dark:border-slate-800 mt-1">
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-amber-600 dark:text-amber-400">
                    <AlarmClock className="w-3 h-3" />
                    Hẹn giờ đóng & mở lại (Snooze)
                  </p>
                  <div className="grid grid-cols-4 gap-1">
                    {(
                      [
                        { id: '30m', label: '30p' },
                        { id: '2h', label: '2g' },
                        { id: 'tonight', label: '19h' },
                        { id: 'tomorrow', label: 'Mai' },
                      ] as Array<{ id: SnoozePresetId; label: string }>
                    ).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          handleSnoozeTab(targetTab.id, p.id);
                          setTabContextMenu(null);
                        }}
                        className="py-1 rounded-md text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-amber-500 hover:text-white transition-colors"
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div className="my-1 border-t border-slate-200 dark:border-slate-800" />
              <button
                type="button"
                onClick={() => {
                  closeOtherTabs(targetTab.id);
                  setTabContextMenu(null);
                }}
                className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-left text-rose-600 dark:text-rose-400"
              >
                <X className="w-3.5 h-3.5" />
                Đóng tất cả tab khác
              </button>
            </div>
          );
        })()}

      {/* Code-Split On-Demand Overlays & Modals */}
      <Suspense fallback={null}>
      {/* Floating Picture-in-Picture Mini Video Player */}
      <PipPlayerOverlay
        video={pipVideo}
        onExpandToTab={(url) => {
          setPipVideo(null);
          void navigateTab(activeTab.id, url);
        }}
        onClose={() => setPipVideo(null)}
      />

      {/* Quick Browser PIN Lock Screen (Ctrl+Shift+L) */}
      <PinLockOverlay
        isLocked={isBrowserLocked}
        setupOpen={pinSetupOpen}
        storedPin={storedPin}
        openTabCount={tabs.length}
        onUnlock={() => setIsBrowserLocked(false)}
        onCloseSetup={() => setPinSetupOpen(false)}
        onQuickCreatePin={handleQuickCreateAndLock}
      />

      {/* Smart Page Extractor (Tables CSV/Excel · Phones/Emails · Images · TOC & Files) */}
      <PageExtractorModal
        open={pageExtractorOpen}
        pageUrl={activeTab.url}
        pageTitle={activeTab.title}
        onClose={() => setPageExtractorOpen(false)}
        onOpenUrl={(target) => {
          const nextTab = createInitialTab(workspaceId, false);
          setTabs((prev) => [...prev, nextTab]);
          setActiveTabId(nextTab.id);
          void navigateTab(nextTab.id, target);
        }}
        onCopySuccess={showQuickToast}
      />

      {/* Morning Audio Briefing & Personal RSS Reader */}
      <MorningBriefingModal
        open={morningBriefingOpen}
        onClose={() => setMorningBriefingOpen(false)}
        onOpenArticle={(target, preferReader) => {
          const nextTab = createInitialTab(workspaceId, false);
          setTabs((prev) => [...prev, nextTab]);
          setActiveTabId(nextTab.id);
          void navigateTab(
            nextTab.id,
            target,
            preferReader ? { preferredRenderMode: 'reader' } : undefined
          );
        }}
      />

      {/* Screen Time & Work Analytics Dashboard */}
      <ScreenTimeModal
        open={screenTimeOpen}
        store={screenTime}
        onClose={() => setScreenTimeOpen(false)}
        onUpdateStore={setScreenTime}
      />

      {/* Smart Autofill Profile Vault (Business Invoice MST / Personal Forms) */}
      <AutofillVaultModal
        open={autofillVaultOpen}
        profiles={autofillProfiles}
        canAutoInject={isElectronDesktop() && /^https?:\/\//i.test(activeTab.url)}
        onClose={() => setAutofillVaultOpen(false)}
        onSaveProfile={handleSaveAutofillProfile}
        onDeleteProfile={handleDeleteAutofillProfile}
        onAutoFillPage={handleAutoFillPage}
      />

      {/* Smart Mouse Gestures Overlay (Right-click + Drag) */}
      <MouseGestureOverlay
        enabled={mouseGesturesEnabled && !showLanding && !isBrowserLocked}
        onAction={handleMouseGestureAction}
      />

      {/* Gentle Daily Entertainment Limit Reminder */}
      {(() => {
        if (!screenTime.limitEnabled || showLanding || isBrowserLocked) return null;
        if (!/^https?:\/\//i.test(activeTab.url)) return null;
        const today = getTodayStamp();
        if (entLimitDismissedDate === today) return null;
        const dom = extractDomain(activeTab.url);
        if (!dom || classifyDomain(dom, screenTime.overrides) !== 'entertainment') return null;
        const bd = computeDayBreakdown(screenTime.days[today], screenTime.overrides);
        const entMin = Math.floor(bd.byCategory.entertainment / 60);
        if (entMin < screenTime.entertainmentLimitMinutes) return null;
        return (
          <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 max-w-md w-[calc(100%-2rem)] rounded-2xl bg-slate-900 text-white border border-rose-500/40 shadow-2xl px-4 py-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-rose-300">
                Đã dùng {entMin}p giải trí (hạn mức {screenTime.entertainmentLimitMinutes}p/ngày)
              </p>
              <p className="text-[11px] text-slate-300 truncate">
                Quay lại công việc hoặc xem báo cáo Screen Time để cân bằng thời gian nhé.
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setScreenTimeOpen(true)}
                className="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-[11px] font-semibold"
              >
                Xem báo cáo
              </button>
              <button
                type="button"
                onClick={() => setEntLimitDismissedDate(today)}
                className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px]"
              >
                Ẩn hôm nay
              </button>
            </div>
          </div>
        );
      })()}

      {/* 20-20-20 Eye-Break Gentle Reminder */}
      {eyeBreakOpen && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm rounded-2xl bg-slate-900 text-white border border-amber-500/40 shadow-2xl p-4 flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0">
            <Sun className="w-4.5 h-4.5" />
          </div>
          <div className="flex-1 min-w-0 space-y-1">
            <p className="text-xs font-semibold">Nghỉ mắt 20 giây (Quy tắc 20-20-20)</p>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              Nhìn ra xa khoảng 6 mét trong 20 giây để giảm mỏi điều tiết mắt.
            </p>
            <button
              type="button"
              onClick={() => setEyeBreakOpen(false)}
              className="mt-1 px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-semibold"
            >
              Đã nghỉ mắt xong
            </button>
          </div>
        </div>
      )}

      {/* Ctrl+K Command Palette */}
      <CommandPalette
        isOpen={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        tabs={tabs}
        closedTabs={closedTabs}
        onSelectTab={selectTab}
        onNewTab={(incog) => createNewTab(incog)}
        onReopenClosedTab={reopenClosedTab}
        onAutoGroupTabs={autoGroupTabsByDomain}
        onLockBrowser={handleTriggerLock}
        onToggleSplitView={handleToggleSplitView}
        onToggleFocusMode={() => setFocusMode((v) => !v)}
        onSleepBackgroundTabs={sleepBackgroundTabs}
        onOpenPanel={setSidePanel}
        onNavigateActive={(input) => void navigateTab(activeTab.id, input)}
      />
      {/* Floating Download Manager Tray */}
      <DownloadTray
        open={downloadsOpen}
        downloads={downloads}
        onClose={() => setDownloadsOpen(false)}
        onAction={handleDownloadAction}
        onClearCompleted={() =>
          setDownloads((prev) => prev.filter((d) => d.state === 'progressing' || d.state === 'paused'))
        }
      />

      {/* Quick Screenshot Capture Preview Modal */}
      <ScreenshotModal
        dataUrl={screenshotDataUrl}
        pageTitle={activeTab.title}
        pageUrl={activeTab.url}
        onClose={() => setScreenshotDataUrl(null)}
        onSaveToNote={saveSelectionToNote}
      />

      {/* Right-Click Quick Translate Modal (VN ⇄ EN + Flashcard Saver) */}
      <QuickTranslateModal
        sourceText={quickTranslateText}
        pageUrl={activeTab.url}
        onClose={() => setQuickTranslateText(null)}
        onSaveToNote={saveSelectionToNote}
        onSaveToFlashcard={(card) =>
          handleAddFlashcard({
            ...card,
            deck: 'Từ web',
          })
        }
        onOpenFlashcards={() => setFlashcardsOpen(true)}
      />

      {/* English Flashcards SRS Learning Studio */}
      <FlashcardsModal
        open={flashcardsOpen}
        cards={flashcards}
        streak={flashcardStreak}
        onClose={() => setFlashcardsOpen(false)}
        onRateCard={handleRateFlashcard}
        onAddCard={handleAddFlashcard}
        onUpdateCard={handleUpdateFlashcard}
        onDeleteCard={handleDeleteFlashcard}
      />

      {/* Smart Inline Text-Selection Popup (Lazy-loaded on selection) */}
      {smartSelection && (
        <Suspense fallback={null}>
          <SelectionSmartPopup
            selection={smartSelection}
            pageUrl={activeTab.url}
            onClose={() => setSmartSelection(null)}
            onSaveToNote={saveSelectionToNote}
            onSaveToFlashcard={(card) =>
              handleAddFlashcard({
                ...card,
                deck: 'Từ web',
              })
            }
            onSearchText={(q) => {
              const nextTab = createInitialTab(workspaceId, false);
              setTabs((prev) => [...prev, nextTab]);
              setActiveTabId(nextTab.id);
              void navigateTab(nextTab.id, q);
            }}
            onCopySuccess={showQuickToast}
          />
        </Suspense>
      )}

      {/* Multi-Profile Switcher & Google Account Hub Popover */}
      <ProfileHubPopover
        open={profileHubOpen}
        profiles={profiles}
        activeProfile={activeProfile}
        user={cloud.user}
        syncStatus={cloud.syncStatus}
        authError={cloud.authError}
        hasPin={Boolean(storedPin)}
        onClose={() => setProfileHubOpen(false)}
        onSelectProfile={handleSelectProfile}
        onCreateProfile={handleCreateProfile}
        onUpdateProfile={handleUpdateProfile}
        onDeleteProfile={handleDeleteProfile}
        onSignInGoogle={cloud.signInWithGoogle}
        onSwitchGoogleAccount={cloud.switchGoogleAccount}
        onSignOut={cloud.signOutAccount}
        onOpenSettings={openSettingsTab}
        onOpenPasswords={() => setSidePanel('passwords')}
        onOpenIncognito={() => createNewTab(true)}
        onTriggerLock={handleTriggerLock}
      />

      {/* Streamlined 2-Section Browser Menu (⋮) with Compact Chrome & Bookmark Bar Controls */}
      <BrowserMenuPopover
        open={menuOpen}
        zoomPercent={zoomPercent}
        darkWeb={darkWeb}
        liteMode={Boolean(settings.liteMode)}
        compactChrome={settings.density === 'compact'}
        bookmarkBarMode={settings.showBookmarkBar ? bookmarkBarMode : 'hidden'}
        verticalTabs={settings.tabLayout === 'vertical'}
        miniAppRailVisible={miniAppRailVisible}
        hasUnreadReadLater={readLater.some((r) => !r.isRead)}
        hasPin={Boolean(storedPin)}
        detectedMediaCount={detectedMedia.length}
        dropShelfCount={dropShelfItems.length}
        activeProfileName={activeProfile.name}
        activeProfileSignedIn={Boolean(cloud.user)}
        activeProfilePhotoUrl={cloud.user?.photoURL}
        activeProfileInitials={activeProfile.avatarText || getInitials(activeProfile.name)}
        onClose={() => setMenuOpen(false)}
        onZoomChange={(next) => {
          const clamped = Math.min(150, Math.max(70, next));
          setZoomPercent(clamped);
          if (activeTab.url.startsWith('http')) {
            const dom = extractDomain(activeTab.url);
            if (dom) updateSiteRule(dom, { zoomPercent: clamped === 100 ? undefined : clamped });
          }
        }}
        onToggleDarkWeb={() => {
          const next = !darkWeb;
          setDarkWeb(next);
          if (activeTab.url.startsWith('http')) {
            const dom = extractDomain(activeTab.url);
            if (dom) updateSiteRule(dom, { darkWeb: next ? true : undefined });
          }
        }}
        onToggleFind={() => setFindOpen((v) => !v)}
        onToggleFocusMode={() => setFocusMode((v) => !v)}
        onToggleLiteMode={handleToggleLiteMode}
        onToggleCompactChrome={() => {
          const next = settings.density === 'compact' ? 'comfortable' : 'compact';
          void cloud.updateSettings({ density: next });
          showQuickToast(
            next === 'compact'
              ? 'Đã bật Giao diện siêu gọn — tối đa không gian đọc web'
              : 'Đã chuyển về Giao diện tiêu chuẩn'
          );
        }}
        onCycleBookmarkBarMode={() => {
          const currentEffective = settings.showBookmarkBar ? bookmarkBarMode : 'hidden';
          const next: 'newtab' | 'always' | 'hidden' =
            currentEffective === 'newtab'
              ? 'always'
              : currentEffective === 'always'
              ? 'hidden'
              : 'newtab';
          setBookmarkBarMode(next);
          try {
            localStorage.setItem('imix_bookmark_bar_mode_v1', next);
          } catch {
            // ignore
          }
          void cloud.updateSettings({ showBookmarkBar: next !== 'hidden' });
          showQuickToast(
            next === 'always'
              ? 'Thanh Dấu trang: Luôn hiện'
              : next === 'newtab'
              ? 'Thanh Dấu trang: Chỉ hiện ở Tab mới (tự ẩn khi duyệt web)'
              : 'Thanh Dấu trang: Đã ẩn (nhấn Ctrl+Shift+B để mở lại)'
          );
        }}
        onToggleVerticalTabs={() =>
          cloud.updateSettings({
            tabLayout: settings.tabLayout === 'vertical' ? 'horizontal' : 'vertical',
          })
        }
        onToggleMiniAppRail={() => setMiniAppRailVisible((v) => !v)}
        onOpenPanel={(panel) => setSidePanel(sidePanel === panel ? null : panel)}
        onOpenDownloads={() => setDownloadsOpen(true)}
        onOpenSettings={openSettingsTab}
        onOpenNewTab={(incog) => createNewTab(incog)}
        onOpenWindowLabel={() => setWindowLabelOpen(true)}
        onOpenNewWindow={() => handleOpenNewWindow()}
        onOpenMediaDownloader={() => setMediaPopoverOpen(true)}
        onOpenSnippetsVault={() => setSnippetsOpen(true)}
        onOpenDropShelf={() => setDropShelfOpen(true)}
        onOpenPageTools={() => setPageToolsOpen(true)}
        onOpenProfileHub={() => setProfileHubOpen(true)}
        onOpenCommandPalette={() => setPaletteOpen(true)}
        onCaptureScreenshot={() => void handleCaptureScreenshot()}
        onPrintPage={handlePrintActivePage}
        onOpenDevTools={isElectronDesktop() ? handleOpenDevTools : undefined}
        onTriggerBossKey={() => setBossKeyOpen(true)}
        demoMode={demoMode}
        onToggleDemoMode={() => setDemoMode((v) => !v)}
        onOpenTempMail={() => setTempMailOpen(true)}
        onOpenTabPack={() => {
          setIncomingTabPack(null);
          setTabPackOpen(true);
        }}
        onOpenPomodoro={() => setPomodoroOpen(true)}
        onOpenBackup={() => setBackupModalOpen(true)}
        onOpenLanding={handleOpenLanding}
        windowLabel={windowLabel}
        onTriggerLock={handleTriggerLock}
      />

      {/* Unified Workspace Switcher & Taskbar Window Annotation Popover */}
      <WindowLabelPopover
        open={windowLabelOpen}
        label={windowLabel}
        color={windowLabelColor}
        isDesktop={isElectronDesktop()}
        workspaceId={workspaceId}
        workspaceTabCounts={{
          personal: tabs.filter((t) => t.workspaceId === 'personal').length,
          work: tabs.filter((t) => t.workspaceId === 'work').length,
          research: tabs.filter((t) => t.workspaceId === 'research').length,
        }}
        onSwitchWorkspace={switchWorkspace}
        onClose={() => setWindowLabelOpen(false)}
        onSave={handleSaveWindowLabel}
        onOpenNewWindow={handleOpenNewWindow}
      />

      {/* Built-in Media Sniffer & Downloader (Video / MP3) */}
      <MediaDownloaderPopover
        open={mediaPopoverOpen}
        activeUrl={activeTab.url}
        activeTitle={activeTab.title}
        activePartition={activeProfile.partition}
        detectedMedia={detectedMedia}
        onClose={() => setMediaPopoverOpen(false)}
        onOpenPip={setPipVideo}
        onClearDetected={() => setDetectedMedia([])}
      />

      {/* Streamlined Quick Tools Hub: Lite Mode, Render Switch, Screenshot, Clean Link, QR, & Collapsible Advanced Tools */}
      <PageToolsPopover
        open={pageToolsOpen}
        pageUrl={activeTab.url}
        pageTitle={activeTab.title}
        liteMode={Boolean(settings.liteMode)}
        renderMode={activeTab.renderMode}
        canSwitchRenderMode={
          Boolean(activePage && !activePage.youtube && !activePage.music) ||
          (isElectronDesktop() && /^https?:\/\//i.test(activeTab.url))
        }
        canUseLiveRender={Boolean(activePage?.canEmbedDirect || isElectronDesktop())}
        miniAppRailVisible={miniAppRailVisible}
        detectedMediaCount={detectedMedia.length}
        autoRefresh={autoRefreshMap[activeTab.id]}
        formDrafts={formDrafts}
        demoMode={demoMode}
        snoozedTabs={snoozedTabs}
        eyeCare={eyeCare}
        darkWeb={darkWeb}
        duplicateTabCount={duplicateTabCount}
        flashcardDueCount={flashcardDueCount}
        sessionContainerId={activeTab.sessionContainerId || 'default'}
        onChangeSessionContainer={handleChangeTabSession}
        onBilingualRead={handleBilingualRead}
        onOpenPageExtractor={() => setPageExtractorOpen(true)}
        onTriggerPinLock={handleTriggerLock}
        onOpenMorningBriefing={() => setMorningBriefingOpen(true)}
        onOpenScreenTime={() => setScreenTimeOpen(true)}
        onOpenAutofillVault={() => setAutofillVaultOpen(true)}
        onOpenEmailWriter={() => setSidePanel('writer')}
        mouseGesturesEnabled={mouseGesturesEnabled}
        onToggleMouseGestures={() => {
          setMouseGesturesEnabled((v) => {
            const next = !v;
            showQuickToast(
              next
                ? 'Đã bật Cử chỉ Chuột (Giữ chuột phải kéo ← → ↓→)'
                : 'Đã tắt Cử chỉ Chuột'
            );
            return next;
          });
        }}
        onClose={() => setPageToolsOpen(false)}
        onToggleLiteMode={handleToggleLiteMode}
        onUpdateEyeCare={(next) => {
          setEyeCare(next);
          if (next.mode === 'off') showQuickToast('Đã tắt bộ lọc bảo vệ mắt');
          else if (next.mode === 'schedule') showQuickToast('Bảo vệ mắt tự động: 19:00 – 06:00');
        }}
        onToggleDarkWeb={() => {
          const next = !darkWeb;
          setDarkWeb(next);
          if (activeTab.url.startsWith('http')) {
            const dom = extractDomain(activeTab.url);
            if (dom) updateSiteRule(dom, { darkWeb: next ? true : undefined });
          }
          showQuickToast(next ? 'Đã bật nền tối riêng cho trang này' : 'Đã tắt nền tối trang này');
        }}
        onCleanDuplicateTabs={cleanDuplicateTabs}
        onOpenFlashcards={() => setFlashcardsOpen(true)}
        onSleepBackgroundTabs={() => {
          const slept = sleepBackgroundTabs();
          showQuickToast(
            slept > 0 ? `Đã ngủ đông ${slept} tab nền để giải phóng RAM` : 'Không có tab nền nào cần ngủ đông'
          );
        }}
        onSelectRenderMode={(mode) => toggleRenderMode(activeTab.id, mode)}
        onCaptureScreenshot={() => void handleCaptureScreenshot()}
        onOpenMediaDownloader={() => setMediaPopoverOpen(true)}
        onToggleMiniAppRail={() => setMiniAppRailVisible((v) => !v)}
        onSetAutoRefresh={handleSetAutoRefresh}
        onBurnCurrentSite={handleBurnCurrentSite}
        onOpenQr={(url) => setQuickQr({ value: url, title: activeTab.title || 'Mã QR trang hiện tại' })}
        onTranslatePage={handleTranslateActivePage}
        onOpenSiteAsApp={handleOpenSiteAsApp}
        onTriggerBossKey={() => setBossKeyOpen(true)}
        onOpenTempMail={() => setTempMailOpen(true)}
        onToggleDemoMode={() => setDemoMode((v) => !v)}
        onOpenTabPack={() => {
          setIncomingTabPack(null);
          setTabPackOpen(true);
        }}
        onSnoozeCurrentTab={(preset) => handleSnoozeTab(activeTab.id, preset)}
        onWakeSnoozedTab={handleWakeSnoozedTab}
        onDeleteSnoozedTab={handleDeleteSnoozedTab}
        onPasteDraft={(text) => {
          handleInsertSnippetIntoPage(text);
          setPageToolsOpen(false);
        }}
        onDeleteDraft={(id) => {
          const next = formDrafts.filter((d) => d.id !== id);
          setFormDrafts(next);
          saveFormDrafts(next);
        }}
        onClearDrafts={() => {
          setFormDrafts([]);
          saveFormDrafts([]);
        }}
        onOpenAiDigest={(tab) => void handleOpenAiDigest(tab)}
        onOpenOfflineVault={() => setOfflineVaultOpen(true)}
        onSaveCurrentOffline={() => void handleSaveCurrentPageOffline()}
        offlineCount={offlineArticles.length}
        onToggleElementZapper={handleToggleElementZapper}
        zapperActive={zapperActive}
        zapperCount={activeZapperRules.length}
        onAddToListenQueue={() => void handleAddCurrentPageToListenQueue()}
        listenQueueCount={listenQueue.length}
        onOpenSendTab={() => setSendTabOpen(true)}
        onToggleVerticalTabs={() =>
          cloud.updateSettings({
            tabLayout: settings.tabLayout === 'vertical' ? 'horizontal' : 'vertical',
          })
        }
        verticalTabs={settings.tabLayout === 'vertical'}
        onOpenPomodoro={() => setPomodoroOpen(true)}
        pomodoroRunning={pomodoroRunning}
        onOpenBackup={() => setBackupModalOpen(true)}
      />

      {/* Eye-Care Blue-Light Warm Overlay (zero-interference pointer-events-none) */}
      {eyeCareActive && (
        <div
          aria-hidden="true"
          style={{
            backgroundColor: `rgba(255, 166, 62, ${(eyeCare.warmth * 0.0062).toFixed(3)})`,
            mixBlendMode: 'multiply',
          }}
          className="fixed inset-0 z-[9999] pointer-events-none transition-opacity duration-300"
        />
      )}

      {/* Sleek Floating Tab Hover Preview Card */}
      {hoveredTabPreview &&
        (() => {
          const previewTab = tabs.find((t) => t.id === hoveredTabPreview.tabId);
          if (!previewTab) return null;
          const domain = /^https?:\/\//i.test(previewTab.url)
            ? extractDomain(previewTab.url)
            : previewTab.url === 'imix://settings'
            ? 'Cài đặt iMix'
            : 'Tab mới iMix';
          return (
            <div
              style={{ left: hoveredTabPreview.x, top: hoveredTabPreview.y }}
              className="fixed z-50 w-68 rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-slate-200/90 dark:border-slate-700/80 shadow-2xl p-3 pointer-events-none text-slate-900 dark:text-slate-100"
            >
              <div className="flex items-start gap-2.5">
                <div className="mt-0.5 shrink-0">
                  <SiteFavicon
                    url={previewTab.url}
                    explicitSrc={previewTab.faviconUrl}
                    title={previewTab.title}
                    size="md"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold leading-snug line-clamp-2">
                    {demoMode && previewTab.id !== activeTab.id ? 'Tab riêng tư' : previewTab.title}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {domain}
                  </p>
                </div>
              </div>
              <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-[10px]">
                <span className="font-medium text-slate-500 dark:text-slate-400">
                  {previewTab.isSleeping
                    ? 'Đang ngủ đông (0 MB RAM)'
                    : previewTab.isMuted
                    ? 'Đã tắt tiếng'
                    : previewTab.isAudible
                    ? 'Đang phát âm thanh'
                    : previewTab.isLoading
                    ? 'Đang tải trang...'
                    : previewTab.adsBlockedCount > 0
                    ? `Đã chặn ${previewTab.adsBlockedCount} quảng cáo`
                    : 'Đang hoạt động'}
                </span>
                <span className="text-slate-400">Giữa chuột để đóng</span>
              </div>
            </div>
          );
        })()}

      {/* Lightweight Status Toast (Lite Mode / RAM Clean / Clipboard Notice) */}
      {quickToast && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 px-3.5 py-2 rounded-full bg-slate-900/95 dark:bg-slate-800 text-white text-xs font-medium shadow-xl border border-slate-700/80 flex items-center gap-2 pointer-events-none">
          <Zap className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>{quickToast}</span>
        </div>
      )}

      {/* Drop Shelf / Pinboard Drawer */}
      <DropShelfModal
        open={dropShelfOpen}
        items={dropShelfItems}
        currentPageUrl={activeTab.url}
        currentPageTitle={activeTab.title}
        onClose={() => setDropShelfOpen(false)}
        onAddItem={handleAddDropShelfItem}
        onRemoveItem={(id) => setDropShelfItems((prev) => prev.filter((i) => i.id !== id))}
        onClearAll={() => setDropShelfItems([])}
        onOpenUrl={(url) => createNewTab(false, url)}
      />

      {/* Offline Client-Side QR Code Generator & Clean URL Modal */}
      <QuickQrModal
        value={quickQr?.value || null}
        title={quickQr?.title}
        onClose={() => setQuickQr(null)}
      />

      {/* Boss Key Instant Neutral Decoy Screen (Alt+B) */}
      <BossKeyOverlay open={bossKeyOpen} onExit={() => setBossKeyOpen(false)} />

      {/* 1-Click Disposable Temp Mail & Auto-OTP Catcher */}
      <TempMailModal open={tempMailOpen} onClose={() => setTempMailOpen(false)} />

      {/* Shareable Tab Pack (.imix Playbook & ?pack= URL) */}
      <TabPackModal
        open={tabPackOpen}
        openTabs={workspaceTabs.map((t) => ({ id: t.id, title: t.title, url: t.url }))}
        incomingPack={incomingTabPack}
        onClose={() => {
          setTabPackOpen(false);
          setIncomingTabPack(null);
        }}
        onLaunchPack={handleLaunchTabPack}
      />

      {/* Demo & Screen-Share Privacy Curtain with Live Drawable Blur Masks (Alt+M) */}
      <DemoPrivacyOverlay active={demoMode} onExit={() => setDemoMode(false)} />

      {/* Arc-Style Shift+Click / Right-Click Little Preview */}
      <LittlePreviewModal
        url={littlePreviewUrl}
        activePartition={activeProfile.partition}
        onClose={() => setLittlePreviewUrl(null)}
        onOpenInNewTab={(url) => createNewTab(false, url)}
      />

      {/* Clipboard History & Reusable Snippets Vault (Alt+V) */}
      <SnippetsVaultModal
        open={snippetsOpen}
        snippets={snippets}
        clipboardHistory={clipboardHistory}
        onClose={() => setSnippetsOpen(false)}
        onAddSnippet={handleAddSnippet}
        onDeleteSnippet={handleDeleteSnippet}
        onClearClipboardHistory={() => setClipboardHistory([])}
        onCaptureClipboardNow={handleCaptureClipboardNow}
        onInsertIntoPage={handleInsertSnippetIntoPage}
      />

      {/* Subtle Auto-Routing / Watcher / Burner Toast */}
      {routingToast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-4 py-2 rounded-full bg-slate-900/95 text-white border border-slate-700 shadow-xl text-xs font-medium">
          <Route className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          <span>{routingToast}</span>
        </div>
      )}

      {/* Unified Smart Tab Search & Tab Organization Popover (Ctrl+Shift+A) */}
      <TabSearchPopover
        open={tabSearchOpen}
        tabs={tabs}
        activeTabId={activeTab.id}
        closedTabs={closedTabs}
        tabLayout={settings.tabLayout}
        canAutoGroup={workspaceTabs.filter((t) => t.url.startsWith('http')).length >= 2}
        duplicateTabCount={duplicateTabCount}
        onToggleTabLayout={() =>
          cloud.updateSettings({
            tabLayout: settings.tabLayout === 'vertical' ? 'horizontal' : 'vertical',
          })
        }
        onAutoGroupTabs={autoGroupTabsByDomain}
        onCleanDuplicateTabs={cleanDuplicateTabs}
        onClose={() => setTabSearchOpen(false)}
        onSelectTab={(tabId) => {
          selectTab(tabId);
          setTabSearchOpen(false);
        }}
        onCloseTab={closeTab}
        onToggleMuteTab={toggleTabMute}
        onCloseTabsByDomain={handleCloseTabsByDomain}
        onReopenClosedTab={handleReopenSpecificClosedTab}
      />

      {/* Quick Inline Bookmark Edit Modal */}
      {editingBookmark && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4"
          onClick={() => setEditingBookmark(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              const cleanTitle = editingBookmark.title.trim();
              const cleanUrl = editingBookmark.url.trim();
              if (!cleanTitle || !cleanUrl) return;
              void cloud.updateBookmark(editingBookmark.id, {
                title: cleanTitle,
                url: cleanUrl,
                folder: editingBookmark.folder.trim() || 'Lối tắt',
              });
              setEditingBookmark(null);
              showQuickToast(`Đã cập nhật dấu trang "${cleanTitle}"`);
            }}
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-5 space-y-3.5 text-slate-900 dark:text-slate-100"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold">Chỉnh sửa dấu trang</h3>
              <button
                type="button"
                onClick={() => setEditingBookmark(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2.5">
              <div>
                <label className="text-[11px] font-medium text-slate-500">Tên hiển thị</label>
                <input
                  type="text"
                  required
                  value={editingBookmark.title}
                  onChange={(e) =>
                    setEditingBookmark((prev) => (prev ? { ...prev, title: e.target.value } : null))
                  }
                  className="mt-1 w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                />
              </div>
              <div>
                <label className="text-[11px] font-medium text-slate-500">Đường dẫn (URL)</label>
                <input
                  type="url"
                  required
                  value={editingBookmark.url}
                  onChange={(e) =>
                    setEditingBookmark((prev) => (prev ? { ...prev, url: e.target.value } : null))
                  }
                  className="mt-1 w-full px-3 py-2 rounded-xl text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                />
              </div>
              <div>
                <label className="text-[11px] font-medium text-slate-500">
                  Thư mục (để "Lối tắt" sẽ nằm trực tiếp trên thanh; nhập tên khác để gom thành thư mục)
                </label>
                <input
                  type="text"
                  value={editingBookmark.folder}
                  onChange={(e) =>
                    setEditingBookmark((prev) => (prev ? { ...prev, folder: e.target.value } : null))
                  }
                  placeholder="VD: Lối tắt, Công việc, AI, Tài chính..."
                  className="mt-1 w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setEditingBookmark(null)}
                className="px-3.5 py-2 rounded-xl text-xs font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-sky-600 hover:bg-sky-700 text-white"
              >
                <Check className="w-3.5 h-3.5" />
                Lưu thay đổi
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Offline Reading Vault Modal (IndexedDB) */}
      <OfflineVaultModal
        open={offlineVaultOpen}
        isDark={isDarkUi}
        articles={offlineArticles}
        canSaveCurrentPage={/^https?:\/\//i.test(activeTab.url)}
        currentPageTitle={activeTab.title}
        savingCurrent={savingOffline}
        onClose={() => setOfflineVaultOpen(false)}
        onSaveCurrentPage={() => void handleSaveCurrentPageOffline()}
        onDeleteArticle={(id) => void handleDeleteOfflineArticle(id)}
        onOpenOriginalUrl={(url) => createNewTab(false, url)}
        onAddToListenQueue={(article) =>
          handleAddToListenQueueRaw(article.title, article.url, article.textContent)
        }
      />

      {/* AI Quick Digest & 1-Click Auto-Flashcards Modal */}
      <AiDigestModal
        open={aiDigestOpen}
        isDark={isDarkUi}
        initialTab={aiDigestTab}
        pageTitle={activeTab.title}
        pageUrl={activeTab.url}
        pageText={aiDigestText}
        onClose={() => setAiDigestOpen(false)}
        onSaveToNotes={(title, content) => {
          addQuickNote({
            title,
            content,
            sourceUrl: activeTab.url,
            sourceTitle: activeTab.title,
          });
          showQuickToast('Đã lưu bản tóm tắt vào Ghi chú');
        }}
        onAddToListenQueue={(title, url, text) => handleAddToListenQueueRaw(title, url, text)}
        onImportFlashcards={(items) => {
          for (const item of items) {
            handleAddFlashcard({
              frontEn: item.frontEn,
              backVi: item.backVi,
              phonetic: item.phonetic,
              exampleEn: item.exampleEn,
              deck: 'Từ web',
              sourceUrl: activeTab.url,
            });
          }
          showQuickToast(`Đã nhập ${items.length} thẻ vào Flashcards`);
        }}
      />

      {/* Send Tab to Synced Devices Popover */}
      <SendTabPopover
        open={sendTabOpen}
        isDark={isDarkUi}
        isSignedIn={Boolean(cloud.user)}
        currentDeviceId={cloud.currentDeviceId}
        devices={cloud.devices}
        incomingHandoffs={cloud.incomingTabHandoffs}
        activeTabTitle={activeTab.title}
        activeTabUrl={activeTab.url}
        onClose={() => setSendTabOpen(false)}
        onSendTab={async (targetDeviceId, title, url) => {
          const ok = await cloud.sendTabToDevice(targetDeviceId, title, url);
          if (ok) showQuickToast('Đã gửi tab sang thiết bị đã đồng bộ');
          return ok;
        }}
        onOpenIncomingTab={(item) => {
          createNewTab(false, item.url);
          void cloud.dismissTabHandoff(item.id);
        }}
        onDismissIncomingTab={(id) => void cloud.dismissTabHandoff(id)}
        onRequestSignIn={() => setProfileHubOpen(true)}
      />

      {/* Continuous Podcast-Style Listen Queue Bar */}
      <ListenQueueBar
        isDark={isDarkUi}
        items={listenQueue}
        onRemoveItem={(id) => setListenQueue((prev) => prev.filter((item) => item.id !== id))}
        onClearAll={() => setListenQueue([])}
      />

      {/* Incoming Tab Handoff Banner from another synced device */}
      {!showLanding && cloud.incomingTabHandoffs.length > 0 && (
        <div className="fixed top-24 right-4 z-[66] w-80 max-w-[calc(100vw-2rem)] rounded-2xl bg-slate-900/95 text-white border border-emerald-500/40 shadow-2xl p-3.5 backdrop-blur-md space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Send className="w-4 h-4 text-emerald-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-emerald-400">
                  Tab gửi từ {cloud.incomingTabHandoffs[0].fromDeviceName}
                </p>
                <p className="text-xs font-bold truncate">
                  {cloud.incomingTabHandoffs[0].title}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void cloud.dismissTabHandoff(cloud.incomingTabHandoffs[0].id)}
              className="p-1 rounded-lg text-slate-400 hover:text-white"
              aria-label="Bỏ qua"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => void cloud.dismissTabHandoff(cloud.incomingTabHandoffs[0].id)}
              className="px-2.5 py-1 rounded-lg text-xs bg-slate-800 hover:bg-slate-700 text-slate-300"
            >
              Bỏ qua
            </button>
            <button
              type="button"
              onClick={() => {
                const handoff = cloud.incomingTabHandoffs[0];
                createNewTab(false, handoff.url);
                void cloud.dismissTabHandoff(handoff.id);
              }}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Mở ngay
            </button>
          </div>
        </div>
      )}

      {/* Compact Integrated Pomodoro Focus Timer */}
      <PomodoroModal
        open={pomodoroOpen}
        phase={pomodoroPhase}
        preset={pomodoroPreset}
        secondsLeft={pomodoroSecondsLeft}
        running={pomodoroRunning}
        hideDistractions={pomodoroHideDistractions}
        completedToday={pomodoroCompletedToday}
        onClose={() => setPomodoroOpen(false)}
        onToggleRun={() => setPomodoroRunning((r) => !r)}
        onReset={() => {
          setPomodoroRunning(false);
          const cfg = POMODORO_PRESETS[pomodoroPreset];
          setPomodoroSecondsLeft((pomodoroPhase === 'focus' ? cfg.focusMin : cfg.breakMin) * 60);
        }}
        onSwitchPhase={(nextPhase) => {
          setPomodoroRunning(false);
          setPomodoroPhase(nextPhase);
          const cfg = POMODORO_PRESETS[pomodoroPreset];
          setPomodoroSecondsLeft((nextPhase === 'focus' ? cfg.focusMin : cfg.breakMin) * 60);
        }}
        onSelectPreset={(nextPreset) => {
          setPomodoroRunning(false);
          setPomodoroPreset(nextPreset);
          const cfg = POMODORO_PRESETS[nextPreset];
          setPomodoroSecondsLeft((pomodoroPhase === 'focus' ? cfg.focusMin : cfg.breakMin) * 60);
        }}
        onToggleHideDistractions={() => setPomodoroHideDistractions((v) => !v)}
      />

      {/* 1-Click Full Browser Backup & Restore (.imix-backup.json) */}
      <BackupRestoreModal
        open={backupModalOpen}
        counts={{
          bookmarks: cloud.bookmarks.length,
          flashcards: flashcards.length,
          notes: notes.length,
          autofillProfiles: autofillProfiles.length,
          zapperRules: backupModalOpen ? getLocalZapperRuleCount() : 0,
        }}
        onClose={() => setBackupModalOpen(false)}
        onExportBackup={handleExportBrowserBackup}
        onImportBackup={handleImportBrowserBackup}
      />

      <OfflineIndicator />

      {/* Flagship Product & Download Marketing Website for iMix Browser */}
      {showLanding && <LandingPage onLaunchBrowser={handleLaunchBrowser} />}
      </Suspense>
    </div>
  );
}
