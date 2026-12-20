import React, { useRef } from 'react';
import { ArrowLeft, ArrowRight, Plus, Sparkles } from 'lucide-react';

interface MobileBottomBarProps {
  canGoBack: boolean;
  canGoForward: boolean;
  tabCount: number;
  isIncognito: boolean;
  onGoBack: () => void;
  onGoForward: () => void;
  onNewTab: () => void;
  onOpenTabSwitcher: () => void;
  onOpenToolsMenu: () => void;
  onPrevTab?: () => void;
  onNextTab?: () => void;
  hidden?: boolean;
}

export const MobileBottomBar: React.FC<MobileBottomBarProps> = ({
  canGoBack,
  canGoForward,
  tabCount,
  isIncognito,
  onGoBack,
  onGoForward,
  onNewTab,
  onOpenTabSwitcher,
  onOpenToolsMenu,
  onPrevTab,
  onNextTab,
  hidden = false,
}) => {
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const handleTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    const t = e.touches[0];
    if (!t) return;
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || tabCount <= 1) return;
    const t = e.changedTouches[0];
    if (!t) return;
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0) {
        onNextTab?.();
      } else {
        onPrevTab?.();
      }
    }
  };

  return (
    <nav
      aria-label="Điều hướng trình duyệt di động"
      aria-hidden={hidden}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className={`md:hidden shrink-0 z-30 backdrop-blur-xl px-2 touch-pan-y will-change-transform transition-[max-height,opacity,transform,padding,border-color] duration-250 ease-out ${
        hidden
          ? 'max-h-0 pt-0 pb-0 border-t-0 opacity-0 translate-y-full pointer-events-none overflow-hidden'
          : 'max-h-24 pt-1.5 pb-safe border-t opacity-100 translate-y-0'
      } ${
        isIncognito
          ? 'bg-[#171326]/95 border-violet-500/20 text-slate-100'
          : 'bg-white/92 dark:bg-slate-900/92 border-slate-200/80 dark:border-slate-800 text-slate-800 dark:text-slate-100'
      }`}
    >
      <div className="grid grid-cols-5 items-center gap-1 max-w-lg mx-auto">
        <button
          type="button"
          onClick={onGoBack}
          disabled={!canGoBack}
          aria-label="Quay lại"
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-2xl active:scale-95 transition-transform disabled:opacity-30 hover:bg-slate-100 dark:hover:bg-slate-800/80"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={onGoForward}
          disabled={!canGoForward}
          aria-label="Tiến tới"
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-2xl active:scale-95 transition-transform disabled:opacity-30 hover:bg-slate-100 dark:hover:bg-slate-800/80"
        >
          <ArrowRight className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={onNewTab}
          aria-label="Mở tab mới"
          className={`min-h-[44px] min-w-[44px] mx-auto px-4 flex items-center justify-center rounded-full active:scale-95 transition-transform ${
            isIncognito
              ? 'bg-violet-600/30 text-violet-100 hover:bg-violet-600/45'
              : 'bg-slate-200/85 dark:bg-slate-800 text-slate-900 dark:text-white hover:bg-slate-300/80 dark:hover:bg-slate-700'
          }`}
        >
          <Plus className="w-5 h-5 stroke-[2.25]" />
        </button>

        <button
          type="button"
          onClick={onOpenTabSwitcher}
          aria-label={`Chuyển tab (${tabCount} tab đang mở)`}
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-2xl active:scale-95 transition-transform hover:bg-slate-100 dark:hover:bg-slate-800/80"
        >
          <span
            className={`min-w-[24px] h-[24px] px-1 rounded-[7px] border-[1.8px] flex items-center justify-center text-[11px] font-bold tabular-nums leading-none ${
              isIncognito
                ? 'border-violet-300 text-violet-100'
                : 'border-slate-700 dark:border-slate-200 text-slate-800 dark:text-slate-100'
            }`}
          >
            {tabCount > 99 ? '99+' : tabCount}
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenToolsMenu}
          aria-label="Công cụ & Menu"
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-2xl active:scale-95 transition-transform hover:bg-slate-100 dark:hover:bg-slate-800/80"
        >
          <Sparkles className={`w-5 h-5 ${isIncognito ? 'text-violet-300' : 'text-sky-600 dark:text-sky-400'}`} />
        </button>
      </div>
    </nav>
  );
};
