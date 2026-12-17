import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Copy,
  Download,
  Eye,
  EyeOff,
  ExternalLink,
  Laptop,
  Mail,
  Minus,
  Monitor,
  QrCode,
  Share,
  Smartphone,
  TabletSmartphone,
} from 'lucide-react';
import { ImixLogo, IMIX_DOMAIN, IMIX_WEBSITE_URL } from './ImixLogo';
import { usePWAInstall } from '../hooks/usePWAInstall';

type PlatformId = 'windows' | 'macos' | 'android' | 'ios';
type BillingCycle = 'monthly' | 'annual';

interface LandingPageProps {
  onLaunchBrowser: (initialAction?: 'tempmail' | 'tabpack' | 'demo') => void;
}

const APP_VERSION = '2.1.0';
const GITHUB_RELEASES_URL = 'https://github.com/taminhnghia/Kairo-V1/releases';
const GITHUB_ACTIONS_URL = 'https://github.com/taminhnghia/Kairo-V1/actions';

const HERO_IMG = '/src/assets/images/imix_hero_showcase_1797506899419.jpg';
const MOBILE_IMG = '/src/assets/images/imix_mobile_sync_1797506897854.jpg';
const PRIVACY_IMG = '/src/assets/images/imix_privacy_shield_1797506900230.jpg';

const PLATFORM_META: Record<
  PlatformId,
  {
    name: string;
    shortLabel: string;
    ctaLabel: string;
    artifact: string;
    requirements: string;
    summary: string;
    command: string;
    steps: string[];
  }
> = {
  windows: {
    name: 'Windows',
    shortLabel: 'Windows (.exe)',
    ctaLabel: 'Tải iMix cho Windows',
    artifact: `iMix-Browser-Setup-${APP_VERSION}.exe`,
    requirements: 'Windows 10 / 11 (64-bit) · Nhân Chromium đầy đủ',
    summary:
      'Chạy trực tiếp 100% mọi trang web ngân hàng, Facebook, Shopee, Gmail, YouTube với bộ chặn quảng cáo cấp mạng và hỗ trợ tiện ích Chrome.',
    command:
      'npm install --legacy-peer-deps && npm run build && cd electron && npm install --legacy-peer-deps && npm run build:win',
    steps: [
      'Tải file iMix-Browser-Setup-2.1.0.exe từ GitHub Releases hoặc chạy electron/build-windows.bat.',
      'Mở trình cài đặt, chọn thư mục mong muốn và khởi chạy ngay sau khi hoàn tất.',
      'Đăng nhập tài khoản Google để đồng bộ dấu trang, ghi chú và mật khẩu mã hóa.',
    ],
  },
  macos: {
    name: 'macOS',
    shortLabel: 'macOS (.dmg)',
    ctaLabel: 'Tải iMix cho macOS',
    artifact: `iMix-Browser-${APP_VERSION}-arm64.dmg`,
    requirements: 'macOS 12+ · Apple Silicon (M1–M4) & Intel',
    summary:
      'Tối ưu hóa tốc độ dựng hình GPU và tiết kiệm pin cho MacBook, hỗ trợ đầy đủ cửa sổ không viền, Split View và đồng bộ đa hồ sơ.',
    command:
      'npm install --legacy-peer-deps && npm run build && cd electron && npm install --legacy-peer-deps && npm run build:mac',
    steps: [
      'Tải file .dmg (arm64 hoặc x64) từ GitHub Releases hoặc chạy electron/build-macos.command.',
      'Kéo biểu tượng iMix Browser vào thư mục Applications.',
      'Mở ứng dụng và chuyển toàn bộ dấu trang từ Chrome/Safari trong 10 giây.',
    ],
  },
  android: {
    name: 'Android',
    shortLabel: 'Android (.apk)',
    ctaLabel: 'Cài iMix cho Android',
    artifact: `iMix-Browser-v${APP_VERSION}-Android.apk`,
    requirements: 'Android 9.0 trở lên · Hỗ trợ cả APK & PWA 1 chạm',
    summary:
      'Cài đặt 1 chạm trực tiếp trên trình duyệt Chrome không tốn dung lượng rác, hoặc dùng file cài đặt gốc .apk đóng gói bằng Capacitor 6.',
    command:
      'npm install --legacy-peer-deps && npm run build && cd mobile && npm install --legacy-peer-deps && npm run prepare:dist && npx cap add android && npx cap sync android && cd android && ./gradlew assembleDebug',
    steps: [
      'Quét mã QR bên cạnh bằng camera điện thoại Android để mở imix.asia.',
      'Chọn "Cài đặt ứng dụng" trên thanh công cụ Chrome để dùng ngay toàn màn hình.',
      'Hoặc tải file iMix-Browser-v2.1.0-Android.apk từ GitHub Actions / mobile/build-android.bat.',
    ],
  },
  ios: {
    name: 'iOS / iPadOS',
    shortLabel: 'iOS / iPad',
    ctaLabel: 'Cài iMix cho iPhone & iPad',
    artifact: `iMix-Browser-v${APP_VERSION}-iOS-unsigned.ipa`,
    requirements: 'iOS 15+ / iPadOS 15+ · Safari Standalone & IPA',
    summary:
      'Chạy toàn màn hình mượt mà như ứng dụng gốc trên iPhone và iPad với biểu tượng màn hình chính độ phân giải cao, không cần qua App Store.',
    command:
      'npm install --legacy-peer-deps && npm run build && cd mobile && npm install --legacy-peer-deps && npm run prepare:dist && npx cap add ios && npx cap sync ios && npx cap open ios',
    steps: [
      'Quét mã QR bằng iPhone/iPad và mở imix.asia bằng trình duyệt Safari.',
      'Chạm biểu tượng Chia sẻ ở thanh dưới cùng, chọn "Thêm vào Màn hình chính".',
      'Với nhà phát triển: tải file .ipa từ GitHub Actions hoặc chạy mobile/build-ios.command trên Mac.',
    ],
  },
};

