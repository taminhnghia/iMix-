import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  AlarmClock,
  ArrowRight,
  Check,
  ChevronDown,
  Columns2,
  Copy,
  Download,
  Eye,
  EyeOff,
  Laptop,
  Mail,
  Monitor,
  PlayCircle,
  QrCode,
  Share,
  ShieldCheck,
  Smartphone,
  Sparkles,
  TabletSmartphone,
  Zap,
} from 'lucide-react';
import { ImixLogo, IMIX_DOMAIN, IMIX_WEBSITE_URL } from './ImixLogo';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useLatestImixRelease } from '../lib/releases';

type PlatformId = 'windows' | 'macos-arm' | 'macos-intel' | 'android' | 'ios';
type FeatureTabId = 'multitask' | 'tempmail' | 'demo' | 'media';

interface LandingPageProps {
  onLaunchBrowser: (initialAction?: 'tempmail' | 'tabpack' | 'demo') => void;
}

const HERO_IMG = '/src/assets/images/imix_hero_showcase_1797506899419.jpg';
const MOBILE_IMG = '/src/assets/images/imix_mobile_sync_1797506897854.jpg';
const PRIVACY_IMG = '/src/assets/images/imix_privacy_shield_1797506900230.jpg';

function detectInitialPlatform(): PlatformId {
  if (typeof navigator === 'undefined') return 'windows';
  const ua = navigator.userAgent.toLowerCase();
  if (/android/.test(ua)) return 'android';
  if (/iphone|ipad|ipod/.test(ua)) return 'ios';
  if (/mac os x/.test(ua)) return 'macos-arm';
  return 'windows';
}

