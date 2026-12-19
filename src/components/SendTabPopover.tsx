import React, { useState } from 'react';
import {
  Check,
  ExternalLink,
  Laptop,
  Send,
  Smartphone,
  Trash2,
  X,
  CloudOff,
} from 'lucide-react';
import type { SyncedDeviceItem } from '../types/browser';
import type { TabHandoffItem } from '../hooks/useCloudSync';

interface SendTabPopoverProps {
  open: boolean;
  isDark: boolean;
  isSignedIn: boolean;
  currentDeviceId: string;
  devices: SyncedDeviceItem[];
  incomingHandoffs: TabHandoffItem[];
  activeTabTitle: string;
  activeTabUrl: string;
  onClose: () => void;
  onSendTab: (targetDeviceId: string, title: string, url: string) => Promise<boolean>;
  onOpenIncomingTab: (item: TabHandoffItem) => void;
  onDismissIncomingTab: (id: string) => void;
  onRequestSignIn: () => void;
}

export const SendTabPopover: React.FC<SendTabPopoverProps> = ({
  open,
  isDark,
  isSignedIn,
  currentDeviceId,
  devices,
  incomingHandoffs,
  activeTabTitle,
  activeTabUrl,
  onClose,
  onSendTab,
  onOpenIncomingTab,
  onDismissIncomingTab,
  onRequestSignIn,
}) => {
  const [sendingTarget, setSendingTarget] = useState<string | null>(null);
  const [sentTarget, setSentTarget] = useState<string | null>(null);

  if (!open) return null;

  const canSendCurrent = /^https?:\/\//i.test(activeTabUrl);
  const otherDevices = devices.filter((d) => d.id !== currentDeviceId);

  const handleSend = async (targetId: string) => {
    if (!canSendCurrent) return;
    setSendingTarget(targetId);
    const ok = await onSendTab(targetId, activeTabTitle, activeTabUrl);
    setSendingTarget(null);
    if (ok) {
      setSentTarget(targetId);
      setTimeout(() => setSentTarget(null), 2200);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[72] flex items-start justify-end p-3 sm:pt-16 sm:pr-6 bg-black/25"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-sm rounded-2xl border shadow-2xl overflow-hidden ${
          isDark
            ? 'bg-slate-900 border-slate-700 text-slate-100'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={`flex items-center justify-between px-4 py-3 border-b ${
            isDark ? 'border-slate-800 bg-slate-900' : 'border-slate-100 bg-slate-50/70'
          }`}
        >
          <div className="flex items-center gap-2">
            <Send className="w-4 h-4 text-blue-500" />
            <h3 className="text-sm font-bold">Gửi Tab sang Thiết bị khác</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`p-1 rounded-lg ${isDark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-200 text-slate-500'}`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          {!isSignedIn ? (
            <div className="text-center py-4 space-y-3">
              <CloudOff className="w-8 h-8 mx-auto text-slate-400" />
              <p className="text-xs leading-relaxed text-slate-500">
                Đăng nhập tài khoản Google Cloud Sync để gửi nhanh trang đang mở sang điện thoại hoặc máy tính khác trong 1 chạm.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRequestSignIn();
                }}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white transition-colors"
              >
                Đăng nhập & Đồng bộ ngay
              </button>
            </div>
          ) : (
            <>
              {/* Active Tab Preview */}
              <div
                className={`p-3 rounded-xl border ${
                  isDark ? 'bg-slate-800/60 border-slate-700' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  Tab đang mở
                </div>
                <div className="text-xs font-bold truncate mt-0.5">
                  {canSendCurrent ? activeTabTitle || activeTabUrl : 'Chưa mở trang web nào'}
                </div>
                {canSendCurrent && (
                  <div className="text-[11px] text-slate-400 truncate mt-0.5">{activeTabUrl}</div>
                )}
              </div>

              {/* Send targets */}
              <div className="space-y-2">
                <button
                  type="button"
                  disabled={!canSendCurrent || sendingTarget !== null}
                  onClick={() => void handleSend('all')}
                  className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <Send className="w-3.5 h-3.5" />
                    Gửi tới tất cả thiết bị đã đồng bộ
                  </span>
                  {sentTarget === 'all' && <Check className="w-4 h-4" />}
                </button>

                {otherDevices.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <div className="text-[11px] font-semibold text-slate-400">Hoặc chọn riêng thiết bị:</div>
                    {otherDevices.map((dev) => {
                      const isMobile = /android|ios|iphone|ipad|mobile/i.test(dev.platform);
                      return (
                        <button
                          key={dev.id}
                          type="button"
                          disabled={!canSendCurrent || sendingTarget !== null}
                          onClick={() => void handleSend(dev.id)}
                          className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left transition-colors ${
                            isDark
                              ? 'border-slate-700 hover:bg-slate-800 text-slate-200'
                              : 'border-slate-200 hover:bg-slate-50 text-slate-800'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {isMobile ? (
                              <Smartphone className="w-4 h-4 text-emerald-500 shrink-0" />
                            ) : (
                              <Laptop className="w-4 h-4 text-blue-500 shrink-0" />
                            )}
                            <div className="min-w-0">
                              <div className="text-xs font-semibold truncate">{dev.deviceName}</div>
                              <div className="text-[11px] text-slate-400 truncate">{dev.platform}</div>
                            </div>
                          </div>
                          {sentTarget === dev.id ? (
                            <span className="text-[11px] font-semibold text-emerald-500 inline-flex items-center gap-1">
                              <Check className="w-3.5 h-3.5" /> Đã gửi
                            </span>
                          ) : (
                            <span className="text-[11px] font-semibold text-blue-500">Gửi</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Incoming Handoffs */}
              {incomingHandoffs.length > 0 && (
                <div className="pt-3 border-t border-current/10 space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-500">
                    Tab nhận được từ thiết bị khác ({incomingHandoffs.length})
                  </div>
                  <div className="space-y-1.5 max-h-44 overflow-y-auto">
                    {incomingHandoffs.map((item) => (
                      <div
                        key={item.id}
                        className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${
                          isDark ? 'bg-slate-800/70 border-slate-700' : 'bg-emerald-50/60 border-emerald-200'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold truncate">{item.title}</div>
                          <div className="text-[11px] text-slate-400 truncate">
                            Từ {item.fromDeviceName}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              onOpenIncomingTab(item);
                              onClose();
                            }}
                            className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white"
                            title="Mở ngay"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDismissIncomingTab(item.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500"
                            title="Bỏ qua"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