const COMPARISON_ROWS: Array<{
  feature: string;
  imix: 'included' | 'extension' | 'none';
  chrome: 'included' | 'extension' | 'none';
  coccoc: 'included' | 'extension' | 'none';
  imixNote: string;
}> = [
  {
    feature: 'Chặn quảng cáo không khoảng trống & Tự qua quảng cáo YouTube',
    imix: 'included',
    chrome: 'extension',
    coccoc: 'included',
    imixNote: 'Tích hợp sẵn cấp mạng',
  },
  {
    feature: 'Email Ẩn Danh 1 Chạm & Tự bắt mã OTP chống spam',
    imix: 'included',
    chrome: 'none',
    coccoc: 'none',
    imixNote: 'Tạo & nhận OTP trực tiếp',
  },
  {
    feature: 'Chế độ Chia sẻ màn hình an toàn (Demo Mode & Vẽ ô che mờ)',
    imix: 'included',
    chrome: 'none',
    coccoc: 'none',
    imixNote: 'Phím tắt Alt+M',
  },
  {
    feature: 'Chia đôi màn hình Split View có Đồng bộ cuộn song song',
    imix: 'included',
    chrome: 'none',
    coccoc: 'none',
    imixNote: 'So sánh tài liệu 2 cột',
  },
  {
    feature: 'Hẹn giờ đóng & tự mở lại Tab tiết kiệm RAM (Tab Snooze)',
    imix: 'included',
    chrome: 'extension',
    coccoc: 'none',
    imixNote: 'Tự mở lại kèm chuông báo',
  },
  {
    feature: 'Đóng gói & chia sẻ bộ Tab làm việc (.imix / Link 1 chạm)',
    imix: 'included',
    chrome: 'none',
    coccoc: 'none',
    imixNote: 'Gom nhóm màu tự động',
  },
  {
    feature: 'Ghi chú kèm mốc thời gian khi xem video YouTube (Xuất Markdown)',
    imix: 'included',
    chrome: 'extension',
    coccoc: 'none',
    imixNote: 'Phím tắt Alt+N',
  },
  {
    feature: 'Đa hồ sơ tách biệt Cookie & Gắn Proxy/IP riêng cho từng hồ sơ',
    imix: 'included',
    chrome: 'extension',
    coccoc: 'extension',
    imixNote: 'HTTP / HTTPS / SOCKS5',
  },
];

const FAQ_ITEMS: Array<{ q: string; a: string }> = [
  {
    q: 'iMix Browser có miễn phí cho người dùng cá nhân không?',
    a: 'Có. Phiên bản iMix Personal hoàn toàn miễn phí trọn đời cho cá nhân, bao gồm đầy đủ nhân trình duyệt, chặn quảng cáo, Email Ẩn Danh bắt OTP, Demo Mode, Split View đồng bộ cuộn, Tab Snooze và đồng bộ tài khoản Google.',
  },
  {
    q: 'Đăng nhập Facebook, Gmail, Shopee hay ngân hàng trên iMix có an toàn không?',
    a: 'Phiên bản Desktop chạy trực tiếp trên nhân Chromium chuẩn, tách biệt cookie theo từng không gian và hồ sơ riêng biệt. Kho mật khẩu sử dụng mã hóa đầu cuối AES-256 cục bộ bằng mã PIN chính của riêng bạn — không ai khác giải mã được.',
  },
  {
    q: 'Tôi có thể chuyển dấu trang từ Chrome hoặc Cốc Cốc sang iMix không?',
    a: 'Có. Trong Cài đặt → Hồ sơ & Đồng bộ, bạn chỉ cần nhập file HTML dấu trang xuất từ Chrome, Edge hoặc Cốc Cốc; toàn bộ liên kết sẽ được nạp gọn gàng trong vài giây.',
  },
  {
    q: 'Làm sao cài iMix Browser trên điện thoại Android và iPhone/iPad?',
    a: 'Trên Android, bạn có thể cài trực tiếp 1 chạm từ Chrome (PWA) hoặc tải file .apk gốc. Trên iPhone/iPad, mở imix.asia bằng Safari rồi chọn Chia sẻ → Thêm vào Màn hình chính để chạy toàn màn hình mượt mà như ứng dụng gốc.',
  },
  {
    q: 'Tại sao tôi có thể dùng thử iMix ngay trên trình duyệt web hiện tại?',
    a: 'iMix Browser có kiến trúc Web & Desktop hợp nhất. Bạn có thể bấm "Dùng ngay trên Web" để trải nghiệm ngay giao diện, đọc báo không quảng cáo, YouTube Cinema, Email OTP, Split View và đồng bộ dữ liệu trước khi tải bộ cài Desktop.',
  },
];

