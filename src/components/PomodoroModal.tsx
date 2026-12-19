import React from 'react';
import { Coffee, Flame, Pause, Play, RotateCcw, ShieldCheck, Timer, X } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

export type PomodoroPresetId = '25_5' | '50_10' | '15_3';

export const POMODORO_PRESETS: Record<
  PomodoroPresetId,
  { label: string; focusMin: number; breakMin: number }
> = {
  '25_5': { label: '25 / 5', focusMin: 25, breakMin: 5 },
  '50_10': { label: '50 / 10', focusMin: 50, breakMin: 10 },
  '15_3': { label: '15 / 3', focusMin: 15, breakMin: 3 },
};

export function playPomodoroChime(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.14 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.5);
    });
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 1200);
  } catch {
    // ignore audio block errors
  }
}

export function formatClockMMSS(totalSec: number): string {
  const clamped = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface PomodoroModalProps {
  open: boolean;
  phase: 'focus' | 'break';
  preset: PomodoroPresetId;
  secondsLeft: number;
  running: boolean;
  hideDistractions: boolean;
  completedToday: number;
  onClose: () => void;
  onToggleRun: () => void;
  onReset: () => void;
  onSwitchPhase: (phase: 'focus' | 'break') => void;
  onSelectPreset: (preset: PomodoroPresetId) => void;
  onToggleHideDistractions: () => void;
}

export const PomodoroModal: React.FC<PomodoroModalProps> = ({
  open,
  phase,
  preset,
  secondsLeft,
  running,
  hideDistractions,
  completedToday,
  onClose,
  onToggleRun,
  onReset,
  onSwitchPhase,
  onSelectPreset,
  onToggleHideDistractions,
}) => {
  const { t } = useLanguage();
  if (!open) return null;

  const cfg = POMODORO_PRESETS[preset];
  const totalSec = (phase === 'focus' ? cfg.focusMin : cfg.breakMin) * 60;
  const pct = totalSec > 0 ? Math.min(100, Math.max(0, ((totalSec - secondsLeft) / totalSec) * 100)) : 0;

  return (
    <div className="fixed inset-0 z-50" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="fixed top-20 right-3 w-[310px] max-w-[calc(100vw-1.5rem)] rounded-2xl bg-white/98 dark:bg-slate-900/98 backdrop-blur-xl border border-slate-200/90 dark:border-slate-700/80 shadow-2xl p-4 space-y-3.5 text-slate-900 dark:text-slate-100"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                phase === 'focus'
                  ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                  : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {phase === 'focus' ? <Timer className="w-4 h-4" /> : <Coffee className="w-4 h-4" />}
            </span>
            <div>
              <h3 className="font-display text-xs font-semibold leading-tight">
                {t('Tập trung Pomodoro', 'Pomodoro Focus')}
              </h3>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                {t(`Hôm nay: ${completedToday} phiên hoàn thành`, `Today: ${completedToday} sessions completed`)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('Đóng', 'Close')}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Phase Switch */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/90 text-[11px] font-medium">
          <button
            type="button"
            onClick={() => onSwitchPhase('focus')}
            className={`py-1.5 rounded-lg inline-flex items-center justify-center gap-1.5 transition-colors ${
              phase === 'focus'
                ? 'bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-xs font-semibold'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            {t('Tập trung', 'Focus')}
          </button>
          <button
            type="button"
            onClick={() => onSwitchPhase('break')}
            className={`py-1.5 rounded-lg inline-flex items-center justify-center gap-1.5 transition-colors ${
              phase === 'break'
                ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-xs font-semibold'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Coffee className="w-3.5 h-3.5" />
            {t('Nghỉ ngắn', 'Short Break')}
          </button>
        </div>

        {/* Countdown Display */}
        <div className="rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 px-4 py-4 text-center space-y-2.5">
          <p className="font-mono text-4xl font-bold tracking-tight tabular-nums">
            {formatClockMMSS(secondsLeft)}
          </p>
          <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className={`h-full transition-all duration-500 ${
                phase === 'focus' ? 'bg-rose-500' : 'bg-emerald-500'
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="flex items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={onToggleRun}
              className={`inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-semibold text-white transition-colors ${
                running
                  ? 'bg-slate-700 hover:bg-slate-800'
                  : phase === 'focus'
                  ? 'bg-rose-600 hover:bg-rose-500'
                  : 'bg-emerald-600 hover:bg-emerald-500'
              }`}
            >
              {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {running ? t('Tạm dừng', 'Pause') : t('Bắt đầu', 'Start')}
            </button>
            <button
              type="button"
              onClick={onReset}
              title={t('Đặt lại đồng hồ', 'Reset timer')}
              className="p-2 rounded-xl bg-slate-200/80 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Presets */}
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="text-slate-500 dark:text-slate-400">{t('Nhịp làm việc', 'Interval')}</span>
          <div className="flex items-center gap-1">
            {(Object.keys(POMODORO_PRESETS) as PomodoroPresetId[]).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => onSelectPreset(id)}
                className={`px-2 py-1 rounded-lg font-mono text-[10px] font-semibold transition-colors ${
                  preset === id
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {POMODORO_PRESETS[id].label}
              </button>
            ))}
          </div>
        </div>

        {/* Distraction-free toggle */}
        <label className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/80 dark:border-slate-800 cursor-pointer text-[11px]">
          <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            {t('Ẩn tin tức Tab mới khi tập trung', 'Hide New Tab news while focusing')}
          </span>
          <input
            type="checkbox"
            checked={hideDistractions}
            onChange={onToggleHideDistractions}
            className="accent-sky-600"
          />
        </label>
      </div>
    </div>
  );
};
