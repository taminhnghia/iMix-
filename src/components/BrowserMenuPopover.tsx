import React, { useEffect, useState } from 'react';
import {
  AppWindow,
  BatteryCharging,
  Bookmark,
  Camera,
  ChevronRight,
  Clapperboard,
  ClipboardList,
  Clock,
  Code2,
  Contrast,
  Download,
  EyeOff,
  FileArchive,
  Globe,
  KeyRound,
  Layers,
  Lock,
  Mail,
  Maximize2,
  Minimize2,
  Minus,
  Package,
  Palette,
  PanelLeft,
  PanelRight,
  Plus,
  Presentation,
  Printer,
  Puzzle,
  Search,
  Settings,
  Sparkles,
  Tag,
  Timer,
  Trash2,
  Zap,
} from 'lucide-react';
import type { SidePanelMode } from '../types/browser';
import { LanguageSwitcher, useLanguage } from '../contexts/LanguageContext';

export type BookmarkBarMode = 'newtab' | 'always' | 'hidden';

interface BrowserMenuPopoverProps {
  open: boolean;
  zoomPercent: number;
  darkWeb: boolean;
  liteMode: boolean;
  compactChrome?: boolean;
  bookmarkBarMode?: BookmarkBarMode;
  verticalTabs?: boolean;
  miniAppRailVisible: boolean;
  hasUnreadReadLater: boolean;
  hasPin: boolean;
  detectedMediaCount?: number;
  dropShelfCount?: number;
  activeProfileName?: string;
  activeProfileSignedIn?: boolean;
  activeProfilePhotoUrl?: string | null;
  activeProfileInitials?: string;
  onClose: () => void;
  onZoomChange: (next: number) => void;
  onToggleDarkWeb: () => void;
  onToggleFind: () => void;
  onToggleFocusMode: () => void;
  onToggleLiteMode: () => void;
  onToggleCompactChrome?: () => void;
  onCycleBookmarkBarMode?: () => void;
  onToggleVerticalTabs?: () => void;
  onToggleMiniAppRail: () => void;
  onOpenPanel: (panel: SidePanelMode) => void;
  onOpenDownloads: () => void;
  onOpenSettings: (section?: string) => void;
  onOpenNewTab: (incognito: boolean) => void;
  onOpenWindowLabel: () => void;
  onOpenNewWindow?: () => void;
  onOpenMediaDownloader: () => void;
  onOpenSnippetsVault: () => void;
  onOpenDropShelf?: () => void;
  onOpenPageTools?: () => void;
  onOpenProfileHub?: () => void;
  onOpenCommandPalette?: () => void;
  onCaptureScreenshot?: () => void;
  onPrintPage?: () => void;
  onOpenDevTools?: () => void;
  onTriggerBossKey?: () => void;
  demoMode?: boolean;
  onToggleDemoMode?: () => void;
  onOpenTempMail?: () => void;
  onOpenTabPack?: () => void;
  onOpenPomodoro?: () => void;
  onOpenBackup?: () => void;
  onOpenLanding?: () => void;
  windowLabel?: string;
  onTriggerLock: () => void;
}

