import React, { useMemo } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Briefcase,
  Clock,
  GraduationCap,
  RotateCcw,
  Tv,
  X,
} from 'lucide-react';
import {
  CATEGORY_META,
  computeDayBreakdown,
  formatDurationShort,
  getTodayStamp,
  type ScreenTimeCategory,
  type ScreenTimeStore,
} from '../lib/screenTime';

interface ScreenTimeModalProps {
  open: boolean;
  store: ScreenTimeStore;
  onClose: () => void;
  onUpdateStore: (next: ScreenTimeStore) => void;
}

export const ScreenTimeModal: React.FC<ScreenTimeModalProps> = ({
  open,
  store,
  onClose,
  onUpdateStore,
}) => {
  const todayStamp = getTodayStamp();
  const todayStats = useMemo(
    () => computeDayBreakdown(store.days[todayStamp], store.overrides),
    [store.days, store.overrides, todayStamp]
  );

  const last7Days = useMemo(() => {
    const list: Array<{
      date: string;
      shortLabel: string;
      workStudySec: number;
      entertainmentSec: number;
      otherSec: number;
      totalSec: number;
    }> = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(Date.now() - i * 86_400_000);
      const stamp = getTodayStamp(d);
      const bd = computeDayBreakdown(store.days[stamp], store.overrides);
      const weekday = i === 0 ? 'Hôm nay' : ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][d.getDay()];
      list.push({
        date: stamp,
        shortLabel: weekday,
        workStudySec: bd.byCategory.work + bd.byCategory.study,
        entertainmentSec: bd.byCategory.entertainment,
        otherSec: bd.byCategory.other,
        totalSec: bd.totalSeconds,
      });
    }
    return list;
  }, [store.days, store.overrides]);

  if (!open) return null;

  const productiveSeconds = todayStats.byCategory.work + todayStats.byCategory.study;
  const focusRatio =
    todayStats.totalSeconds > 0
      ? Math.round((productiveSeconds / todayStats.totalSeconds) * 100)
      : 100;
  const entertainmentMinutes = Math.round(todayStats.byCategory.entertainment / 60);
  const limitExceeded =
    store.limitEnabled && entertainmentMinutes >= store.entertainmentLimitMinutes;
  const maxWeekSec = Math.max(600, ...last7Days.map((d) => d.totalSec));

  const handleReclassify = (domain: string, category: ScreenTimeCategory) => {
    onUpdateStore({
      ...store,
      overrides: {
        ...store.overrides,
        [domain]: category,
      },
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden text-slate-900 dark:text-slate-100"
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0">
              <BarChart3 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display text-sm font-semibold">
                Thống kê Thời gian & Hiệu suất (Screen Time)
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Tự phân loại Công việc · Học tập · Giải trí ngay trên thiết bị (không gửi lên máy chủ)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                onUpdateStore({
                  ...store,
                  days: { ...store.days, [todayStamp]: { date: todayStamp, domains: {} } },
                })
              }
              title="Đặt lại bộ đếm hôm nay"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Đặt lại hôm nay
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
            <div className="rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                Tổng hôm nay
              </div>
              <p className="font-display text-lg font-bold mt-1">
                {formatDurationShort(todayStats.totalSeconds)}
              </p>
            </div>

            <div className="rounded-xl bg-sky-50/70 dark:bg-sky-500/10 border border-sky-200/70 dark:border-sky-500/20 p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] text-sky-700 dark:text-sky-300">
                <Briefcase className="w-3.5 h-3.5" />
                Công việc
              </div>
              <p className="font-display text-lg font-bold text-sky-700 dark:text-sky-300 mt-1">
                {formatDurationShort(todayStats.byCategory.work)}
              </p>
            </div>

            <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200/70 dark:border-emerald-500/20 p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] text-emerald-700 dark:text-emerald-300">
                <GraduationCap className="w-3.5 h-3.5" />
                Học tập · Tập trung
              </div>
              <p className="font-display text-lg font-bold text-emerald-700 dark:text-emerald-300 mt-1">
                {focusRatio}%
              </p>
            </div>

            <div
              className={`rounded-xl border p-3.5 ${
                limitExceeded
                  ? 'bg-rose-500/15 border-rose-500/40'
                  : 'bg-rose-50/50 dark:bg-rose-500/10 border-rose-200/60 dark:border-rose-500/20'
              }`}
            >
              <div className="flex items-center gap-1.5 text-[11px] text-rose-700 dark:text-rose-300">
                <Tv className="w-3.5 h-3.5" />
                Giải trí / Hạn mức
              </div>
              <p className="font-display text-lg font-bold text-rose-700 dark:text-rose-300 mt-1">
                {entertainmentMinutes}p / {store.entertainmentLimitMinutes}p
              </p>
            </div>
          </div>

          {/* Stacked Proportion Bar */}
          {todayStats.totalSeconds > 0 && (
            <div className="space-y-1.5">
              <div className="h-3 w-full rounded-full overflow-hidden flex bg-slate-100 dark:bg-slate-800">
                {(['work', 'study', 'entertainment', 'other'] as ScreenTimeCategory[]).map((cat) => {
                  const pct = (todayStats.byCategory[cat] / todayStats.totalSeconds) * 100;
                  if (pct <= 0) return null;
                  return (
                    <div
                      key={cat}
                      style={{ width: `${pct}%` }}
                      className={`${CATEGORY_META[cat].colorClass} transition-all`}
                      title={`${CATEGORY_META[cat].label}: ${formatDurationShort(todayStats.byCategory[cat])}`}
                    />
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500 dark:text-slate-400">
                {(['work', 'study', 'entertainment', 'other'] as ScreenTimeCategory[]).map((cat) => (
                  <span key={cat} className="inline-flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${CATEGORY_META[cat].colorClass}`} />
                    {CATEGORY_META[cat].label}: {formatDurationShort(todayStats.byCategory[cat])}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Entertainment Daily Limit Controls */}
          <div className="rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <AlertTriangle
                className={`w-4 h-4 shrink-0 ${limitExceeded ? 'text-rose-500' : 'text-amber-500'}`}
              />
              <div>
                <p className="text-xs font-semibold">
                  Hạn mức web Giải trí mỗi ngày (YouTube, Facebook, TikTok…)
                </p>
                <p className="text-[11px] text-slate-500">
                  Hiện thanh nhắc nhẹ nhàng khi dùng vượt {store.entertainmentLimitMinutes} phút/ngày.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <input
                type="range"
                min={15}
                max={180}
                step={15}
                value={store.entertainmentLimitMinutes}
                onChange={(e) =>
                  onUpdateStore({ ...store, entertainmentLimitMinutes: Number(e.target.value) })
                }
                className="w-28 accent-rose-500"
              />
              <span className="text-xs font-mono font-semibold w-10 text-right tabular-nums">
                {store.entertainmentLimitMinutes}p
              </span>
              <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={store.limitEnabled}
                  onChange={(e) => onUpdateStore({ ...store, limitEnabled: e.target.checked })}
                  className="accent-sky-600"
                />
                Bật
              </label>
            </div>
          </div>

          {/* 7-Day Activity Bar Chart */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Xu hướng 7 ngày gần đây (Xanh: Công việc & Học tập · Đỏ: Giải trí)
            </h3>
            <div className="grid grid-cols-7 gap-2 items-end h-28 pt-2">
              {last7Days.map((d) => {
                const wsHeight = Math.round((d.workStudySec / maxWeekSec) * 100);
                const entHeight = Math.round((d.entertainmentSec / maxWeekSec) * 100);
                const otherHeight = Math.round((d.otherSec / maxWeekSec) * 100);
                return (
                  <div key={d.date} className="flex flex-col items-center gap-1.5 h-full justify-end">
                    <div
                      className="w-full max-w-[34px] h-full flex flex-col justify-end rounded-t-lg overflow-hidden bg-slate-100 dark:bg-slate-800/70"
                      title={`${d.date}: Tổng ${formatDurationShort(d.totalSec)}`}
                    >
                      {otherHeight > 0 && (
                        <div style={{ height: `${otherHeight}%` }} className="bg-slate-400/70 w-full" />
                      )}
                      {entHeight > 0 && (
                        <div style={{ height: `${entHeight}%` }} className="bg-rose-500 w-full" />
                      )}
                      {wsHeight > 0 && (
                        <div style={{ height: `${wsHeight}%` }} className="bg-sky-500 w-full" />
                      )}
                    </div>
                    <span className="text-[10px] font-medium text-slate-500">{d.shortLabel}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Top Domains Today with Manual Re-Classification */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Chi tiết các trang web hôm nay (bấm nhãn để phân loại lại)
            </h3>
            {todayStats.topDomains.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center rounded-xl border border-dashed border-slate-200 dark:border-slate-800">
                Bắt đầu duyệt web vài giây, thống kê chi tiết sẽ tự động xuất hiện tại đây.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                {todayStats.topDomains.slice(0, 12).map((row) => (
                  <div
                    key={row.domain}
                    className="px-3.5 py-2.5 flex items-center justify-between gap-3 bg-white dark:bg-slate-900"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold truncate">{row.domain}</p>
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        {formatDurationShort(row.seconds)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {(['work', 'study', 'entertainment', 'other'] as ScreenTimeCategory[]).map(
                        (cat) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => handleReclassify(row.domain, cat)}
                            className={`px-2 py-1 rounded-md text-[10px] font-medium transition-colors ${
                              row.category === cat
                                ? CATEGORY_META[cat].badgeClass + ' font-semibold'
                                : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                          >
                            {CATEGORY_META[cat].label}
                          </button>
                        )
                      )}
                    </div>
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