export const LandingPage: React.FC<LandingPageProps> = ({ onLaunchBrowser }) => {
  const { isInstallable, install } = usePWAInstall();
  const release = useLatestImixRelease();
  const [selectedPlatform, setSelectedPlatform] = useState<PlatformId>(detectInitialPlatform);
  const [osMenuOpen, setOsMenuOpen] = useState(false);
  const [activeFeature, setActiveFeature] = useState<FeatureTabId>('multitask');
  const [demoBlurOn, setDemoBlurOn] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState<Record<string, boolean>>({});
  const osDropdownRef = useRef<HTMLDivElement>(null);

  const platformOptions: Array<{
    id: PlatformId;
    label: string;
    sublabel: string;
    ctaLabel: string;
    downloadUrl?: string;
  }> = [
    {
      id: 'windows',
      label: 'Windows 10 / 11',
      sublabel: `Phiên bản v${release.version} · 64-bit (.exe)`,
      ctaLabel: `Tải cho Windows (v${release.version})`,
      downloadUrl: release.windowsExeUrl,
    },
    {
      id: 'macos-arm',
      label: 'macOS (Apple Silicon)',
      sublabel: `Phiên bản v${release.version} · Chip M1–M4 (.dmg)`,
      ctaLabel: `Tải cho macOS (v${release.version})`,
      downloadUrl: release.macArmDmgUrl,
    },
    {
      id: 'macos-intel',
      label: 'macOS (Chip Intel)',
      sublabel: `Phiên bản v${release.version} · Mac Intel x64 (.dmg)`,
      ctaLabel: `Tải cho Mac Intel (v${release.version})`,
      downloadUrl: release.macIntelDmgUrl,
    },
    {
      id: 'android',
      label: 'Android',
      sublabel: `Phiên bản v${release.version} · File .apk & 1 chạm`,
      ctaLabel: `Tải cho Android (v${release.version})`,
      downloadUrl: release.androidApkUrl,
    },
    {
      id: 'ios',
      label: 'iPhone & iPad',
      sublabel: `Phiên bản v${release.version} · Cài trực tiếp qua Safari`,
      ctaLabel: 'Cài cho iPhone & iPad',
    },
  ];

  const installUrl =
    typeof window !== 'undefined' && /^https?:\/\//i.test(window.location.origin)
      ? window.location.origin
      : IMIX_WEBSITE_URL;

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(installUrl, {
      width: 168,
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
  }, [installUrl]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (osDropdownRef.current && !osDropdownRef.current.contains(e.target as Node)) {
        setOsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const currentPlatform =
    platformOptions.find((p) => p.id === selectedPlatform) || platformOptions[0];

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleCopyMobileLink = () => {
    navigator.clipboard?.writeText(installUrl).catch(() => {});
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto scroll-smooth bg-[#F7FAFF] dark:bg-[#090F1D] text-slate-900 dark:text-slate-100 antialiased">
      {/* MICROSOFT EDGE-STYLE AIRY FLUENT HEADER */}
      <header className="sticky top-0 z-30 bg-[#F7FAFF]/88 dark:bg-[#090F1D]/88 backdrop-blur-xl border-b border-slate-200/70 dark:border-slate-800/70">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => scrollToSection('tong-quan')}
            className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0"
          >
            <ImixLogo className="w-7 h-7" />
            <span className="font-display font-bold text-base tracking-tight text-slate-950 dark:text-white">
              iMix <span className="font-medium text-blue-600 dark:text-sky-400">Browser</span>
            </span>
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <button
              type="button"
              onClick={() => scrollToSection('tong-quan')}
              className="hover:text-blue-600 dark:hover:text-sky-400 transition-colors whitespace-nowrap shrink-0"
            >
              Tổng quan
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('tinh-nang')}
              className="hover:text-blue-600 dark:hover:text-sky-400 transition-colors whitespace-nowrap shrink-0"
            >
              Tính năng
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('rieng-tu')}
              className="hover:text-blue-600 dark:hover:text-sky-400 transition-colors whitespace-nowrap shrink-0"
            >
              Riêng tư & Tốc độ
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('tai-xuong')}
              className="hover:text-blue-600 dark:hover:text-sky-400 transition-colors whitespace-nowrap shrink-0"
            >
              Tải xuống
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => onLaunchBrowser()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <span>Dùng ngay trên Web</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main id="tong-quan">
        {/* 1. CENTERED LUMINOUS MICROSOFT EDGE-STYLE HERO */}
        <section className="relative overflow-hidden pt-14 pb-20 lg:pt-20 lg:pb-28">
          {/* Signature Edge Fluent Aurora Ambient Glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[560px] bg-[radial-gradient(ellipse_70%_55%_at_22%_18%,rgba(6,214,242,0.18),transparent_65%),radial-gradient(ellipse_65%_55%_at_78%_14%,rgba(124,58,237,0.16),transparent_65%),radial-gradient(ellipse_60%_50%_at_50%_40%,rgba(37,99,235,0.10),transparent_70%)] dark:bg-[radial-gradient(ellipse_70%_55%_at_22%_18%,rgba(6,214,242,0.16),transparent_65%),radial-gradient(ellipse_65%_55%_at_78%_14%,rgba(124,58,237,0.20),transparent_65%)]"
          />

          <div className="relative max-w-5xl mx-auto px-6 text-center flex flex-col items-center">
            {/* Centered Floating App Logo */}
            <div className="mb-6 p-2 rounded-[22px] bg-white/85 dark:bg-slate-900/85 border border-white dark:border-slate-800 shadow-[0_14px_36px_-10px_rgba(37,99,235,0.28)]">
              <ImixLogo className="w-14 h-14 sm:w-16 sm:h-16" />
            </div>

            <h1 className="font-display font-bold text-slate-950 dark:text-white text-[clamp(2.35rem,5vw,4rem)] leading-[1.08] tracking-tight max-w-4xl text-balance">
              Trình duyệt nhanh hơn, gọn gàng hơn và thông minh hơn mỗi ngày.
            </h1>

            <p className="mt-5 text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
              Gặp gỡ <strong className="font-semibold text-slate-900 dark:text-white">iMix Browser</strong> — trình duyệt nhân Chromium tích hợp sẵn chặn quảng cáo sạch sẽ, chia đôi màn hình đồng bộ cuộn, Email ẩn danh bắt OTP và đồng bộ mượt mà trên mọi thiết bị.
            </p>

            {/* Signature Edge Split Download CTA + OS Picker */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <div ref={osDropdownRef} className="relative inline-flex items-stretch">
                {currentPlatform.downloadUrl ? (
                  <a
                    href={currentPlatform.downloadUrl}
                    download
                    className="inline-flex items-center gap-2.5 pl-6 pr-5 py-3.5 rounded-l-full bg-gradient-to-r from-sky-500 via-blue-600 to-indigo-600 hover:brightness-105 text-white text-sm sm:text-base font-semibold shadow-[0_10px_28px_-8px_rgba(37,99,235,0.55)] transition-all whitespace-nowrap shrink-0"
                  >
                    <Download className="w-4 h-4" />
                    <span>{currentPlatform.ctaLabel}</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => scrollToSection('tai-xuong')}
                    className="inline-flex items-center gap-2.5 pl-6 pr-5 py-3.5 rounded-l-full bg-gradient-to-r from-sky-500 via-blue-600 to-indigo-600 hover:brightness-105 text-white text-sm sm:text-base font-semibold shadow-[0_10px_28px_-8px_rgba(37,99,235,0.55)] transition-all whitespace-nowrap shrink-0"
                  >
                    <Download className="w-4 h-4" />
                    <span>{currentPlatform.ctaLabel}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setOsMenuOpen((v) => !v)}
                  aria-label="Chọn hệ điều hành khác"
                  aria-expanded={osMenuOpen}
                  className="inline-flex items-center justify-center px-3.5 rounded-r-full bg-indigo-600 hover:bg-indigo-700 border-l border-white/25 text-white shadow-[0_10px_28px_-8px_rgba(37,99,235,0.55)] transition-colors"
                >
                  <ChevronDown
                    className={`w-4 h-4 transition-transform ${osMenuOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                {osMenuOpen && (
                  <div className="absolute left-0 top-full mt-2 w-72 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl p-1.5 text-left z-30">
                    {platformOptions.map((opt) => {
                      const active = opt.id === selectedPlatform;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setSelectedPlatform(opt.id);
                            setOsMenuOpen(false);
                          }}
                          className={`w-full px-3.5 py-2.5 rounded-xl flex items-center justify-between gap-2 text-left transition-colors ${
                            active
                              ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-sky-300'
                              : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          <div>
                            <p className="text-sm font-semibold">{opt.label}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {opt.sublabel}
                            </p>
                          </div>
                          {active && <Check className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => onLaunchBrowser()}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full bg-white/90 dark:bg-slate-900/90 hover:bg-white dark:hover:bg-slate-800 border border-slate-200/90 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-sm sm:text-base font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <span>Mở thử bản Web</span>
                <ArrowRight className="w-4 h-4 text-blue-600 dark:text-sky-400" />
              </button>
            </div>

            <p className="mt-4 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Miễn phí 100% · Phiên bản <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">v{release.version}</span> · Tự động cập nhật phiên bản mới trên Windows & macOS
            </p>

            {/* Full-Width Edge-Style Floating Browser Showcase Window */}
            <div className="mt-12 w-full max-w-5xl rounded-[26px] border border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 shadow-[0_32px_70px_-24px_rgba(15,23,42,0.22)] dark:shadow-[0_32px_70px_-24px_rgba(0,0,0,0.65)] overflow-hidden">
              {/* Sleek Fluent Browser Top Chrome */}
              <div className="px-4 py-2.5 bg-slate-100/90 dark:bg-slate-950/90 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-rose-400/90" />
                  <span className="w-3 h-3 rounded-full bg-amber-400/90" />
                  <span className="w-3 h-3 rounded-full bg-emerald-400/90" />
                  <div className="hidden sm:flex items-center gap-1.5 ml-3 px-3 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200">
                    <ImixLogo className="w-3.5 h-3.5" />
                    <span>Không gian làm việc · Split View</span>
                  </div>
                </div>

                <div className="flex-1 max-w-md px-3.5 py-1 rounded-full bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-xs font-mono text-slate-500 dark:text-slate-400 truncate text-center">
                  https://{IMIX_DOMAIN}
                </div>

                <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-blue-600 dark:text-sky-400">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Đã chặn quảng cáo</span>
                </div>
              </div>

              {/* Hero Product Visual Canvas */}
              <div className="relative aspect-[16/9] w-full bg-slate-100 dark:bg-slate-950 overflow-hidden">
                {!imgFailed.hero ? (
                  <img
                    src={HERO_IMG}
                    alt="Giao diện duyệt web chia đôi màn hình sạch đẹp của iMix Browser"
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed((prev) => ({ ...prev, hero: true }))}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-8">
                    <ImixLogo className="w-16 h-16" />
                    <p className="font-display font-semibold text-slate-700 dark:text-slate-200">
                      iMix Browser Desktop & Web
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* 2. EDGE-STYLE INTERACTIVE FEATURE EXPLORER WITH FLUENT TABS */}
        <section id="tinh-nang" className="py-18 lg:py-24 bg-white dark:bg-[#0D1527]">
          <div className="max-w-6xl mx-auto px-6 space-y-10">
            <div className="text-center max-w-2xl mx-auto space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-sky-400">
                Trải nghiệm tích hợp sẵn
              </p>
              <h2 className="font-display font-bold text-3xl sm:text-4xl tracking-tight text-slate-950 dark:text-white text-balance">
                Làm được nhiều hơn, ít phiền nhiễu hơn
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                Mọi công cụ hữu ích nhất đã nằm gọn trên thanh trình duyệt — không cần cài rời rạc hàng chục tiện ích làm chậm máy.
              </p>
            </div>

            {/* Centered Edge-Style Fluent Tab Strip */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              {(
                [
                  { id: 'multitask', label: 'Chia đôi & Gói Tab', icon: Columns2 },
                  { id: 'tempmail', label: 'Email Ẩn Danh & OTP', icon: Mail },
                  { id: 'demo', label: 'Chia sẻ màn hình an toàn', icon: EyeOff },
                  { id: 'media', label: 'Ghi chú Video & Đa hồ sơ', icon: PlayCircle },
                ] as Array<{ id: FeatureTabId; label: string; icon: React.FC<{ className?: string }> }>
              ).map((tab) => {
                const Icon = tab.icon;
                const active = activeFeature === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveFeature(tab.id)}
                    className={`inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-blue-600 text-white shadow-[0_8px_22px_-6px_rgba(37,99,235,0.55)]'
                        : 'bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Large Luminous Edge-Style Showcase Stage */}
            <div className="rounded-[28px] border border-slate-200/80 dark:border-slate-800 bg-gradient-to-br from-sky-50/80 via-[#F8FAFF] to-indigo-50/70 dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/35 p-6 sm:p-10 lg:p-12">
              {activeFeature === 'multitask' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
                  <div className="lg:col-span-5 space-y-4">
                    <h3 className="font-display font-bold text-2xl sm:text-3xl text-slate-950 dark:text-white leading-tight">
                      Chia đôi màn hình đồng bộ cuộn & Gói Tab chia sẻ 1 chạm
                    </h3>
                    <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                      Mở song song 2 trang web ngay trong cùng một cửa sổ để đối chiếu tài liệu, báo giá hoặc dịch thuật. Bật đồng bộ cuộn để 2 bên trượt cùng nhau nhịp nhàng, và gom cả bộ tab thành file <span className="font-mono">.imix</span> gửi cho đồng đội mở trong 1 cú nhấp.
                    </p>
                    <button
                      type="button"
                      onClick={() => onLaunchBrowser('tabpack')}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
                    >
                      <span>Thử Gói Tab .imix ngay</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="rounded-2xl bg-white dark:bg-slate-950 border border-slate-200/90 dark:border-slate-800 p-5 shadow-sm space-y-3">
                      <div className="flex items-center justify-between text-xs font-semibold text-blue-600 dark:text-sky-400">
                        <span>Màn hình trái</span>
                        <span className="font-mono text-slate-400">Cuộn 42%</span>
                      </div>
                      <p className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                        Bản thảo hợp đồng gốc.pdf
                      </p>
                      <div className="space-y-2 pt-1">
                        <div className="h-2.5 w-4/5 rounded-full bg-slate-200 dark:bg-slate-800" />
                        <div className="h-2.5 w-full rounded-full bg-blue-100 dark:bg-blue-950" />
                        <div className="h-2.5 w-3/4 rounded-full bg-slate-200 dark:bg-slate-800" />
                        <div className="h-2.5 w-5/6 rounded-full bg-slate-200 dark:bg-slate-800" />
                      </div>
                    </div>

                    <div className="rounded-2xl bg-white dark:bg-slate-950 border border-blue-200 dark:border-blue-900/70 p-5 shadow-sm space-y-3">
                      <div className="flex items-center justify-between text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                        <span>Màn hình phải · Đang đồng bộ</span>
                        <span className="font-mono text-blue-600 dark:text-sky-400">Cuộn 42%</span>
                      </div>
                      <p className="font-display font-semibold text-sm text-slate-900 dark:text-white">
                        Bản chỉnh sửa điều khoản v2
                      </p>
                      <div className="space-y-2 pt-1">
                        <div className="h-2.5 w-4/5 rounded-full bg-slate-200 dark:bg-slate-800" />
                        <div className="h-2.5 w-full rounded-full bg-indigo-100 dark:bg-indigo-950" />
                        <div className="h-2.5 w-2/3 rounded-full bg-slate-200 dark:bg-slate-800" />
                        <div className="h-2.5 w-5/6 rounded-full bg-slate-200 dark:bg-slate-800" />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeFeature === 'tempmail' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
                  <div className="lg:col-span-5 space-y-4">
                    <h3 className="font-display font-bold text-2xl sm:text-3xl text-slate-950 dark:text-white leading-tight">
                      Tạo Email Ẩn Danh trong 1 giây & Tự động bắt mã OTP
                    </h3>
                    <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                      Giữ hộp thư cá nhân luôn sạch bóng quảng cáo khi đăng ký tài khoản dùng thử hoặc tải tài liệu. iMix tự tạo địa chỉ email phụ thực tế, tự làm mới hộp thư mỗi 8 giây và tách sẵn mã xác thực OTP để bạn sao chép tức thì.
                    </p>
                    <button
                      type="button"
                      onClick={() => onLaunchBrowser('tempmail')}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
                    >
                      <span>Mở thử Email Ẩn Danh ngay</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="lg:col-span-7">
                    <div className="rounded-2xl bg-white dark:bg-slate-950 border border-slate-200/90 dark:border-slate-800 p-6 shadow-sm space-y-5">
                      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200/80 dark:border-slate-800">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 flex items-center justify-center shrink-0">
                            <Mail className="w-4 h-4 text-blue-600 dark:text-sky-400" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs text-slate-500 dark:text-slate-400">Địa chỉ email tạm của bạn</p>
                            <p className="font-mono text-sm font-semibold text-slate-900 dark:text-white truncate">
                              imix.guest82@temp-inbox.mail
                            </p>
                          </div>
                        </div>
                        <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                          Đang nhận thư tự động
                        </span>
                      </div>

                      <div className="rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/70 dark:border-blue-900/60 p-4 flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            Mã OTP vừa nhận từ dịch vụ xác thực
                          </p>
                          <p className="font-mono font-bold text-2xl tracking-widest text-blue-700 dark:text-sky-300 tabular-nums mt-0.5">
                            849 216
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onLaunchBrowser('tempmail')}
                          className="px-4 py-2 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
                        >
                          Dùng thật ngay
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeFeature === 'demo' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
                  <div className="lg:col-span-5 space-y-4">
                    <h3 className="font-display font-bold text-2xl sm:text-3xl text-slate-950 dark:text-white leading-tight">
                      Chia sẻ màn hình tự tin mà không lộ dữ liệu riêng tư
                    </h3>
                    <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                      Chỉ với phím tắt <span className="font-mono font-semibold">Alt+M</span>, iMix tự động ẩn thanh dấu trang, đổi tên các tab không liên quan thành “Tab riêng tư” và cho phép bạn kéo chuột vẽ ô che mờ ngay lên số dư, tin nhắn hay email nhạy cảm.
                    </p>
                    <button
                      type="button"
                      onClick={() => onLaunchBrowser('demo')}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
                    >
                      <span>Mở thử chế độ Demo Mode</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="lg:col-span-7">
                    <div className="rounded-2xl bg-white dark:bg-slate-950 border border-slate-200/90 dark:border-slate-800 p-6 shadow-sm space-y-4">
                      <div className="flex items-center justify-between text-xs pb-3 border-b border-slate-200/80 dark:border-slate-800">
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          Xem trước hiệu ứng Demo Mode
                        </span>
                        <span className="text-blue-600 dark:text-sky-400 font-medium">
                          {demoBlurOn ? 'Đang bảo vệ màn hình' : 'Đang hiển thị thường'}
                        </span>
                      </div>

                      <div className="space-y-3 text-sm">
                        <div className="flex items-center justify-between gap-4 py-1">
                          <span className="text-slate-500 dark:text-slate-400">Số dư tài khoản ngân hàng</span>
                          <span
                            className={`font-mono font-bold tabular-nums transition-all ${
                              demoBlurOn ? 'blur-sm select-none text-slate-400' : 'text-slate-950 dark:text-white'
                            }`}
                          >
                            248.900.000 đ
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-4 py-1">
                          <span className="text-slate-500 dark:text-slate-400">Email khách hàng</span>
                          <span
                            className={`font-mono transition-all ${
                              demoBlurOn ? 'blur-sm select-none text-slate-400' : 'text-slate-800 dark:text-slate-200'
                            }`}
                          >
                            vip.partner@company.vn
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-4 py-1">
                          <span className="text-slate-500 dark:text-slate-400">Tiêu đề các tab đang mở</span>
                          <span className="font-medium text-slate-800 dark:text-slate-200">
                            {demoBlurOn ? 'Tab riêng tư · Tab riêng tư' : 'Bảng lương.xlsx · Zalo Web'}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setDemoBlurOn((v) => !v)}
                        className="w-full py-2.5 px-4 rounded-xl bg-slate-100 dark:bg-slate-900 hover:bg-slate-200/80 dark:hover:bg-slate-800 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                      >
                        {demoBlurOn ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                        <span>{demoBlurOn ? 'Tắt chế độ che mờ' : 'Bấm thử hiệu ứng che mờ ngay'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {activeFeature === 'media' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
                  <div className="lg:col-span-5 space-y-4">
                    <h3 className="font-display font-bold text-2xl sm:text-3xl text-slate-950 dark:text-white leading-tight">
                      Ghi chú mốc giờ YouTube & Đa hồ sơ tách biệt hoàn toàn
                    </h3>
                    <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                      Xem bài giảng YouTube không quảng cáo, nhấn <span className="font-mono font-semibold">Alt+N</span> để lưu ghi chú kèm đúng phút giây đang phát và xuất Markdown gọn gàng. Tách riêng cookie cho từng hồ sơ cá nhân, công việc hay tài khoản quảng cáo kèm IP Proxy độc lập.
                    </p>
                    <button
                      type="button"
                      onClick={() => onLaunchBrowser()}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
                    >
                      <span>Khám phá ngay trên iMix Web</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="rounded-2xl bg-white dark:bg-slate-950 border border-slate-200/90 dark:border-slate-800 p-5 space-y-3">
                      <p className="text-xs font-semibold text-blue-600 dark:text-sky-400">
                        Ghi chú Video · Alt+N
                      </p>
                      <div className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                        <p>
                          <span className="font-mono font-bold text-blue-600 dark:text-sky-400">04:18</span> — Cách tối ưu tốc độ tải trang
                        </p>
                        <p>
                          <span className="font-mono font-bold text-blue-600 dark:text-sky-400">12:45</span> — Mẹo phím tắt quản lý 50 tab
                        </p>
                        <p>
                          <span className="font-mono font-bold text-blue-600 dark:text-sky-400">21:03</span> — Tổng kết & danh sách tài liệu
                        </p>
                      </div>
                    </div>

                    <div className="rounded-2xl bg-white dark:bg-slate-950 border border-slate-200/90 dark:border-slate-800 p-5 space-y-3">
                      <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                        Hồ sơ độc lập (Multi-Account)
                      </p>
                      <div className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                        <p className="flex items-center justify-between">
                          <span>Cá nhân</span>
                          <span className="text-slate-400">Cookie riêng</span>
                        </p>
                        <p className="flex items-center justify-between">
                          <span>Công việc</span>
                          <span className="text-slate-400">Cookie riêng</span>
                        </p>
                        <p className="flex items-center justify-between">
                          <span>Kinh doanh / Ads</span>
                          <span className="text-blue-600 dark:text-sky-400 font-medium">Proxy riêng</span>
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 3. EDGE-STYLE ALTERNATING EDITORIAL SHOWCASE: PRIVACY & PERFORMANCE */}
        <section id="rieng-tu" className="py-18 lg:py-24 max-w-6xl mx-auto px-6 space-y-10">
          {/* Row A: Built-in Privacy & Zero-Ad Shield */}
          <div className="rounded-[28px] border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-center">
            <div className="lg:col-span-6 aspect-[4/3] lg:aspect-auto lg:h-full bg-slate-100 dark:bg-slate-950">
              {!imgFailed.privacy ? (
                <img
                  src={PRIVACY_IMG}
                  alt="Bảo mật nhiều lớp và chặn quảng cáo trên iMix Browser"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed((prev) => ({ ...prev, privacy: true }))}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full min-h-[260px] flex items-center justify-center">
                  <ImixLogo className="w-14 h-14" />
                </div>
              )}
            </div>

            <div className="lg:col-span-6 p-7 sm:p-10 lg:p-12 space-y-5">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-sky-400">
                <ShieldCheck className="w-4 h-4" />
                <span>Bảo vệ quyền riêng tư mặc định</span>
              </div>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-slate-950 dark:text-white leading-tight">
                Duyệt web sạch bóng quảng cáo, khóa an toàn từng dấu vết
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                iMix chặn quảng cáo và trình theo dõi ngay ở tầng mạng để trang báo hay YouTube tải nhanh hơn mà không để lại khoảng trống xấu xí. Kho mật khẩu mã hóa đầu cuối AES-256 chỉ mở bằng mã PIN của riêng bạn.
              </p>
              <ul className="space-y-2.5 text-sm text-slate-700 dark:text-slate-200 pt-1">
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0" />
                  <span>Đốt sạch cookie chỉ riêng 1 trang đang xem không mất phiên trang khác</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0" />
                  <span>Tự động cắt mã theo dõi utm / fbclid mỗi khi sao chép đường link</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0" />
                  <span>Phím sếp (Boss Key Alt+B) & Khóa trình duyệt bằng mã PIN tức thì</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Row B: Edge-Style Performance & Tab Snooze Spotlight */}
          <div className="rounded-[28px] border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-7 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-5">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-sky-400">
                <Zap className="w-4 h-4" />
                <span>Hiệu suất nhẹ máy suốt ngày dài</span>
              </div>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-slate-950 dark:text-white leading-tight">
                Ngủ đông tab nền & Hẹn giờ mở lại Tab Snooze
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                Mở hàng chục tab mà máy vẫn mát và mượt. Các tab không dùng sẽ tự động đi vào trạng thái ngủ đông để tiết kiệm RAM và pin laptop. Với những bài đọc hay việc cần làm tối nay, hẹn giờ Tab Snooze để tab tự đóng gọn rồi tự bật lại đúng giờ hẹn.
              </p>
              <div className="grid grid-cols-2 gap-6 pt-2 border-t border-slate-200/80 dark:border-slate-800">
                <div>
                  <p className="font-display font-bold text-2xl sm:text-3xl text-slate-950 dark:text-white tabular-nums">
                    Nhẹ RAM
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Tự động ngủ đông tab không tương tác
                  </p>
                </div>
                <div>
                  <p className="font-display font-bold text-2xl sm:text-3xl text-slate-950 dark:text-white tabular-nums">
                    100% Web
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Chạy mượt ngân hàng, Shopee, Facebook, tiện ích Chrome
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-2xl bg-gradient-to-br from-sky-50 to-indigo-50/80 dark:from-slate-950 dark:to-indigo-950/35 border border-slate-200/80 dark:border-slate-800 p-6 space-y-3.5">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400 pb-2 border-b border-slate-200/80 dark:border-slate-800">
                  <span>Quản lý tab thông minh</span>
                  <span className="text-emerald-600 dark:text-emerald-400">Đang tiết kiệm bộ nhớ</span>
                </div>

                <div className="rounded-xl bg-white dark:bg-slate-900 border border-blue-200/90 dark:border-blue-900/70 px-4 py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Sparkles className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0" />
                    <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      Tài liệu dự án đang làm
                    </span>
                  </div>
                  <span className="text-xs font-medium text-blue-600 dark:text-sky-400 shrink-0">
                    Đang hoạt động
                  </span>
                </div>

                <div className="rounded-xl bg-white/75 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 px-4 py-3 flex items-center justify-between gap-3 opacity-80">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Zap className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span className="text-sm text-slate-700 dark:text-slate-300 truncate">
                      Tin tức công nghệ cuối tuần
                    </span>
                  </div>
                  <span className="text-xs text-slate-500 dark:text-slate-400 shrink-0">
                    Đang ngủ đông
                  </span>
                </div>

                <div className="rounded-xl bg-white/75 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 px-4 py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <AlarmClock className="w-4 h-4 text-amber-500 shrink-0" />
                    <span className="text-sm text-slate-700 dark:text-slate-300 truncate">
                      Báo cáo họp giao ban sáng mai
                    </span>
                  </div>
                  <span className="text-xs font-medium text-amber-600 dark:text-amber-400 shrink-0">
                    Mở lại lúc 09:00
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4. EDGE-STYLE "GET IMIX ON ALL YOUR DEVICES" DOWNLOAD HUB */}
        <section
          id="tai-xuong"
          className="py-18 lg:py-24 bg-white dark:bg-[#0D1527] border-t border-slate-200/80 dark:border-slate-800/80"
        >
          <div className="max-w-6xl mx-auto px-6 space-y-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-6 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-sky-400">
                  Tải xuống chính thức · Phiên bản v{release.version}
                </p>
                <h2 className="font-display font-bold text-3xl sm:text-4xl tracking-tight text-slate-950 dark:text-white text-balance">
                  Sử dụng iMix Browser trên mọi thiết bị của bạn
                </h2>
                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                  Đăng nhập tài khoản Google một lần để giữ dấu trang, lịch sử, ghi chú và kho mật khẩu luôn đồng nhất. Phiên bản Windows và macOS hỗ trợ tự động nâng cấp lên bản mới mỗi khi phát hành.
                </p>
              </div>

              <div className="lg:col-span-6">
                <div className="aspect-[16/9] rounded-2xl overflow-hidden border border-slate-200/90 dark:border-slate-800 bg-slate-100 dark:bg-slate-950">
                  {!imgFailed.mobile ? (
                    <img
                      src={MOBILE_IMG}
                      alt="iMix Browser đồng bộ giữa máy tính và điện thoại"
                      referrerPolicy="no-referrer"
                      onError={() => setImgFailed((prev) => ({ ...prev, mobile: true }))}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <ImixLogo className="w-12 h-12" />
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Clean 3-Card Consumer Download Grid (Windows · macOS · Mobile) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Card 1: Windows */}
              <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-[#F7FAFF] dark:bg-slate-900 p-7 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="w-11 h-11 rounded-2xl bg-blue-600/10 dark:bg-blue-500/15 flex items-center justify-center text-blue-600 dark:text-sky-400">
                      <Monitor className="w-5 h-5" />
                    </div>
                    <span className="font-mono text-xs font-semibold text-blue-600 dark:text-sky-400 tabular-nums">
                      v{release.version}
                    </span>
                  </div>
                  <h3 className="font-display font-bold text-xl text-slate-950 dark:text-white">
                    Windows
                  </h3>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Windows 10 / 11 (64-bit) · Tự động cập nhật
                  </p>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    Cài đặt nhanh trong vài giây, tự động tạo biểu tượng iMix trên màn hình Desktop, Start Menu và thanh Taskbar.
                  </p>
                </div>

                <div className="space-y-2.5">
                  <a
                    href={release.windowsExeUrl}
                    download
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    <span>Tải Windows v{release.version} (.exe)</span>
                  </a>
                  <p className="text-[11px] text-center text-slate-500 dark:text-slate-400 font-mono truncate">
                    {release.windowsArtifact}
                  </p>
                </div>
              </div>

              {/* Card 2: macOS */}
              <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-[#F7FAFF] dark:bg-slate-900 p-7 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="w-11 h-11 rounded-2xl bg-indigo-600/10 dark:bg-indigo-500/15 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                      <Laptop className="w-5 h-5" />
                    </div>
                    <span className="font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
                      v{release.version}
                    </span>
                  </div>
                  <h3 className="font-display font-bold text-xl text-slate-950 dark:text-white">
                    macOS
                  </h3>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    macOS 12+ · Apple Silicon & Intel · Tự động cập nhật
                  </p>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    Kéo thả vào Applications với biểu tượng chuẩn macOS trên thanh Dock, tối ưu GPU và tiết kiệm pin cho MacBook.
                  </p>
                </div>

                <div className="space-y-2.5">
                  <a
                    href={release.macArmDmgUrl}
                    download
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    <span>Tải Mac Apple Silicon v{release.version}</span>
                  </a>
                  <div className="text-center">
                    <a
                      href={release.macIntelDmgUrl}
                      download
                      className="text-xs font-medium text-blue-600 dark:text-sky-400 hover:underline"
                    >
                      Hoặc tải bản Mac chip Intel v{release.version} (.dmg)
                    </a>
                  </div>
                </div>
              </div>

              {/* Card 3: Mobile (Android & iOS + Live QR) */}
              <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-[#F7FAFF] dark:bg-slate-900 p-7 flex flex-col justify-between gap-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-11 h-11 rounded-2xl bg-sky-500/15 flex items-center justify-center text-sky-600 dark:text-sky-400">
                        <TabletSmartphone className="w-5 h-5" />
                      </div>
                      <span className="font-mono text-xs font-semibold text-sky-600 dark:text-sky-400 tabular-nums">
                        v{release.version}
                      </span>
                    </div>
                    <h3 className="font-display font-bold text-xl text-slate-950 dark:text-white">
                      Android & iOS
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      Quét mã QR để mở trên điện thoại. iPhone/iPad: chọn Chia sẻ{' '}
                      <Share className="inline w-3 h-3 text-blue-600 dark:text-sky-400 -mt-0.5" /> → Thêm vào Màn hình chính.
                    </p>
                  </div>

                  <div className="p-2 rounded-xl bg-white border border-slate-200 shrink-0">
                    {qrDataUrl ? (
                      <img
                        src={qrDataUrl}
                        alt="Mã QR cài đặt iMix Browser trên điện thoại"
                        className="w-20 h-20 rounded"
                      />
                    ) : (
                      <div className="w-20 h-20 flex items-center justify-center text-slate-400">
                        <QrCode className="w-7 h-7" />
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-2.5">
                  <a
                    href={release.androidApkUrl}
                    download
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-slate-900 dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-200 text-white dark:text-slate-950 text-sm font-semibold transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    <span>Tải Android v{release.version} (.apk)</span>
                  </a>

                  <div className="flex items-center justify-center gap-3 text-xs">
                    {isInstallable && (
                      <button
                        type="button"
                        onClick={() => void install()}
                        className="font-semibold text-blue-600 dark:text-sky-400 hover:underline inline-flex items-center gap-1"
                      >
                        <Smartphone className="w-3.5 h-3.5" />
                        <span>Cài 1 chạm</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleCopyMobileLink}
                      className="font-medium text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-sky-400 inline-flex items-center gap-1"
                    >
                      {copiedLink ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedLink ? 'Đã chép link cài đặt' : 'Chép link mở trên điện thoại'}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="text-center">
              <a
                href={release.releaseUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-sky-400 hover:underline"
              >
                Xem ghi chú phát hành & tất cả bộ cài phiên bản v{release.version}
              </a>
            </div>
          </div>
        </section>

        {/* 5. LUMINOUS EDGE-STYLE FINAL CTA BANNER */}
        <section className="py-16 lg:py-22 px-6">
          <div className="max-w-5xl mx-auto rounded-[32px] bg-gradient-to-br from-sky-500 via-blue-600 to-indigo-700 p-8 sm:p-12 lg:p-16 text-center text-white shadow-[0_28px_60px_-20px_rgba(37,99,235,0.45)] space-y-6">
            <div className="inline-flex p-2 rounded-2xl bg-white/15 backdrop-blur-md">
              <ImixLogo className="w-12 h-12" />
            </div>
            <h2 className="font-display font-bold text-3xl sm:text-4xl tracking-tight max-w-2xl mx-auto text-balance">
              Sẵn sàng chuyển sang trình duyệt nhanh và gọn gàng hơn?
            </h2>
            <p className="text-sm sm:text-base text-sky-100 max-w-xl mx-auto leading-relaxed">
              Tải xuống hoàn toàn miễn phí cho Windows và macOS, hoặc trải nghiệm ngay bản Web chỉ với 1 lần nhấn.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              {currentPlatform.downloadUrl ? (
                <a
                  href={currentPlatform.downloadUrl}
                  download
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white text-blue-700 hover:bg-sky-50 text-sm sm:text-base font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  <Download className="w-4 h-4" />
                  <span>{currentPlatform.ctaLabel}</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => scrollToSection('tai-xuong')}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white text-blue-700 hover:bg-sky-50 text-sm sm:text-base font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  <Download className="w-4 h-4" />
                  <span>{currentPlatform.ctaLabel}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onLaunchBrowser()}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/30 text-white text-sm sm:text-base font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <span>Dùng ngay trên Web</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* QUIET CONSUMER FOOTER */}
      <footer className="border-t border-slate-200/80 dark:border-slate-800/80 py-8">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2.5">
            <ImixLogo className="w-5 h-5" />
            <span className="font-display font-bold text-slate-900 dark:text-white">iMix Browser</span>
            <span aria-hidden="true">·</span>
            <span>{IMIX_DOMAIN}</span>
            <span aria-hidden="true">·</span>
            <span>© {new Date().getFullYear()} iMix</span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => scrollToSection('tinh-nang')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              Tính năng
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('rieng-tu')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              Riêng tư & Tốc độ
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('tai-xuong')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              Tải xuống
            </button>
            <button
              type="button"
              onClick={() => onLaunchBrowser()}
              className="font-semibold text-blue-600 dark:text-sky-400 hover:underline"
            >
              Mở iMix Web
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
