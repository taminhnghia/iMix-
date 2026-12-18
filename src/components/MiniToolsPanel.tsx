import React, { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  Calculator,
  Eye,
  Gauge,
  Headphones,
  Pause,
  PictureInPicture2,
  Play,
  Plus,
  RotateCcw,
  Shield,
  Timer,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AMBIENT_PRESETS, ambientAudio, type AmbientSoundId } from '../lib/ambientAudio';
import type { FocusShieldConfig } from '../lib/focusShield';

type MiniToolTab = 'pomodoro' | 'media' | 'calculator' | 'converter';

export interface MediaControlPayload {
  speed?: number;
  gain?: number;
  pip?: boolean;
}

interface MiniToolsPanelProps {
  focusShield?: FocusShieldConfig;
  onUpdateFocusShield?: (next: FocusShieldConfig) => void;
  onDispatchMediaControl?: (payload: MediaControlPayload) => void;
}

const POMODORO_PRESETS = [
  { id: 'focus', label: 'Tập trung 25p', seconds: 25 * 60 },
  { id: 'short', label: 'Nghỉ ngắn 5p', seconds: 5 * 60 },
  { id: 'long', label: 'Nghỉ dài 15p', seconds: 15 * 60 },
] as const;

const CURRENCY_RATES_TO_VND: Record<string, { label: string; rate: number }> = {
  VND: { label: 'VND (₫)', rate: 1 },
  USD: { label: 'USD ($)', rate: 25450 },
  EUR: { label: 'EUR (€)', rate: 27400 },
  JPY: { label: 'JPY (¥)', rate: 168 },
  KRW: { label: 'KRW (₩)', rate: 18.2 },
  GBP: { label: 'GBP (£)', rate: 32100 },
};

function safeEvalSimple(expr: string): string {
  const cleaned = expr.replace(/×/g, '*').replace(/÷/g, '/').replace(/\s+/g, '');
  if (!/^[0-9+\-*/.()]+$/.test(cleaned)) return 'Lỗi';
  try {
    const tokens = cleaned.match(/(\d+\.?\d*|\.\d+|[+\-*/()])/g);
    if (!tokens) return 'Lỗi';
    let idx = 0;
    const parseExpr = (): number => {
      let left = parseTerm();
      while (tokens[idx] === '+' || tokens[idx] === '-') {
        const op = tokens[idx++];
        const right = parseTerm();
        left = op === '+' ? left + right : left - right;
      }
      return left;
    };
    const parseTerm = (): number => {
      let left = parseFactor();
      while (tokens[idx] === '*' || tokens[idx] === '/') {
        const op = tokens[idx++];
        const right = parseFactor();
        left = op === '*' ? left * right : left / right;
      }
      return left;
    };
    const parseFactor = (): number => {
      if (tokens[idx] === '-') {
        idx++;
        return -parseFactor();
      }
      if (tokens[idx] === '+') {
        idx++;
        return parseFactor();
      }
      if (tokens[idx] === '(') {
        idx++;
        const v = parseExpr();
        if (tokens[idx] === ')') idx++;
        return v;
      }
      const num = Number(tokens[idx++]);
      return Number.isFinite(num) ? num : NaN;
    };
    const result = parseExpr();
    if (!Number.isFinite(result)) return 'Lỗi';
    return String(Math.round(result * 1e8) / 1e8);
  } catch {
    return 'Lỗi';
  }
}

