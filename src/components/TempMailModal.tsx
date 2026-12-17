import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Inbox,
  KeyRound,
  Mail,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { playAlertChime } from '../lib/powerTools';

interface TempMailSession {
  provider: string;
  address: string;
  token: string;
  createdAtMs: number;
}

interface TempMailMessage {
  id: string;
  from: string;
  subject: string;
  preview: string;
  text: string;
  otp: string | null;
  receivedAtMs: number;
}

interface TempMailModalProps {
  open: boolean;
  onClose: () => void;
}

const SESSION_KEY = 'imix_tempmail_session_v1';

export const TempMailModal: React.FC<TempMailModalProps> = ({ open, onClose }) => {
  const [session, setSession] = useState<TempMailSession | null>(() => {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as TempMailSession;
        if (parsed?.address && parsed?.token && parsed?.provider) return parsed;
      }
    } catch {
      // ignore
    }
    return null;
  });
  const [messages, setMessages] = useState<TempMailMessage[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [polling, setPolling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1800);
  };

  const createMailbox = useCallback(async () => {
    setCreating(true);
    setError(null);
    setMessages([]);
    setSelectedId(null);
    try {
      const resp = await fetch('/api/tempmail/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = (await resp.json()) as {
        ok?: boolean;
        provider?: string;
        address?: string;
        token?: string;
        error?: string;
      };
      if (!resp.ok || !data.ok || !data.address || !data.token || !data.provider) {
        throw new Error(data.error || 'Không thể tạo hộp thư tạm lúc này.');
      }
      const next: TempMailSession = {
        provider: data.provider,
        address: data.address,
        token: data.token,
        createdAtMs: Date.now(),
      };
      setSession(next);
      try {
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi kết nối dịch vụ email tạm.');
    } finally {
      setCreating(false);
    }
  }, []);

  const refreshInbox = useCallback(
    async (silent = false) => {
      if (!session) return;
      if (!silent) setPolling(true);
      try {
        const resp = await fetch('/api/tempmail/inbox', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ provider: session.provider, token: session.token }),
        });
        const data = (await resp.json()) as {
          ok?: boolean;
          messages?: TempMailMessage[];
          error?: string;
        };
        if (resp.ok && data.ok && Array.isArray(data.messages)) {
          setMessages((prev) => {
            if (data.messages!.length > prev.length && prev.length >= 0 && data.messages!.length > 0) {
              if (prev.length > 0 || data.messages![0]?.otp) {
                playAlertChime();
              }
            }
            return data.messages!;
          });
          setError(null);
        } else if (!silent && data.error) {
          setError(data.error);
        }
      } catch {
        if (!silent) setError('Không thể kiểm tra hộp thư đến.');
      } finally {
        if (!silent) setPolling(false);
      }
    },
    [session]
  );

  // Auto-create mailbox on first open
  useEffect(() => {
    if (open && !session && !creating) {
      void createMailbox();
    }
  }, [open, session, creating, createMailbox]);

  // Auto-poll inbox every 8s while modal is open
  useEffect(() => {
    if (!open || !session) return;
    void refreshInbox(true);
    const id = window.setInterval(() => {
      void refreshInbox(true);
    }, 8000);
    return () => window.clearInterval(id);
  }, [open, session, refreshInbox]);

  if (!open) return null;

  const latestOtpMsg = messages.find((m) => m.otp);
  const selectedMsg = messages.find((m) => m.id === selectedId) || messages[0] || null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col text-slate-900 dark:text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
              <Mail className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-sm font-bold truncate">
                Email Ẩn Danh 1 Chạm & Tự Bắt OTP
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Đăng ký tài khoản lạ không lo spam — tự làm mới hộp thư mỗi 8 giây
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Active Temp Address Bar */}
        <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-900/70 border-b border-slate-200/80 dark:border-slate-800 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex-1 min-w-[220px] h-10 px-3.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
              <span className="font-mono text-xs sm:text-sm font-semibold text-slate-900 dark:text-white truncate select-all">
                {creating ? 'Đang khởi tạo hộp thư ẩn danh...' : session?.address || 'Chưa có địa chỉ'}
              </span>
              <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
            </div>
            <button
              type="button"
              disabled={!session || creating}
              onClick={() => session && copyText('email', session.address)}
              className="h-10 px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shrink-0"
            >
              {copiedKey === 'email' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedKey === 'email' ? 'Đã chép Email' : 'Chép Email'}
            </button>
            <button
              type="button"
              disabled={polling || !session}
              onClick={() => void refreshInbox(false)}
              title="Kiểm tra thư mới ngay"
              className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium inline-flex items-center gap-1.5 shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${polling ? 'animate-spin' : ''}`} />
              Làm mới
            </button>
            <button
              type="button"
              disabled={creating}
              onClick={() => void createMailbox()}
              className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium inline-flex items-center gap-1.5 shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              Đổi email mới
            </button>
          </div>

          {/* Highlighted Instant OTP Card */}
          {latestOtpMsg?.otp && (
            <div className="px-3.5 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <KeyRound className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="text-xs text-emerald-800 dark:text-emerald-200">
                  Mã OTP mới nhận từ <strong>{latestOtpMsg.subject.slice(0, 38)}</strong>:
                </span>
                <span className="px-2 py-0.5 rounded-lg bg-white dark:bg-slate-900 border border-emerald-500/30 font-mono text-sm font-bold tracking-widest text-emerald-700 dark:text-emerald-300">
                  {latestOtpMsg.otp}
                </span>
              </div>
              <button
                type="button"
                onClick={() => copyText('otp-top', latestOtpMsg.otp!)}
                className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1"
              >
                {copiedKey === 'otp-top' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedKey === 'otp-top' ? 'Đã chép OTP' : 'Chép OTP'}
              </button>
            </div>
          )}

          {error && (
            <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>
          )}
        </div>

        {/* Inbox Split Body */}
        <div className="flex-1 min-h-[280px] grid grid-cols-1 md:grid-cols-12 overflow-hidden">
          <div className="md:col-span-5 border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
            {messages.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <Inbox className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto" />
                <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Hộp thư đang chờ thư đến...
                </p>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Dán địa chỉ email ở trên vào trang web bạn cần đăng ký — thư xác nhận & mã OTP sẽ tự hiện ở đây.
                </p>
              </div>
            ) : (
              messages.map((msg) => {
                const active = selectedMsg?.id === msg.id;
                return (
                  <button
                    key={msg.id}
                    type="button"
                    onClick={() => setSelectedId(msg.id)}
                    className={`w-full px-4 py-3 text-left transition-colors space-y-1 ${
                      active
                        ? 'bg-sky-500/10'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold truncate text-slate-900 dark:text-white">
                        {msg.subject}
                      </span>
                      {msg.otp && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-mono text-[10px] font-bold shrink-0">
                          {msg.otp}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {msg.from}
                    </p>
                    <p className="text-[11px] text-slate-400 line-clamp-1">{msg.preview}</p>
                  </button>
                );
              })
            )}
          </div>

          <div className="md:col-span-7 p-4 overflow-y-auto bg-white dark:bg-slate-950/30">
            {selectedMsg ? (
              <div className="space-y-3">
                <div className="pb-3 border-b border-slate-200/80 dark:border-slate-800 space-y-1">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {selectedMsg.subject}
                  </h3>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span className="truncate">{selectedMsg.from}</span>
                    <span className="tabular-nums">
                      {new Date(selectedMsg.receivedAtMs).toLocaleTimeString('vi-VN', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                </div>
                {selectedMsg.otp && (
                  <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <span className="text-xs text-slate-600 dark:text-slate-300">
                      Mã xác nhận trích xuất:{' '}
                      <strong className="font-mono text-sm text-sky-600 dark:text-sky-400">
                        {selectedMsg.otp}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => copyText(`otp-${selectedMsg.id}`, selectedMsg.otp!)}
                      className="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-semibold"
                    >
                      {copiedKey === `otp-${selectedMsg.id}` ? 'Đã chép' : 'Chép mã'}
                    </button>
                  </div>
                )}
                <pre className="whitespace-pre-wrap break-words font-sans text-xs leading-relaxed text-slate-700 dark:text-slate-200 select-text">
                  {selectedMsg.text || selectedMsg.preview || '(Nội dung trống)'}
                </pre>
              </div>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                Chọn một thư bên trái để đọc nội dung an toàn.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
