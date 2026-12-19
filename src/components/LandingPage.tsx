import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  AlarmClock,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Columns2,
  Copy,
  Download,
  EyeOff,
  Laptop,
  Lock,
  Mail,
  Menu,
  Minus,
  Monitor,
  PlayCircle,
  QrCode,
  Share,
  ShieldCheck,
  Smartphone,
  TabletSmartphone,
  X,
  Zap,
} from 'lucide-react';
import { ImixLogo, IMIX_DOMAIN, IMIX_WEBSITE_URL } from './ImixLogo';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useLatestImixRelease } from '../lib/releases';
import { LanguageSwitcher, useLanguage } from '../contexts/LanguageContext';
import {
  LazyMediaImage,
  PREMIUM_EASE,
  PanelSkeleton,
  RevealBlock,
  ScrollProgressBar,
  SpotlightCard,
  StaggerGroup,
  StaggerItem,
} from './PremiumMotion';

const LandingBrowserPreview = lazy(() =>
  import('./LandingBrowserPreview').then((m) => ({ default: m.LandingBrowserPreview }))
);

type PlatformId = 'windows' | 'macos-arm' | 'macos-intel' | 'android' | 'ios';

interface LandingPageProps {
  onLaunchBrowser: (initialAction?: 'tempmail' | 'tabpack' | 'demo') => void;
}

const WORKSPACE_IMG = '/src/assets/images/imix_premium_workspace_1797673688148.jpg';
const VAULT_IMG = '/src/assets/images/imix_premium_vault_1797673690025.jpg';
const ECOSYSTEM_IMG = '/src/assets/images/imix_premium_ecosystem_1797673690912.jpg';

function detectInitialPlatform(): PlatformId {
  if (typeof navigator === 'undefined') return 'windows';
  const ua = navigator.userAgent.toLowerCase();
  if (/android/.test(ua)) return 'android';
  if (/iphone|ipad|ipod/.test(ua)) return 'ios';
  if (/mac os x/.test(ua)) return 'macos-arm';
  return 'windows';
}

