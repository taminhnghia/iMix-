import React, { useState } from 'react';
import {
  AlarmClock,
  BellRing,
  Check,
  Copy,
  EyeOff,
  FileText,
  Flame,
  Mail,
  Package,
  Presentation,
  QrCode,
  RefreshCw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  cleanTrackingUrl,
  formatSnoozeTime,
  type FormDraftItem,
  type SnoozedTabItem,
  type SnoozePresetId,
} from '../lib/powerTools';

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
  autoRefresh?: AutoRefreshConfig;
  formDrafts: FormDraftItem[];
  demoMode?: boolean;
  snoozedTabs?: SnoozedTabItem[];
  onClose: () => void;
  onSetAutoRefresh: (intervalSec: number, watchChanges: boolean) => void;
  onBurnCurrentSite: () => Promise<void>;
  onOpenQr: (url: string) => void;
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
}

const INTERVAL_OPTIONS: Array<{ sec: number; label: string }> = [
  { sec: 0, label: 'Tắt' },
  { sec: 10, label: '10s' },
  { sec: 30, label: '30s' },
  { sec: 60, label: '1 phút' },
  { sec: 300, label: '5 phút' },
];

export const PageToolsPopover: React.FC<PageToolsPopoverProps> = ({
  open,
  pageUrl,
  pageTitle,
  autoRefresh,
  formDrafts,
  demoMode = false,
  snoozedTabs = [],
  onClose,
  onSetAutoRefresh,
  onBurnCurrentSite,
  onOpenQr,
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
}) => {
  const [burning, setBurning] = useState(false);
  const [copiedClean, setCopiedClean] = useState(false);
  const [burnMessage, setBurnMessage] = useState<string | null>(null);
  const [copiedDraftId, setCopiedDraftId] = useState<string | null>(null);

  if (!open) return null;

  const isWeb = /^https?:\/\//i.test(pageUrl);
  const cleaned = isWeb ? cleanTrackingUrl(pageUrl) : { cleanUrl: pageUrl, removedCount: 0 };
  const activeInterval = autoRefresh?.intervalSec || 0;
  const watchChanges = Boolean(autoRefresh?.watchChanges);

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
      setBurnMessage('Đã đốt sạch cookie & bộ nhớ đệm riêng của trang này!');
      setTimeout(() => setBurnMessage(null), 2600);
    } finally {
      setBurning(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="fixed top-20 right-14 w-[350px] max-w-[calc(100vw-1.5rem)] max-h-[calc(100vh-5.5rem)] flex flex-col rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-slate-200/90 dark:border-slate-700/80 shadow-2xl overflow-hidden text-slate-900 dark:text-slate-100"
      >
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 text-sky-500 shrink-0" />
            <div className="min-w-0">
              <h3 className="font-display text-xs font-semibold truncate">Công cụ Trang & Bảo vệ</h3>
              <p className="text-[10px] text-slate-500 truncate">{pageTitle || 'Tab hiện tại'}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-3">
          {/* 1. Auto-Refresh & Page Change Watcher */}
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                <RefreshCw className={`w-3.5 h-3.5 text-sky-500 ${activeInterval > 0 ? 'animate-spin' : ''}`} />
                Tự động F5 & Theo dõi biến động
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
            <label className="flex items-center justify-between gap-2 pt-1 cursor-pointer">
              <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                <BellRing className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                Phát chuông & báo khi trang thay đổi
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

          {/* 2. Quick Actions: Clean Link, QR Code, Site Burner, Boss Key */}
          <div className="grid grid-cols-2 gap-1.5">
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
                  {copiedClean ? 'Đã chép link sạch!' : 'Chép Link Sạch'}
                </p>
                <p className="text-[10px] text-slate-500 truncate">
                  {cleaned.removedCount > 0 ? `Cắt ${cleaned.removedCount} mã theo dõi` : 'Không dính utm/fbclid'}
                </p>
              </div>
            </button>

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
                <p className="text-[11px] font-semibold truncate">Mã QR trang này</p>
                <p className="text-[10px] text-slate-500 truncate">Quét mở sang ĐT</p>
              </div>
            </button>

            <button
              type="button"
              disabled={!isWeb || burning}
              onClick={() => void handleBurn()}
              className="flex items-center gap-2 p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/15 text-left disabled:opacity-40 transition-colors"
            >
              <Flame className="w-4 h-4 text-rose-500 shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-rose-700 dark:text-rose-300 truncate">
                  {burning ? 'Đang đốt...' : 'Đốt sạch trang này'}
                </p>
                <p className="text-[10px] text-rose-600/80 dark:text-rose-400/80 truncate">
                  Xóa cookie riêng trang
                </p>
              </div>
            </button>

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

          {burnMessage && (
            <div className="px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
              {burnMessage}
            </div>
          )}

          {/* 2.5 Pro Power Features: Temp Mail OTP, Demo Privacy Curtain, Shareable Tab Pack */}
          {(onOpenTempMail || onToggleDemoMode || onOpenTabPack) && (
            <div className="grid grid-cols-1 gap-1.5">
              {onOpenTempMail && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenTempMail();
                  }}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-gradient-to-r from-sky-500/10 to-violet-500/10 border border-sky-500/25 hover:from-sky-500/15 hover:to-violet-500/15 text-left transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Mail className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold truncate">Email Ẩn Danh 1 Chạm & Tự bắt OTP</p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        Tạo mail phụ nhận mã xác thực, chống spam hộp thư chính
                      </p>
                    </div>
                  </div>
                </button>
              )}

              <div className="grid grid-cols-2 gap-1.5">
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
                        {demoMode ? 'Đang bật Demo' : 'Chia sẻ màn hình'}
                      </p>
                      <p className="text-[10px] text-slate-500 truncate">Che tab & vẽ ô mờ · Alt+M</p>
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
                      <p className="text-[10px] text-slate-500 truncate">Xuất/mở bộ tab 1 chạm</p>
                    </div>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* 2.8 Tab Snooze Scheduler & Active Snoozed List */}
          {onSnoozeCurrentTab && (
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                  <AlarmClock className="w-3.5 h-3.5 text-amber-500" />
                  Hẹn giờ đóng & mở lại Tab (Snooze)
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
                <div className="space-y-1 pt-1 max-h-32 overflow-y-auto">
                  {snoozedTabs.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-700/70"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-medium truncate">{item.title}</p>
                        <p className="text-[10px] text-amber-600 dark:text-amber-400 font-medium">
                          ⏰ {formatSnoozeTime(item.wakeAtMs)}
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

          {/* 3. Auto Form Recovery Drafts */}
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                <FileText className="w-3.5 h-3.5 text-emerald-500" />
                Khôi phục bản nháp Form ({formDrafts.length})
              </span>
              {formDrafts.length > 0 && (
                <button
                  type="button"
                  onClick={onClearDrafts}
                  className="text-[10px] text-rose-500 hover:underline"
                >
                  Xóa hết
                </button>
              )}
            </div>

            {formDrafts.length === 0 ? (
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                Tự động giữ bản nháp khi bạn gõ nội dung dài trên web (không bao giờ lưu mật khẩu) để lỡ đóng nhầm tab vẫn lấy lại được.
              </p>
            ) : (
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {formDrafts.slice(0, 6).map((draft) => (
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
                          {copiedDraftId === draft.id ? 'Đã dán/chép' : 'Khôi phục'}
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
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