function detectInitialPlatform(): PlatformId {
  if (typeof navigator === 'undefined') return 'windows';
  const ua = navigator.userAgent.toLowerCase();
  if (/android/.test(ua)) return 'android';
  if (/iphone|ipad|ipod/.test(ua)) return 'ios';
  if (/mac os x/.test(ua)) return 'macos';
  return 'windows';
}

export const LandingPage: React.FC<LandingPageProps> = ({ onLaunchBrowser }) => {
  const { isInstallable, install } = usePWAInstall();
  const [selectedPlatform, setSelectedPlatform] = useState<PlatformId>(detectInitialPlatform);
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('annual');
  const [demoPreviewActive, setDemoPreviewActive] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [imgFailed, setImgFailed] = useState<Record<string, boolean>>({});

  // Lead / Pro & Enterprise request form
  const [leadName, setLeadName] = useState('');
  const [leadEmail, setLeadEmail] = useState('');
  const [leadPlan, setLeadPlan] = useState<'pro' | 'enterprise'>('pro');
  const [leadNote, setLeadNote] = useState('');
  const [leadError, setLeadError] = useState<string | null>(null);
  const [leadSubmitted, setLeadSubmitted] = useState(false);

  const installUrl =
    typeof window !== 'undefined' && /^https?:\/\//i.test(window.location.origin)
      ? window.location.origin
      : IMIX_WEBSITE_URL;

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(installUrl, {
      width: 176,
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

  const activePlatform = PLATFORM_META[selectedPlatform];

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleHeroPrimaryDownload = async () => {
    if ((selectedPlatform === 'android' || selectedPlatform === 'windows') && isInstallable) {
      const ok = await install();
      if (ok) return;
    }
    scrollToSection('tai-xuong');
  };

  const handleSelectPaidPlan = (plan: 'pro' | 'enterprise') => {
    setLeadPlan(plan);
    setLeadSubmitted(false);
    setLeadError(null);
    scrollToSection('dang-ky-tu-van');
  };

  const handleLeadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = leadName.trim();
    const cleanEmail = leadEmail.trim();
    if (cleanName.length < 2) {
      setLeadError('Vui lòng nhập họ tên hoặc tên doanh nghiệp của bạn.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setLeadError('Địa chỉ email chưa đúng định dạng. Vui lòng kiểm tra lại.');
      return;
    }
    setLeadError(null);
    setLeadSubmitted(true);
  };

  const renderCellState = (state: 'included' | 'extension' | 'none', note?: string) => {
    if (state === 'included') {
      return (
        <div className="inline-flex items-center gap-1.5 text-slate-900 dark:text-white font-medium">
          <Check className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
          <span>{note || 'Có sẵn'}</span>
        </div>
      );
    }
    if (state === 'extension') {
      return (
        <span className="text-slate-500 dark:text-slate-400">Cần cài tiện ích ngoài</span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-slate-400 dark:text-slate-500">
        <Minus className="w-3.5 h-3.5 shrink-0" />
        <span>Chưa hỗ trợ</span>
      </span>
    );
  };

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto scroll-smooth bg-[#F8FAFC] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 antialiased">
      {/* STRICT 3-ZONE TOP BAR CONTRACT */}
      <header className="sticky top-0 z-30 bg-[#F8FAFC]/92 dark:bg-[#0B1120]/92 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => scrollToSection('top')}
            className="inline-flex items-center gap-2.5 text-lg font-display font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            <ImixLogo className="w-7 h-7" />
            <span>iMix</span>
          </button>

          {/* Zone 2: 4 Clean Single-Line Text Nav Links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <button
              type="button"
              onClick={() => scrollToSection('tinh-nang')}
              className="hover:text-slate-950 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Tính năng
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('so-sanh')}
              className="hover:text-slate-950 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              So sánh
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('tai-xuong')}
              className="hover:text-slate-950 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Tải xuống
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('bang-gia')}
              className="hover:text-slate-950 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Bảng giá
            </button>
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => onLaunchBrowser()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <span>Dùng ngay trên Web</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* 1. HERO SECTION */}
        <section className="max-w-6xl mx-auto px-6 pt-12 pb-16 lg:pt-18 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                <span className="text-blue-600 dark:text-blue-400 font-semibold">iMix Browser 2.1</span>
                <span aria-hidden="true">·</span>
                <span>Nhân Chromium</span>
                <span aria-hidden="true">·</span>
                <span>Windows, macOS, Android & iOS</span>
              </div>

              <h1 className="font-display font-bold text-slate-950 dark:text-white text-[clamp(2.25rem,4vw,3.5rem)] leading-[1.08] tracking-tight text-balance">
                Trình duyệt làm việc nhanh, sạch quảng cáo và bảo vệ bạn ngay từ tab đầu tiên.
              </h1>

              <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                iMix Browser tích hợp sẵn chặn quảng cáo cấp mạng, Email Ẩn Danh tự bắt mã OTP, chế độ chia sẻ màn hình vẽ ô che mờ và Split View đồng bộ cuộn — không cần cài thêm hàng chục tiện ích nặng máy.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <button
                  type="button"
                  onClick={() => void handleHeroPrimaryDownload()}
                  className="inline-flex items-center gap-2.5 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  <Download className="w-4 h-4" />
                  <span>{activePlatform.ctaLabel}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onLaunchBrowser()}
                  className="inline-flex items-center gap-1.5 px-2 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Mở thử bản Web không cần cài</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400 pt-1">
                <span>Miễn phí trọn đời cho cá nhân</span>
                <span aria-hidden="true">·</span>
                <span>Nhập dấu trang từ Chrome trong 10 giây</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{IMIX_DOMAIN}</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[280px] rounded-2xl overflow-hidden border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900">
                {!imgFailed.hero ? (
                  <img
                    src={HERO_IMG}
                    alt="Giao diện không gian làm việc chia đôi của iMix Browser trên máy tính"
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed((prev) => ({ ...prev, hero: true }))}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full min-h-[320px] flex flex-col items-center justify-center p-8 bg-slate-100 dark:bg-slate-900 text-center space-y-3">
                    <ImixLogo className="w-16 h-16" />
                    <p className="font-display font-semibold text-base text-slate-900 dark:text-white">
                      iMix Browser Desktop & Web
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 4-Column Full-Width Proof Strip below Hero */}
          <div className="mt-12 pt-8 border-t border-slate-200/90 dark:border-slate-800 grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
            <div className="space-y-1">
              <p className="font-display font-bold text-2xl text-slate-950 dark:text-white tabular-nums">
                0 quảng cáo
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Lọc cấp mạng và tự xóa khoảng trống trên báo chí, YouTube
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-display font-bold text-2xl text-slate-950 dark:text-white tabular-nums">
                4 nền tảng
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Windows (.exe), macOS (.dmg), Android (.apk) & iOS / iPad
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-display font-bold text-2xl text-slate-950 dark:text-white tabular-nums">
                AES-256
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Mã hóa đầu cuối kho mật khẩu và tách riêng cookie từng hồ sơ
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-display font-bold text-2xl text-slate-950 dark:text-white tabular-nums">
                100% Web
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Mở mượt Facebook, Gmail, Shopee, ngân hàng và tiện ích Chrome
              </p>
            </div>
          </div>
        </section>

        {/* 2. CAPABILITIES ASYMMETRIC BENTO SHOWCASE */}
        <section
          id="tinh-nang"
          className="border-t border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#0F172A]/60 py-18 lg:py-24"
        >
          <div className="max-w-6xl mx-auto px-6 space-y-12">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                Tiện ích tích hợp nhân gốc
              </p>
              <h2 className="font-display font-bold text-3xl sm:text-4xl tracking-tight text-slate-950 dark:text-white text-balance">
                Những công cụ bạn cần hàng ngày, đã có sẵn bên trong trình duyệt.
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                Thay vì cài rời rạc 8 tiện ích mở rộng tiêu tốn RAM, iMix tích hợp gọn nhẹ ngay trên thanh công cụ với phím tắt trực tiếp.
              </p>
            </div>

            {/* Asymmetric Bento Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* 01. Temp Mail OTP (col-span-7) */}
              <article className="lg:col-span-7 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-2.5">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    01. Chống spam hộp thư chính
                  </p>
                  <h3 className="font-display text-xl font-bold text-slate-950 dark:text-white">
                    Email Ẩn Danh 1 Chạm & Tự bắt mã OTP
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    Khi cần đăng ký dùng thử dịch vụ hoặc tải tài liệu, tạo ngay một địa chỉ email phụ thực tế. iMix tự kiểm tra hộp thư mỗi 8 giây và tách sẵn mã OTP 4–8 số để bạn sao chép trong 1 lần bấm.
                  </p>
                </div>

                {/* Clean Interactive Feature Preview */}
                <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200/80 dark:border-slate-800">
                    <div className="flex items-center gap-2 min-w-0">
                      <Mail className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                      <span className="font-mono text-xs text-slate-800 dark:text-slate-200 truncate">
                        quick.user@imix-temp.mail
                      </span>
                    </div>
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      OTP phát hiện: <strong className="text-blue-600 dark:text-blue-400">849 216</strong>
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      Hoạt động thực tế ngay trên bản Web & Desktop
                    </span>
                    <button
                      type="button"
                      onClick={() => onLaunchBrowser('tempmail')}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
                    >
                      <span>Mở thử Email Ẩn Danh ngay</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>

              {/* 02. Demo Privacy Curtain (col-span-5) */}
              <article className="lg:col-span-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-2.5">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    02. Họp trực tuyến & Quay màn hình · Alt+M
                  </p>
                  <h3 className="font-display text-xl font-bold text-slate-950 dark:text-white">
                    Chia sẻ màn hình an toàn (Demo Mode)
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    Tự động ẩn thanh dấu trang, che tên các tab phụ thành “Tab riêng tư” và cho phép kéo chuột vẽ ô che mờ trực tiếp lên số dư hoặc email nhạy cảm.
                  </p>
                </div>

                {/* Live Interactive Blur Preview */}
                <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-500 dark:text-slate-400">Doanh thu tháng này</span>
                    <span
                      className={`font-mono font-bold tabular-nums transition-all ${
                        demoPreviewActive
                          ? 'blur-sm select-none text-slate-400'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      482.500.000 đ
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-500 dark:text-slate-400">Tab phụ đang mở</span>
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {demoPreviewActive ? 'Tab riêng tư' : 'Bảng lương Q4.xlsx'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDemoPreviewActive((v) => !v)}
                    className="w-full py-2 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    {demoPreviewActive ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    <span>{demoPreviewActive ? 'Tắt thử chế độ che mờ' : 'Bấm xem thử hiệu ứng che mờ'}</span>
                  </button>
                </div>
              </article>

              {/* 03. Privacy Visual Card (col-span-5) */}
              <article className="lg:col-span-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 overflow-hidden flex flex-col">
                <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-slate-950">
                  {!imgFailed.privacy ? (
                    <img
                      src={PRIVACY_IMG}
                      alt="Lăng kính bảo mật và mã hóa dữ liệu trên iMix Browser"
                      referrerPolicy="no-referrer"
                      onError={() => setImgFailed((prev) => ({ ...prev, privacy: true }))}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <ImixLogo className="w-12 h-12" />
                    </div>
                  )}
                </div>
                <div className="p-6 space-y-2">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    03. Quyền riêng tư mặc định
                  </p>
                  <h3 className="font-display text-lg font-bold text-slate-950 dark:text-white">
                    Đốt sạch cookie từng trang & Cắt mã theo dõi link
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    Xóa sạch dấu vết chỉ riêng trang đang xem mà không mất phiên đăng nhập trang khác, tự động loại bỏ utm/fbclid khi sao chép liên kết.
                  </p>
                </div>
              </article>

              {/* 04. Split View Sync-Scroll, Tab Snooze & Tab Packs (col-span-7) */}
              <article className="lg:col-span-7 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-2.5">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    04. Tăng tốc xử lý đa nhiệm
                  </p>
                  <h3 className="font-display text-xl font-bold text-slate-950 dark:text-white">
                    Split View Đồng bộ cuộn, Tab Snooze & Gói Tab (.imix)
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    So sánh hợp đồng, báo giá hoặc tài liệu dịch song song với chế độ cuộn đồng bộ 2 màn hình. Hẹn giờ đóng các tab chưa cần đọc để giải phóng RAM và tự mở lại đúng giờ.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-200/90 dark:border-slate-800">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-950 dark:text-white">
                      Đồng bộ cuộn
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      Cuộn trang trái, trang phải tự trượt theo đúng tỉ lệ dòng
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-950 dark:text-white">
                      Hẹn giờ Tab Snooze
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      Chọn 30 phút, 19h tối hoặc 9h sáng mai để tab tự mở lại
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-950 dark:text-white">
                      Gói Tab .imix
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      Gửi cả 10 tài liệu cho đồng đội qua duy nhất 1 liên kết
                    </p>
                  </div>
                </div>
              </article>

              {/* 05. Cross-Device Sync Visual Card (col-span-7) */}
              <article className="lg:col-span-7 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 overflow-hidden grid grid-cols-1 sm:grid-cols-12">
                <div className="sm:col-span-6 p-6 sm:p-7 flex flex-col justify-center space-y-2.5">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    05. Máy tính & Di động liền mạch
                  </p>
                  <h3 className="font-display text-xl font-bold text-slate-950 dark:text-white">
                    Đồng bộ tức thì giữa Windows, macOS, Android & iOS
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    Dấu trang, lịch sử, danh sách đọc sau, ghi chú nhanh và kho mật khẩu mã hóa luôn đồng nhất trên mọi thiết bị bạn đăng nhập.
                  </p>
                </div>
                <div className="sm:col-span-6 min-h-[220px] bg-slate-100 dark:bg-slate-950">
                  {!imgFailed.mobile ? (
                    <img
                      src={MOBILE_IMG}
                      alt="iMix Browser đồng bộ giữa điện thoại và máy tính bảng"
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
              </article>

              {/* 06. YouTube Notes & Multi-Profile Proxy (col-span-5) */}
              <article className="lg:col-span-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 p-6 sm:p-7 flex flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    06. Học tập & Kinh doanh chuyên nghiệp
                  </p>
                  <h3 className="font-display text-xl font-bold text-slate-950 dark:text-white">
                    Ghi chú mốc giờ Video & Đa Hồ Sơ gắn Proxy riêng
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    Ghi chú kèm mốc phút giây khi xem bài giảng YouTube (nhấn Alt+N), bấm vào mốc để tua phát đúng giây đó và xuất Markdown. Dành riêng cho đội Ads/Thương mại điện tử: tách cookie và gắn IP Proxy độc lập cho từng hồ sơ.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onLaunchBrowser('tabpack')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline self-start"
                >
                  <span>Trải nghiệm ngay trong iMix Web</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </article>
            </div>
          </div>
        </section>

        {/* 3. TRANSPARENT COMPARISON TABLE */}
        <section id="so-sanh" className="max-w-6xl mx-auto px-6 py-18 lg:py-24 space-y-10">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
              So sánh trực diện
            </p>
            <h2 className="font-display font-bold text-3xl sm:text-4xl tracking-tight text-slate-950 dark:text-white text-balance">
              Vì sao người làm việc chuyển sang iMix Browser?
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Vẫn giữ tốc độ và độ tương thích 100% của nhân Chromium, nhưng bổ sung những tiện ích thực dụng mà các trình duyệt phổ thông bỏ ngỏ.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[680px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-4 px-5 w-[44%]">Tính năng thực tế</th>
                  <th className="py-4 px-5 bg-blue-50/70 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300">
                    iMix Browser 2.1
                  </th>
                  <th className="py-4 px-5">Google Chrome</th>
                  <th className="py-4 px-5">Cốc Cốc</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800 text-xs sm:text-sm">
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.feature}>
                    <td className="py-3.5 px-5 font-medium text-slate-800 dark:text-slate-200">
                      {row.feature}
                    </td>
                    <td className="py-3.5 px-5 bg-blue-50/40 dark:bg-blue-950/15">
                      {renderCellState(row.imix, row.imixNote)}
                    </td>
                    <td className="py-3.5 px-5">{renderCellState(row.chrome)}</td>
                    <td className="py-3.5 px-5">{renderCellState(row.coccoc)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 4. 4-PLATFORM DOWNLOAD HUB */}
        <section
          id="tai-xuong"
          className="border-t border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#0F172A]/60 py-18 lg:py-24"
        >
          <div className="max-w-6xl mx-auto px-6 space-y-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="max-w-xl space-y-3">
                <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                  Tải xuống chính thức · Phiên bản {APP_VERSION}
                </p>
                <h2 className="font-display font-bold text-3xl sm:text-4xl tracking-tight text-slate-950 dark:text-white text-balance">
                  Cài đặt iMix Browser cho mọi thiết bị của bạn.
                </h2>
              </div>

              {/* Interactive OS Segmented Control */}
              <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/90 self-start md:self-auto">
                {(
                  [
                    { id: 'windows', label: 'Windows', icon: Monitor },
                    { id: 'macos', label: 'macOS', icon: Laptop },
                    { id: 'android', label: 'Android', icon: TabletSmartphone },
                    { id: 'ios', label: 'iOS / iPad', icon: Smartphone },
                  ] as Array<{ id: PlatformId; label: string; icon: React.FC<{ className?: string }> }>
                ).map((item) => {
                  const Icon = item.icon;
                  const active = selectedPlatform === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedPlatform(item.id)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              {/* Selected Platform Download Card */}
              <div className="lg:col-span-8 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
                      iMix Browser cho {activePlatform.name}
                    </h3>
                    <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      v{APP_VERSION} · {activePlatform.artifact}
                    </span>
                  </div>

                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {activePlatform.requirements}
                  </p>

                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {activePlatform.summary}
                  </p>

                  <ol className="space-y-2 text-sm text-slate-700 dark:text-slate-200 list-decimal pl-5 pt-1">
                    {activePlatform.steps.map((step, idx) => (
                      <li key={idx} className="leading-relaxed">
                        {step}
                        {selectedPlatform === 'ios' && idx === 1 && (
                          <Share className="inline w-3.5 h-3.5 ml-1 text-blue-600 dark:text-blue-400 -mt-0.5" />
                        )}
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="space-y-4 pt-4 border-t border-slate-200/90 dark:border-slate-800">
                  <div className="flex flex-wrap items-center gap-3">
                    {isInstallable && (selectedPlatform === 'android' || selectedPlatform === 'windows') ? (
                      <button
                        type="button"
                        onClick={() => void install()}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                      >
                        <Download className="w-4 h-4" />
                        <span>Cài đặt 1 chạm ngay trên máy này</span>
                      </button>
                    ) : (
                      <a
                        href={GITHUB_RELEASES_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                      >
                        <Download className="w-4 h-4" />
                        <span>Tải {activePlatform.shortLabel}</span>
                      </a>
                    )}

                    <a
                      href={GITHUB_ACTIONS_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Build tự động trên GitHub Actions</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => handleCopy(`cmd-${selectedPlatform}`, activePlatform.command)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                    >
                      {copiedId === `cmd-${selectedPlatform}` ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {copiedId === `cmd-${selectedPlatform}` ? 'Đã chép lệnh đóng gói' : 'Chép lệnh tự đóng gói'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>

              {/* QR Mobile Instant Install Card */}
              <div className="lg:col-span-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900 p-6 sm:p-8 flex flex-col items-center justify-between text-center gap-5">
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 inline-flex items-center gap-1.5">
                    <QrCode className="w-3.5 h-3.5" />
                    <span>Cài nhanh lên điện thoại</span>
                  </p>
                  <h4 className="font-display text-lg font-bold text-slate-950 dark:text-white">
                    Quét QR cho Android & iOS
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Dùng camera iPhone hoặc Android quét mã để mở và cài đặt trực tiếp không cần dây cáp.
                  </p>
                </div>

                <div className="p-3 rounded-2xl bg-white border border-slate-200 shadow-xs">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt="Mã QR cài đặt iMix Browser cho Android và iOS"
                      className="w-40 h-40 rounded-lg"
                    />
                  ) : (
                    <div className="w-40 h-40 rounded-lg bg-slate-100 flex items-center justify-center text-xs text-slate-500">
                      {IMIX_DOMAIN}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleCopy('mobile-link', installUrl)}
                  className="w-full py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  {copiedId === 'mobile-link' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedId === 'mobile-link' ? 'Đã chép liên kết cài đặt' : 'Chép liên kết gửi qua Zalo'}</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 5. EDITIONS & PRICING + INTERACTIVE LICENSE FORM */}
        <section id="bang-gia" className="max-w-6xl mx-auto px-6 py-18 lg:py-24 space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-xl space-y-3">
              <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                Phiên bản & Bảng giá minh bạch
              </p>
              <h2 className="font-display font-bold text-3xl sm:text-4xl tracking-tight text-slate-950 dark:text-white text-balance">
                Miễn phí cho cá nhân. Linh hoạt cho đội nhóm & doanh nghiệp.
              </h2>
            </div>

            {/* Billing Cycle Toggle (placed inside Pricing section, never in Top Bar) */}
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/80 dark:bg-slate-800 self-start md:self-auto">
              <button
                type="button"
                onClick={() => setBillingCycle('monthly')}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  billingCycle === 'monthly'
                    ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Theo tháng
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('annual')}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  billingCycle === 'annual'
                    ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Theo năm · Tiết kiệm 25%
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Tier 1: Personal Free */}
            <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-7 flex flex-col justify-between gap-8">
              <div className="space-y-5">
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Cá nhân</p>
                  <h3 className="font-display text-xl font-bold text-slate-950 dark:text-white">
                    iMix Personal
                  </h3>
                  <p className="font-display text-3xl font-bold text-slate-950 dark:text-white tabular-nums pt-2">
                    0đ <span className="text-xs font-normal text-slate-500">/ mãi mãi</span>
                  </p>
                </div>

                <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                  {[
                    'Đầy đủ bản Windows, macOS, Android, iOS & Web',
                    'Chặn quảng cáo cấp mạng & YouTube Cinema',
                    'Email Ẩn Danh 1 chạm, Demo Mode & Tab Snooze',
                    'Split View đồng bộ cuộn & Ghi chú mốc giờ Video',
                    'Đồng bộ dấu trang, ghi chú và kho mật khẩu AES-256',
                  ].map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => onLaunchBrowser()}
                className="w-full py-2.5 px-4 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-semibold text-slate-900 dark:text-white transition-colors"
              >
                Bắt đầu miễn phí
              </button>
            </div>

            {/* Tier 2: Pro (Highlighted Single Focal Option) */}
            <div className="rounded-2xl border-2 border-blue-600 dark:border-blue-500 bg-white dark:bg-slate-900 p-7 flex flex-col justify-between gap-8">
              <div className="space-y-5">
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                    Phổ biến cho chuyên gia & team nhỏ
                  </p>
                  <h3 className="font-display text-xl font-bold text-slate-950 dark:text-white">
                    iMix Pro
                  </h3>
                  <p className="font-display text-3xl font-bold text-slate-950 dark:text-white tabular-nums pt-2">
                    {billingCycle === 'annual' ? '59.000đ' : '79.000đ'}{' '}
                    <span className="text-xs font-normal text-slate-500">/ tháng</span>
                  </p>
                </div>

                <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                  {[
                    'Mọi tính năng trong gói iMix Personal',
                    'Không giới hạn Hồ sơ độc lập & Proxy HTTP/SOCKS5',
                    'Thư viện Gói Tab (.imix) chia sẻ đồng bộ cho đội nhóm',
                    'Sao lưu đám mây mở rộng & khôi phục phiên tức thì',
                    'Hỗ trợ kỹ thuật ưu tiên trực tiếp qua Zalo / Email',
                  ].map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => handleSelectPaidPlan('pro')}
                className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
              >
                Đăng ký gói iMix Pro
              </button>
            </div>

            {/* Tier 3: Enterprise */}
            <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-7 flex flex-col justify-between gap-8">
              <div className="space-y-5">
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Từ 15 nhân sự trở lên
                  </p>
                  <h3 className="font-display text-xl font-bold text-slate-950 dark:text-white">
                    iMix Doanh nghiệp
                  </h3>
                  <p className="font-display text-3xl font-bold text-slate-950 dark:text-white pt-2">
                    Theo quy mô
                  </p>
                </div>

                <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                  {[
                    'Bộ cài đặt đóng gói riêng theo tên miền & logo công ty',
                    'Phân phối sẵn Gói Tab onboarding & Quy tắc định tuyến URL',
                    'Quản trị chính sách bảo mật & khóa mã PIN tập trung',
                    'Hóa đơn VAT đầy đủ & hợp đồng triển khai SLA',
                  ].map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => handleSelectPaidPlan('enterprise')}
                className="w-full py-2.5 px-4 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-semibold text-slate-900 dark:text-white transition-colors"
              >
                Nhận báo giá doanh nghiệp
              </button>
            </div>
          </div>

          {/* Interactive Lead Capture / Order Form */}
          <div
            id="dang-ky-tu-van"
            className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
          >
            <div className="lg:col-span-5 space-y-2.5">
              <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                Kích hoạt bản quyền & Triển khai nhóm
              </p>
              <h3 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
                Nhận mã kích hoạt iMix Pro hoặc tư vấn gói Doanh nghiệp
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Để lại email công việc để nhận thông tin thanh toán, bản cài đặt nội bộ và hướng dẫn chuyển dữ liệu cho cả đội trong vòng 2 giờ làm việc.
              </p>
            </div>

            <div className="lg:col-span-7">
              {leadSubmitted ? (
                <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/30 p-6 space-y-3">
                  <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-semibold text-sm">
                    <Check className="w-4 h-4" />
                    <span>Đã tiếp nhận yêu cầu đăng ký gói {leadPlan === 'pro' ? 'iMix Pro' : 'iMix Doanh nghiệp'}</span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    Cảm ơn <strong>{leadName}</strong>. Chúng tôi đã ghi nhận địa chỉ{' '}
                    <span className="font-mono">{leadEmail}</span> và sẽ gửi hướng dẫn kích hoạt kèm bộ cài đặt mới nhất qua email trong thời gian sớm nhất.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setLeadSubmitted(false);
                      setLeadName('');
                      setLeadEmail('');
                      setLeadNote('');
                    }}
                    className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    Gửi thêm yêu cầu khác
                  </button>
                </div>
              ) : (
                <form onSubmit={handleLeadSubmit} noValidate className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="space-y-1.5">
                      <label htmlFor="imix-lead-name" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Họ tên / Tên công ty
                      </label>
                      <input
                        id="imix-lead-name"
                        type="text"
                        value={leadName}
                        onChange={(e) => setLeadName(e.target.value)}
                        placeholder="Nguyễn Minh Nghĩa"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/35"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="imix-lead-email" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Email nhận mã kích hoạt
                      </label>
                      <input
                        id="imix-lead-email"
                        type="email"
                        value={leadEmail}
                        onChange={(e) => setLeadEmail(e.target.value)}
                        placeholder="ban@congty.vn"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/35"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="space-y-1.5">
                      <label htmlFor="imix-lead-plan" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Gói quan tâm
                      </label>
                      <select
                        id="imix-lead-plan"
                        value={leadPlan}
                        onChange={(e) => setLeadPlan(e.target.value as 'pro' | 'enterprise')}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/35"
                      >
                        <option value="pro">
                          iMix Pro ({billingCycle === 'annual' ? '59.000đ/tháng · Thanh toán năm' : '79.000đ/tháng'})
                        </option>
                        <option value="enterprise">iMix Doanh nghiệp (Triển khai đội ngũ)</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="imix-lead-note" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Số thiết bị / Ghi chú (tuỳ chọn)
                      </label>
                      <input
                        id="imix-lead-note"
                        type="text"
                        value={leadNote}
                        onChange={(e) => setLeadNote(e.target.value)}
                        placeholder="VD: 10 máy Windows + 5 MacBook"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/35"
                      />
                    </div>
                  </div>

                  {leadError && (
                    <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{leadError}</p>
                  )}

                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
                  >
                    <span>Gửi yêu cầu đăng ký</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>

        {/* 6. CONCISE FAQ */}
        <section className="border-t border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#0F172A]/60 py-16 lg:py-20">
          <div className="max-w-3xl mx-auto px-6 space-y-8">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                Câu hỏi thường gặp
              </p>
              <h2 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-slate-950 dark:text-white">
                Giải đáp nhanh trước khi tải về
              </h2>
            </div>

            <div className="divide-y divide-slate-200/90 dark:divide-slate-800 border-y border-slate-200/90 dark:border-slate-800">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div key={item.q} className="py-4">
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="w-full flex items-center justify-between gap-4 text-left text-sm sm:text-base font-semibold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="pt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {item.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* QUIET FOOTER */}
      <footer className="border-t border-slate-200/90 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#0B1120] py-10">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-3">
            <ImixLogo className="w-6 h-6" />
            <span className="font-display font-bold text-sm text-slate-900 dark:text-white">iMix</span>
            <span aria-hidden="true">·</span>
            <span>{IMIX_DOMAIN}</span>
            <span aria-hidden="true">·</span>
            <span>© {new Date().getFullYear()} iMix Browser</span>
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
              onClick={() => scrollToSection('tai-xuong')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              Tải xuống
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('bang-gia')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              Bảng giá
            </button>
            <button
              type="button"
              onClick={() => onLaunchBrowser()}
              className="font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >
              Mở trình duyệt Web
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
