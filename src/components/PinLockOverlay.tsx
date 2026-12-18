import React, { useEffect, useRef, useState } from 'react';
import { KeyRound, Lock, ShieldCheck, Unlock, X } from 'lucide-react';
import { ImixLogo } from './ImixLogo';
import { BRAND_NAME } from '../lib/browserData';
import { StoredPinLock, verifyBrowserPin } from '../lib/pinLock';

interface PinLockOverlayProps {
  isLocked: boolean;
  setupOpen?: boolean;
  storedPin: StoredPinLock | null;
  openTabCount: number;
  onUnlock: () => void;
  onCloseSetup?: () => void;
  onQuickCreatePin?: (pin: string) => Promise<void>;
}

export const PinLockOverlay: React.FC<PinLockOverlayProps> = ({
  isLocked,
  setupOpen = false,
  storedPin,
  openTabCount,
  onUnlock,
  onCloseSetup,
  onQuickCreatePin,
}) => {
  const [pinInput, setPinInput] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isLocked || setupOpen) {
      setPinInput('');
      setConfirmPin('');
      setError(null);
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [isLocked, setupOpen]);

  // Quick 4-6 digit PIN setup modal (triggered when user hits Ctrl+Shift+L before setting a PIN)
  if (setupOpen && !storedPin && onQuickCreatePin) {
    const handleCreate = async (e: React.FormEvent) => {
      e.preventDefault();
      if (pinInput.length < 4) {
        setError('Vui lòng nhập ít nhất 4 chữ số.');
        return;
      }
      if (pinInput !== confirmPin) {
        setError('Mã PIN nhập lại chưa khớp.');
        return;
      }
      setChecking(true);
      setError(null);
      try {
        await onQuickCreatePin(pinInput);
        setPinInput('');
        setConfirmPin('');
      } finally {
        setChecking(false);
      }
    };

    return (
      <div
        className="fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-5"
        onClick={onCloseSetup}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-2xl space-y-5 relative"
        >
          {onCloseSetup && (
            <button
              type="button"
              onClick={onCloseSetup}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <div className="space-y-1.5 text-center">
            <div className="w-11 h-11 rounded-2xl mx-auto bg-sky-500/12 text-sky-600 dark:text-sky-400 flex items-center justify-center">
              <KeyRound className="w-5 h-5" />
            </div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Đặt mã PIN khóa nhanh
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Bảo vệ dữ liệu NexoERP, VinaOffice & Zalo khi rời bàn. Lần sau nhấn{' '}
              <strong className="font-mono">Ctrl+Shift+L</strong> là khóa ngay.
            </p>
          </div>

          <form onSubmit={handleCreate} className="space-y-3">
            <input
              ref={inputRef}
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={8}
              value={pinInput}
              onChange={(e) => {
                setPinInput(e.target.value.replace(/\D/g, ''));
                if (error) setError(null);
              }}
              placeholder="Nhập mã PIN mới (4–8 số)"
              className="w-full h-11 px-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-center text-base font-mono tracking-[0.3em] text-slate-900 dark:text-white placeholder:tracking-normal placeholder:text-xs focus:outline-none focus:border-sky-500"
            />
            <input
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={8}
              value={confirmPin}
              onChange={(e) => {
                setConfirmPin(e.target.value.replace(/\D/g, ''));
                if (error) setError(null);
              }}
              placeholder="Nhập lại mã PIN xác nhận"
              className="w-full h-11 px-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-center text-base font-mono tracking-[0.3em] text-slate-900 dark:text-white placeholder:tracking-normal placeholder:text-xs focus:outline-none focus:border-sky-500"
            />
            {error && <p className="text-xs text-rose-500 text-center">{error}</p>}
            <button
              type="submit"
              disabled={pinInput.length < 4 || checking}
              className="w-full h-10 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Lock className="w-3.5 h-3.5" />
              {checking ? 'Đang lưu...' : 'Lưu mã PIN & Khóa ngay'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (!isLocked || !storedPin) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinInput.trim() || checking) return;
    setChecking(true);
    setError(null);
    try {
      const ok = await verifyBrowserPin(pinInput.trim(), storedPin);
      if (ok) {
        setPinInput('');
        onUnlock();
      } else {
        setError('Mã PIN không chính xác. Vui lòng thử lại.');
        setPinInput('');
        inputRef.current?.focus();
      }
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-slate-950/94 backdrop-blur-2xl flex items-center justify-center p-6 select-none">
      <div className="w-full max-w-sm bg-slate-900/95 border border-slate-800 rounded-3xl p-7 shadow-2xl space-y-6 text-center">
        <div className="space-y-2.5">
          <div className="w-12 h-12 rounded-2xl mx-auto bg-slate-800 border border-slate-700 flex items-center justify-center">
            <ImixLogo className="w-8 h-8 shadow-md" />
          </div>
          <div className="space-y-1">
            <h1 className="font-display text-lg font-semibold text-white">
              {BRAND_NAME} đang được khóa
            </h1>
            <p className="text-xs text-slate-400 tabular-nums">
              {openTabCount} tab đang mở và dữ liệu công việc đã được che an toàn.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              ref={inputRef}
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={8}
              value={pinInput}
              onChange={(e) => {
                setPinInput(e.target.value.replace(/\D/g, ''));
                if (error) setError(null);
              }}
              placeholder="Nhập mã PIN để mở khóa"
              className="w-full h-11 pl-10 pr-4 rounded-xl bg-slate-950 border border-slate-700 text-center text-base font-mono tracking-[0.35em] text-white placeholder:tracking-normal placeholder:text-xs placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
            />
          </div>

          {error && <p className="text-xs text-rose-400">{error}</p>}

          <button
            type="submit"
            disabled={!pinInput.trim() || checking}
            className="w-full h-10 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Unlock className="w-4 h-4" />
            {checking ? 'Đang xác thực...' : 'Mở khóa trình duyệt'}
          </button>
        </form>

        <div className="inline-flex items-center gap-1.5 text-[11px] text-emerald-400/90">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Khóa nhanh Ctrl+Shift+L · Mã hóa SHA-256</span>
        </div>
      </div>
    </div>
  );
};