export const MiniToolsPanel: React.FC<MiniToolsPanelProps> = ({
  focusShield,
  onUpdateFocusShield,
  onDispatchMediaControl,
}) => {
  const [activeTab, setActiveTab] = useState<MiniToolTab>('pomodoro');

  // Pomodoro state
  const [presetId, setPresetId] = useState<'focus' | 'short' | 'long'>('focus');
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [completedCount, setCompletedCount] = useState(0);

  // Ambient Soundscape state (synced with singleton engine)
  const [ambientId, setAmbientId] = useState<AmbientSoundId>(() => ambientAudio.getState().activeId);
  const [ambientVolume, setAmbientVolume] = useState<number>(() =>
    Math.round(ambientAudio.getState().volume * 100)
  );
  const [newBlockDomain, setNewBlockDomain] = useState('');

  // Media Speed & 200% Gain Boost state
  const [videoSpeed, setVideoSpeed] = useState<number>(1);
  const [audioBoost, setAudioBoost] = useState<number>(1);

  // Calculator state
  const [calcExpr, setCalcExpr] = useState('');
  const [calcResult, setCalcResult] = useState('0');
  const [calcHistory, setCalcHistory] = useState<Array<{ expr: string; res: string }>>([]);

  // Converter state
  const [convAmount, setConvAmount] = useState('100');
  const [fromCurrency, setFromCurrency] = useState('USD');
  const [toCurrency, setToCurrency] = useState('VND');
  const [unitType, setUnitType] = useState<'currency' | 'temp' | 'length'>('currency');
  const [tempC, setTempC] = useState('30');
  const [meters, setMeters] = useState('1000');

  useEffect(() => {
    if (!isRunning) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          if (presetId === 'focus') setCompletedCount((c) => c + 1);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRunning, presetId]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const selectPreset = (id: 'focus' | 'short' | 'long', secsTotal: number) => {
    setPresetId(id);
    setSecondsLeft(secsTotal);
    setIsRunning(false);
  };

  const toggleAmbient = (id: AmbientSoundId) => {
    const next: AmbientSoundId = ambientId === id ? 'off' : id;
    setAmbientId(next);
    ambientAudio.play(next, ambientVolume / 100);
  };

  const handleAddBlockDomain = (e: React.FormEvent) => {
    e.preventDefault();
    if (!focusShield || !onUpdateFocusShield) return;
    const clean = newBlockDomain
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/^www\./, '')
      .split('/')[0];
    if (!clean || !clean.includes('.')) return;
    if (!focusShield.blockedDomains.includes(clean)) {
      onUpdateFocusShield({
        ...focusShield,
        blockedDomains: [...focusShield.blockedDomains, clean],
      });
    }
    setNewBlockDomain('');
  };

  const handleCalcPress = (key: string) => {
    if (key === 'C') {
      setCalcExpr('');
      setCalcResult('0');
      return;
    }
    if (key === '⌫') {
      setCalcExpr((prev) => prev.slice(0, -1));
      return;
    }
    if (key === '=') {
      if (!calcExpr.trim()) return;
      const res = safeEvalSimple(calcExpr);
      setCalcResult(res);
      if (res !== 'Lỗi') {
        setCalcHistory((prev) => [{ expr: calcExpr, res }, ...prev.slice(0, 5)]);
        setCalcExpr(res);
      }
      return;
    }
    setCalcExpr((prev) => prev + key);
  };

  const parsedAmount = Number(convAmount) || 0;
  const convertedCurrency =
    (parsedAmount * CURRENCY_RATES_TO_VND[fromCurrency].rate) /
    CURRENCY_RATES_TO_VND[toCurrency].rate;

  const parsedC = Number(tempC) || 0;
  const parsedMeters = Number(meters) || 0;

  return (
    <div className="space-y-4">
      {/* Tool Switcher */}
      <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
        {(
          [
            { id: 'pomodoro', label: 'Tập trung', icon: Timer },
            { id: 'media', label: 'Media', icon: Headphones },
            { id: 'calculator', label: 'Tính', icon: Calculator },
            { id: 'converter', label: 'Đổi', icon: ArrowLeftRight },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center justify-center gap-1 py-1.5 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap ${
                activeTab === t.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* 1. POMODORO + FOCUS SHIELD + 20-20-20 EYE BREAK */}
      {activeTab === 'pomodoro' && (
        <div className="space-y-3.5">
          <div className="grid grid-cols-3 gap-1.5">
            {POMODORO_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => selectPreset(p.id, p.seconds)}
                className={`px-2 py-1.5 rounded-xl text-[11px] font-medium border transition-colors ${
                  presetId === p.id
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="py-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-center space-y-3">
            <div className="font-mono text-4xl font-bold tracking-tight text-slate-900 dark:text-white tabular-nums">
              {mins}:{secs}
            </div>
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const next = !isRunning;
                  setIsRunning(next);
                  if (next && presetId === 'focus' && focusShield && onUpdateFocusShield && !focusShield.enabled) {
                    onUpdateFocusShield({ ...focusShield, enabled: true });
                  }
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white transition-colors"
              >
                {isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {isRunning ? 'Tạm dừng' : 'Bắt đầu'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const p = POMODORO_PRESETS.find((x) => x.id === presetId)!;
                  setSecondsLeft(p.seconds);
                  setIsRunning(false);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:opacity-90"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Đặt lại
              </button>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              Phiên hoàn thành hôm nay: <strong className="text-slate-900 dark:text-white">{completedCount}</strong>
            </p>
          </div>

          {/* Focus Shield Site Blocker + 20-20-20 Eye Break */}
          {focusShield && onUpdateFocusShield && (
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-semibold inline-flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-emerald-500" />
                    Khiên Tập Trung (Chặn xao nhãng)
                  </p>
                  <p className="text-[10px] text-slate-500">
                    Tạm khóa MXH & giải trí trong lúc làm việc
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateFocusShield({ ...focusShield, enabled: !focusShield.enabled })
                  }
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors shrink-0 ${
                    focusShield.enabled
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {focusShield.enabled ? 'Đang bật' : 'Đang tắt'}
                </button>
              </div>

              <label className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-700/70 cursor-pointer">
                <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-700 dark:text-slate-200">
                  <Eye className="w-3.5 h-3.5 text-amber-500" />
                  Nhắc nghỉ mắt 20-20-20 (mỗi 20 phút)
                </span>
                <input
                  type="checkbox"
                  checked={focusShield.eyeBreak202020}
                  onChange={(e) =>
                    onUpdateFocusShield({ ...focusShield, eyeBreak202020: e.target.checked })
                  }
                  className="accent-emerald-600"
                />
              </label>

              <div className="space-y-1.5 pt-1">
                <div className="flex flex-wrap gap-1">
                  {focusShield.blockedDomains.map((dom) => (
                    <span
                      key={dom}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10px] font-mono text-slate-700 dark:text-slate-300"
                    >
                      {dom}
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateFocusShield({
                            ...focusShield,
                            blockedDomains: focusShield.blockedDomains.filter((d) => d !== dom),
                          })
                        }
                        className="text-slate-400 hover:text-rose-500"
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    </span>
                  ))}
                </div>
                <form onSubmit={handleAddBlockDomain} className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={newBlockDomain}
                    onChange={(e) => setNewBlockDomain(e.target.value)}
                    placeholder="Thêm miền chặn (vd: lazada.vn)"
                    className="flex-1 h-8 px-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="submit"
                    className="h-8 px-2.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-[11px] font-semibold inline-flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" />
                    Thêm
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 2. AMBIENT SOUNDSCAPE (OFFLINE WEB AUDIO) + MEDIA SPEED / 200% GAIN / PiP */}
      {activeTab === 'media' && (
        <div className="space-y-3.5">
          {/* Offline Ambient Soundscapes */}
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                <Headphones className="w-3.5 h-3.5 text-sky-500" />
                Âm thanh nền Offline (0 MB mạng)
              </span>
              {ambientId !== 'off' && (
                <button
                  type="button"
                  onClick={() => toggleAmbient(ambientId)}
                  className="inline-flex items-center gap-1 text-[10px] font-semibold text-rose-500 hover:underline"
                >
                  <VolumeX className="w-3 h-3" />
                  Tắt
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {AMBIENT_PRESETS.map((preset) => {
                const active = ambientId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => toggleAmbient(preset.id)}
                    className={`p-2.5 rounded-xl border text-left transition-colors ${
                      active
                        ? 'bg-sky-600 text-white border-sky-600'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <p className="text-xs font-semibold">{preset.label}</p>
                    <p className={`text-[10px] ${active ? 'text-sky-100' : 'text-slate-500'}`}>
                      {preset.desc}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <Volume2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <input
                type="range"
                min={5}
                max={100}
                value={ambientVolume}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setAmbientVolume(val);
                  ambientAudio.setVolume(val / 100);
                }}
                className="flex-1 accent-sky-600 h-1"
              />
              <span className="text-[10px] font-mono text-slate-500 tabular-nums w-8 text-right">
                {ambientVolume}%
              </span>
            </div>
          </div>

          {/* Active Tab Video Speed / 200% Volume Boost / Picture-in-Picture */}
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 p-3.5 space-y-3">
            <div>
              <p className="text-xs font-semibold inline-flex items-center gap-1.5">
                <Gauge className="w-3.5 h-3.5 text-emerald-500" />
                Điều khiển Video & Âm thanh trang
              </p>
              <p className="text-[10px] text-slate-500">
                Tua nhanh bài giảng trên Học Hành, YouTube hoặc tăng âm lượng 200%
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300">
                <span>Tốc độ phát Video</span>
                <span className="font-mono font-semibold tabular-nums">{videoSpeed}x</span>
              </div>
              <div className="grid grid-cols-6 gap-1">
                {[0.75, 1, 1.25, 1.5, 1.75, 2].map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => {
                      setVideoSpeed(spd);
                      onDispatchMediaControl?.({ speed: spd });
                    }}
                    className={`py-1.5 rounded-lg text-[10px] font-mono font-semibold transition-colors ${
                      videoSpeed === spd
                        ? 'bg-emerald-600 text-white'
                        : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {spd}x
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300">
                <span>Khuếch đại âm lượng (Booster)</span>
                <span className="font-mono font-semibold tabular-nums">{Math.round(audioBoost * 100)}%</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { gain: 1, label: '100% Chuẩn' },
                  { gain: 1.5, label: '150% Rõ hơn' },
                  { gain: 2, label: '200% Cực lớn' },
                ].map((opt) => (
                  <button
                    key={opt.gain}
                    type="button"
                    onClick={() => {
                      setAudioBoost(opt.gain);
                      onDispatchMediaControl?.({ gain: opt.gain });
                    }}
                    className={`py-1.5 rounded-lg text-[10px] font-semibold transition-colors ${
                      audioBoost === opt.gain
                        ? 'bg-sky-600 text-white'
                        : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onDispatchMediaControl?.({ pip: true })}
              className="w-full py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-90 transition-opacity"
            >
              <PictureInPicture2 className="w-3.5 h-3.5" />
              Tách Video nổi (Picture-in-Picture)
            </button>
          </div>
        </div>
      )}

      {/* 3. QUICK CALCULATOR */}
      {activeTab === 'calculator' && (
        <div className="space-y-3">
          <div className="p-3.5 rounded-2xl bg-slate-900 text-right space-y-1">
            <div className="text-xs font-mono text-slate-400 min-h-[16px] truncate">
              {calcExpr || '0'}
            </div>
            <div className="text-2xl font-mono font-bold text-white truncate tabular-nums">
              {calcResult}
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            {['C', '(', ')', '÷', '7', '8', '9', '×', '4', '5', '6', '-', '1', '2', '3', '+', '0', '.', '⌫', '='].map(
              (k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => handleCalcPress(k)}
                  className={`h-10 rounded-xl font-mono text-sm font-semibold transition-colors ${
                    k === '='
                      ? 'bg-blue-600 hover:bg-blue-700 text-white'
                      : ['÷', '×', '-', '+'].includes(k)
                      ? 'bg-blue-500/15 text-blue-600 dark:text-blue-400 hover:bg-blue-500/25'
                      : k === 'C'
                      ? 'bg-red-500/15 text-red-600 dark:text-red-400 hover:bg-red-500/25'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {k}
                </button>
              )
            )}
          </div>

          {calcHistory.length > 0 && (
            <div className="space-y-1 pt-2 border-t border-slate-200 dark:border-slate-800">
              <p className="text-[11px] font-medium text-slate-500">Lịch sử phép tính</p>
              {calcHistory.map((h, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    setCalcExpr(h.res);
                    setCalcResult(h.res);
                  }}
                  className="w-full flex items-center justify-between text-xs font-mono px-2 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                >
                  <span className="truncate">{h.expr}</span>
                  <span className="font-semibold text-slate-900 dark:text-white">= {h.res}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 4. CURRENCY & UNIT CONVERTER */}
      {activeTab === 'converter' && (
        <div className="space-y-3">
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'currency', label: 'Tiền tệ' },
                { id: 'temp', label: 'Nhiệt độ' },
                { id: 'length', label: 'Độ dài' },
              ] as const
            ).map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => setUnitType(u.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium ${
                  unitType === u.id
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {u.label}
              </button>
            ))}
          </div>

          {unitType === 'currency' && (
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
              <input
                type="number"
                value={convAmount}
                onChange={(e) => setConvAmount(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono focus:outline-none"
                placeholder="Nhập số tiền..."
              />
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                <select
                  value={fromCurrency}
                  onChange={(e) => setFromCurrency(e.target.value)}
                  className="px-2.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                >
                  {Object.entries(CURRENCY_RATES_TO_VND).map(([code, meta]) => (
                    <option key={code} value={code}>
                      {meta.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    setFromCurrency(toCurrency);
                    setToCurrency(fromCurrency);
                  }}
                  className="p-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200"
                  title="Đảo chiều"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                </button>
                <select
                  value={toCurrency}
                  onChange={(e) => setToCurrency(e.target.value)}
                  className="px-2.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                >
                  {Object.entries(CURRENCY_RATES_TO_VND).map(([code, meta]) => (
                    <option key={code} value={code}>
                      {meta.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-center">
                <p className="text-[11px] text-slate-500">Kết quả tham khảo</p>
                <p className="text-lg font-mono font-bold text-slate-900 dark:text-white mt-0.5 tabular-nums">
                  {convertedCurrency.toLocaleString('vi-VN', { maximumFractionDigits: 2 })}{' '}
                  {toCurrency}
                </p>
              </div>
            </div>
          )}

          {unitType === 'temp' && (
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2.5">
              <label className="text-xs text-slate-500 block">Nhập độ C (°C)</label>
              <input
                type="number"
                value={tempC}
                onChange={(e) => setTempC(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono"
              />
              <div className="grid grid-cols-2 gap-2 text-center pt-1">
                <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                  <p className="text-[10px] text-slate-500">Độ F (°F)</p>
                  <p className="font-mono font-bold text-sm tabular-nums">
                    {((parsedC * 9) / 5 + 32).toFixed(1)}°F
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                  <p className="text-[10px] text-slate-500">Kelvin (K)</p>
                  <p className="font-mono font-bold text-sm tabular-nums">
                    {(parsedC + 273.15).toFixed(2)} K
                  </p>
                </div>
              </div>
            </div>
          )}

          {unitType === 'length' && (
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2.5">
              <label className="text-xs text-slate-500 block">Nhập mét (m)</label>
              <input
                type="number"
                value={meters}
                onChange={(e) => setMeters(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-mono"
              />
              <div className="grid grid-cols-3 gap-2 text-center pt-1">
                <div className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                  <p className="text-[10px] text-slate-500">km</p>
                  <p className="font-mono font-bold text-xs tabular-nums">
                    {(parsedMeters / 1000).toFixed(3)}
                  </p>
                </div>
                <div className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                  <p className="text-[10px] text-slate-500">feet</p>
                  <p className="font-mono font-bold text-xs tabular-nums">
                    {(parsedMeters * 3.28084).toFixed(1)}
                  </p>
                </div>
                <div className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                  <p className="text-[10px] text-slate-500">inch</p>
                  <p className="font-mono font-bold text-xs tabular-nums">
                    {(parsedMeters * 39.3701).toFixed(1)}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
