import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  Download,
  Laptop,
  Monitor,
  MonitorDown,
  QrCode,
  Share,
  Smartphone,
  TabletSmartphone,
  WifiOff,
  X,
} from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import { isElectronDesktop } from '../lib/desktopBridge';
import { ImixLogo, IMIX_WEBSITE_URL } from './ImixLogo';

type PlatformTab = 'android' | 'ios' | 'windows' | 'macos';

const APP_VERSION = '2.1.0';

export const InstallAppButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<PlatformTab>(() => {
    if (typeof navigator !== 'undefined') {
      const ua = navigator.userAgent.toLowerCase();
      if (/android/.test(ua)) return 'android';
      if (/iphone|ipad|ipod/.test(ua)) return 'ios';
      if (/mac os x/.test(ua)) return 'macos';
    }
    return 'windows';
  });
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);

  const installUrl =
    typeof window !== 'undefined' && /^https?:\/\//i.test(window.location.origin)
      ? window.location.origin
      : IMIX_WEBSITE_URL;

  useEffect(() => {
    if (!open || (tab !== 'android' && tab !== 'ios')) return;
    let cancelled = false;
    QRCode.toDataURL(installUrl, {
      width: 148,
      margin: 1,
      color: { dark: '#0F172A', light: '#FFFFFF' },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [open, tab, installUrl]);

  if (isInstalled || isElectronDesktop()) {
    return null;
  }

  const isAndroid =
    typeof navigator !== 'undefined' && /android/i.test(navigator.userAgent);

  const copyText = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="Cài đặt ứng dụng iMix cho Android, iOS, Windows & macOS"
        className="p-1.5 rounded-full text-sky-600 dark:text-sky-400 hover:bg-sky-500/10 transition-colors shrink-0"
      >
        <MonitorDown className="w-4 h-4" />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-xl max-h-[88vh] flex flex-col rounded-2xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden text-slate-900 dark:text-slate-100"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <ImixLogo className="w-9 h-9 shadow-sm shrink-0" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-base font-bold text-slate-900 dark:text-white truncate">
                      Cài đặt iMix Browser
                    </h2>
                    <span className="px-1.5 py-0.5 rounded-md bg-sky-500/15 text-sky-600 dark:text-sky-400 text-[10px] font-mono font-semibold shrink-0">
                      v{APP_VERSION}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                    imix.asia — Android (.apk / PWA), iOS (.ipa / Safari), Windows (.exe) & macOS (.dmg)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Đóng"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Direct 1-Click PWA Install Banner (when Chromium / Android Chrome supports beforeinstallprompt) */}
            {isInstallable && (
              <div className="px-5 py-3 bg-blue-50 dark:bg-blue-950/35 border-b border-blue-200/70 dark:border-blue-900/60 flex items-center justify-between gap-3 shrink-0">
                <span className="text-xs font-medium text-blue-900 dark:text-blue-200">
                  Cài nhanh ứng dụng iMix (PWA Standalone) 1 chạm ngay trên thiết bị này
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await install();
                    if (ok) setOpen(false);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold whitespace-nowrap transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  Cài đặt ngay
                </button>
              </div>
            )}

            {/* 4-Platform Tabs */}
            <div className="px-5 pt-4 shrink-0">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/90 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setTab('android')}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-lg transition-colors whitespace-nowrap ${
                    tab === 'android'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <TabletSmartphone className="w-3.5 h-3.5 text-emerald-500" />
                  Android (.apk)
                </button>
                <button
                  type="button"
                  onClick={() => setTab('ios')}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-lg transition-colors whitespace-nowrap ${
                    tab === 'ios'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5 text-sky-500" />
                  iOS / iPad
                </button>
                <button
                  type="button"
                  onClick={() => setTab('windows')}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-lg transition-colors whitespace-nowrap ${
                    tab === 'windows'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5 text-blue-500" />
                  Windows (.exe)
                </button>
                <button
                  type="button"
                  onClick={() => setTab('macos')}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-lg transition-colors whitespace-nowrap ${
                    tab === 'macos'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Laptop className="w-3.5 h-3.5 text-violet-500" />
                  macOS (.dmg)
                </button>
              </div>
            </div>

            {/* Tab Content */}
            <div className="p-5 overflow-y-auto space-y-4 text-xs leading-relaxed">
              {tab === 'android' && (
                <div className="space-y-3.5">
                  <div className="flex flex-col sm:flex-row items-start gap-4">
                    <div className="flex-1 space-y-2.5">
                      <p className="text-slate-600 dark:text-slate-300">
                        Hỗ trợ cài nhanh chuẩn <strong>Android App (PWA 1 chạm)</strong> hoặc đóng gói file cài đặt gốc{' '}
                        <code className="font-mono text-emerald-600 dark:text-emerald-400">
                          iMix-Browser-v{APP_VERSION}-Android.apk
                        </code>:
                      </p>
                      <div className="space-y-1.5">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          Cách 1 — Cài ngay trên điện thoại Android (0 MB rác)
                        </div>
                        <ol className="space-y-1 text-slate-700 dark:text-slate-200 list-decimal pl-4">
                          <li>
                            Quét mã QR bên cạnh hoặc mở <strong>imix.asia</strong> bằng Chrome / Edge trên Android
                            {isAndroid ? ' (bạn đang dùng Android!)' : ''}.
                          </li>
                          <li>
                            Bấm nút <strong>Cài đặt ngay</strong> (hoặc Menu <strong>⋮</strong> →{' '}
                            <strong>Cài đặt ứng dụng / Thêm vào MH chính</strong>).
                          </li>
                        </ol>
                      </div>
                    </div>

                    {qrDataUrl && (
                      <div className="shrink-0 p-2 rounded-xl bg-white border border-slate-200 shadow-xs text-center space-y-1 self-center sm:self-start">
                        <img src={qrDataUrl} alt="QR mở iMix trên Android" className="w-28 h-28 rounded-lg" />
                        <p className="text-[10px] font-medium text-slate-600 inline-flex items-center gap-1">
                          <QrCode className="w-3 h-3 text-emerald-600" />
                          Quét cài Android
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        Cách 2 — Xuất file cài đặt gốc .APK (Capacitor 6 / GitHub Actions)
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          copyText(
                            'android-cmd',
                            'npm install --legacy-peer-deps && npm run build && cd mobile && npm install --legacy-peer-deps && npm run prepare:dist && npx cap add android && npx cap sync android && cd android && ./gradlew assembleDebug'
                          )
                        }
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-[11px] hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
                      >
                        {copiedId === 'android-cmd' ? (
                          <Check className="w-3 h-3 text-emerald-500" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        {copiedId === 'android-cmd' ? 'Đã chép' : 'Chép lệnh'}
                      </button>
                    </div>
                    <p className="text-slate-600 dark:text-slate-400">
                      Chạy workflow <strong>Build iMix Browser Installers</strong> trên GitHub Actions (chọn{' '}
                      <code className="font-mono">android</code> hoặc <code className="font-mono">all</code>) để tải trực tiếp file{' '}
                      <code className="font-mono">iMix-Browser-v{APP_VERSION}-Android.apk</code>, hoặc nhấp đúp{' '}
                      <code className="font-mono">mobile/build-android.bat</code> trên máy Windows.
                    </p>
                  </div>
                </div>
              )}

              {tab === 'ios' && (
                <div className="space-y-3.5">
                  <div className="flex flex-col sm:flex-row items-start gap-4">
                    <div className="flex-1 space-y-2.5">
                      <p className="text-slate-600 dark:text-slate-300">
                        Tối ưu chuẩn <strong>iOS App (Safari Standalone toàn màn hình)</strong> không cần App Store, kèm bộ nguồn Xcode /{' '}
                        <code className="font-mono text-sky-600 dark:text-sky-400">
                          iMix-Browser-v{APP_VERSION}-iOS.ipa
                        </code>:
                      </p>
                      <div className="space-y-1.5">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          Cách 1 — Cài trực tiếp trên iPhone / iPad (Khuyên dùng)
                        </div>
                        <ol className="space-y-1.5 text-slate-700 dark:text-slate-200 list-decimal pl-4">
                          <li>
                            Quét mã QR hoặc mở <strong>imix.asia</strong> bằng <strong>Safari</strong>
                            {isIOS ? ' (bạn đang ở đúng trên thiết bị iOS!)' : ''}.
                          </li>
                          <li>
                            Chạm biểu tượng <strong>Chia sẻ</strong>{' '}
                            <Share className="inline w-3.5 h-3.5 text-blue-500 -mt-0.5" /> ở thanh dưới cùng Safari.
                          </li>
                          <li>
                            Chọn <strong>Thêm vào Màn hình chính (Add to Home Screen)</strong> → bấm <strong>Thêm</strong>.
                          </li>
                        </ol>
                      </div>
                    </div>

                    {qrDataUrl && (
                      <div className="shrink-0 p-2 rounded-xl bg-white border border-slate-200 shadow-xs text-center space-y-1 self-center sm:self-start">
                        <img src={qrDataUrl} alt="QR mở iMix trên iPhone" className="w-28 h-28 rounded-lg" />
                        <p className="text-[10px] font-medium text-slate-600 inline-flex items-center gap-1">
                          <QrCode className="w-3 h-3 text-sky-600" />
                          Quét mở Safari
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        Cách 2 — Đóng gói file .IPA (Xcode / AltStore / TestFlight)
                      </span>
                      <button
                        type="button"
                        onClick={() => copyText('ios-url', installUrl)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-[11px] hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
                      >
                        {copiedId === 'ios-url' ? (
                          <Check className="w-3 h-3 text-emerald-500" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        {copiedId === 'ios-url' ? 'Đã chép link' : 'Chép link Safari'}
                      </button>
                    </div>
                    <p className="text-slate-600 dark:text-slate-400">
                      Chạy workflow <strong>Build iMix Browser Installers</strong> (chọn <code className="font-mono">ios</code>) trên GitHub Actions để tải{' '}
                      <code className="font-mono">iMix-Browser-v{APP_VERSION}-iOS-unsigned.ipa</code> (cài qua AltStore / Sideloadly), hoặc chạy{' '}
                      <code className="font-mono">mobile/build-ios.command</code> trên máy Mac để mở trực tiếp trong Xcode.
                    </p>
                  </div>
                </div>
              )}

              {tab === 'windows' && (
                <div className="space-y-3">
                  <p className="text-slate-600 dark:text-slate-300">
                    Bản <strong>Windows (.exe) v{APP_VERSION}</strong> chạy nhân Chromium thật (mở trực tiếp 100% Facebook, Shopee, Gmail, Zing MP3, ngân hàng + đủ 6 tiện ích Pro mới). Có 2 cách xuất file{' '}
                    <code className="font-mono text-blue-600 dark:text-blue-400">
                      iMix-Browser-Setup-{APP_VERSION}.exe
                    </code>:
                  </p>
                  <div className="space-y-1.5">
                    <div className="font-semibold text-slate-900 dark:text-white">
                      Cách 1 — Nhấp đúp 1 chạm trên Windows
                    </div>
                    <p className="text-slate-600 dark:text-slate-400">
                      Tải mã nguồn dự án về máy Windows (cần Node.js 20+), mở thư mục{' '}
                      <code className="font-mono text-slate-800 dark:text-slate-200">electron/</code> và nhấp đúp file{' '}
                      <code className="font-mono text-slate-800 dark:text-slate-200">build-windows.bat</code>. File cài đặt{' '}
                      <code className="font-mono">.exe</code> sẽ tự xuất trong <code className="font-mono">electron/release/</code>.
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        Cách 2 — Tự đóng gói trên đám mây (GitHub Actions)
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          copyText(
                            'win-cmd',
                            'npm install --legacy-peer-deps && npm run build && cd electron && npm install --legacy-peer-deps && npm run build:win'
                          )
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-[11px] hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        {copiedId === 'win-cmd' ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                        {copiedId === 'win-cmd' ? 'Đã chép' : 'Chép lệnh'}
                      </button>
                    </div>
                    <p className="text-slate-600 dark:text-slate-400">
                      Đẩy dự án lên GitHub → vào tab <strong>Actions</strong> → chạy workflow{' '}
                      <strong>Build iMix Browser Installers (Win · Mac · Android · iOS)</strong> để tải đồng thời cả 4 bộ cài{' '}
                      <code className="font-mono">.exe</code>, <code className="font-mono">.dmg</code>,{' '}
                      <code className="font-mono">.apk</code> và <code className="font-mono">.ipa</code>.
                    </p>
                  </div>
                </div>
              )}

              {tab === 'macos' && (
                <div className="space-y-3">
                  <p className="text-slate-600 dark:text-slate-300">
                    Bản <strong>macOS (.dmg) v{APP_VERSION}</strong> hỗ trợ cả <strong>Apple Silicon (M1/M2/M3/M4)</strong> và{' '}
                    <strong>Intel</strong> với nhân Chromium đầy đủ:
                  </p>
                  <div className="space-y-1.5">
                    <div className="font-semibold text-slate-900 dark:text-white">
                      Cách 1 — Nhấp đúp 1 chạm trên Mac
                    </div>
                    <p className="text-slate-600 dark:text-slate-400">
                      Tải mã nguồn về máy Mac, chạy{' '}
                      <code className="font-mono text-slate-800 dark:text-slate-200">electron/build-macos.command</code> (hoặc chạy lệnh bên dưới) để xuất file{' '}
                      <code className="font-mono">iMix-Browser-{APP_VERSION}-arm64.dmg</code> trong{' '}
                      <code className="font-mono">electron/release/</code>.
                    </p>
                  </div>
                  <div className="relative">
                    <pre className="p-3 rounded-xl bg-slate-900 text-slate-100 font-mono text-[11px] overflow-x-auto">
{`npm install --legacy-peer-deps && npm run build
cd electron && npm install --legacy-peer-deps && npm run build:mac`}
                    </pre>
                    <button
                      type="button"
                      onClick={() =>
                        copyText(
                          'mac-cmd',
                          'npm install --legacy-peer-deps && npm run build && cd electron && npm install --legacy-peer-deps && npm run build:mac'
                        )
                      }
                      className="absolute top-2 right-2 inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-800 text-slate-200 hover:bg-slate-700 text-[11px]"
                    >
                      {copiedId === 'mac-cmd' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      {copiedId === 'mac-cmd' ? 'Đã chép' : 'Chép'}
                    </button>
                  </div>
                  <p className="text-slate-500 dark:text-slate-400">
                    Hoặc đẩy lên GitHub và chạy workflow <strong>Build iMix Browser Installers</strong> để GitHub tự build file{' '}
                    <code className="font-mono">.dmg</code> trên máy Mac đám mây miễn phí.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;
  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-medium text-white shadow-lg">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Đang ngoại tuyến — Hiển thị dữ liệu đã lưu trong bộ nhớ đệm.</span>
    </div>
  );
};
