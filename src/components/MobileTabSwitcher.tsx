import React, { useMemo, useState } from 'react';
import { EyeOff, Globe, Plus, Trash2, X } from 'lucide-react';
import type { BrowserTab } from '../types/browser';
import { extractDomain } from '../lib/browserData';
import { SiteFavicon } from './SiteFavicon';

interface MobileTabSwitcherProps {
  open: boolean;
  tabs: BrowserTab[];
  activeTabId: string;
  onClose: () => void;
  onSelectTab: (tabId: string) => void;
  onCloseTab: (tabId: string) => void;
  onNewTab: (incognito: boolean) => void;
  onCloseAllInMode: (incognito: boolean) => void;
}

export const MobileTabSwitcher: React.FC<MobileTabSwitcherProps> = ({
  open,
  tabs,
  activeTabId,
  onClose,
  onSelectTab,
  onCloseTab,
  onNewTab,
  onCloseAllInMode,
}) => {
  const activeTab = tabs.find((t) => t.id === activeTabId);
  const [mode, setMode] = useState<'normal' | 'incognito'>(
    activeTab?.isIncognito ? 'incognito' : 'normal'
  );

  const normalTabs = useMemo(() => tabs.filter((t) => !t.isIncognito), [tabs]);
  const incognitoTabs = useMemo(() => tabs.filter((t) => t.isIncognito), [tabs]);
  const visibleTabs = mode === 'incognito' ? incognitoTabs : normalTabs;

  if (!open) return null;

  return (
    <div
      className={`md:hidden fixed inset-0 z-50 flex flex-col pt-safe ${
        mode === 'incognito'
          ? 'bg-[#120F1C] text-slate-100'
          : 'bg-slate-100 dark:bg-[#0B1120] text-slate-900 dark:text-slate-100'
      }`}
    >
      {/* Top Segmented Switcher: Normal Tabs vs Incognito Tabs */}
      <div className="px-3.5 py-2.5 flex items-center justify-between gap-2 border-b border-slate-200/80 dark:border-slate-800 shrink-0">
        <div
          className={`flex items-center p-1 rounded-2xl ${
            mode === 'incognito'
              ? 'bg-white/10'
              : 'bg-slate-200/80 dark:bg-slate-900'
          }`}
        >
          <button
            type="button"
            onClick={() => setMode('normal')}
            className={`min-h-[36px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              mode === 'normal'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Thẻ ({normalTabs.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('incognito')}
            className={`min-h-[36px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              mode === 'incognito'
                ? 'bg-violet-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <EyeOff className="w-3.5 h-3.5" />
            <span>Ẩn danh ({incognitoTabs.length})</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="min-h-[44px] px-3 rounded-xl text-sm font-semibold text-sky-600 dark:text-sky-400 hover:bg-sky-500/10"
        >
          Xong
        </button>
      </div>

      {/* 2-Column Chrome Mobile Tab Preview Grid */}
      <div className="flex-1 overflow-y-auto p-3.5">
        {visibleTabs.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-6 space-y-3">
            <div
              className={`w-14 h-14 rounded-3xl flex items-center justify-center ${
                mode === 'incognito'
                  ? 'bg-violet-500/15 text-violet-300'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
              }`}
            >
              {mode === 'incognito' ? (
                <EyeOff className="w-7 h-7" />
              ) : (
                <Globe className="w-7 h-7" />
              )}
            </div>
            <p className="text-sm font-medium">
              {mode === 'incognito' ? 'Chưa có tab Ẩn danh nào đang mở' : 'Chưa có tab nào'}
            </p>
            <button
              type="button"
              onClick={() => {
                onNewTab(mode === 'incognito');
                onClose();
              }}
              className={`min-h-[44px] px-5 rounded-full text-xs font-semibold text-white ${
                mode === 'incognito' ? 'bg-violet-600 hover:bg-violet-500' : 'bg-sky-600 hover:bg-sky-700'
              }`}
            >
              {mode === 'incognito' ? 'Mở tab Ẩn danh mới' : 'Mở tab mới'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {visibleTabs.map((tab) => {
              const isActive = tab.id === activeTabId;
              const isNewTab =
                tab.url === 'imix://newtab' ||
                tab.url === 'kairo://newtab' ||
                tab.url === 'veloce://newtab';
              const domain = isNewTab ? 'imix.asia' : extractDomain(tab.url) || tab.url;

              return (
                <div
                  key={tab.id}
                  onClick={() => {
                    onSelectTab(tab.id);
                    onClose();
                  }}
                  className={`rounded-2xl overflow-hidden border transition-all cursor-pointer flex flex-col h-44 ${
                    isActive
                      ? mode === 'incognito'
                        ? 'border-violet-400 ring-2 ring-violet-500/40 bg-[#1D182E]'
                        : 'border-sky-500 ring-2 ring-sky-500/30 bg-white dark:bg-slate-900'
                      : mode === 'incognito'
                      ? 'border-white/10 bg-[#1A1628]'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                  }`}
                >
                  {/* Card Header */}
                  <div
                    className={`px-2.5 py-2 flex items-center gap-1.5 border-b ${
                      mode === 'incognito'
                        ? 'border-white/10 bg-white/5'
                        : 'border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/50'
                    }`}
                  >
                    {tab.isIncognito ? (
                      <EyeOff className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                    ) : (
                      <SiteFavicon
                        url={tab.url}
                        explicitSrc={tab.faviconUrl}
                        title={tab.title}
                        size="sm"
                      />
                    )}
                    <span className="text-xs font-semibold truncate flex-1">{tab.title}</span>
                    <button
                      type="button"
                      aria-label={`Đóng tab ${tab.title}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onCloseTab(tab.id);
                      }}
                      className="w-7 h-7 -mr-1 rounded-full flex items-center justify-center text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Card Visual Body */}
                  <div className="flex-1 p-3 flex flex-col justify-between overflow-hidden">
                    <div className="space-y-1">
                      <p className="text-[11px] font-mono text-slate-400 truncate">{domain}</p>
                      <p className="text-xs leading-snug line-clamp-3 opacity-80">
                        {isNewTab
                          ? tab.isIncognito
                            ? 'Phiên duyệt Ẩn danh không lưu dấu vết.'
                            : 'Trang chủ iMix · Truy cập nhanh, Flashcards & Bảng tin.'
                          : tab.pageContent?.description || tab.title}
                      </p>
                    </div>
                    {isActive && (
                      <span
                        className={`text-[10px] font-semibold ${
                          mode === 'incognito' ? 'text-violet-300' : 'text-sky-600 dark:text-sky-400'
                        }`}
                      >
                        Đang xem
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom Switcher Bar */}
      <div
        className={`px-4 pt-2 pb-safe border-t flex items-center justify-between gap-3 shrink-0 ${
          mode === 'incognito'
            ? 'border-white/10 bg-[#171326]'
            : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
        }`}
      >
        <button
          type="button"
          disabled={visibleTabs.length === 0}
          onClick={() => onCloseAllInMode(mode === 'incognito')}
          className="min-h-[44px] px-3 rounded-xl inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 disabled:opacity-35 hover:bg-rose-500/10"
        >
          <Trash2 className="w-4 h-4" />
          Đóng hết
        </button>

        <button
          type="button"
          onClick={() => {
            onNewTab(mode === 'incognito');
            onClose();
          }}
          className={`min-h-[44px] px-5 rounded-full inline-flex items-center gap-1.5 text-xs font-semibold text-white shadow-sm ${
            mode === 'incognito'
              ? 'bg-violet-600 hover:bg-violet-500'
              : 'bg-sky-600 hover:bg-sky-700'
          }`}
        >
          <Plus className="w-4 h-4" />
          {mode === 'incognito' ? 'Tab Ẩn danh mới' : 'Tab mới'}
        </button>

        <button
          type="button"
          onClick={onClose}
          className="min-h-[44px] px-3 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          Quay lại
        </button>
      </div>
    </div>
  );
};
