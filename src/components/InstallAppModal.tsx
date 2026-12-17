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
const GITHUB_DOWNLOAD_BASE = 'https://github.com/taminhnghia/Imix/releases/latest/download';
const DOWNLOAD_URLS = {
  windows: `${GITHUB_DOWNLOAD_BASE}/iMix-Browser-Setup-${APP_VERSION}.exe`,
  macArm: `${GITHUB_DOWNLOAD_BASE}/iMix-Browser-${APP_VERSION}-arm64.dmg`,
  macIntel: `${GITHUB_DOWNLOAD_BASE}/iMix-Browser-${APP_VERSION}-x64.dmg`,
  androidApk: `${GITHUB_DOWNLOAD_BASE}/iMix-Browser-v${APP_VERSION}-Android.apk`,
};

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
        title="Tải iMix Browser cho Windows, macOS, Android & iOS"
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
                      Tải iMix Browser
                    </h2>
                    <span className="px-1.5 py-0.5 rounded-md bg-sky-500/15 text-sky-600 dark:text-sky-400 text-[10px] font-mono font-semibold shrink-0">
                      v{APP_VERSION}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                    imix.asia — Windows (.exe), macOS (.dmg), Android (.apk) & iOS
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

            {/* Direct 1-Click PWA Install Banner */}
            {isInstallable && (
              <div className="px-5 py-3 bg-blue-50 dark:bg-blue-950/35 border-b border-blue-200/70 dark:border-blue-900/60 flex items-center justify-between gap-3 shrink-0">
                <span className="text-xs font-medium text-blue-900 dark:text-blue-200">
                  Cài nhanh ứng dụng iMix 1 chạm ngay trên thiết bị này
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
              </div>
            </div>

            {/* Tab Content */}
            <div className="p-5 overflow-y-auto space-y-4 text-xs leading-relaxed">
              {tab === 'windows' && (
                <div className="space-y-4">
                  <p className="text-slate-600 dark:text-slate-300">
                    Phiên bản <strong>Windows 10 / 11 (64-bit)</strong> chạy nhân Chromium đầy đủ, mở mượt 100% Facebook, Shopee, Gmail, YouTube, ngân hàng và tự động tạo biểu tượng iMix trên màn hình Desktop & thanh Taskbar.
                  </p>
                  <ol className="space-y-1.5 text-slate-700 dark:text-slate-200 list-decimal pl-4">
                    <li>Nhấn nút bên dưới để tải file <code className="font-mono text-blue-600 dark:text-sky-400">iMix-Browser-Setup-{APP_VERSION}.exe</code>.</li>
                    <li>Mở file vừa tải về và bấm Cài đặt để hoàn tất trong vài giây.</li>
                    <li>Đăng nhập Google để đồng bộ dấu trang, ghi chú và kho mật khẩu mã hóa.</li>
                  </ol>
                  <a
                    href={DOWNLOAD_URLS.windows}
                    download
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    <span>Tải iMix cho Windows (.exe)</span>
                  </a>
                </div>
              )}

              {tab === 'macos' && (
                <div className="space-y-4">
                  <p className="text-slate-600 dark:text-slate-300">
                    Phiên bản <strong>macOS 12+ (.dmg)</strong> hỗ trợ đầy đủ cả máy Mac <strong>Apple Silicon (M1–M4)</strong> và <strong>Intel</strong>, tích hợp biểu tượng chuẩn macOS trên thanh Dock.
                  </p>
                  <ol className="space-y-1.5 text-slate-700 dark:text-slate-200 list-decimal pl-4">
                    <li>Chọn đúng bộ cài theo dòng chip máy Mac của bạn bên dưới.</li>
                    <li>Mở file <code className="font-mono">.dmg</code> và kéo biểu tượng iMix Browser vào thư mục Applications.</li>
                    <li>Khởi chạy từ Launchpad hoặc ghim trực tiếp lên thanh Dock.</li>
                  </ol>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <a
                      href={DOWNLOAD_URLS.macArm}
                      download
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
                    >
                      <Download className="w-4 h-4" />
                      <span>Tải Mac Apple Silicon (.dmg)</span>
                    </a>
                    <a
                      href={DOWNLOAD_URLS.macIntel}
                      download
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Bản Mac chip Intel (.dmg)</span>
                    </a>
                  </div>
                </div>
              )}

              {tab === 'android' && (
                <div className="space-y-3.5">
                  <div className="flex flex-col sm:flex-row items-start gap-4">
                    <div className="flex-1 space-y-2.5">
                      <p className="text-slate-600 dark:text-slate-300">
                        Tải trực tiếp file cài đặt Android{' '}
                        <code className="font-mono text-emerald-600 dark:text-emerald-400">
                          iMix-Browser-v{APP_VERSION}-Android.apk
                        </code>{' '}
                        hoặc quét mã QR để cài nhanh 1 chạm trên Chrome:
                      </p>
                      <ol className="space-y-1 text-slate-700 dark:text-slate-200 list-decimal pl-4">
                        <li>
                          Quét mã QR bên cạnh hoặc mở <strong>imix.asia</strong> trên điện thoại Android
                          {isAndroid ? ' (bạn đang dùng Android!)' : ''}.
                        </li>
                        <li>
                          Chọn <strong>Cài đặt ứng dụng</strong> trên Chrome hoặc tải file APK trực tiếp bên dưới.
                        </li>
                      </ol>
                      <div className="pt-1 flex flex-wrap items-center gap-2">
                        <a
                          href={DOWNLOAD_URLS.androidApk}
                          download
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Tải Android (.apk)</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => copyText('android-url', installUrl)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          {copiedId === 'android-url' ? (
                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>{copiedId === 'android-url' ? 'Đã chép link' : 'Chép link cài đặt'}</span>
                        </button>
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
                </div>
              )}

              {tab === 'ios' && (
                <div className="space-y-3.5">
                  <div className="flex flex-col sm:flex-row items-start gap-4">
                    <div className="flex-1 space-y-2.5">
                      <p className="text-slate-600 dark:text-slate-300">
                        Chạy mượt toàn màn hình như ứng dụng gốc trên <strong>iPhone & iPad</strong> mà không cần qua App Store:
                      </p>
                      <ol className="space-y-1.5 text-slate-700 dark:text-slate-200 list-decimal pl-4">
                        <li>
                          Quét mã QR hoặc mở <strong>imix.asia</strong> bằng trình duyệt <strong>Safari</strong>
                          {isIOS ? ' (bạn đang ở đúng trên thiết bị iOS!)' : ''}.
                        </li>
                        <li>
                          Chạm biểu tượng <strong>Chia sẻ</strong>{' '}
                          <Share className="inline w-3.5 h-3.5 text-blue-500 -mt-0.5" /> ở thanh dưới cùng Safari.
                        </li>
                        <li>
                          Chọn <strong>Thêm vào Màn hình chính</strong> → bấm <strong>Thêm</strong>.
                        </li>
                      </ol>
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => copyText('ios-url', installUrl)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          {copiedId === 'ios-url' ? (
                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>{copiedId === 'ios-url' ? 'Đã chép link' : 'Chép link mở trên Safari'}</span>
                        </button>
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