export const LandingPage: React.FC<LandingPageProps> = ({ onLaunchBrowser }) => {
  const { t } = useLanguage();
  const { isInstallable, install } = usePWAInstall();
  const release = useLatestImixRelease();

  const comparisonRows = [
    {
      capability: t(
        'Chặn quảng cáo & YouTube Ads ngay tầng mạng',
        'Network-level Ad & YouTube Ad Blocking'
      ),
      imix: t(
        'Tích hợp sẵn, không cần cài thêm tiện ích',
        'Built-in natively, no extensions needed'
      ),
      defaultBrowser: t('Cần cài tiện ích bên thứ ba', 'Requires third-party extensions'),
      imixIncluded: true,
      defaultIncluded: false,
    },
    {
      capability: t(
        'Chia đôi màn hình đồng bộ cuộn & Gói Tab .imix',
        'Scroll-Synced Split View & .imix Tab Packs'
      ),
      imix: t(
        'Có sẵn trên thanh công cụ, chia sẻ 1 chạm',
        'Built into the toolbar with 1-click sharing'
      ),
      defaultBrowser: t('Phải tách cửa sổ thủ công', 'Manual window resizing only'),
      imixIncluded: true,
      defaultIncluded: false,
    },
    {
      capability: t(
        'Email Ẩn Danh tạo tức thì & tự bắt mã OTP',
        'Instant Disposable Temp Mail & Auto-OTP'
      ),
      imix: t('Tích hợp ngay cạnh thanh địa chỉ', 'Right next to the address bar'),
      defaultBrowser: t('Không hỗ trợ sẵn', 'Not built in'),
      imixIncluded: true,
      defaultIncluded: false,
    },
    {
      capability: t(
        'Chế độ Demo Mode (Alt+M) che số dư & ẩn tab',
        'Demo Mode (Alt+M) to blur balances & hide tabs'
      ),
      imix: t(
        'Bật tức thì khi họp online hoặc quay màn hình',
        'Instant toggle for live meetings & recordings'
      ),
      defaultBrowser: t('Không hỗ trợ sẵn', 'Not built in'),
      imixIncluded: true,
      defaultIncluded: false,
    },
    {
      capability: t(
        'Đa hồ sơ tách biệt Cookie kèm IP Proxy độc lập',
        'Multi-Profile Cookie Isolation & Per-Profile Proxy'
      ),
      imix: t('Tách riêng từng hồ sơ, đổi trong 1 chạm', 'Fully isolated profiles with 1-click switch'),
      defaultBrowser: t('Chỉ hỗ trợ tách hồ sơ cơ bản', 'Basic profile separation only'),
      imixIncluded: true,
      defaultIncluded: false,
    },
    {
      capability: t(
        'Tương thích website ngân hàng, thương mại điện tử & web app',
        'Full compatibility with banking, e-commerce & web apps'
      ),
      imix: t('Nhân Chromium 100% chuẩn web hiện đại', '100% modern Chromium web engine'),
      defaultBrowser: t('Hỗ trợ chuẩn web', 'Standard web support'),
      imixIncluded: true,
      defaultIncluded: true,
    },
  ];

  const faqItems = [
    {
      q: t('iMix Browser có miễn phí hoàn toàn không?', 'Is iMix Browser completely free?'),
      a: t(
        'Hoàn toàn miễn phí trên tất cả nền tảng Windows, macOS, Android, iOS và phiên bản Web. Toàn bộ công cụ như chặn quảng cáo, chia đôi màn hình, Email Ẩn Danh và đồng bộ đám mây đều mở sẵn.',
        'Yes—100% free across Windows, macOS, Android, iOS, and Web. Ad blocking, Split View, Temp Mail, and Cloud Sync are all unlocked out of the box.'
      ),
    },
    {
      q: t(
        'Các trang ngân hàng, thuế điện tử và ứng dụng công việc có chạy ổn định không?',
        'Do banking sites, tax portals, and work web apps run smoothly?'
      ),
      a: t(
        'Có. Phiên bản cài đặt cho Windows và macOS sử dụng nhân Chromium hiện đại, đảm bảo độ tương thích đầy đủ với cổng ngân hàng, Shopee, Zalo Web, Google Workspace, Figma và hệ thống nội bộ doanh nghiệp.',
        'Yes. Desktop builds for Windows and macOS run on modern Chromium, ensuring seamless compatibility with banking portals, Google Workspace, Figma, Slack, and enterprise tools.'
      ),
    },
    {
      q: t(
        'Dữ liệu mật khẩu và dấu trang đồng bộ được bảo vệ như thế nào?',
        'How are synced passwords and bookmarks protected?'
      ),
      a: t(
        'Dữ liệu đồng bộ gắn chặt với tài khoản riêng của bạn và kho mật khẩu được mã hóa AES-256 mở khóa bằng mã PIN cá nhân. Bạn cũng có thể đốt sạch cookie chỉ riêng một trang web bất kỳ lúc nào.',
        'Synced data stays bound to your private account, and the password vault uses AES-256 encryption unlocked only with your personal PIN. You can also burn cookies for any single site in one click.'
      ),
    },
    {
      q: t(
        'Phiên bản máy tính có tự động cập nhật khi có bản mới không?',
        'Does the desktop app update automatically?'
      ),
      a: t(
        'Có. iMix trên Windows và macOS tích hợp cơ chế kiểm tra và tải bản cập nhật gọn nhẹ ở nền, giúp bạn luôn dùng phiên bản nhanh và an toàn nhất mà không cần tải lại bộ cài thủ công.',
        'Yes. iMix for Windows and macOS checks and installs lightweight updates silently in the background so you stay fast and secure without manual reinstalls.'
      ),
    },
  ];
  const [selectedPlatform, setSelectedPlatform] = useState<PlatformId>(detectInitialPlatform);
  const [osMenuOpen, setOsMenuOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [downloadSectionVisible, setDownloadSectionVisible] = useState(false);
  const [activeSection, setActiveSection] = useState<
    'tong-quan' | 'tinh-nang' | 'bao-mat' | 'so-sanh' | 'tai-xuong'
  >('tong-quan');
  const [isScrolled, setIsScrolled] = useState(false);
  const [featuresMenuOpen, setFeaturesMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const downloadSectionRef = useRef<HTMLElement>(null);
  const featuresMenuRef = useRef<HTMLDivElement>(null);
  const featuresHoverTimerRef = useRef<number | null>(null);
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
      sublabel: t(`Phiên bản v${release.version} · 64-bit (.exe)`, `Version v${release.version} · 64-bit (.exe)`),
      ctaLabel: t('Tải cho Windows', 'Download for Windows'),
      downloadUrl: release.windowsExeUrl,
    },
    {
      id: 'macos-arm',
      label: 'macOS (Apple Silicon)',
      sublabel: t(`Phiên bản v${release.version} · Chip M1–M4 (.dmg)`, `Version v${release.version} · M1–M4 (.dmg)`),
      ctaLabel: t('Tải cho macOS', 'Download for macOS'),
      downloadUrl: release.macArmDmgUrl,
    },
    {
      id: 'macos-intel',
      label: t('macOS (Chip Intel)', 'macOS (Intel)'),
      sublabel: t(`Phiên bản v${release.version} · Mac Intel x64 (.dmg)`, `Version v${release.version} · Intel x64 (.dmg)`),
      ctaLabel: t('Tải cho Mac Intel', 'Download for Intel Mac'),
      downloadUrl: release.macIntelDmgUrl,
    },
    {
      id: 'android',
      label: 'Android',
      sublabel: t(`Phiên bản v${release.version} · File .apk & cài 1 chạm`, `Version v${release.version} · .apk & 1-tap PWA`),
      ctaLabel: t('Tải cho Android', 'Download for Android'),
      downloadUrl: release.androidApkUrl,
    },
    {
      id: 'ios',
      label: 'iPhone & iPad',
      sublabel: t(`Phiên bản v${release.version} · Cài trực tiếp qua Safari`, `Version v${release.version} · Install via Safari`),
      ctaLabel: t('Cài cho iPhone & iPad', 'Install on iPhone & iPad'),
    },
  ];

  const installUrl =
    typeof window !== 'undefined' && /^https?:\/\//i.test(window.location.origin)
      ? window.location.origin
      : IMIX_WEBSITE_URL;

  useEffect(() => {
    const node = downloadSectionRef.current;
    if (!node || downloadSectionVisible) return;
    if (typeof IntersectionObserver === 'undefined') {
      setDownloadSectionVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setDownloadSectionVisible(true);
          observer.disconnect();
        }
      },
      { root: scrollContainerRef.current, rootMargin: '260px 0px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [downloadSectionVisible]);

  useEffect(() => {
    if (!downloadSectionVisible) return;
    let cancelled = false;
    import('qrcode')
      .then(({ default: QRCode }) =>
        QRCode.toDataURL(installUrl, {
          width: 176,
          margin: 1,
          color: { dark: '#0B1120', light: '#FFFFFF' },
        })
      )
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [downloadSectionVisible, installUrl]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (osDropdownRef.current && !osDropdownRef.current.contains(e.target as Node)) {
        setOsMenuOpen(false);
      }
      if (featuresMenuRef.current && !featuresMenuRef.current.contains(e.target as Node)) {
        setFeaturesMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOsMenuOpen(false);
        setFeaturesMenuOpen(false);
        setMobileNavOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
      if (featuresHoverTimerRef.current !== null) {
        window.clearTimeout(featuresHoverTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const scroller = scrollContainerRef.current;
    if (!scroller) return;
    const sectionIds: Array<'tong-quan' | 'tinh-nang' | 'bao-mat' | 'so-sanh' | 'tai-xuong'> = [
      'tong-quan',
      'tinh-nang',
      'bao-mat',
      'so-sanh',
      'tai-xuong',
    ];
    const handleScroll = () => {
      setIsScrolled(scroller.scrollTop > 18);
      const viewportOffset = 140;
      let current: 'tong-quan' | 'tinh-nang' | 'bao-mat' | 'so-sanh' | 'tai-xuong' = 'tong-quan';
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= viewportOffset) {
            current = id;
          }
        }
      }
      setActiveSection(current);
    };
    scroller.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => scroller.removeEventListener('scroll', handleScroll);
  }, []);

  const currentPlatform =
    platformOptions.find((p) => p.id === selectedPlatform) || platformOptions[0];

  const scrollToSection = (
    id: 'tong-quan' | 'tinh-nang' | 'bao-mat' | 'so-sanh' | 'tai-xuong'
  ) => {
    setActiveSection(id);
    setFeaturesMenuOpen(false);
    setMobileNavOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const openFeaturesDropdown = () => {
    if (featuresHoverTimerRef.current !== null) {
      window.clearTimeout(featuresHoverTimerRef.current);
      featuresHoverTimerRef.current = null;
    }
    setFeaturesMenuOpen(true);
  };

  const closeFeaturesDropdownSoon = () => {
    if (featuresHoverTimerRef.current !== null) {
      window.clearTimeout(featuresHoverTimerRef.current);
    }
    featuresHoverTimerRef.current = window.setTimeout(() => {
      setFeaturesMenuOpen(false);
      featuresHoverTimerRef.current = null;
    }, 140);
  };

  const handleCopyMobileLink = () => {
    navigator.clipboard?.writeText(installUrl).catch(() => {});
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 1800);
  };

  const navFeatureItems: Array<{
    title: string;
    desc: string;
    icon: React.FC<{ className?: string }>;
    tone: 'cyan' | 'blue' | 'violet';
    onClick: () => void;
  }> = [
    {
      title: t('Chia đôi màn hình & Gói Tab .imix', 'Split View & .imix Tab Packs'),
      desc: t(
        'Đối chiếu song song đồng bộ cuộn và chia sẻ cả bộ tab trong 1 chạm',
        'Scroll-synced side-by-side browsing and 1-click tab bundle sharing'
      ),
      icon: Columns2,
      tone: 'cyan',
      onClick: () => {
        setFeaturesMenuOpen(false);
        setMobileNavOpen(false);
        onLaunchBrowser('tabpack');
      },
    },
    {
      title: t('Email Ẩn Danh & Tự bắt OTP', 'Temp Mail & Auto-OTP'),
      desc: t(
        'Tạo địa chỉ email phụ trong 1 giây, tự tách sẵn mã xác thực',
        'Spin up a disposable inbox in 1 second with automatic OTP detection'
      ),
      icon: Mail,
      tone: 'blue',
      onClick: () => {
        setFeaturesMenuOpen(false);
        setMobileNavOpen(false);
        onLaunchBrowser('tempmail');
      },
    },
    {
      title: t('Chế độ Demo Mode (Alt+M)', 'Demo Mode (Alt+M)'),
      desc: t(
        'Ẩn thanh dấu trang, che tên tab và làm mờ số liệu nhạy cảm',
        'Hide bookmarks, mask tab titles, and blur sensitive figures live'
      ),
      icon: EyeOff,
      tone: 'violet',
      onClick: () => {
        setFeaturesMenuOpen(false);
        setMobileNavOpen(false);
        onLaunchBrowser('demo');
      },
    },
    {
      title: t('Ghi chú Video & Đa hồ sơ', 'Video Notes & Multi-Profiles'),
      desc: t(
        'Lưu mốc giờ YouTube Alt+N và tách riêng Cookie từng hồ sơ',
        'Save YouTube timestamps (Alt+N) and isolate cookies per profile'
      ),
      icon: PlayCircle,
      tone: 'cyan',
      onClick: () => scrollToSection('tinh-nang'),
    },
  ];

  const getToneCardHoverClasses = (tone: 'cyan' | 'blue' | 'violet') => {
    if (tone === 'cyan') {
      return {
        box: 'hover:bg-cyan-50/80 dark:hover:bg-cyan-950/35 hover:border-cyan-200/90 dark:hover:border-cyan-800/70',
        icon: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 group-hover/item:bg-cyan-500 group-hover/item:text-white',
        title: 'group-hover/item:text-cyan-700 dark:group-hover/item:text-cyan-300',
      };
    }
    if (tone === 'blue') {
      return {
        box: 'hover:bg-blue-50/80 dark:hover:bg-blue-950/35 hover:border-blue-200/90 dark:hover:border-blue-800/70',
        icon: 'bg-blue-600/10 text-blue-600 dark:text-blue-400 group-hover/item:bg-blue-600 group-hover/item:text-white',
        title: 'group-hover/item:text-blue-700 dark:group-hover/item:text-blue-300',
      };
    }
    return {
      box: 'hover:bg-violet-50/80 dark:hover:bg-violet-950/35 hover:border-violet-200/90 dark:hover:border-violet-800/70',
      icon: 'bg-violet-600/10 text-violet-600 dark:text-violet-400 group-hover/item:bg-violet-600 group-hover/item:text-white',
      title: 'group-hover/item:text-violet-700 dark:group-hover/item:text-violet-300',
    };
  };

  return (
    <MotionConfig reducedMotion="user">
    <div
      ref={scrollContainerRef}
      className="fixed inset-0 z-40 overflow-y-auto scroll-smooth bg-[#FAFAFC] dark:bg-[#070B14] text-slate-900 dark:text-slate-100 antialiased"
    >
      {/* EXECUTIVE 3-ZONE TOP BAR WITH FULL 3-TONE HOVER SYSTEM (CYAN · COBALT · VIOLET) */}
      <header
        className={`sticky top-0 z-30 transition-all duration-200 ${
          isScrolled
            ? 'bg-white/92 dark:bg-[#070B14]/92 backdrop-blur-xl border-b border-slate-200/90 dark:border-slate-800/90 shadow-[0_10px_30px_-18px_rgba(15,23,42,0.22)] dark:shadow-[0_12px_34px_-16px_rgba(0,0,0,0.75)]'
            : 'bg-[#FAFAFC]/88 dark:bg-[#070B14]/88 backdrop-blur-xl border-b border-slate-200/60 dark:border-slate-800/60'
        }`}
      >
        {/* Subtle 3-Tone Hairline Track + Live Reading Progress Bar */}
        <div
          aria-hidden="true"
          className="h-[2px] w-full bg-gradient-to-r from-cyan-400/25 via-blue-600/25 to-violet-600/25"
        />
        <ScrollProgressBar containerRef={scrollContainerRef} />

        <div className="max-w-6xl mx-auto px-5 sm:px-6 h-14 md:h-[60px] flex items-center justify-between gap-6">
          {/* Zone 1: Single clean wordmark with 3-tone hover refinement */}
          <button
            type="button"
            onClick={() => scrollToSection('tong-quan')}
            className="group inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-lg py-1"
          >
            <ImixLogo className="w-7 h-7 transition-transform duration-200 group-hover:scale-[1.05]" />
            <span className="font-display font-bold text-base tracking-tight text-slate-950 dark:text-white transition-all duration-200 group-hover:bg-gradient-to-r group-hover:from-cyan-500 group-hover:via-blue-600 group-hover:to-violet-600 group-hover:bg-clip-text group-hover:text-transparent">
              iMix Browser
            </span>
          </button>

          {/* Zone 2: Executive Desktop Navigation with 3-Tone Hover & Interactive Features Panel */}
          <nav
            aria-label={t('Điều hướng chính', 'Primary navigation')}
            className="hidden md:flex items-center gap-1.5 text-sm font-medium"
          >
            {/* 1. Tổng quan — Tone 1: Cyan */}
            <button
              type="button"
              onClick={() => scrollToSection('tong-quan')}
              className={`group relative px-3.5 py-2 rounded-lg transition-all duration-150 whitespace-nowrap shrink-0 ${
                activeSection === 'tong-quan'
                  ? 'text-cyan-700 dark:text-cyan-300 bg-cyan-500/[0.08] dark:bg-cyan-400/[0.10]'
                  : 'text-slate-600 dark:text-slate-300 hover:text-cyan-700 dark:hover:text-cyan-300 hover:bg-cyan-500/[0.07] dark:hover:bg-cyan-400/[0.09]'
              }`}
            >
              <span>{t('Tổng quan', 'Overview')}</span>
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute left-3.5 right-3.5 bottom-1 h-[2px] rounded-full bg-gradient-to-r from-cyan-400 via-sky-500 to-blue-500 origin-left transition-transform duration-200 ${
                  activeSection === 'tong-quan'
                    ? 'scale-x-100'
                    : 'scale-x-0 group-hover:scale-x-100'
                }`}
              />
            </button>

            {/* 2. Tính năng + Hover/Click Mega-Menu — Tone 2: Royal Cobalt */}
            <div
              ref={featuresMenuRef}
              className="relative"
              onMouseEnter={openFeaturesDropdown}
              onMouseLeave={closeFeaturesDropdownSoon}
            >
              <button
                type="button"
                onClick={() => setFeaturesMenuOpen((v) => !v)}
                aria-expanded={featuresMenuOpen}
                aria-haspopup="menu"
                className={`group relative inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg transition-all duration-150 whitespace-nowrap shrink-0 ${
                  activeSection === 'tinh-nang' || featuresMenuOpen
                    ? 'text-blue-700 dark:text-sky-300 bg-blue-600/[0.08] dark:bg-blue-500/[0.12]'
                    : 'text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-sky-300 hover:bg-blue-600/[0.07] dark:hover:bg-blue-500/[0.10]'
                }`}
              >
                <span>{t('Tính năng', 'Features')}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-150 ${
                    featuresMenuOpen
                      ? 'rotate-180 text-blue-600 dark:text-sky-400'
                      : 'text-slate-400 group-hover:text-blue-600 dark:group-hover:text-sky-400'
                  }`}
                />
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute left-3.5 right-3.5 bottom-1 h-[2px] rounded-full bg-gradient-to-r from-cyan-400 via-blue-600 to-violet-600 origin-left transition-transform duration-200 ${
                    activeSection === 'tinh-nang' || featuresMenuOpen
                      ? 'scale-x-100'
                      : 'scale-x-0 group-hover:scale-x-100'
                  }`}
                />
              </button>

              <AnimatePresence>
                {featuresMenuOpen && (
                  <motion.div
                    role="menu"
                    initial={{ opacity: 0, y: 8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.985 }}
                    transition={{ duration: 0.18, ease: PREMIUM_EASE }}
                    className="absolute left-1/2 -translate-x-1/2 top-full pt-2 w-[540px] z-40"
                  >
                    <div className="rounded-2xl bg-white/98 dark:bg-[#0D1528]/98 backdrop-blur-xl border border-slate-200/90 dark:border-slate-800 shadow-[0_24px_60px_-20px_rgba(15,23,42,0.28)] dark:shadow-[0_28px_70px_-18px_rgba(0,0,0,0.85)] overflow-hidden">
                      <div className="h-[2px] w-full bg-gradient-to-r from-cyan-400 via-blue-600 to-violet-600" />
                      <div className="p-2.5 grid grid-cols-2 gap-1.5">
                        {navFeatureItems.map((item) => {
                          const Icon = item.icon;
                          const styles = getToneCardHoverClasses(item.tone);
                          return (
                            <button
                              key={item.title}
                              type="button"
                              role="menuitem"
                              onClick={item.onClick}
                              className={`group/item text-left p-3 rounded-xl border border-transparent transition-all duration-150 flex items-start gap-2.5 ${styles.box}`}
                            >
                              <div
                                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors duration-150 ${styles.icon}`}
                              >
                                <Icon className="w-4 h-4" />
                              </div>
                              <div className="min-w-0">
                                <p
                                  className={`text-xs font-semibold text-slate-900 dark:text-white transition-colors ${styles.title}`}
                                >
                                  {item.title}
                                </p>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed mt-0.5">
                                  {item.desc}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      <div className="px-3.5 py-2 bg-slate-50/90 dark:bg-slate-950/60 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between text-xs">
                        <span className="text-slate-500 dark:text-slate-400">
                          {t(
                            'Tất cả tích hợp sẵn trên nhân Chromium',
                            'All built natively on modern Chromium'
                          )}
                        </span>
                        <button
                          type="button"
                          onClick={() => scrollToSection('tinh-nang')}
                          className="font-semibold text-blue-600 dark:text-sky-400 hover:text-violet-600 dark:hover:text-violet-400 transition-colors inline-flex items-center gap-1"
                        >
                          <span>{t('Xem toàn bộ tính năng', 'Explore all features')}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* 3. Bảo mật — Tone 2: Royal Cobalt */}
            <button
              type="button"
              onClick={() => scrollToSection('bao-mat')}
              className={`group relative px-3.5 py-2 rounded-lg transition-all duration-150 whitespace-nowrap shrink-0 ${
                activeSection === 'bao-mat'
                  ? 'text-blue-700 dark:text-blue-300 bg-blue-600/[0.08] dark:bg-blue-500/[0.12]'
                  : 'text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-300 hover:bg-blue-600/[0.07] dark:hover:bg-blue-500/[0.10]'
              }`}
            >
              <span>{t('Bảo mật', 'Security')}</span>
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute left-3.5 right-3.5 bottom-1 h-[2px] rounded-full bg-gradient-to-r from-sky-500 via-blue-600 to-indigo-500 origin-left transition-transform duration-200 ${
                  activeSection === 'bao-mat'
                    ? 'scale-x-100'
                    : 'scale-x-0 group-hover:scale-x-100'
                }`}
              />
            </button>

            {/* 4. So sánh — Tone 3: Indigo/Violet */}
            <button
              type="button"
              onClick={() => scrollToSection('so-sanh')}
              className={`group relative px-3.5 py-2 rounded-lg transition-all duration-150 whitespace-nowrap shrink-0 ${
                activeSection === 'so-sanh'
                  ? 'text-violet-700 dark:text-violet-300 bg-violet-600/[0.08] dark:bg-violet-500/[0.12]'
                  : 'text-slate-600 dark:text-slate-300 hover:text-violet-700 dark:hover:text-violet-300 hover:bg-violet-600/[0.07] dark:hover:bg-violet-500/[0.10]'
              }`}
            >
              <span>{t('So sánh', 'Compare')}</span>
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute left-3.5 right-3.5 bottom-1 h-[2px] rounded-full bg-gradient-to-r from-blue-600 via-indigo-500 to-violet-600 origin-left transition-transform duration-200 ${
                  activeSection === 'so-sanh'
                    ? 'scale-x-100'
                    : 'scale-x-0 group-hover:scale-x-100'
                }`}
              />
            </button>

            {/* 5. Tải xuống — Tone 3: Violet/Indigo */}
            <button
              type="button"
              onClick={() => scrollToSection('tai-xuong')}
              className={`group relative px-3.5 py-2 rounded-lg transition-all duration-150 whitespace-nowrap shrink-0 ${
                activeSection === 'tai-xuong'
                  ? 'text-violet-700 dark:text-violet-300 bg-violet-600/[0.08] dark:bg-violet-500/[0.12]'
                  : 'text-slate-600 dark:text-slate-300 hover:text-violet-700 dark:hover:text-violet-300 hover:bg-violet-600/[0.07] dark:hover:bg-violet-500/[0.10]'
              }`}
            >
              <span>{t('Tải xuống', 'Download')}</span>
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute left-3.5 right-3.5 bottom-1 h-[2px] rounded-full bg-gradient-to-r from-cyan-400 via-blue-600 to-violet-600 origin-left transition-transform duration-200 ${
                  activeSection === 'tai-xuong'
                    ? 'scale-x-100'
                    : 'scale-x-0 group-hover:scale-x-100'
                }`}
              />
            </button>
          </nav>

          {/* Zone 3: Compact VI/EN Switcher + Primary Action + Mobile Drawer Button */}
          <div className="flex items-center gap-2.5 shrink-0">
            <LanguageSwitcher variant="landing" />

            <button
              type="button"
              onClick={() => onLaunchBrowser()}
              className="group inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 hover:from-cyan-400 hover:via-blue-500 hover:to-violet-500 text-white text-xs sm:text-sm font-semibold shadow-[0_8px_22px_-8px_rgba(37,99,235,0.55)] hover:shadow-[0_12px_28px_-8px_rgba(99,102,241,0.65)] transition-all duration-200 whitespace-nowrap shrink-0"
            >
              <span>{t('Mở iMix Web', 'Open iMix Web')}</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
            </button>

            <button
              type="button"
              onClick={() => setMobileNavOpen((v) => !v)}
              aria-label={
                mobileNavOpen
                  ? t('Đóng menu điều hướng', 'Close navigation menu')
                  : t('Mở menu điều hướng', 'Open navigation menu')
              }
              aria-expanded={mobileNavOpen}
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200/90 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-sky-400 hover:border-blue-300 dark:hover:border-blue-800 transition-colors"
            >
              {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Executive Navigation Drawer */}
        <AnimatePresence>
          {mobileNavOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18, ease: PREMIUM_EASE }}
              className="md:hidden border-t border-slate-200/80 dark:border-slate-800 bg-white/98 dark:bg-[#0B1120]/98 backdrop-blur-xl px-5 py-3.5 space-y-3 shadow-xl"
            >
              <div className="grid grid-cols-1 gap-1">
                {(
                  [
                    { id: 'tong-quan', label: t('Tổng quan', 'Overview'), tone: 'hover:text-cyan-700 dark:hover:text-cyan-300 hover:bg-cyan-500/10' },
                    { id: 'tinh-nang', label: t('Tính năng tích hợp', 'Built-in Features'), tone: 'hover:text-blue-700 dark:hover:text-sky-300 hover:bg-blue-600/10' },
                    { id: 'bao-mat', label: t('Bảo mật & Riêng tư', 'Security & Privacy'), tone: 'hover:text-blue-700 dark:hover:text-blue-300 hover:bg-blue-600/10' },
                    { id: 'so-sanh', label: t('So sánh thực tế', 'Comparison'), tone: 'hover:text-violet-700 dark:hover:text-violet-300 hover:bg-violet-600/10' },
                    { id: 'tai-xuong', label: t('Tải xuống đa nền tảng', 'Downloads'), tone: 'hover:text-violet-700 dark:hover:text-violet-300 hover:bg-violet-600/10' },
                  ] as const
                ).map((item) => {
                  const isActive = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => scrollToSection(item.id)}
                      className={`w-full px-3 py-2 rounded-xl text-left text-sm font-medium flex items-center justify-between transition-colors ${
                        isActive
                          ? 'bg-gradient-to-r from-cyan-500/10 via-blue-600/10 to-violet-600/10 text-blue-700 dark:text-sky-300 font-semibold'
                          : `text-slate-700 dark:text-slate-200 ${item.tone}`
                      }`}
                    >
                      <span>{item.label}</span>
                      {isActive && (
                        <span className="h-1.5 w-6 rounded-full bg-gradient-to-r from-cyan-400 via-blue-600 to-violet-600" />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="pt-2.5 border-t border-slate-200/80 dark:border-slate-800 grid grid-cols-1 gap-1.5">
                {navFeatureItems.slice(0, 3).map((item) => {
                  const Icon = item.icon;
                  const styles = getToneCardHoverClasses(item.tone);
                  return (
                    <button
                      key={item.title}
                      type="button"
                      onClick={item.onClick}
                      className={`group/item w-full text-left p-2 rounded-xl border border-slate-200/70 dark:border-slate-800/80 flex items-center gap-2.5 transition-colors ${styles.box}`}
                    >
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${styles.icon}`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className={`text-xs font-semibold text-slate-900 dark:text-white truncate ${styles.title}`}>
                          {item.title}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {item.desc}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main id="tong-quan">
        {/* 1. FLAGSHIP ARCHITECTURAL HERO — TIGHT PROPORTIONS & FAST CHOREOGRAPHY */}
        <section className="relative pt-8 pb-10 lg:pt-12 lg:pb-14 overflow-hidden">
          {/* Subtle architectural top light */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[440px] bg-[radial-gradient(ellipse_60%_45%_at_50%_0%,rgba(37,99,235,0.09),transparent_70%)] dark:bg-[radial-gradient(ellipse_60%_45%_at_50%_0%,rgba(56,189,248,0.12),transparent_70%)]"
          />

          <div className="relative max-w-6xl mx-auto px-5 sm:px-6">
            <div className="max-w-4xl mx-auto text-center">
              {/* Quiet unboxed metadata line (Zero-Pill Discipline) */}
              <RevealBlock immediate y={10} delay={0}>
                <div className="flex flex-wrap items-center justify-center gap-2 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                  <span className="font-mono font-medium text-blue-600 dark:text-sky-400 tabular-nums">
                    {t(`Phiên bản v${release.version}`, `Release v${release.version}`)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Windows</span>
                  <span aria-hidden="true">·</span>
                  <span>macOS</span>
                  <span aria-hidden="true">·</span>
                  <span>Android & iOS</span>
                </div>
              </RevealBlock>

              <RevealBlock immediate y={14} delay={0.05}>
                <h1 className="mt-3.5 font-display font-bold text-slate-950 dark:text-white text-[clamp(2.2rem,4.6vw,3.85rem)] leading-[1.06] tracking-[-0.035em] text-balance">
                  {t(
                    'Trình duyệt tinh gọn cho công việc tốc độ cao.',
                    'A streamlined browser built for high-speed work.'
                  )}
                </h1>
              </RevealBlock>

              <RevealBlock immediate y={14} delay={0.1}>
                <p className="mt-4 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl mx-auto">
                  {t(
                    'iMix Browser kết hợp nhân Chromium siêu nhẹ với bộ công cụ thiết yếu tích hợp sẵn: chặn quảng cáo sạch sẽ, chia đôi màn hình đồng bộ cuộn, Email Ẩn Danh bắt OTP và đa hồ sơ tách biệt cookie.',
                    'iMix Browser pairs a lightweight Chromium core with essential built-in tools: clean ad blocking, scroll-synced Split View, instant Temp Mail with auto-OTP, and isolated multi-profiles.'
                  )}
                </p>
              </RevealBlock>

              {/* Single Dominant Primary Split CTA + Quiet Secondary */}
              <RevealBlock immediate y={12} delay={0.15}>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <div ref={osDropdownRef} className="relative inline-flex items-stretch">
                    {currentPlatform.downloadUrl ? (
                      <a
                        href={currentPlatform.downloadUrl}
                        download
                        className="inline-flex items-center gap-2 pl-5 pr-4 py-3 rounded-l-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 hover:from-cyan-400 hover:via-blue-500 hover:to-violet-500 text-white text-sm sm:text-base font-semibold shadow-[0_12px_28px_-10px_rgba(37,99,235,0.55)] transition-all duration-200 whitespace-nowrap shrink-0 active:scale-[0.99]"
                      >
                        <Download className="w-4 h-4" />
                        <span>{currentPlatform.ctaLabel}</span>
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => scrollToSection('tai-xuong')}
                        className="inline-flex items-center gap-2 pl-5 pr-4 py-3 rounded-l-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 hover:from-cyan-400 hover:via-blue-500 hover:to-violet-500 text-white text-sm sm:text-base font-semibold shadow-[0_12px_28px_-10px_rgba(37,99,235,0.55)] transition-all duration-200 whitespace-nowrap shrink-0 active:scale-[0.99]"
                      >
                        <Download className="w-4 h-4" />
                        <span>{currentPlatform.ctaLabel}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setOsMenuOpen((v) => !v)}
                      aria-label={t('Chọn hệ điều hành khác', 'Choose another operating system')}
                      aria-expanded={osMenuOpen}
                      className="inline-flex items-center justify-center px-3 rounded-r-xl bg-violet-600 hover:bg-violet-500 border-l border-white/20 text-white shadow-[0_12px_28px_-10px_rgba(99,102,241,0.5)] transition-colors"
                    >
                      <ChevronDown
                        className={`w-4 h-4 transition-transform duration-150 ${osMenuOpen ? 'rotate-180' : ''}`}
                      />
                    </button>

                    <AnimatePresence>
                      {osMenuOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: 6, scale: 0.98 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 4, scale: 0.98 }}
                          transition={{ duration: 0.16, ease: PREMIUM_EASE }}
                          className="absolute left-0 top-full mt-2 w-72 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl p-1.5 text-left z-30"
                        >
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
                                className={`w-full px-3 py-2 rounded-lg flex items-center justify-between gap-2 text-left transition-colors ${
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
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  <button
                    type="button"
                    onClick={() => onLaunchBrowser()}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-sm sm:text-base font-semibold transition-colors whitespace-nowrap shrink-0 active:scale-[0.99]"
                  >
                    <span>{t('Trải nghiệm bản Web', 'Launch Web App')}</span>
                    <ArrowUpRight className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                  </button>
                </div>

                <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                  {t(
                    'Miễn phí hoàn toàn · Tự động cập nhật trên Windows & macOS · Không yêu cầu thẻ tín dụng',
                    '100% Free · Auto-updates on Windows & macOS · No credit card required'
                  )}
                </p>
              </RevealBlock>
            </div>

            {/* Interactive Flagship Browser Showcase Stage (Lazy-loaded with zero-CLS skeleton) */}
            <RevealBlock immediate y={16} delay={0.18} className="mt-8 lg:mt-10">
              <Suspense fallback={<PanelSkeleton variant="stage" />}>
                <LandingBrowserPreview onLaunchBrowser={onLaunchBrowser} />
              </Suspense>
            </RevealBlock>

            {/* Full-Width 4-Column Quiet Proof Strip Below Hero */}
            <StaggerGroup className="mt-8 pt-6 border-t border-slate-200/80 dark:border-slate-800/80 grid grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6">
              <StaggerItem>
                <p className="font-display font-bold text-2xl sm:text-[26px] tracking-tight text-slate-950 dark:text-white tabular-nums">
                  100%
                </p>
                <p className="text-xs sm:text-[13px] text-slate-500 dark:text-slate-400 mt-1 leading-snug">
                  {t(
                    'Nhân Chromium tương thích ngân hàng, Shopee & web app',
                    'Chromium engine compatible with banking, commerce & web apps'
                  )}
                </p>
              </StaggerItem>
              <StaggerItem>
                <p className="font-display font-bold text-2xl sm:text-[26px] tracking-tight text-slate-950 dark:text-white tabular-nums">
                  AES-256
                </p>
                <p className="text-xs sm:text-[13px] text-slate-500 dark:text-slate-400 mt-1 leading-snug">
                  {t(
                    'Mã hóa kho mật khẩu đầu cuối bảo vệ bằng mã PIN riêng',
                    'End-to-end encrypted password vault protected by your personal PIN'
                  )}
                </p>
              </StaggerItem>
              <StaggerItem>
                <p className="font-display font-bold text-2xl sm:text-[26px] tracking-tight text-slate-950 dark:text-white tabular-nums">
                  {t('15 phút', '15 min')}
                </p>
                <p className="text-xs sm:text-[13px] text-slate-500 dark:text-slate-400 mt-1 leading-snug">
                  {t(
                    'Tự động ngủ đông tab nền giúp giảm tiêu thụ RAM và pin',
                    'Automatic background tab sleeping cuts RAM & battery drain'
                  )}
                </p>
              </StaggerItem>
              <StaggerItem>
                <p className="font-display font-bold text-2xl sm:text-[26px] tracking-tight text-slate-950 dark:text-white tabular-nums">
                  {t('4 nền tảng', '4 platforms')}
                </p>
                <p className="text-xs sm:text-[13px] text-slate-500 dark:text-slate-400 mt-1 leading-snug">
                  {t(
                    'Đồng bộ dấu trang, ghi chú và phiên làm việc tức thì',
                    'Instant sync for bookmarks, notes, and active sessions'
                  )}
                </p>
              </StaggerItem>
            </StaggerGroup>
          </div>
        </section>

        {/* 2. ASYMMETRIC EDITORIAL CAPABILITIES BENTO */}
        <section
          id="tinh-nang"
          className="imix-lazy-section py-11 lg:py-16 bg-white dark:bg-[#0B1120] border-y border-slate-200/80 dark:border-slate-800/80"
        >
          <div className="max-w-6xl mx-auto px-5 sm:px-6 space-y-7 lg:space-y-9">
            <RevealBlock className="max-w-2xl space-y-2">
              <p className="text-sm font-semibold text-blue-600 dark:text-sky-400">
                {t('Công cụ làm việc tích hợp sẵn', 'Built-in productivity suite')}
              </p>
              <h2 className="font-display font-bold text-2xl sm:text-3xl lg:text-[34px] tracking-[-0.03em] text-slate-950 dark:text-white text-balance">
                {t(
                  'Thay thế hàng loạt tiện ích rời rạc bằng một trình duyệt duy nhất.',
                  'Replace a stack of scattered extensions with one cohesive browser.'
                )}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                {t(
                  'Mọi thao tác lặp lại hằng ngày từ đối chiếu tài liệu, nhận mã OTP đến ghi chú bài giảng đều được thiết kế gọn ngay trên khung trình duyệt.',
                  'Everyday workflows—from side-by-side reviews and OTP capture to timestamped video notes—live neatly inside the browser frame.'
                )}
              </p>
            </RevealBlock>

            {/* Row 1: 7 + 5 Asymmetric Bento */}
            <StaggerGroup className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
              {/* 01. Marquee Editorial Card with Progressive Lazy Photography */}
              <StaggerItem className="lg:col-span-7 flex">
                <SpotlightCard
                  spotlightTint="cyan"
                  className="w-full rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-[#FAFAFC] dark:bg-[#0E1629] overflow-hidden flex flex-col justify-between"
                >
                  <div className="relative z-10 p-5 sm:p-6 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono text-xs font-semibold text-slate-400 tabular-nums">
                        01
                      </span>
                      <Columns2 className="w-4 h-4 text-blue-600 dark:text-sky-400" />
                    </div>
                    <h3 className="font-display font-bold text-xl sm:text-2xl text-slate-950 dark:text-white tracking-tight text-balance">
                      {t(
                        'Chia đôi màn hình đồng bộ cuộn & Gói Tab .imix',
                        'Scroll-Synced Split View & .imix Tab Packs'
                      )}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                      {t(
                        'Đặt hai trang web cạnh nhau ngay trong một cửa sổ để đối chiếu hợp đồng, báo giá hoặc dịch tài liệu song song. Khi hoàn tất nghiên cứu, đóng gói toàn bộ bộ tab thành một file .imix gửi cho đồng đội mở lên trong 1 cú nhấp.',
                        'Place two websites side by side in a single window to compare contracts, quotes, or translations. When research is done, export the entire tab set as a .imix file your teammates can open in one click.'
                      )}
                    </p>
                    <button
                      type="button"
                      onClick={() => onLaunchBrowser('tabpack')}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 dark:text-sky-400 hover:underline pt-0.5"
                    >
                      <span>{t('Dùng thử Gói Tab .imix', 'Try .imix Tab Packs')}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="aspect-[16/9] w-full bg-slate-100 dark:bg-slate-950 border-t border-slate-200/80 dark:border-slate-800">
                    <LazyMediaImage
                      src={WORKSPACE_IMG}
                      alt={t(
                        'Không gian làm việc tối giản với máy tính chạy iMix Browser',
                        'Minimalist workspace desk running iMix Browser'
                      )}
                      fallback={
                        <div className="w-full h-full flex items-center justify-center">
                          <ImixLogo className="w-12 h-12" />
                        </div>
                      }
                    />
                  </div>
                </SpotlightCard>
              </StaggerItem>

              {/* 02. Temp Mail & Auto OTP */}
              <StaggerItem className="lg:col-span-5 flex">
                <SpotlightCard
                  spotlightTint="blue"
                  className="w-full rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-[#FAFAFC] dark:bg-[#0E1629] p-5 sm:p-6 flex flex-col justify-between gap-5"
                >
                  <div className="relative z-10 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono text-xs font-semibold text-slate-400 tabular-nums">
                        02
                      </span>
                      <Mail className="w-4 h-4 text-blue-600 dark:text-sky-400" />
                    </div>
                    <h3 className="font-display font-bold text-xl sm:text-2xl text-slate-950 dark:text-white tracking-tight text-balance">
                      {t(
                        'Email Ẩn Danh tạo trong 1 giây & tự bắt mã OTP',
                        '1-Second Disposable Email & Auto-OTP Catcher'
                      )}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {t(
                        'Giữ hộp thư chính không còn thư rác mỗi khi đăng ký dùng thử phần mềm hoặc tải tài liệu. Hộp thư tự cập nhật mỗi 8 giây và nổi bật ngay mã xác thực OTP để sao chép tức thì.',
                        'Keep spam out of your real inbox when signing up for trials or downloads. Your temporary inbox polls every 8 seconds and highlights incoming OTP codes for instant copy.'
                      )}
                    </p>
                  </div>

                  <div className="relative z-10 space-y-4 pt-4 border-t border-slate-200/80 dark:border-slate-800">
                    <div className="space-y-1.5 text-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 dark:text-slate-400">
                          {t('Thời gian khởi tạo', 'Setup time')}
                        </span>
                        <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                          {t('< 1 giây', '< 1 sec')}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 dark:text-slate-400">
                          {t('Chu kỳ quét mã OTP', 'OTP refresh cycle')}
                        </span>
                        <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                          {t('Mỗi 8 giây', 'Every 8s')}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onLaunchBrowser('tempmail')}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 dark:text-sky-400 hover:underline"
                    >
                      <span>{t('Mở Email Ẩn Danh ngay', 'Open Temp Mail now')}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </SpotlightCard>
              </StaggerItem>
            </StaggerGroup>

            {/* Row 2: 5 + 7 Asymmetric Bento */}
            <StaggerGroup className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
              {/* 03. Demo Mode & Boss Key */}
              <StaggerItem className="lg:col-span-5 flex">
                <SpotlightCard
                  spotlightTint="violet"
                  className="w-full rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-[#FAFAFC] dark:bg-[#0E1629] p-5 sm:p-6 flex flex-col justify-between gap-5"
                >
                  <div className="relative z-10 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono text-xs font-semibold text-slate-400 tabular-nums">
                        03
                      </span>
                      <EyeOff className="w-4 h-4 text-blue-600 dark:text-sky-400" />
                    </div>
                    <h3 className="font-display font-bold text-xl sm:text-2xl text-slate-950 dark:text-white tracking-tight text-balance">
                      {t(
                        'Chia sẻ màn hình tự tin với Demo Mode',
                        'Share your screen confidently with Demo Mode'
                      )}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {t(
                        'Nhấn Alt+M trước khi thuyết trình hoặc quay video hướng dẫn. iMix lập tức ẩn thanh dấu trang, che tên tab riêng tư và cho phép bạn kéo chuột làm mờ bất kỳ vùng số liệu nào.',
                        'Hit Alt+M before presenting or recording a walkthrough. iMix hides your bookmark bar, masks private tab titles, and lets you draw blur shields over any sensitive numbers.'
                      )}
                    </p>
                  </div>

                  <div className="relative z-10 pt-4 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => onLaunchBrowser('demo')}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 dark:text-sky-400 hover:underline"
                    >
                      <span>{t('Bật thử Demo Mode', 'Try Demo Mode')}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                      Alt+M · Alt+B
                    </span>
                  </div>
                </SpotlightCard>
              </StaggerItem>

              {/* 04. Tab Snooze, YouTube Notes & Multi-Profile */}
              <StaggerItem className="lg:col-span-7 flex">
                <SpotlightCard
                  spotlightTint="blue"
                  className="w-full rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-[#FAFAFC] dark:bg-[#0E1629] p-5 sm:p-6 flex flex-col justify-between gap-5"
                >
                  <div className="relative z-10 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono text-xs font-semibold text-slate-400 tabular-nums">
                        04
                      </span>
                      <PlayCircle className="w-4 h-4 text-blue-600 dark:text-sky-400" />
                    </div>
                    <h3 className="font-display font-bold text-xl sm:text-2xl text-slate-950 dark:text-white tracking-tight text-balance">
                      {t(
                        'Ngủ đông tab nền, hẹn giờ Tab Snooze & Ghi chú Video',
                        'Tab Sleeping, Tab Snooze & Video Timestamp Notes'
                      )}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                      {t(
                        'Mở hàng chục tab làm việc mà máy tính vẫn nhẹ nhàng nhờ cơ chế tự động giải phóng RAM. Hẹn giờ đóng gọn các bài đọc dài để tự bật lại vào sáng mai, lưu ghi chú kèm đúng phút giây trên YouTube và học từ vựng bằng Flashcards tích hợp sẵn.',
                        'Keep dozens of tabs open without slowing down your laptop thanks to automatic RAM release. Snooze long reads until tomorrow morning, capture timestamped YouTube notes, and review English Flashcards built right in.'
                      )}
                    </p>
                  </div>

                  <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-200/80 dark:border-slate-800">
                    <div>
                      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                        <Zap className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0" />
                        <span>{t('Ngủ đông tab', 'Tab Sleep')}</span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                        {t(
                          'Giải phóng bộ nhớ cho các tab không tương tác',
                          'Reclaim memory from idle background tabs'
                        )}
                      </p>
                    </div>

                    <div>
                      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                        <AlarmClock className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0" />
                        <span>Tab Snooze</span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                        {t(
                          'Hẹn giờ tự mở lại trang đúng thời điểm cần xử lý',
                          'Schedule tabs to reopen right when you need them'
                        )}
                      </p>
                    </div>

                    <div>
                      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                        <PlayCircle className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0" />
                        <span>{t('Ghi chú Alt+N', 'Notes Alt+N')}</span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                        {t(
                          'Lưu mốc thời gian video và xuất Markdown gọn gàng',
                          'Capture video timestamps and export clean Markdown'
                        )}
                      </p>
                    </div>
                  </div>
                </SpotlightCard>
              </StaggerItem>
            </StaggerGroup>
          </div>
        </section>

        {/* 3. PRIVACY & SECURITY ARCHITECTURE (DARK OBSIDIAN EDITORIAL SPLIT) */}
        <section
          id="bao-mat"
          className="imix-lazy-section py-11 lg:py-16 max-w-6xl mx-auto px-5 sm:px-6 space-y-10 lg:space-y-12"
        >
          <RevealBlock>
            <div className="rounded-[24px] overflow-hidden bg-[#0B1120] border border-slate-800/90 grid grid-cols-1 lg:grid-cols-12 items-stretch">
              <div className="lg:col-span-5 aspect-[4/3] lg:aspect-auto lg:h-full bg-[#070B14] relative">
                <LazyMediaImage
                  src={VAULT_IMG}
                  alt={t(
                    'Kiến trúc bảo mật và mã hóa nhiều lớp trên iMix Browser',
                    'Multi-layer security and encryption architecture in iMix Browser'
                  )}
                  fallback={
                    <div className="w-full h-full min-h-[240px] flex items-center justify-center">
                      <Lock className="w-12 h-12 text-sky-400" />
                    </div>
                  }
                />
              </div>

              <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-center space-y-4 text-white">
                <div className="flex items-center gap-2 text-sm font-semibold text-sky-400">
                  <ShieldCheck className="w-4 h-4" />
                  <span>{t('Kiến trúc riêng tư mặc định', 'Privacy by default')}</span>
                </div>

                <h2 className="font-display font-bold text-2xl sm:text-3xl tracking-[-0.03em] leading-tight text-balance">
                  {t(
                    'Duyệt web sạch bóng quảng cáo, kiểm soát trọn vẹn từng dấu vết.',
                    'Browse ad-free with complete control over every footprint.'
                  )}
                </h2>

                <p className="text-sm sm:text-[15px] text-slate-300 leading-relaxed">
                  {t(
                    'iMix lọc trình theo dõi và quảng cáo ngay ở tầng kết nối trước khi trang web kịp tải xuống, giúp báo điện tử và video phát mượt hơn đồng thời bảo vệ dữ liệu cá nhân của bạn.',
                    'iMix blocks trackers and intrusive ads at the network layer before pages even render—making articles and videos load noticeably faster while protecting your privacy.'
                  )}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-800">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-white">
                      {t('Đốt cookie riêng từng trang', 'Per-site cookie burn')}
                    </p>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {t(
                        'Xóa sạch phiên đăng nhập chỉ trên 1 trang đang xem mà không ảnh hưởng các tab khác.',
                        'Wipe session cookies for the active site alone without logging you out elsewhere.'
                      )}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-white">
                      {t('Tự làm sạch đường link', 'Automatic tracking cleaner')}
                    </p>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {t(
                        'Loại bỏ tự động tham số theo dõi utm và fbclid mỗi khi bạn sao chép địa chỉ web.',
                        'Strip utm, fbclid, and referral parameters automatically whenever you copy a link.'
                      )}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-white">
                      {t('Kho mật khẩu AES-256', 'AES-256 Password Vault')}
                    </p>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {t(
                        'Mã hóa đầu cuối và chỉ mở khóa khi nhập đúng mã PIN riêng của bạn.',
                        'End-to-end encrypted storage unlocked exclusively with your personal PIN.'
                      )}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-white">
                      {t('Khóa trình duyệt & Boss Key', 'PIN Lock & Boss Key')}
                    </p>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {t(
                        'Chuyển nhanh màn hình làm việc với phím tắt Alt+B khi rời khỏi bàn máy tính.',
                        'Instantly switch to a clean decoy screen with Alt+B whenever you step away.'
                      )}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </RevealBlock>

          {/* Quantified Comparison Proof Table (Adjacent to claims) */}
          <RevealBlock className="space-y-5">
            <div id="so-sanh" className="flex flex-col md:flex-row md:items-end justify-between gap-3">
              <div className="space-y-1.5 max-w-2xl">
                <p className="text-sm font-semibold text-blue-600 dark:text-sky-400">
                  {t('So sánh thực tế', 'Side-by-side comparison')}
                </p>
                <h2 className="font-display font-bold text-2xl sm:text-3xl tracking-[-0.025em] text-slate-950 dark:text-white text-balance">
                  {t(
                    'Những gì iMix làm sẵn ngay từ lần mở đầu tiên',
                    'What iMix includes out of the box from day one'
                  )}
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                {t(
                  'So sánh cấu hình mặc định không cài thêm tiện ích mở rộng',
                  'Comparing default setups with zero third-party extensions installed'
                )}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0B1120] overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[640px]">
                <thead>
                  <tr className="border-b border-slate-200/90 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-4 sm:px-5">{t('Tính năng cốt lõi', 'Core capability')}</th>
                    <th className="py-3 px-4 sm:px-5 text-slate-950 dark:text-white bg-blue-50/60 dark:bg-blue-950/25">
                      iMix Browser
                    </th>
                    <th className="py-3 px-4 sm:px-5">
                      {t('Trình duyệt mặc định', 'Standard browsers')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800/80 text-sm">
                  {comparisonRows.map((row) => (
                    <tr
                      key={row.capability}
                      className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-900/50"
                    >
                      <td className="py-3 px-4 sm:px-5 font-medium text-slate-900 dark:text-slate-100">
                        {row.capability}
                      </td>
                      <td className="py-3 px-4 sm:px-5 bg-blue-50/40 dark:bg-blue-950/15">
                        <div className="flex items-start gap-2 text-slate-900 dark:text-white">
                          <Check className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0 mt-0.5" />
                          <span>{row.imix}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 sm:px-5 text-slate-500 dark:text-slate-400">
                        <div className="flex items-start gap-2">
                          {row.defaultIncluded ? (
                            <Check className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                          ) : (
                            <Minus className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                          )}
                          <span>{row.defaultBrowser}</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </RevealBlock>
        </section>

        {/* 4. MULTI-DEVICE ECOSYSTEM & OFFICIAL DOWNLOAD HUB */}
        <section
          id="tai-xuong"
          ref={downloadSectionRef}
          className="imix-lazy-section py-11 lg:py-16 bg-white dark:bg-[#0B1120] border-t border-slate-200/80 dark:border-slate-800/80"
        >
          <div className="max-w-6xl mx-auto px-5 sm:px-6 space-y-8 lg:space-y-10">
            <RevealBlock>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
                <div className="lg:col-span-5 flex flex-col justify-center space-y-3">
                  <p className="text-sm font-semibold text-blue-600 dark:text-sky-400 tabular-nums">
                    {t(`Phát hành chính thức · v${release.version}`, `Official release · v${release.version}`)}
                  </p>
                  <h2 className="font-display font-bold text-2xl sm:text-3xl lg:text-[34px] tracking-[-0.03em] text-slate-950 dark:text-white text-balance">
                    {t(
                      'Một tài khoản duy nhất, đồng bộ liền mạch trên mọi màn hình.',
                      'One account, synced seamlessly across every screen.'
                    )}
                  </h2>
                  <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                    {t(
                      'Đăng nhập bằng tài khoản Google để mang theo dấu trang, lịch sử, ghi chú và kho mật khẩu từ máy tính văn phòng sang điện thoại di động.',
                      'Sign in with Google to carry your bookmarks, history, notes, and encrypted vault effortlessly between your office desktop and phone.'
                    )}
                  </p>
                </div>

                <div className="lg:col-span-7">
                  <div className="aspect-[16/9] lg:h-full rounded-2xl overflow-hidden border border-slate-200/90 dark:border-slate-800 bg-slate-100 dark:bg-slate-950">
                    <LazyMediaImage
                      src={ECOSYSTEM_IMG}
                      alt={t(
                        'Hệ sinh thái iMix Browser đồng bộ giữa máy tính xách tay, máy tính bảng và điện thoại',
                        'iMix Browser ecosystem synced across laptop, tablet, and smartphone'
                      )}
                      fallback={
                        <div className="w-full h-full flex items-center justify-center">
                          <ImixLogo className="w-12 h-12" />
                        </div>
                      }
                    />
                  </div>
                </div>
              </div>
            </RevealBlock>

            {/* 3-Platform Download Cards */}
            <StaggerGroup className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
              {/* Windows */}
              <StaggerItem className="flex">
                <SpotlightCard
                  spotlightTint="cyan"
                  className="w-full rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-[#FAFAFC] dark:bg-[#0E1629] p-5 sm:p-6 flex flex-col justify-between gap-5"
                >
                  <div className="relative z-10 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <Monitor className="w-5 h-5 text-blue-600 dark:text-sky-400" />
                      <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        v{release.version}
                      </span>
                    </div>
                    <h3 className="font-display font-bold text-lg sm:text-xl text-slate-950 dark:text-white">
                      Windows
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {t('Windows 10 / 11 (64-bit) · Tự động cập nhật', 'Windows 10 / 11 (64-bit) · Auto-updates')}
                    </p>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {t(
                        'Cài đặt gọn trong vài giây với biểu tượng trên Desktop, Start Menu và thanh Taskbar.',
                        'Installs cleanly in seconds with native Desktop, Start Menu, and Taskbar integration.'
                      )}
                    </p>
                  </div>

                  <div className="relative z-10 space-y-2">
                    <a
                      href={release.windowsExeUrl}
                      download
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors whitespace-nowrap"
                    >
                      <Download className="w-4 h-4" />
                      <span>{t('Tải bản Windows (.exe)', 'Download Windows (.exe)')}</span>
                    </a>
                    <p className="text-[11px] text-center text-slate-500 dark:text-slate-400 font-mono truncate">
                      {release.windowsArtifact}
                    </p>
                  </div>
                </SpotlightCard>
              </StaggerItem>

              {/* macOS */}
              <StaggerItem className="flex">
                <SpotlightCard
                  spotlightTint="blue"
                  className="w-full rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-[#FAFAFC] dark:bg-[#0E1629] p-5 sm:p-6 flex flex-col justify-between gap-5"
                >
                  <div className="relative z-10 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <Laptop className="w-5 h-5 text-blue-600 dark:text-sky-400" />
                      <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        v{release.version}
                      </span>
                    </div>
                    <h3 className="font-display font-bold text-lg sm:text-xl text-slate-950 dark:text-white">
                      macOS
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      macOS 12+ · Apple Silicon & Intel
                    </p>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {t(
                        'Kéo thả vào Applications chuẩn macOS, tối ưu tăng tốc phần cứng và tiết kiệm pin cho MacBook.',
                        'Drag-and-drop into Applications with hardware acceleration and MacBook battery efficiency.'
                      )}
                    </p>
                  </div>

                  <div className="relative z-10 space-y-2">
                    <a
                      href={release.macArmDmgUrl}
                      download
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-950 dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-200 text-white dark:text-slate-950 text-sm font-semibold transition-colors whitespace-nowrap"
                    >
                      <Download className="w-4 h-4" />
                      <span>{t('Tải Mac Apple Silicon', 'Download Apple Silicon')}</span>
                    </a>
                    <div className="text-center">
                      <a
                        href={release.macIntelDmgUrl}
                        download
                        className="text-xs font-medium text-blue-600 dark:text-sky-400 hover:underline"
                      >
                        {t('Hoặc tải bản Mac chip Intel (.dmg)', 'Or download for Intel Mac (.dmg)')}
                      </a>
                    </div>
                  </div>
                </SpotlightCard>
              </StaggerItem>

              {/* Android & iOS */}
              <StaggerItem className="flex">
                <SpotlightCard
                  spotlightTint="violet"
                  className="w-full rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-[#FAFAFC] dark:bg-[#0E1629] p-5 sm:p-6 flex flex-col justify-between gap-5"
                >
                  <div className="relative z-10 flex items-start justify-between gap-3">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <TabletSmartphone className="w-5 h-5 text-blue-600 dark:text-sky-400" />
                        <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          v{release.version}
                        </span>
                      </div>
                      <h3 className="font-display font-bold text-lg sm:text-xl text-slate-950 dark:text-white">
                        Android & iOS
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        {t('Quét QR để mở nhanh trên điện thoại. Với iPhone/iPad: chọn Chia sẻ', 'Scan QR to open on mobile. On iPhone/iPad: tap Share')}{' '}
                        <Share className="inline w-3 h-3 text-blue-600 dark:text-sky-400 -mt-0.5" /> →{' '}
                        {t('Thêm vào Màn hình chính.', 'Add to Home Screen.')}
                      </p>
                    </div>

                    <div className="p-1.5 rounded-xl bg-white border border-slate-200 shrink-0">
                      {qrDataUrl ? (
                        <img
                          src={qrDataUrl}
                          alt={t('Mã QR mở nhanh iMix Browser trên điện thoại', 'QR code to open iMix Browser on mobile')}
                          loading="lazy"
                          decoding="async"
                          className="w-20 h-20 rounded imix-pop-in"
                        />
                      ) : (
                        <div className="w-20 h-20 flex items-center justify-center text-slate-400 rounded imix-shimmer">
                          <QrCode className="w-7 h-7" />
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="relative z-10 space-y-2">
                    <a
                      href={release.androidApkUrl}
                      download
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-950 dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-200 text-white dark:text-slate-950 text-sm font-semibold transition-colors whitespace-nowrap"
                    >
                      <Download className="w-4 h-4" />
                      <span>{t('Tải bản Android (.apk)', 'Download Android (.apk)')}</span>
                    </a>

                    <div className="flex items-center justify-center gap-4 text-xs">
                      {isInstallable && (
                        <button
                          type="button"
                          onClick={() => void install()}
                          className="font-semibold text-blue-600 dark:text-sky-400 hover:underline inline-flex items-center gap-1"
                        >
                          <Smartphone className="w-3.5 h-3.5" />
                          <span>{t('Cài 1 chạm', '1-Tap Install')}</span>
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
                        <span>
                          {copiedLink
                            ? t('Đã chép liên kết', 'Link copied')
                            : t('Chép link cài đặt', 'Copy install link')}
                        </span>
                      </button>
                    </div>
                  </div>
                </SpotlightCard>
              </StaggerItem>
            </StaggerGroup>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200/80 dark:border-slate-800/80 text-xs text-slate-500 dark:text-slate-400">
              <span>
                {t(
                  'Bản phát hành chính thức có chữ ký kiểm tra bản dựng tự động',
                  'Official verified release builds with automated integrity checks'
                )}
              </span>
              <a
                href={release.releaseUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-blue-600 dark:text-sky-400 hover:underline inline-flex items-center gap-1"
              >
                <span>
                  {t(`Xem ghi chú phát hành v${release.version}`, `View release notes v${release.version}`)}
                </span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </div>

            {/* Concise Editorial FAQ with smooth AnimatePresence reveal */}
            <RevealBlock className="pt-4 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10">
              <div className="lg:col-span-4 space-y-1.5">
                <p className="text-sm font-semibold text-blue-600 dark:text-sky-400">
                  {t('Câu hỏi thường gặp', 'Frequently asked questions')}
                </p>
                <h3 className="font-display font-bold text-xl sm:text-2xl text-slate-950 dark:text-white tracking-tight">
                  {t('Giải đáp nhanh trước khi bắt đầu', 'Quick answers before you start')}
                </h3>
              </div>

              <div className="lg:col-span-8 divide-y divide-slate-200/90 dark:divide-slate-800 border-t border-b border-slate-200/90 dark:border-slate-800">
                {faqItems.map((item, idx) => {
                  const isOpen = openFaqIdx === idx;
                  return (
                    <div key={item.q}>
                      <button
                        type="button"
                        onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                        aria-expanded={isOpen}
                        className="w-full py-3.5 flex items-center justify-between gap-4 text-left"
                      >
                        <span className="font-display font-semibold text-sm sm:text-base text-slate-950 dark:text-white">
                          {item.q}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                            isOpen ? 'rotate-180 text-blue-600 dark:text-sky-400' : ''
                          }`}
                        />
                      </button>
                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            key="faq-answer"
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.22, ease: PREMIUM_EASE }}
                            className="overflow-hidden"
                          >
                            <p className="pb-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                              {item.a}
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </RevealBlock>
          </div>
        </section>

        {/* 5. OBSIDIAN CLOSING CONVERSION STAGE */}
        <section className="imix-lazy-section py-9 lg:py-12 px-5 sm:px-6">
          <RevealBlock>
            <div className="max-w-6xl mx-auto rounded-[24px] bg-[#0B1120] border border-slate-800/90 p-7 sm:p-10 lg:p-12 text-center text-white relative overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_55%_60%_at_50%_0%,rgba(37,99,235,0.28),transparent_70%)]"
              />
              <div className="relative max-w-2xl mx-auto space-y-4">
                <div className="inline-flex">
                  <ImixLogo className="w-11 h-11" />
                </div>
                <h2 className="font-display font-bold text-2xl sm:text-3xl lg:text-4xl tracking-[-0.03em] text-balance">
                  {t(
                    'Bắt đầu trải nghiệm duyệt web gọn gàng và nhanh hơn ngay hôm nay.',
                    'Experience a cleaner, faster way to browse today.'
                  )}
                </h2>
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                  {t(
                    'Tải miễn phí bộ cài chính thức cho Windows và macOS, hoặc khởi chạy ngay bản Web không cần cài đặt.',
                    'Download the official free installer for Windows and macOS, or jump straight into the Web edition with zero install.'
                  )}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                  {currentPlatform.downloadUrl ? (
                    <a
                      href={currentPlatform.downloadUrl}
                      download
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 hover:from-cyan-400 hover:via-blue-500 hover:to-violet-500 text-white text-sm sm:text-base font-semibold shadow-[0_12px_28px_-10px_rgba(37,99,235,0.65)] transition-all duration-200 whitespace-nowrap shrink-0 active:scale-[0.99]"
                    >
                      <Download className="w-4 h-4" />
                      <span>{currentPlatform.ctaLabel}</span>
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => scrollToSection('tai-xuong')}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 hover:from-cyan-400 hover:via-blue-500 hover:to-violet-500 text-white text-sm sm:text-base font-semibold shadow-[0_12px_28px_-10px_rgba(37,99,235,0.65)] transition-all duration-200 whitespace-nowrap shrink-0 active:scale-[0.99]"
                    >
                      <Download className="w-4 h-4" />
                      <span>{currentPlatform.ctaLabel}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onLaunchBrowser()}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-sm sm:text-base font-semibold transition-colors whitespace-nowrap shrink-0 active:scale-[0.99]"
                  >
                    <span>{t('Mở iMix Web', 'Open iMix Web')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </RevealBlock>
        </section>
      </main>

      {/* QUIET EDITORIAL FOOTER */}
      <footer className="border-t border-slate-200/80 dark:border-slate-800/80 py-6">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-2.5">
            <ImixLogo className="w-4 h-4" />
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
              className="hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors"
            >
              {t('Tính năng', 'Features')}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('bao-mat')}
              className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
            >
              {t('Bảo mật', 'Security')}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('so-sanh')}
              className="hover:text-violet-600 dark:hover:text-violet-400 transition-colors"
            >
              {t('So sánh', 'Compare')}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('tai-xuong')}
              className="hover:text-violet-600 dark:hover:text-violet-400 transition-colors"
            >
              {t('Tải xuống', 'Download')}
            </button>
            <button
              type="button"
              onClick={() => onLaunchBrowser()}
              className="font-semibold bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 bg-clip-text text-transparent hover:brightness-110 transition-all"
            >
              {t('Mở iMix Web', 'Open iMix Web')}
            </button>
          </div>
        </div>
      </footer>
    </div>
    </MotionConfig>
  );
};