export const BrowserMenuPopover: React.FC<BrowserMenuPopoverProps> = ({
  open,
  zoomPercent,
  darkWeb,
  liteMode,
  compactChrome = false,
  bookmarkBarMode = 'newtab',
  verticalTabs = false,
  miniAppRailVisible,
  hasUnreadReadLater,
  hasPin,
  detectedMediaCount = 0,
  dropShelfCount = 0,
  activeProfileName = 'Cá nhân',
  activeProfileSignedIn = false,
  activeProfilePhotoUrl,
  activeProfileInitials = 'K',
  onClose,
  onZoomChange,
  onToggleDarkWeb,
  onToggleFind,
  onToggleFocusMode,
  onToggleLiteMode,
  onToggleCompactChrome,
  onCycleBookmarkBarMode,
  onToggleVerticalTabs,
  onToggleMiniAppRail,
  onOpenPanel,
  onOpenDownloads,
  onOpenSettings,
  onOpenNewTab,
  onOpenWindowLabel,
  onOpenNewWindow,
  onOpenMediaDownloader,
  onOpenSnippetsVault,
  onOpenDropShelf,
  onOpenPageTools,
  onOpenProfileHub,
  onOpenCommandPalette,
  onCaptureScreenshot,
  onPrintPage,
  onOpenDevTools,
  onTriggerBossKey,
  demoMode = false,
  onToggleDemoMode,
  onOpenTempMail,
  onOpenTabPack,
  onOpenPomodoro,
  onOpenBackup,
  onOpenLanding,
  windowLabel,
  onTriggerLock,
}) => {
  const { t } = useLanguage();
  const [moreToolsOpen, setMoreToolsOpen] = useState(false);

  useEffect(() => {
    if (!open) setMoreToolsOpen(false);
  }, [open]);

  if (!open) return null;

  const run = (fn?: () => void) => {
    fn?.();
    onClose();
  };

  const rowBtn =
    'w-full px-3 py-2 flex items-center justify-between gap-2.5 text-left text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100/90 dark:hover:bg-slate-800/80 transition-colors';

  const bookmarkModeLabel =
    bookmarkBarMode === 'always'
      ? t('Luôn hiện', 'Always on')
      : bookmarkBarMode === 'newtab'
      ? t('Chỉ Tab mới', 'New Tab only')
      : t('Đang ẩn', 'Hidden');

  const moreToolsContent = (
    <div className="py-1.5 divide-y divide-slate-200/70 dark:divide-slate-800 max-h-[70vh] overflow-y-auto">
      <div className="py-1">
        {onCaptureScreenshot && (
          <button type="button" onClick={() => run(onCaptureScreenshot)} className={rowBtn}>
            <span className="inline-flex items-center gap-2.5">
              <Camera className="w-3.5 h-3.5 text-sky-500" />
              {t('Chụp màn hình & Chú thích', 'Screenshot & Annotate')}
            </span>
            <span className="text-[10px] font-mono text-slate-400">Ctrl+Shift+S</span>
          </button>
        )}
        <button type="button" onClick={() => run(onOpenMediaDownloader)} className={rowBtn}>
          <span className="inline-flex items-center gap-2.5">
            <Clapperboard className="w-3.5 h-3.5 text-emerald-500" />
            {t('Tải Video / MP3 tích hợp', 'Built-in Video / MP3 Saver')}
          </span>
          {detectedMediaCount > 0 ? (
            <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {detectedMediaCount}
            </span>
          ) : null}
        </button>
        <button type="button" onClick={() => run(onOpenSnippetsVault)} className={rowBtn}>
          <span className="inline-flex items-center gap-2.5">
            <ClipboardList className="w-3.5 h-3.5 text-sky-500" />
            {t('Kho Clipboard & Mẫu nhanh', 'Clipboard & Quick Snippets')}
          </span>
          <span className="text-[10px] font-mono text-slate-400">Alt+V</span>
        </button>
        {onOpenDropShelf && (
          <button type="button" onClick={() => run(onOpenDropShelf)} className={rowBtn}>
            <span className="inline-flex items-center gap-2.5">
              <Layers className="w-3.5 h-3.5 text-amber-500" />
              {t('Kệ Kéo-Thả Tạm (Drop Shelf)', 'Drop Shelf')}
            </span>
            {dropShelfCount > 0 ? (
              <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                {dropShelfCount}
              </span>
            ) : null}
          </button>
        )}
        {onPrintPage && (
          <button type="button" onClick={() => run(onPrintPage)} className={rowBtn}>
            <span className="inline-flex items-center gap-2.5">
              <Printer className="w-3.5 h-3.5 text-slate-500" />
              {t('In trang', 'Print Page')}
            </span>
            <span className="text-[10px] font-mono text-slate-400">Ctrl+P</span>
          </button>
        )}
        <button type="button" onClick={() => run(onToggleFind)} className={rowBtn}>
          <span className="inline-flex items-center gap-2.5">
            <Search className="w-3.5 h-3.5 text-slate-500" />
            {t('Tìm từ khóa trên trang', 'Find in Page')}
          </span>
          <span className="text-[10px] font-mono text-slate-400">Ctrl+F</span>
        </button>
      </div>

      <div className="py-1">
        {onOpenCommandPalette && (
          <button type="button" onClick={() => run(onOpenCommandPalette)} className={rowBtn}>
            <span className="inline-flex items-center gap-2.5">
              <Search className="w-3.5 h-3.5 text-sky-500" />
              {t('Bảng lệnh nhanh', 'Command Palette')}
            </span>
            <span className="text-[10px] font-mono text-slate-400">Ctrl+K</span>
          </button>
        )}
        {onToggleVerticalTabs && (
          <button type="button" onClick={() => run(onToggleVerticalTabs)} className={rowBtn}>
            <span className="inline-flex items-center gap-2.5">
              <PanelLeft className="w-3.5 h-3.5 text-indigo-500" />
              {verticalTabs
                ? t('Chuyển sang Tab ngang', 'Switch to Horizontal Tabs')
                : t('Chuyển sang Tab dọc', 'Switch to Vertical Tabs')}
            </span>
          </button>
        )}
        <button type="button" onClick={() => run(onOpenWindowLabel)} className={rowBtn}>
          <span className="inline-flex items-center gap-2.5">
            <Tag className="w-3.5 h-3.5 text-sky-500" />
            {t('Chú thích cửa sổ', 'Window Label')}
            {windowLabel ? ` (${windowLabel})` : ''}
          </span>
        </button>
        <button type="button" onClick={() => run(() => onOpenPanel('customize'))} className={rowBtn}>
          <span className="inline-flex items-center gap-2.5">
            <Palette className="w-3.5 h-3.5 text-sky-500" />
            {t('Giao diện & Hình nền', 'Appearance & Wallpaper')}
          </span>
        </button>
        <button type="button" onClick={() => run(onToggleDarkWeb)} className={rowBtn}>
          <span className="inline-flex items-center gap-2.5">
            <Contrast className="w-3.5 h-3.5 text-violet-500" />
            {t('Nền tối mọi trang web', 'Force Dark Mode')}
          </span>
          <span className="text-[10px] text-slate-400">{darkWeb ? t('Bật', 'On') : t('Tắt', 'Off')}</span>
        </button>
        <button type="button" onClick={() => run(onToggleLiteMode)} className={rowBtn}>
          <span className="inline-flex items-center gap-2.5">
            <Zap className="w-3.5 h-3.5 text-amber-500" />
            {t('Chế độ Siêu nhẹ (Lite)', 'Ultra-Lite Mode')}
          </span>
          <span className="text-[10px] text-slate-400">{liteMode ? t('Bật', 'On') : t('Tắt', 'Off')}</span>
        </button>
        <button type="button" onClick={() => run(onToggleMiniAppRail)} className={rowBtn}>
          <span className="inline-flex items-center gap-2.5">
            <PanelRight className="w-3.5 h-3.5 text-sky-500" />
            {t('Thanh Mini-App cạnh phải', 'Right Mini-App Rail')}
          </span>
          <span className="text-[10px] text-slate-400">
            {miniAppRailVisible ? t('Hiện', 'Shown') : t('Ẩn', 'Hidden')}
          </span>
        </button>
        <button type="button" onClick={() => run(() => onOpenSettings('extensions'))} className={rowBtn}>
          <span className="inline-flex items-center gap-2.5">
            <Puzzle className="w-3.5 h-3.5 text-violet-500" />
            {t('Tiện ích mở rộng', 'Extensions')}
          </span>
        </button>
      </div>

      <div className="py-1">
        <button type="button" onClick={() => run(() => onOpenPanel('performance'))} className={rowBtn}>
          <span className="inline-flex items-center gap-2.5">
            <BatteryCharging className="w-3.5 h-3.5 text-emerald-500" />
            {t('Hiệu suất & Quản lý tác vụ', 'Performance & Task Manager')}
          </span>
          <span className="text-[10px] font-mono text-slate-400">Shift+Esc</span>
        </button>
        {onToggleDemoMode && (
          <button type="button" onClick={() => run(onToggleDemoMode)} className={rowBtn}>
            <span className="inline-flex items-center gap-2.5">
              <Presentation className="w-3.5 h-3.5 text-emerald-500" />
              {t('Chia sẻ màn hình an toàn', 'Safe Screen-Share (Demo)')}
            </span>
            <span className="text-[10px] font-mono text-slate-400">
              {demoMode ? t('Đang bật', 'Active') : 'Alt+M'}
            </span>
          </button>
        )}
        {onOpenTempMail && (
          <button type="button" onClick={() => run(onOpenTempMail)} className={rowBtn}>
            <span className="inline-flex items-center gap-2.5">
              <Mail className="w-3.5 h-3.5 text-sky-500" />
              {t('Email Ẩn Danh & OTP', 'Temp Mail & OTP')}
            </span>
          </button>
        )}
        {onOpenTabPack && (
          <button type="button" onClick={() => run(onOpenTabPack)} className={rowBtn}>
            <span className="inline-flex items-center gap-2.5">
              <Package className="w-3.5 h-3.5 text-violet-500" />
              {t('Gói Tab Chia Sẻ (.imix)', 'Shareable Tab Packs (.imix)')}
            </span>
          </button>
        )}
        {onOpenPomodoro && (
          <button type="button" onClick={() => run(onOpenPomodoro)} className={rowBtn}>
            <span className="inline-flex items-center gap-2.5">
              <Timer className="w-3.5 h-3.5 text-rose-500" />
              {t('Hẹn giờ tập trung Pomodoro', 'Pomodoro Focus Timer')}
            </span>
            <span className="text-[10px] font-mono text-slate-400">/pomo</span>
          </button>
        )}
        {onOpenBackup && (
          <button type="button" onClick={() => run(onOpenBackup)} className={rowBtn}>
            <span className="inline-flex items-center gap-2.5">
              <FileArchive className="w-3.5 h-3.5 text-sky-500" />
              {t('Sao lưu & Khôi phục (.imix-backup)', 'Backup & Restore (.imix-backup)')}
            </span>
            <span className="text-[10px] font-mono text-slate-400">/backup</span>
          </button>
        )}
        {onTriggerBossKey && (
          <button type="button" onClick={() => run(onTriggerBossKey)} className={rowBtn}>
            <span className="inline-flex items-center gap-2.5">
              <EyeOff className="w-3.5 h-3.5 text-amber-500" />
              {t('Phím ẩn nhanh (Boss Key)', 'Boss Key Quick Hide')}
            </span>
            <span className="text-[10px] font-mono text-slate-400">Alt+B</span>
          </button>
        )}
        <button type="button" onClick={() => run(onTriggerLock)} className={rowBtn}>
          <span className="inline-flex items-center gap-2.5">
            <Lock className="w-3.5 h-3.5 text-amber-500" />
            {hasPin ? t('Khóa trình duyệt bằng PIN', 'Lock Browser with PIN') : t('Thiết lập mã PIN khóa', 'Set Browser PIN Lock')}
          </span>
          <span className="text-[10px] font-mono text-slate-400">Alt+L</span>
        </button>
        {onOpenDevTools && (
          <button type="button" onClick={() => run(onOpenDevTools)} className={rowBtn}>
            <span className="inline-flex items-center gap-2.5">
              <Code2 className="w-3.5 h-3.5 text-slate-500" />
              {t('Công cụ Nhà phát triển', 'Developer Tools')}
            </span>
            <span className="text-[10px] font-mono text-slate-400">Ctrl+Shift+I</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50" onClick={onClose}>
      {/* Desktop Flyout Submenu */}
      {moreToolsOpen && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="hidden md:block fixed top-20 right-[348px] w-[274px] rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-slate-200/90 dark:border-slate-700/80 shadow-2xl overflow-hidden text-slate-900 dark:text-slate-100"
        >
          {moreToolsContent}
        </div>
      )}

      {/* Streamlined 2-Section Main Overflow Menu */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="fixed top-20 right-3 w-[330px] max-w-[calc(100vw-1.5rem)] max-h-[calc(100vh-5.5rem)] flex flex-col rounded-2xl bg-slate-100/95 dark:bg-slate-950/95 backdrop-blur-xl border border-slate-200/90 dark:border-slate-700/80 shadow-2xl overflow-hidden text-slate-900 dark:text-slate-100"
      >
        {/* Top 3 Quick Tiles */}
        <div className="p-2.5 grid grid-cols-3 gap-2 shrink-0">
          <button
            type="button"
            onClick={() => run(() => onOpenNewTab(false))}
            className="flex flex-col items-center justify-center gap-1 py-2 px-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-2xs"
          >
            <Plus className="w-4 h-4 text-slate-700 dark:text-slate-200" />
            <span className="text-[11px] font-medium whitespace-nowrap">{t('Thẻ mới', 'New Tab')}</span>
          </button>

          <button
            type="button"
            onClick={() => run(() => (onOpenNewWindow ? onOpenNewWindow() : onOpenWindowLabel()))}
            className="flex flex-col items-center justify-center gap-1 py-2 px-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-2xs"
          >
            <AppWindow className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <span className="text-[11px] font-medium whitespace-nowrap">{t('Cửa sổ mới', 'New Window')}</span>
          </button>

          <button
            type="button"
            onClick={() => run(() => onOpenNewTab(true))}
            className="flex flex-col items-center justify-center gap-1 py-2 px-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:bg-violet-50 dark:hover:bg-violet-950/40 text-violet-700 dark:text-violet-300 transition-colors shadow-2xs"
          >
            <EyeOff className="w-4 h-4" />
            <span className="text-[11px] font-medium whitespace-nowrap">{t('Ẩn danh', 'Incognito')}</span>
          </button>
        </div>

        {/* 2 Clean Primary Sections */}
        <div className="flex-1 overflow-y-auto px-2.5 pb-2.5 space-y-2.5">
          {/* SECTION 1: ESSENTIALS */}
          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-2xs divide-y divide-slate-100 dark:divide-slate-800/80">
            <button
              type="button"
              onClick={() => run(onOpenProfileHub || (() => onOpenSettings('profiles')))}
              className="w-full px-3 py-2 flex items-center justify-between gap-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors"
            >
              <div className="flex items-center gap-2 min-w-0">
                <img
                  src={activeProfilePhotoUrl || '/imix-avatar.jpg?v=2'}
                  alt={activeProfileName || activeProfileInitials}
                  referrerPolicy="no-referrer"
                  className="w-6 h-6 rounded-full object-cover shrink-0 ring-1 ring-slate-200 dark:ring-slate-700"
                />
                <span className="text-xs font-semibold truncate">{activeProfileName}</span>
              </div>
              <div className="flex items-center gap-1 shrink-0 text-[11px] text-slate-500">
                <span>{activeProfileSignedIn ? t('Đồng bộ', 'Synced') : t('Cục bộ', 'Local')}</span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              </div>
            </button>

            <div className="py-1">
              <button type="button" onClick={() => run(() => onOpenPanel('bookmarks'))} className={rowBtn}>
                <span className="inline-flex items-center gap-2.5">
                  <Bookmark className="w-3.5 h-3.5 text-amber-500" />
                  {t('Dấu trang & Đọc sau', 'Bookmarks & Reading List')}
                  {hasUnreadReadLater ? ' ·' : ''}
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              </button>

              <button type="button" onClick={() => run(() => onOpenPanel('history'))} className={rowBtn}>
                <span className="inline-flex items-center gap-2.5">
                  <Clock className="w-3.5 h-3.5 text-slate-500" />
                  {t('Nhật ký duyệt web', 'Browsing History')}
                </span>
                <span className="text-[10px] font-mono text-slate-400">Ctrl+H</span>
              </button>

              <button type="button" onClick={() => run(onOpenDownloads)} className={rowBtn}>
                <span className="inline-flex items-center gap-2.5">
                  <Download className="w-3.5 h-3.5 text-sky-500" />
                  {t('Tệp đã tải xuống', 'Downloads')}
                </span>
                <span className="text-[10px] font-mono text-slate-400">Ctrl+J</span>
              </button>

              <button type="button" onClick={() => run(() => onOpenPanel('passwords'))} className={rowBtn}>
                <span className="inline-flex items-center gap-2.5">
                  <KeyRound className="w-3.5 h-3.5 text-emerald-500" />
                  {t('Mật khẩu & Tự điền', 'Passwords & Autofill')}
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              </button>

              <button type="button" onClick={() => run(() => onOpenSettings('privacy'))} className={rowBtn}>
                <span className="inline-flex items-center gap-2.5">
                  <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                  {t('Xóa dữ liệu duyệt web', 'Clear Browsing Data')}
                </span>
                <span className="text-[10px] font-mono text-slate-400">Ctrl+Shift+Del</span>
              </button>
            </div>
          </div>

          {/* SECTION 2: DISPLAY & MORE TOOLS */}
          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-2xs divide-y divide-slate-100 dark:divide-slate-800/80">
            {/* Compact Zoom + Fullscreen Strip */}
            <div className="px-3 py-1.5 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200">
                <Search className="w-3.5 h-3.5 text-slate-500" />
                {t('Thu phóng', 'Zoom')}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onZoomChange(Math.max(70, zoomPercent - 10))}
                  className="p-1 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onZoomChange(100)}
                  title={t('Đặt lại 100%', 'Reset to 100%')}
                  className="px-2 py-0.5 rounded-lg text-[11px] font-mono font-semibold tabular-nums hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  {zoomPercent}%
                </button>
                <button
                  type="button"
                  onClick={() => onZoomChange(Math.min(150, zoomPercent + 10))}
                  className="p-1 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700"
                >
                  <Plus className="w-3 h-3" />
                </button>
                <span className="h-4 w-px bg-slate-200 dark:bg-slate-700 mx-1" />
                <button
                  type="button"
                  onClick={() => run(onToggleFocusMode)}
                  title={t('Chế độ Tập trung toàn màn hình', 'Fullscreen Focus Mode')}
                  className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Language Switcher Row */}
            <div className="px-3 py-1.5 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-200">
                <Globe className="w-3.5 h-3.5 text-sky-500" />
                {t('Ngôn ngữ', 'Language')}
              </span>
              <LanguageSwitcher variant="menu" />
            </div>

            <div className="py-1">
              {onToggleCompactChrome && (
                <button type="button" onClick={() => run(onToggleCompactChrome)} className={rowBtn}>
                  <span className="inline-flex items-center gap-2.5">
                    <Minimize2 className="w-3.5 h-3.5 text-sky-500" />
                    {t('Giao diện siêu gọn', 'Compact UI')}
                  </span>
                  <span className="text-[11px] font-medium text-sky-600 dark:text-sky-400">
                    {compactChrome ? t('Đang bật', 'On') : t('Tắt', 'Off')}
                  </span>
                </button>
              )}

              {onCycleBookmarkBarMode && (
                <button type="button" onClick={() => run(onCycleBookmarkBarMode)} className={rowBtn}>
                  <span className="inline-flex items-center gap-2.5">
                    <Bookmark className="w-3.5 h-3.5 text-amber-500" />
                    {t('Thanh Dấu trang', 'Bookmarks Bar')}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {bookmarkModeLabel}
                  </span>
                </button>
              )}

              {onOpenPageTools && (
                <button type="button" onClick={() => run(onOpenPageTools)} className={rowBtn}>
                  <span className="inline-flex items-center gap-2.5">
                    <Sparkles className="w-3.5 h-3.5 text-sky-500" />
                    {t('Tiện ích nhanh (AI · Offline · Zapper)', 'Quick Tools (AI · Offline · Zapper)')}
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                </button>
              )}

              <button
                type="button"
                onMouseEnter={() => setMoreToolsOpen(true)}
                onClick={() => setMoreToolsOpen((v) => !v)}
                className={`${rowBtn} ${
                  moreToolsOpen ? 'bg-slate-100 dark:bg-slate-800 font-semibold' : ''
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <PanelLeft className="w-3.5 h-3.5 text-slate-500" />
                  {t('Công cụ nâng cao', 'More Tools')}
                </span>
                <ChevronRight
                  className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
                    moreToolsOpen ? 'rotate-90 md:rotate-0' : ''
                  }`}
                />
              </button>

              {moreToolsOpen && (
                <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
                  {moreToolsContent}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Pinned Footer */}
        <div className="px-3 py-2 border-t border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={() => run(() => onOpenSettings())}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-sky-600 hover:bg-sky-500 text-white transition-colors whitespace-nowrap"
          >
            <Settings className="w-3.5 h-3.5" />
            {t('Cài đặt', 'Settings')}
          </button>

          {onOpenLanding && (
            <button
              type="button"
              onClick={() => run(onOpenLanding)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium text-sky-700 dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/60 transition-colors whitespace-nowrap"
            >
              {t('Trang sản phẩm', 'Product Page')}
            </button>
          )}

          <button
            type="button"
            onClick={() => run(() => onOpenSettings('about'))}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            {t('Giới thiệu', 'About')}
          </button>
        </div>
      </div>
    </div>
  );
};
