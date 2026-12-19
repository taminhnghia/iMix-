import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Check,
  Columns2,
  Copy,
  Eye,
  EyeOff,
  Lock,
  Mail,
  PlayCircle,
  RefreshCw,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { ImixLogo, IMIX_DOMAIN } from './ImixLogo';
import { useLanguage } from '../contexts/LanguageContext';
import { PREMIUM_EASE } from './PremiumMotion';

export type PreviewStageTab = 'split' | 'tempmail' | 'demo' | 'media';

interface LandingBrowserPreviewProps {
  onLaunchBrowser: (initialAction?: 'tempmail' | 'tabpack' | 'demo') => void;
}

const TEMP_EMAIL_SAMPLES = [
  { email: 'imix.work84@inbox-shield.io', otp: '849 216', sender: 'Cloud Workspace' },
  { email: 'imix.studio29@inbox-shield.io', otp: '517 904', sender: 'Design Portal' },
  { email: 'imix.guest63@inbox-shield.io', otp: '392 648', sender: 'SaaS Trial' },
];

export const LandingBrowserPreview: React.FC<LandingBrowserPreviewProps> = ({
  onLaunchBrowser,
}) => {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<PreviewStageTab>('split');
  const [scrollSyncPct, setScrollSyncPct] = useState(42);
  const [mailIndex, setMailIndex] = useState(0);
  const [copiedOtp, setCopiedOtp] = useState(false);
  const [demoProtected, setDemoProtected] = useState(true);
  const [activeNoteIdx, setActiveNoteIdx] = useState(1);
  const [activeProfileId, setActiveProfileId] = useState('work');

  const videoNotes = [
    {
      time: '04:18',
      progress: 24,
      title: t(
        'Tối ưu tốc độ tải trang và dọn RAM tự động cho 40 tab nền',
        'Optimize page load speed and auto-sleep RAM across 40 background tabs'
      ),
    },
    {
      time: '12:45',
      progress: 58,
      title: t(
        'Quy trình đối chiếu báo giá song song bằng Split View đồng bộ cuộn',
        'Side-by-side quote comparison workflow with synced Split View scrolling'
      ),
    },
    {
      time: '21:03',
      progress: 86,
      title: t(
        'Đóng gói cả không gian làm việc thành file .imix chia sẻ 1 chạm',
        'Bundle an entire workspace into a 1-click shareable .imix Tab Pack'
      ),
    },
  ];

  const profileRows = [
    {
      id: 'personal',
      name: t('Cá nhân', 'Personal'),
      detail: t('Tài khoản Google riêng · Cookie tách biệt', 'Private Google account · Isolated cookies'),
      badge: t('Mặc định', 'Default'),
    },
    {
      id: 'work',
      name: t('Công việc', 'Work'),
      detail: t('Slack, Notion, Figma · Tự động đồng bộ Cloud', 'Slack, Notion, Figma · Auto Cloud Sync'),
      badge: t('Đang mở', 'Active'),
    },
    {
      id: 'ads',
      name: t('Kinh doanh & Ads', 'Business & Ads'),
      detail: t('Tách biệt hoàn toàn Fingerprint & IP Proxy', 'Fully isolated Fingerprint & dedicated IP Proxy'),
      badge: t('Proxy riêng', 'Dedicated Proxy'),
    },
  ];

  const currentMail = TEMP_EMAIL_SAMPLES[mailIndex % TEMP_EMAIL_SAMPLES.length];
  const currentNote = videoNotes[activeNoteIdx] || videoNotes[0];

  const handleCopyOtp = () => {
    const cleanOtp = currentMail.otp.replace(/\s+/g, '');
    navigator.clipboard?.writeText(cleanOtp).catch(() => {});
    setCopiedOtp(true);
    window.setTimeout(() => setCopiedOtp(false), 1600);
  };

  const handleRotateMail = () => {
    setMailIndex((prev) => (prev + 1) % TEMP_EMAIL_SAMPLES.length);
    setCopiedOtp(false);
  };

  const tabMeta: Record<PreviewStageTab, { url: string; blockedCount: number }> = {
    split: { url: `https://${IMIX_DOMAIN}/workspace/split-view`, blockedCount: 18 },
    tempmail: { url: `https://${IMIX_DOMAIN}/tools/temp-mail`, blockedCount: 12 },
    demo: { url: `https://${IMIX_DOMAIN}/workspace/demo-shield`, blockedCount: 24 },
    media: { url: `https://${IMIX_DOMAIN}/studio/video-notes`, blockedCount: 31 },
  };

  const tabs: Array<{
    id: PreviewStageTab;
    label: string;
    icon: React.FC<{ className?: string }>;
  }> = [
    { id: 'split', label: t('Chia đôi màn hình', 'Split View'), icon: Columns2 },
    { id: 'tempmail', label: t('Email Ẩn Danh & OTP', 'Temp Mail & OTP'), icon: Mail },
    { id: 'demo', label: t('Chế độ Demo', 'Demo Mode'), icon: EyeOff },
    { id: 'media', label: t('Ghi chú Video & Hồ sơ', 'Video Notes & Profiles'), icon: PlayCircle },
  ];

  return (
    <div className="w-full rounded-[24px] sm:rounded-[28px] bg-[#0B1120] border border-slate-800/90 shadow-[0_32px_80px_-24px_rgba(2,6,23,0.45)] dark:shadow-[0_36px_90px_-24px_rgba(0,0,0,0.85)] overflow-hidden text-left">
      {/* Top Window Bar */}
      <div className="px-4 sm:px-5 pt-3 pb-2 bg-[#0E1629] border-b border-slate-800/90 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-700" />
            <span className="w-2.5 h-2.5 rounded-full bg-slate-700" />
            <span className="w-2.5 h-2.5 rounded-full bg-slate-700" />
          </div>

          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-white'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="imix-stage-tab-pill"
                      transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                      className="absolute inset-0 rounded-lg bg-slate-800 border border-slate-700/80 shadow-xs"
                    />
                  )}
                  <Icon
                    className={`relative z-10 w-3.5 h-3.5 transition-colors ${
                      isActive ? 'text-sky-400' : 'text-slate-500'
                    }`}
                  />
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="hidden lg:flex items-center gap-2 text-xs text-slate-400 tabular-nums shrink-0">
          <ShieldCheck className="w-3.5 h-3.5 text-sky-400" />
          <span>
            {t(
              `Đã chặn ${tabMeta[activeTab].blockedCount} trình theo dõi`,
              `${tabMeta[activeTab].blockedCount} trackers blocked`
            )}
          </span>
        </div>
      </div>

      {/* Omnibox Chrome */}
      <div className="px-4 sm:px-5 py-2.5 bg-[#0B1120] border-b border-slate-800/80 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-slate-400 shrink-0">
          <ImixLogo className="w-4 h-4" />
          <span className="hidden sm:inline text-xs font-medium text-slate-300">iMix</span>
        </div>

        <div className="flex-1 max-w-xl mx-auto px-3.5 py-1.5 rounded-lg bg-slate-900/90 border border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Lock className="w-3 h-3 text-sky-400 shrink-0" />
            <span className="font-mono text-xs text-slate-300 truncate">
              {tabMeta[activeTab].url}
            </span>
          </div>
          <span className="hidden sm:inline font-mono text-[11px] text-slate-500 shrink-0">
            Chromium 100%
          </span>
        </div>

        <button
          type="button"
          onClick={() =>
            onLaunchBrowser(
              activeTab === 'tempmail'
                ? 'tempmail'
                : activeTab === 'split'
                ? 'tabpack'
                : activeTab === 'demo'
                ? 'demo'
                : undefined
            )
          }
          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0"
        >
          <span>{t('Mở trực tiếp', 'Try live')}</span>
          <ArrowRight className="w-3 h-3" />
        </button>
      </div>

      {/* Interactive Viewport Body */}
      <div className="p-4 sm:p-6 min-h-[300px] sm:min-h-[330px] bg-gradient-to-b from-[#0C1324] to-[#080D1A]">
        <AnimatePresence mode="wait" initial={false}>
        {activeTab === 'split' && (
          <motion.div
            key="stage-split"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: PREMIUM_EASE }}
            className="space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-white">
                  {t(
                    'Đối chiếu tài liệu song song với đồng bộ cuộn',
                    'Compare documents side by side with synchronized scrolling'
                  )}
                </p>
                <p className="text-xs text-slate-400 mt-0.5">
                  {t(
                    'Kéo thanh cuộn bên dưới để xem hai trang trượt nhịp nhàng cùng lúc',
                    'Drag the slider below to scroll both panes in lockstep'
                  )}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <label htmlFor="landing-split-slider" className="text-xs text-slate-400 whitespace-nowrap">
                  {t('Vị trí cuộn', 'Scroll position')}
                </label>
                <input
                  id="landing-split-slider"
                  type="range"
                  min={0}
                  max={100}
                  value={scrollSyncPct}
                  onChange={(e) => setScrollSyncPct(Number(e.target.value))}
                  className="w-28 sm:w-36 accent-blue-500 cursor-pointer"
                />
                <span className="font-mono text-xs font-semibold text-sky-400 tabular-nums w-9 text-right">
                  {scrollSyncPct}%
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Left Split Pane */}
              <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-5 space-y-4">
                <div className="flex items-center justify-between text-xs pb-3 border-b border-slate-800">
                  <span className="font-medium text-slate-200">
                    {t('Hợp đồng cung cấp dịch vụ — Bản gốc', 'Service Agreement — Original Draft')}
                  </span>
                  <span className="font-mono text-slate-500 tabular-nums">
                    {t(`Cuộn ${scrollSyncPct}%`, `Scroll ${scrollSyncPct}%`)}
                  </span>
                </div>
                <div className="space-y-3 overflow-hidden h-[176px] relative">
                  <div
                    className="space-y-3 transition-transform duration-150 ease-out"
                    style={{ transform: `translateY(-${Math.round(scrollSyncPct * 0.9)}px)` }}
                  >
                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold text-slate-300">
                        {t('Điều 4. Tiến độ bàn giao & Nghiệm thu', 'Clause 4. Delivery Schedule & Acceptance')}
                      </p>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        {t(
                          'Bên B cam kết bàn giao toàn bộ hạng mục trong vòng 14 ngày làm việc kể từ thời điểm xác nhận thiết kế chi tiết.',
                          'Party B shall deliver all milestones within 14 business days from detailed design approval.'
                        )}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-slate-800/70 border border-slate-700/60">
                      <p className="text-xs font-medium text-slate-200">
                        {t('Giá trị thanh toán đợt 1: 40%', 'Milestone 1 Payment: 40%')}
                      </p>
                      <p className="text-xs text-slate-400 mt-1">
                        {t(
                          'Chuyển khoản trong 05 ngày sau khi ký biên bản khởi động.',
                          'Bank transfer within 5 days after signing the kickoff notice.'
                        )}
                      </p>
                    </div>
                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold text-slate-300">
                        {t('Điều 5. Bảo mật dữ liệu khách hàng', 'Clause 5. Client Data Confidentiality')}
                      </p>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        {t(
                          'Mọi thông tin thương mại và mã nguồn dự án được bảo vệ theo tiêu chuẩn bảo mật nội bộ hai bên.',
                          'All commercial records and project source code remain protected under mutual security standards.'
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Split Pane */}
              <div className="rounded-xl bg-slate-900/90 border border-blue-500/35 p-5 space-y-4">
                <div className="flex items-center justify-between text-xs pb-3 border-b border-slate-800">
                  <span className="font-medium text-sky-300">
                    {t('Bản hiệu đính v2 · Đã đồng bộ cuộn', 'Revision v2 · Scroll Synced')}
                  </span>
                  <span className="font-mono text-sky-400 tabular-nums">
                    {t(`Cuộn ${scrollSyncPct}%`, `Scroll ${scrollSyncPct}%`)}
                  </span>
                </div>
                <div className="space-y-3 overflow-hidden h-[176px] relative">
                  <div
                    className="space-y-3 transition-transform duration-150 ease-out"
                    style={{ transform: `translateY(-${Math.round(scrollSyncPct * 0.9)}px)` }}
                  >
                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold text-slate-200">
                        {t('Điều 4. Tiến độ bàn giao & Nghiệm thu', 'Clause 4. Delivery Schedule & Acceptance')}
                      </p>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {t(
                          'Bên B cam kết bàn giao toàn bộ hạng mục trong vòng 10 ngày làm việc kèm tài liệu hướng dẫn vận hành.',
                          'Party B shall deliver all milestones within 10 business days together with full operational handoff docs.'
                        )}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-blue-950/50 border border-blue-500/30">
                      <p className="text-xs font-medium text-sky-300">
                        {t('Giá trị thanh toán đợt 1: 35% (Đã điều chỉnh)', 'Milestone 1 Payment: 35% (Updated)')}
                      </p>
                      <p className="text-xs text-slate-300 mt-1">
                        {t(
                          'Chuyển khoản trong 03 ngày sau khi ký biên bản khởi động.',
                          'Bank transfer within 3 days after signing the kickoff notice.'
                        )}
                      </p>
                    </div>
                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold text-slate-200">
                        {t('Điều 5. Bảo mật dữ liệu khách hàng', 'Clause 5. Client Data Confidentiality')}
                      </p>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {t(
                          'Bổ sung cam kết mã hóa dữ liệu đầu cuối và xóa hoàn toàn bản sao tạm sau khi nghiệm thu.',
                          'Added end-to-end encryption requirement and complete purge of staging copies upon sign-off.'
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'tempmail' && (
          <motion.div
            key="stage-tempmail"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: PREMIUM_EASE }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center"
          >
            <div className="lg:col-span-5 space-y-3">
              <p className="text-base font-semibold text-white">
                {t('Email Ẩn Danh tạo tức thì trong 1 giây', 'Instant Disposable Email in 1 second')}
              </p>
              <p className="text-sm text-slate-400 leading-relaxed">
                {t(
                  'Đăng ký dùng thử dịch vụ hoặc tải tài liệu mà không cần để lộ hộp thư cá nhân. Hệ thống tự làm mới hộp thư và tách riêng mã OTP để sao chép trong 1 lần bấm.',
                  'Sign up for software trials or download resources without exposing your primary inbox. iMix auto-refreshes and isolates OTP verification codes for 1-click copy.'
                )}
              </p>
              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleRotateMail}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{t('Đổi địa chỉ khác', 'Generate new address')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onLaunchBrowser('tempmail')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition-colors"
                >
                  <span>{t('Mở Email Ẩn Danh thật', 'Open live Temp Mail')}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-xl bg-slate-900/90 border border-slate-800 p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800">
                <div className="min-w-0">
                  <p className="text-xs text-slate-400">
                    {t('Địa chỉ email tạm đang hoạt động', 'Active disposable inbox')}
                  </p>
                  <p className="font-mono text-sm sm:text-base font-semibold text-white truncate mt-0.5">
                    {currentMail.email}
                  </p>
                </div>
                <span className="text-xs text-slate-400 whitespace-nowrap">
                  {t('Tự làm mới mỗi 8 giây', 'Auto-refresh every 8s')}
                </span>
              </div>

              <div className="rounded-xl bg-[#0D1A33] border border-blue-500/30 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-400">
                    {t(
                      `Mã xác thực vừa nhận từ ${currentMail.sender}`,
                      `Verification code received from ${currentMail.sender}`
                    )}
                  </p>
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.p
                      key={currentMail.otp}
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -5 }}
                      transition={{ duration: 0.16, ease: PREMIUM_EASE }}
                      className="font-mono font-bold text-2xl sm:text-3xl tracking-[0.18em] text-sky-300 tabular-nums mt-1"
                    >
                      {currentMail.otp}
                    </motion.p>
                  </AnimatePresence>
                </div>
                <button
                  type="button"
                  onClick={handleCopyOtp}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  {copiedOtp ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>
                    {copiedOtp ? t('Đã sao chép mã', 'Copied code') : t('Chép mã OTP', 'Copy OTP')}
                  </span>
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'demo' && (
          <motion.div
            key="stage-demo"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: PREMIUM_EASE }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center"
          >
            <div className="lg:col-span-5 space-y-3">
              <p className="text-base font-semibold text-white">
                {t(
                  'Thuyết trình và quay màn hình không lộ thông tin nhạy cảm',
                  'Present and screen-record without leaking sensitive data'
                )}
              </p>
              <p className="text-sm text-slate-400 leading-relaxed">
                {t(
                  'Bấm phím tắt Alt+M để lập tức ẩn thanh dấu trang, đổi tên các tab không liên quan và che mờ số dư tài khoản, email khách hàng.',
                  'Press Alt+M to instantly hide your bookmark bar, mask unrelated tab titles, and blur account balances or client emails.'
                )}
              </p>
              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setDemoProtected((v) => !v)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-medium transition-colors"
                >
                  {demoProtected ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  <span>
                    {demoProtected
                      ? t('Tắt che mờ để so sánh', 'Reveal to compare')
                      : t('Bật bảo vệ Demo Mode', 'Enable Demo Shield')}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onLaunchBrowser('demo')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition-colors"
                >
                  <span>{t('Thử ngay trên iMix', 'Try in iMix')}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-xl bg-slate-900/90 border border-slate-800 p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between text-xs pb-3 border-b border-slate-800">
                <span className="font-medium text-slate-200">
                  {t('Bảng tổng hợp tài chính Q4', 'Q4 Financial Overview')}
                </span>
                <span className={demoProtected ? 'text-sky-400 font-medium' : 'text-amber-300 font-medium'}>
                  {demoProtected
                    ? t('Đang bật khiên che mờ', 'Privacy blur active')
                    : t('Đang hiển thị công khai', 'Visible on screen')}
                </span>
              </div>

              <div className="divide-y divide-slate-800/80 text-sm">
                <div className="py-3 flex items-center justify-between gap-4">
                  <span className="text-slate-400">{t('Số dư khả dụng', 'Available balance')}</span>
                  <span
                    className={`font-mono font-semibold tabular-nums transition-all duration-150 ${
                      demoProtected ? 'blur-[6px] select-none text-slate-400' : 'text-white'
                    }`}
                  >
                    {t('248.900.000 đ', '$248,900.00')}
                  </span>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <span className="text-slate-400">
                    {t('Email đối tác chiến lược', 'Strategic partner email')}
                  </span>
                  <span
                    className={`font-mono text-xs sm:text-sm transition-all duration-150 ${
                      demoProtected ? 'blur-[6px] select-none text-slate-400' : 'text-slate-200'
                    }`}
                  >
                    finance.director@enterprise.vn
                  </span>
                </div>
                <div className="py-3 flex items-center justify-between gap-4">
                  <span className="text-slate-400">{t('Tiêu đề tab nền', 'Background tab titles')}</span>
                  <span className="text-xs sm:text-sm font-medium text-slate-200">
                    {demoProtected
                      ? t('Tab riêng tư · Tab riêng tư', 'Private Tab · Private Tab')
                      : t('Bảng lương tháng 12 · Zalo Web', 'December Payroll · Messages')}
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'media' && (
          <motion.div
            key="stage-media"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: PREMIUM_EASE }}
            className="grid grid-cols-1 md:grid-cols-12 gap-4"
          >
            {/* YouTube Timestamp Notes */}
            <div className="md:col-span-7 rounded-xl bg-slate-900/90 border border-slate-800 p-4 sm:p-5 space-y-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-white">
                  {t('Ghi chú mốc giờ YouTube · Alt+N', 'YouTube Timestamp Notes · Alt+N')}
                </span>
                <span className="font-mono text-sky-400 tabular-nums">
                  {t(`Đang phát ${currentNote.time}`, `Playing ${currentNote.time}`)}
                </span>
              </div>

              <div className="space-y-1.5">
                <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                  <motion.div
                    className="h-full bg-gradient-to-r from-cyan-400 via-blue-500 to-violet-500 origin-left"
                    animate={{ scaleX: currentNote.progress / 100 }}
                    transition={{ duration: 0.35, ease: PREMIUM_EASE }}
                  />
                </div>
              </div>

              <div className="space-y-2">
                {videoNotes.map((note, idx) => {
                  const selected = idx === activeNoteIdx;
                  return (
                    <button
                      key={note.time}
                      type="button"
                      onClick={() => setActiveNoteIdx(idx)}
                      className={`w-full text-left px-3.5 py-2.5 rounded-lg border transition-colors flex items-start gap-3 ${
                        selected
                          ? 'bg-blue-950/50 border-blue-500/40 text-white'
                          : 'bg-slate-950/50 border-slate-800/80 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <span className="font-mono text-xs font-semibold text-sky-400 tabular-nums shrink-0 mt-0.5">
                        {note.time}
                      </span>
                      <span className="text-xs leading-relaxed">{note.title}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Multi-Profile Isolation */}
            <div className="md:col-span-5 rounded-xl bg-slate-900/90 border border-slate-800 p-5 space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-white inline-flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-sky-400" />
                  <span>{t('Đa hồ sơ độc lập', 'Isolated Multi-Profiles')}</span>
                </span>
                <span className="text-slate-500">{t('Cookie tách rời', 'Separate cookies')}</span>
              </div>

              <div className="space-y-2">
                {profileRows.map((profile) => {
                  const active = activeProfileId === profile.id;
                  return (
                    <button
                      key={profile.id}
                      type="button"
                      onClick={() => setActiveProfileId(profile.id)}
                      className={`w-full text-left p-3 rounded-lg border transition-colors ${
                        active
                          ? 'bg-slate-800/90 border-blue-500/40'
                          : 'bg-slate-950/40 border-slate-800/80 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-white">{profile.name}</span>
                        <span className="text-[11px] text-sky-400">{profile.badge}</span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">{profile.detail}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
        </AnimatePresence>
      </div>
    </div>
  );
};
