import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Clock,
  EyeOff,
  FolderKanban,
  Layers,
  Moon,
  PanelLeft,
  RotateCcw,
  Search,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { BrowserTab, ClosedTabRecord } from '../types/browser';
import { extractDomain } from '../lib/browserData';
import { SiteFavicon } from './SiteFavicon';

type TabSearchFilter = 'all' | 'audible' | 'sleeping' | 'incognito';

interface TabSearchPopoverProps {
  open: boolean;
  tabs: BrowserTab[];
  activeTabId: string;
  closedTabs: ClosedTabRecord[];
  tabLayout?: 'horizontal' | 'vertical';
  canAutoGroup?: boolean;
  duplicateTabCount?: number;
  onToggleTabLayout?: () => void;
  onAutoGroupTabs?: () => void;
  onCleanDuplicateTabs?: () => void;
  onClose: () => void;
  onSelectTab: (tabId: string) => void;
  onCloseTab: (tabId: string) => void;
  onToggleMuteTab: (tabId: string) => void;
  onCloseTabsByDomain: (domain: string) => void;
  onReopenClosedTab: (record: ClosedTabRecord) => void;
}

export const TabSearchPopover: React.FC<TabSearchPopoverProps> = ({
  open,
  tabs,
  activeTabId,
  closedTabs,
  tabLayout = 'horizontal',
  canAutoGroup = false,
  duplicateTabCount = 0,
  onToggleTabLayout,
  onAutoGroupTabs,
  onCleanDuplicateTabs,
  onClose,
  onSelectTab,
  onCloseTab,
  onToggleMuteTab,
  onCloseTabsByDomain,
  onReopenClosedTab,
}) => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<TabSearchFilter>('all');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setFilter('all');
      const timer = window.setTimeout(() => inputRef.current?.focus(), 20);
      return () => window.clearTimeout(timer);
    }
  }, [open]);

  const filteredTabs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tabs.filter((t) => {
      if (filter === 'audible' && !t.isAudible) return false;
      if (filter === 'sleeping' && !t.isSleeping) return false;
      if (filter === 'incognito' && !t.isIncognito) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.url.toLowerCase().includes(q) ||
        t.workspaceId.toLowerCase().includes(q)
      );
    });
  }, [tabs, query, filter]);

  const domainClusters = useMemo(() => {
    const counts = new Map<string, number>();
    tabs.forEach((t) => {
      if (!t.url.startsWith('http://') && !t.url.startsWith('https://')) return;
      const d = extractDomain(t.url);
      if (d) counts.set(d, (counts.get(d) || 0) + 1);
    });
    return Array.from(counts.entries())
      .filter(([, count]) => count >= 2)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
  }, [tabs]);

  if (!open) return null;

  const audibleCount = tabs.filter((t) => t.isAudible).length;
  const sleepingCount = tabs.filter((t) => t.isSleeping).length;
  const incognitoCount = tabs.filter((t) => t.isIncognito).length;

  return (
    <div className="fixed inset-0 z-50" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="fixed inset-x-0 bottom-0 md:inset-x-auto md:bottom-auto md:top-11 md:right-3 w-full md:w-[390px] max-h-[82dvh] md:max-h-[540px] flex flex-col rounded-t-3xl md:rounded-2xl bg-white/98 dark:bg-slate-900/98 backdrop-blur-xl border border-slate-200/90 dark:border-slate-700/80 shadow-2xl overflow-hidden text-slate-900 dark:text-slate-100 pb-safe md:pb-0"
      >
        <div className="md:hidden pt-2 pb-1 flex justify-center">
          <span className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        {/* Search Input Header */}
        <div className="px-3.5 py-3 border-b border-slate-200/90 dark:border-slate-800 space-y-2.5">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') onClose();
                  if (e.key === 'Enter' && filteredTabs[0]) {
                    onSelectTab(filteredTabs[0].id);
                    onClose();
                  }
                }}
                placeholder={`Tìm trong ${tabs.length} tab đang mở... (Ctrl+Shift+A)`}
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800/90 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              />
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng tìm tab"
              className="p-2 rounded-xl text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 text-[11px] font-medium overflow-x-auto no-scrollbar">
            {(
              [
                { id: 'all', label: `Tất cả (${tabs.length})` },
                { id: 'audible', label: `Âm thanh (${audibleCount})` },
                { id: 'sleeping', label: `Ngủ đông (${sleepingCount})` },
                { id: 'incognito', label: `Ẩn danh (${incognitoCount})` },
              ] as const
            ).map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => setFilter(chip.id)}
                className={`px-2.5 py-1 rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  filter === chip.id
                    ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-sky-400 shadow-xs font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>

          {/* Compact Quick Tab Actions (Moved off the horizontal tab strip to keep tabs spacious) */}
          {(onToggleTabLayout || (canAutoGroup && onAutoGroupTabs) || (duplicateTabCount > 0 && onCleanDuplicateTabs)) && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
              {onToggleTabLayout && (
                <button
                  type="button"
                  onClick={() => {
                    onToggleTabLayout();
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[11px] font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0 transition-colors"
                >
                  <PanelLeft className="w-3 h-3 text-sky-500" />
                  <span>{tabLayout === 'vertical' ? 'Tab ngang' : 'Tab dọc'}</span>
                </button>
              )}
              {canAutoGroup && onAutoGroupTabs && (
                <button
                  type="button"
                  onClick={() => {
                    onAutoGroupTabs();
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[11px] font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0 transition-colors"
                >
                  <FolderKanban className="w-3 h-3 text-blue-500" />
                  <span>Gom theo web</span>
                </button>
              )}
              {duplicateTabCount > 0 && onCleanDuplicateTabs && (
                <button
                  type="button"
                  onClick={() => {
                    onCleanDuplicateTabs();
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-[11px] font-semibold text-sky-700 dark:text-sky-300 whitespace-nowrap shrink-0 transition-colors"
                >
                  <Layers className="w-3 h-3" />
                  <span>Dọn {duplicateTabCount} trùng</span>
                </button>
              )}
            </div>
          )}

          {/* Quick Close-All-By-Domain Strip */}
          {domainClusters.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
              {domainClusters.map(([domain, count]) => (
                <button
                  key={domain}
                  type="button"
                  onClick={() => onCloseTabsByDomain(domain)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-rose-200/80 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-[11px] font-medium text-rose-700 dark:text-rose-300 whitespace-nowrap shrink-0 transition-colors"
                  title={`Đóng tất cả ${count} tab thuộc ${domain}`}
                >
                  <Trash2 className="w-3 h-3" />
                  <span>
                    Đóng {count} tab {domain}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Open Tabs List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          <div className="px-2 py-1 text-[11px] font-semibold text-slate-400 flex items-center justify-between">
            <span>Tab đang mở ({filteredTabs.length})</span>
            <span className="font-mono text-[10px]">Enter để mở</span>
          </div>

          {filteredTabs.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              Không tìm thấy tab phù hợp.
            </div>
          ) : (
            filteredTabs.map((tab) => {
              const isActive = tab.id === activeTabId;
              return (
                <div
                  key={tab.id}
                  onClick={() => {
                    onSelectTab(tab.id);
                    onClose();
                  }}
                  className={`group flex items-center gap-2.5 px-2.5 py-2 rounded-xl cursor-pointer transition-colors ${
                    isActive
                      ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-sky-300'
                      : 'hover:bg-slate-100 dark:hover:bg-slate-800/80'
                  }`}
                >
                  <div className="shrink-0">
                    {tab.isIncognito ? (
                      <EyeOff className="w-4 h-4 text-violet-500" />
                    ) : tab.isSleeping ? (
                      <Moon className="w-4 h-4 text-slate-400" />
                    ) : (
                      <SiteFavicon url={tab.url} title={tab.title} size="sm" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold truncate">{tab.title || 'Tab mới'}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {tab.url === 'imix://newtab' ? 'Trang chủ iMix' : extractDomain(tab.url) || tab.url}
                      {tab.isSleeping ? ' · Đang ngủ đông' : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {(tab.isAudible || tab.isMuted) && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleMuteTab(tab.id);
                        }}
                        title={tab.isMuted ? 'Bật tiếng tab' : 'Tắt tiếng tab'}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 dark:hover:text-sky-400 hover:bg-white dark:hover:bg-slate-900"
                      >
                        {tab.isMuted ? <VolumeX className="w-3.5 h-3.5 text-rose-500" /> : <Volume2 className="w-3.5 h-3.5 text-blue-500" />}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onCloseTab(tab.id);
                      }}
                      title="Đóng tab"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}

          {/* Recently Closed Tabs */}
          {closedTabs.length > 0 && !query.trim() && filter === 'all' && (
            <div className="pt-2 mt-2 border-t border-slate-200/80 dark:border-slate-800 space-y-1">
              <div className="px-2 py-1 text-[11px] font-semibold text-slate-400 flex items-center gap-1.5">
                <Clock className="w-3 h-3" />
                <span>Vừa đóng gần đây ({Math.min(closedTabs.length, 5)})</span>
              </div>
              {closedTabs.slice(0, 5).map((rec, idx) => (
                <button
                  key={`${rec.url}-${rec.closedAt}-${idx}`}
                  type="button"
                  onClick={() => {
                    onReopenClosedTab(rec);
                    onClose();
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-slate-700 dark:text-slate-200 truncate">
                      {rec.title || 'Tab đã đóng'}
                    </p>
                    <p className="text-[11px] text-slate-400 truncate">
                      {extractDomain(rec.url) || rec.url}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
