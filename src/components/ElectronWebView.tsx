import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, LogIn, RefreshCw, Search, X } from 'lucide-react';
import { getDesktopBridge, type ElectronWebViewElement, type WebViewCommand } from '../lib/desktopBridge';
import type { AdBlockLevel, WorkspaceId } from '../types/browser';

interface ElectronWebViewProps {
  tabId: string;
  url: string;
  workspaceId: WorkspaceId;
  partitionOverride?: string;
  isIncognito: boolean;
  isPrimary: boolean;
  zoomPercent: number;
  darkWeb: boolean;
  isMuted?: boolean;
  adBlockLevel?: AdBlockLevel;
  flashcardWords?: Array<{ en: string; vi: string }>;
  findOpen: boolean;
  onCloseFind: () => void;
  onSyncMeta?: (
    tabId: string,
    patch: {
      url?: string;
      title?: string;
      faviconUrl?: string;
      isLoading?: boolean;
      canGoBack?: boolean;
      canGoForward?: boolean;
      isAudible?: boolean;
    }
  ) => void;
  onLittlePreview?: (url: string) => void;
  onTextSelected?: (payload: { text: string; x: number; y: number }) => void;
  onFormDraft?: (draft: { url: string; pageTitle: string; fieldLabel: string; text: string }) => void;
  onPageDigest?: (tabId: string, digest: string) => void;
  syncScrollEnabled?: boolean;
  onScrollRatio?: (ratio: number) => void;
  onScrollDirection?: (dir: 'up' | 'down', scrollTop?: number) => void;
  externalScrollRatio?: { ratio: number; seq: number } | null;
  onMouseGesture?: (code: string) => void;
}

const DARK_WEB_CSS = `
  html { filter: invert(0.92) hue-rotate(180deg) !important; background: #0B1120 !important; }
  img, video, picture, canvas, svg, iframe { filter: invert(1) hue-rotate(180deg) !important; }
`;

// Pro-grade Zero-Gap Cosmetic Ad Filter CSS (VnExpress, Dân Trí, Tuổi Trẻ, Kenh14, CafeF, YouTube & Global)
const AD_COSMETIC_CSS = `
  ins.adsbygoogle,
  .adsbygoogle,
  .google-auto-placed,
  [id^="google_ads_iframe"],
  [id^="div-gpt-ad"],
  [data-ad-slot],
  [data-ad-client],
  [data-google-query-id],
  [data-admssprid],
  zone,
  [id^="zone-"],
  [id^="sis_"],
  [id^="vne_ad"],
  [id^="eclick"],
  [id^="admzone"],
  [id^="adnzone"],
  [id^="polyad"],
  [id^="ants_"],
  #supper_masthead,
  #_ads_bg_top,
  #LeaderBoardTop,
  #bannerMasthead,
  #desktop-home-top-page,
  .super-masthead,
  .ads-masthead,
  .section-ads-top,
  .section_top_banner,
  .section-top-banner,
  .section-ads,
  .top-banner-ads,
  .banner-top-home,
  .banner-ads,
  .banner_ads,
  .box-ads,
  .box_ads,
  .box-banner,
  .box_banner,
  .box-quang-cao,
  .quang-cao,
  .ads-top,
  .ads_top,
  .top-ads,
  .lazy-ads,
  .vne-ads,
  .item-ads,
  .ads-article,
  .box-banner-article,
  .ads-wrapper,
  .ads-container,
  .ad-container,
  .ad-wrapper,
  .ad-banner,
  .ad-slot,
  .ad-placeholder,
  .adm-banner,
  .admicro-banner,
  .eclick-banner,
  .eclick-ads,
  .sticky-ads,
  .floating-ads,
  .banner_980x90,
  .banner_300x250,
  .banner_300x600,
  .taboola-container,
  #taboola-below-article-thumbnails,
  .OUTBRAIN,
  .mgid-widget,
  ytd-ad-slot-renderer,
  ytd-banner-promo-renderer,
  ytd-display-ad-renderer,
  ytd-promoted-sparkles-web-renderer,
  ytd-in-feed-ad-layout-renderer,
  #masthead-ad,
  .ytp-ad-overlay-container,
  iframe[src*="doubleclick"],
  iframe[src*="googlesyndication"],
  iframe[src*="adnxs"],
  iframe[src*="eclick.vn"],
  iframe[src*="admicro.vn"],
  iframe[src*="ants.vn"],
  iframe[src*="taboola"],
  iframe[src*="outbrain"],
  iframe[src*="mgid"],
  #onetrust-banner-sdk,
  #onetrust-consent-sdk,
  .onetrust-pc-dark-filter,
  #CybotCookiebotDialog,
  #CybotCookiebotDialogBodyUnderlay,
  .qc-cmp2-container,
  .fc-consent-root,
  .fc-dialog-overlay,
  #didomi-host,
  .cc-window,
  .cc-banner,
  [id*="cookie-banner" i],
  [id*="cookie-consent" i],
  [id*="cookie-notice" i],
  [class*="cookie-banner" i],
  [class*="cookie-consent" i],
  [class*="cookie-notice" i],
  [class*="gdpr-banner" i],
  [class*="onesignal-slidedown" i],
  #onesignal-slidedown-container,
  .webpush-prompt,
  .push-notification-prompt {
    display: none !important;
    height: 0 !important;
    min-height: 0 !important;
    max-height: 0 !important;
    margin: 0 !important;
    padding: 0 !important;
    border: 0 !important;
    overflow: hidden !important;
    visibility: hidden !important;
  }
`;

// Smart dynamic empty-ad-wrapper collapser (removes leftover blank billboard & sidebar whitespace on VnExpress, etc.)
const AD_COLLAPSE_SCRIPT = `
(function() {
  if (window.__kairoCosmeticActive) {
    if (typeof window.__kairoCollapseAds === 'function') window.__kairoCollapseAds();
    return;
  }
  window.__kairoCosmeticActive = true;

  var AD_SELECTOR = [
    'ins.adsbygoogle', '[id^="sis_"]', '[id^="vne_ad"]', '[id^="div-gpt-ad"]',
    '[id^="google_ads_iframe"]', '[id^="admzone"]', '[id^="adnzone"]', '[id^="eclick"]',
    '[id^="zone-"]', '[data-ad-slot]', '[data-admssprid]', '.banner-ads', '.banner_ads',
    '.section_top_banner', '.section-ads-top', '.box-ads', '.box_ads', '.box-quang-cao',
    '.ads-top', '.ads_top', '.top-banner-ads', '.vne-ads', '.lazy-ads', '.ads-wrapper',
    '.ad-container', '.ad-slot', '.adm-banner', '.eclick-banner', '#supper_masthead',
    '#_ads_bg_top', '#LeaderBoardTop', '#bannerMasthead', '#desktop-home-top-page'
  ].join(',');

  var AD_HINT_RE = /(^|[-_\\s])(ads?|banner-?ads|top-?banner|masthead|leaderboard|billboard|quang-?cao|admzone|adnzone|eclick|sis_|vne_ad|sponsor|gpt-ad)([-_\\s\\d]|$)/i;
  var LABEL_ONLY_RE = /^(quảng cáo|quang cao|advertisement|sponsored|tài trợ|ad|ads)?$/i;

  function hasRealContent(el) {
    var text = (el.innerText || '').trim();
    if (text.length > 26 && !LABEL_ONLY_RE.test(text)) return true;
    if (el.querySelector('article, h1, h2, h3, p, nav, form, input, video, audio, table')) return true;
    var imgs = el.querySelectorAll('img');
    for (var i = 0; i < imgs.length; i++) {
      var img = imgs[i];
      if (img.offsetWidth >= 60 && img.offsetHeight >= 40 && !AD_HINT_RE.test(img.className + ' ' + img.id)) {
        return true;
      }
    }
    return false;
  }

  function collapseEl(el) {
    if (!el || el === document.body || el === document.documentElement) return;
    el.style.setProperty('display', 'none', 'important');
    el.style.setProperty('height', '0px', 'important');
    el.style.setProperty('min-height', '0px', 'important');
    el.style.setProperty('margin', '0px', 'important');
    el.style.setProperty('padding', '0px', 'important');
  }

  function collapseAds() {
    try {
      // Remove top-page reserved masthead spacing on body / root wrappers
      var roots = [document.body, document.getElementById('admWrapsite')];
      for (var r = 0; r < roots.length; r++) {
        var root = roots[r];
        if (!root) continue;
        var cs = window.getComputedStyle(root);
        if (parseFloat(cs.paddingTop) >= 80) root.style.setProperty('padding-top', '0px', 'important');
        if (parseFloat(cs.marginTop) >= 80) root.style.setProperty('margin-top', '0px', 'important');
      }

      var nodes = document.querySelectorAll(AD_SELECTOR);
      for (var i = 0; i < nodes.length; i++) {
        var node = nodes[i];
        collapseEl(node);
        // Walk up 2 wrapper levels and collapse empty billboard/sidebar containers left behind
        var parent = node.parentElement;
        for (var depth = 0; depth < 2 && parent && parent !== document.body; depth++) {
          var tag = parent.tagName;
          if ((tag === 'DIV' || tag === 'SECTION' || tag === 'ASIDE') && !hasRealContent(parent)) {
            collapseEl(parent);
            parent = parent.parentElement;
          } else {
            break;
          }
        }
      }

      // Collapse any remaining empty placeholder boxes with ad-like id/class and forced height
      var boxes = document.querySelectorAll('section, aside, div[class*="ad"], div[class*="banner"], div[id*="ad"], div[id*="banner"]');
      for (var j = 0; j < boxes.length; j++) {
        var box = boxes[j];
        if (box.offsetHeight < 45) continue;
        var sig = (box.id || '') + ' ' + (typeof box.className === 'string' ? box.className : '');
        if (!AD_HINT_RE.test(sig)) continue;
        if (!hasRealContent(box)) {
          collapseEl(box);
        }
      }

      // Restore scrolling if a hidden cookie consent modal locked overflow on html/body
      if (
        document.querySelector('#onetrust-consent-sdk, #CybotCookiebotDialog, .qc-cmp2-container, .fc-consent-root, #didomi-host')
      ) {
        if (document.documentElement) document.documentElement.style.setProperty('overflow', 'auto', 'important');
        if (document.body) document.body.style.setProperty('overflow', 'auto', 'important');
      }
    } catch (e) {}
  }

  window.__kairoCollapseAds = collapseAds;
  collapseAds();
  setTimeout(collapseAds, 350);
  setTimeout(collapseAds, 1100);

  var timer = null;
  var mo = new MutationObserver(function() {
    if (timer) return;
    timer = setTimeout(function() {
      timer = null;
      collapseAds();
    }, 320);
  });
  if (document.body) {
    mo.observe(document.body, { childList: true, subtree: true });
  }
})();
`;

// Zero-Ad YouTube Auto-Skipper (instantly mutes, fast-forwards 16x & clicks Skip Ad without breaking video playback)
const YT_AD_SKIP_SCRIPT = `
(function() {
  if (!/(^|\\.)youtube\\.com$/i.test(location.hostname)) return;
  if (window.__kairoYtAdSkipperActive) return;
  window.__kairoYtAdSkipperActive = true;

  var wasAdPlaying = false;
  var savedMuted = false;
  var savedRate = 1;

  function tick() {
    try {
      var player = document.getElementById('movie_player');
      var video = document.querySelector('video.html5-main-video');
      var isAd = Boolean(
        player &&
        (player.classList.contains('ad-showing') || player.classList.contains('ad-interrupting'))
      );

      if (isAd) {
        if (!wasAdPlaying && video) {
          savedMuted = Boolean(video.muted);
          savedRate = video.playbackRate > 0 && video.playbackRate <= 4 ? video.playbackRate : 1;
          wasAdPlaying = true;
        }
        if (video) {
          video.muted = true;
          try { video.playbackRate = 16; } catch (e) {}
          if (isFinite(video.duration) && video.duration > 0.4 && video.currentTime < video.duration - 0.15) {
            video.currentTime = Math.max(0, video.duration - 0.1);
          }
        }
        var skipBtns = document.querySelectorAll(
          '.ytp-skip-ad-button, .ytp-ad-skip-button, .ytp-ad-skip-button-modern, .ytp-skip-ad-button-slot button, .ytp-ad-overlay-close-button'
        );
        for (var i = 0; i < skipBtns.length; i++) {
          try { skipBtns[i].click(); } catch (e) {}
        }
      } else if (wasAdPlaying) {
        wasAdPlaying = false;
        if (video) {
          video.muted = savedMuted;
          try { video.playbackRate = savedRate || 1; } catch (e) {}
        }
      }

      // Close YouTube ad-blocker enforcement overlay if it appears
      var enforcement = document.querySelector('ytd-enforcement-message-view-model');
      if (enforcement) {
        var dialog = enforcement.closest('tp-yt-paper-dialog');
        if (dialog) dialog.remove();
        var backdrop = document.querySelector('tp-yt-iron-overlay-backdrop');
        if (backdrop) backdrop.remove();
        if (video && video.paused) {
          video.play().catch(function() {});
        }
      }
    } catch (e) {}
  }

  tick();
  setInterval(tick, 300);
})();
`;

export const ElectronWebView = React.memo<ElectronWebViewProps>(({
  tabId,
  url,
  workspaceId,
  partitionOverride,
  isIncognito,
  isPrimary,
  zoomPercent,
  darkWeb,
  isMuted = false,
  adBlockLevel = 'standard',
  flashcardWords = [],
  findOpen,
  onCloseFind,
  onSyncMeta,
  onLittlePreview,
  onTextSelected,
  onFormDraft,
  onPageDigest,
  syncScrollEnabled = false,
  onScrollRatio,
  onScrollDirection,
  externalScrollRatio,
  onMouseGesture,
}) => {
  const webviewRef = useRef<ElectronWebViewElement | null>(null);
  const darkCssKeyRef = useRef<string | null>(null);
  const adCssKeyRef = useRef<string | null>(null);
  const adCssUrlRef = useRef<string | null>(null);
  const initialUrlRef = useRef<string>(url);
  const lastLoadedUrlRef = useRef<string>(url);
  const onSyncMetaRef = useRef(onSyncMeta);
  const onLittlePreviewRef = useRef(onLittlePreview);
  const onTextSelectedRef = useRef(onTextSelected);
  const onFormDraftRef = useRef(onFormDraft);
  const onPageDigestRef = useRef(onPageDigest);
  const onScrollRatioRef = useRef(onScrollRatio);
  const onScrollDirectionRef = useRef(onScrollDirection);
  const onMouseGestureRef = useRef(onMouseGesture);
  const syncScrollEnabledRef = useRef(syncScrollEnabled);
  const zoomPercentRef = useRef(zoomPercent);
  const adBlockLevelRef = useRef(adBlockLevel);
  const flashcardWordsRef = useRef(flashcardWords);
  const findInputRef = useRef<HTMLInputElement | null>(null);

  const [isReady, setIsReady] = useState(false);
  const [isWebLoading, setIsWebLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [googleSignInBlocked, setGoogleSignInBlocked] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [findMatches, setFindMatches] = useState({ active: 0, total: 0 });

  onSyncMetaRef.current = onSyncMeta;
  onLittlePreviewRef.current = onLittlePreview;
  onTextSelectedRef.current = onTextSelected;
  onFormDraftRef.current = onFormDraft;
  onPageDigestRef.current = onPageDigest;
  onScrollRatioRef.current = onScrollRatio;
  onScrollDirectionRef.current = onScrollDirection;
  onMouseGestureRef.current = onMouseGesture;
  syncScrollEnabledRef.current = syncScrollEnabled;
  zoomPercentRef.current = zoomPercent;
  adBlockLevelRef.current = adBlockLevel;
  flashcardWordsRef.current = flashcardWords;

  // Apply external Sync-Scroll ratio to Chromium <webview> with loop prevention
  useEffect(() => {
    const wv = webviewRef.current;
    if (!isReady || !wv || !syncScrollEnabled || !externalScrollRatio) return;
    const safeRatio = Math.min(1, Math.max(0, externalScrollRatio.ratio));
    wv.executeJavaScript(
      `(function(){
        window.__imixSuppressScrollUntil = Date.now() + 180;
        var maxY = Math.max(0, (document.documentElement.scrollHeight || document.body.scrollHeight) - window.innerHeight);
        window.scrollTo({ top: Math.round(maxY * ${safeRatio}), behavior: 'auto' });
      })();`,
      false
    ).catch(() => {});
  }, [isReady, syncScrollEnabled, externalScrollRatio]);

  // Sync programmatic navigation from Kairo's omnibox into the mounted <webview>
  useEffect(() => {
    const wv = webviewRef.current;
    if (!wv || !isReady) return;
    if (url && url !== lastLoadedUrlRef.current && /^https?:\/\//i.test(url)) {
      lastLoadedUrlRef.current = url;
      setLoadError(null);
      setIsWebLoading(true);
      wv.loadURL(url).catch(() => {});
    }
  }, [url, isReady]);

  // Attach native Chromium <webview> lifecycle events ONCE per tabId (zero re-bind churn!)
  useEffect(() => {
    const wv = webviewRef.current;
    if (!wv) return;

    const applyCosmeticFilter = () => {
      if (adBlockLevelRef.current === 'off') return;
      try {
        const currentUrl = wv.getURL() || '';
        // Skip cosmetic script on Google Auth sign-in screens
        if (/accounts\.google\.com|myaccount\.google\.com/i.test(currentUrl)) return;
        // Inject cosmetic CSS once per loaded URL to prevent stylesheet accumulation
        if (adCssUrlRef.current !== currentUrl) {
          adCssUrlRef.current = currentUrl;
          wv.insertCSS(AD_COSMETIC_CSS)
            .then((key) => {
              adCssKeyRef.current = key;
            })
            .catch(() => {});
        }
        wv.executeJavaScript(AD_COLLAPSE_SCRIPT, false).catch(() => {});
        if (/(^|\.)youtube\.com/i.test(currentUrl)) {
          wv.executeJavaScript(YT_AD_SKIP_SCRIPT, false).catch(() => {});
        }
      } catch {
        // ignore if webview detached
      }
    };

    const handleDomReady = () => {
      setIsReady(true);
      try {
        wv.setZoomFactor(zoomPercentRef.current / 100);
        // Shift + Click Little Preview + Safe Auto Form Recovery (strictly excludes passwords & sensitive fields)
        wv.executeJavaScript(
          `(function(){
            if (!window.__kairoLittlePreviewBound) {
              window.__kairoLittlePreviewBound = true;
              document.addEventListener('click', function(ev) {
                if (!ev.shiftKey || ev.defaultPrevented) return;
                var el = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null;
                if (!el || !el.href || !/^https?:\\/\\//i.test(el.href)) return;
                ev.preventDefault();
                ev.stopPropagation();
                console.log('__KAIRO_LITTLE_PREVIEW__:' + el.href);
              }, true);
            }
            if (!window.__imixScrollSyncBound) {
              window.__imixScrollSyncBound = true;
              var lastEmit = 0;
              var lastY = window.scrollY || window.pageYOffset || 0;
              var lastDir = 'up';
              var downAcc = 0;
              var upAcc = 0;
              window.addEventListener('scroll', function() {
                var now = Date.now();
                if (now < (window.__imixSuppressScrollUntil || 0) || now - lastEmit < 45) return;
                lastEmit = now;
                var y = Math.max(0, window.scrollY || window.pageYOffset || 0);
                var dy = y - lastY;
                lastY = y;
                if (y <= 20) {
                  downAcc = 0; upAcc = 0;
                  if (lastDir !== 'up') { lastDir = 'up'; console.log('__IMIX_SCROLL_DIR__:up:' + y); }
                } else if (dy > 0) {
                  downAcc += dy; upAcc = 0;
                  if (y > 56 && downAcc >= 18 && lastDir !== 'down') { lastDir = 'down'; downAcc = 0; console.log('__IMIX_SCROLL_DIR__:down:' + y); }
                } else if (dy < 0) {
                  upAcc += -dy; downAcc = 0;
                  if (upAcc >= 12 && lastDir !== 'up') { lastDir = 'up'; upAcc = 0; console.log('__IMIX_SCROLL_DIR__:up:' + y); }
                }
                var maxY = Math.max(0, (document.documentElement.scrollHeight || document.body.scrollHeight) - window.innerHeight);
                if (maxY <= 8) return;
                var ratio = Math.min(1, Math.max(0, y / maxY));
                console.log('__IMIX_SCROLL_RATIO__:' + ratio.toFixed(4));
              }, { passive: true });
            }
            if (!window.__kairoFormRecoveryBound) {
              window.__kairoFormRecoveryBound = true;
              var timer = null;
              var SENSITIVE_RE = /pass|pwd|secret|token|otp|cvv|cvc|card|pin|ssn|auth/i;
              document.addEventListener('input', function(ev) {
                var t = ev.target;
                if (!t) return;
                var tag = (t.tagName || '').toUpperCase();
                var isEditable = tag === 'TEXTAREA' || (tag === 'INPUT' && (!t.type || t.type === 'text' || t.type === 'search')) || t.isContentEditable;
                if (!isEditable) return;
                var hint = (t.name || '') + ' ' + (t.id || '') + ' ' + (t.autocomplete || '') + ' ' + (t.placeholder || '');
                if (SENSITIVE_RE.test(hint)) return;
                var val = t.isContentEditable ? (t.innerText || '') : (t.value || '');
                val = val.trim();
                if (val.length < 24 || val.length > 5000) return;
                clearTimeout(timer);
                timer = setTimeout(function() {
                  var label = (t.getAttribute('aria-label') || t.placeholder || t.name || 'Ô nhập liệu').slice(0, 40);
                  console.log('__KAIRO_FORM_DRAFT__:' + JSON.stringify({
                    url: location.href,
                    pageTitle: document.title || location.hostname,
                    fieldLabel: label,
                    text: val.slice(0, 2000)
                  }));
                }, 900);
              }, true);
            }
            if (!window.__imixTextSelectBound) {
              window.__imixTextSelectBound = true;
              document.addEventListener('mouseup', function(ev) {
                setTimeout(function() {
                  var sel = window.getSelection ? String(window.getSelection()).trim() : '';
                  if (sel.length >= 2 && sel.length <= 360) {
                    console.log('__IMIX_TEXT_SELECTION__:' + JSON.stringify({
                      text: sel,
                      x: ev.clientX || 200,
                      y: ev.clientY || 140
                    }));
                  }
                }, 20);
              }, true);
            }
            if (!window.__imixGestureBound) {
              window.__imixGestureBound = true;
              var gActive = false, gMoved = false, gAx = 0, gAy = 0, gCode = '', gSuppressUntil = 0;
              document.addEventListener('mousedown', function(ev) {
                if (ev.button !== 2) return;
                gActive = true; gMoved = false; gAx = ev.clientX; gAy = ev.clientY; gCode = '';
              }, true);
              document.addEventListener('mousemove', function(ev) {
                if (!gActive) return;
                var dx = ev.clientX - gAx, dy = ev.clientY - gAy;
                if (!gMoved && Math.hypot(dx, dy) >= 26) gMoved = true;
                if (!gMoved) return;
                if (Math.hypot(dx, dy) >= 32) {
                  var d = Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'L' : 'R') : (dy < 0 ? 'U' : 'D');
                  gAx = ev.clientX; gAy = ev.clientY;
                  if (gCode.slice(-1) !== d && gCode.length < 3) gCode += d;
                }
              }, true);
              document.addEventListener('mouseup', function() {
                if (!gActive) return;
                gActive = false;
                if (gMoved && gCode) {
                  gSuppressUntil = Date.now() + 260;
                  console.log('__IMIX_GESTURE__:' + gCode);
                }
                gMoved = false; gCode = '';
              }, true);
              document.addEventListener('contextmenu', function(ev) {
                if (Date.now() < gSuppressUntil) {
                  ev.preventDefault();
                  ev.stopPropagation();
                }
              }, true);
            }
          })();`,
          false
        ).catch(() => {});
      } catch {
        // ignore
      }
      applyCosmeticFilter();
    };

    const handleStartLoading = () => {
      setIsWebLoading(true);
      setLoadError(null);
      onSyncMetaRef.current?.(tabId, { isLoading: true });
    };

    const handleStopLoading = () => {
      setIsWebLoading(false);
      applyCosmeticFilter();
      // Gently underline saved English Flashcard vocabulary on live English pages with instant hover meanings
      try {
        const words = flashcardWordsRef.current
          .filter((w) => w.en && /^[a-zA-Z\s-]{3,28}$/.test(w.en.trim()))
          .slice(0, 40);
        if (words.length > 0) {
          const vocabJson = JSON.stringify(words);
          wv.executeJavaScript(
            `(function(list){
              if (window.__imixVocabMarked || !document.body) return;
              var sample = (document.body.innerText || '').slice(0, 800);
              if (/[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(sample)) return;
              window.__imixVocabMarked = true;
              var map = {};
              list.forEach(function(item){ map[item.en.trim().toLowerCase()] = item.vi; });
              var keys = Object.keys(map).sort(function(a,b){ return b.length - a.length; });
              if (!keys.length) return;
              var re = new RegExp('\\\\b(' + keys.map(function(k){ return k.replace(/[.*+?^$()|[\\]\\\\]/g, '\\\\$&'); }).join('|') + ')\\\\b', 'gi');
              var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
              var nodes = [];
              var n;
              while ((n = walker.nextNode()) && nodes.length < 220) {
                var p = n.parentElement;
                if (!p || /^(SCRIPT|STYLE|TEXTAREA|INPUT|CODE|PRE|A|BUTTON)$/i.test(p.tagName)) continue;
                if (n.nodeValue && re.test(n.nodeValue)) nodes.push(n);
                re.lastIndex = 0;
              }
              nodes.slice(0, 40).forEach(function(txtNode){
                var text = txtNode.nodeValue || '';
                var frag = document.createDocumentFragment();
                var last = 0;
                text.replace(re, function(match, _g, offset){
                  if (offset > last) frag.appendChild(document.createTextNode(text.slice(last, offset)));
                  var span = document.createElement('span');
                  span.textContent = match;
                  span.title = 'iMix Flashcard · ' + match + ': ' + (map[match.toLowerCase()] || '');
                  span.style.cssText = 'text-decoration:underline dotted #10b981;text-underline-offset:3px;background:rgba(16,185,129,0.1);border-radius:3px;cursor:help;';
                  frag.appendChild(span);
                  last = offset + match.length;
                  return match;
                });
                if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
                if (txtNode.parentNode) txtNode.parentNode.replaceChild(frag, txtNode);
              });
            })(${vocabJson});`,
            false
          ).catch(() => {});
        }
      } catch {
        // ignore vocab highlight errors
      }
      try {
        const current = wv.getURL();
        if (current) lastLoadedUrlRef.current = current;
        // Emit lightweight page text fingerprint for Auto-Refresh Page Change Watcher
        if (onPageDigestRef.current) {
          wv.executeJavaScript(
            `(function(){
              var txt = (document.body && document.body.innerText ? document.body.innerText : '').replace(/\\s+/g, ' ').trim();
              var sample = txt.slice(0, 1500) + '|' + txt.length;
              var hash = 0;
              for (var i = 0; i < sample.length; i++) { hash = ((hash << 5) - hash + sample.charCodeAt(i)) | 0; }
              console.log('__KAIRO_PAGE_DIGEST__:' + String(hash));
            })();`,
            false
          ).catch(() => {});
        }
        onSyncMetaRef.current?.(tabId, {
          isLoading: false,
          url: current || undefined,
          title: wv.getTitle() || undefined,
          canGoBack: wv.canGoBack(),
          canGoForward: wv.canGoForward(),
        });
      } catch {
        onSyncMetaRef.current?.(tabId, { isLoading: false });
      }
    };

    const handleFailLoad = (event: Event) => {
      const e = event as Event & {
        errorCode?: number;
        errorDescription?: string;
        isMainFrame?: boolean;
      };
      // Ignore benign aborted loads (redirects, rapid link clicks) and sub-frame errors
      if (e.errorCode === -3 || e.isMainFrame === false) return;
      setIsWebLoading(false);
      setLoadError(e.errorDescription || 'Không thể kết nối đến trang web này');
      onSyncMetaRef.current?.(tabId, { isLoading: false });
    };

    const handleNavigate = (event: Event) => {
      const navUrl = (event as Event & { url?: string }).url;
      if (navUrl && /^https?:\/\//i.test(navUrl)) {
        if (lastLoadedUrlRef.current !== navUrl) {
          adCssUrlRef.current = null;
        }
        lastLoadedUrlRef.current = navUrl;
        setLoadError(null);
        setGoogleSignInBlocked(
          /accounts\.google\.com\/.*(rejected|browser-not-supported|signin\/v2\/denied)/i.test(navUrl)
        );
        onSyncMetaRef.current?.(tabId, { url: navUrl });
      }
    };

    const handleTitle = (event: Event) => {
      const nextTitle = (event as Event & { title?: string }).title;
      if (nextTitle) {
        onSyncMetaRef.current?.(tabId, { title: nextTitle });
      }
    };

    const handleFavicon = (event: Event) => {
      const favicons = (event as Event & { favicons?: string[] }).favicons;
      if (Array.isArray(favicons) && favicons[0]) {
        onSyncMetaRef.current?.(tabId, { faviconUrl: favicons[0] });
      }
    };

    const handleFoundInPage = (event: Event) => {
      const result = (
        event as Event & { result?: { activeMatchOrdinal?: number; matches?: number } }
      ).result;
      if (result) {
        setFindMatches({
          active: result.activeMatchOrdinal || 0,
          total: result.matches || 0,
        });
      }
    };

    const handleConsoleMessage = (event: Event) => {
      const msg = (event as Event & { message?: string }).message;
      if (typeof msg !== 'string') return;
      if (msg.startsWith('__KAIRO_LITTLE_PREVIEW__:')) {
        const previewUrl = msg.slice('__KAIRO_LITTLE_PREVIEW__:'.length).trim();
        if (/^https?:\/\//i.test(previewUrl)) {
          onLittlePreviewRef.current?.(previewUrl);
        }
      } else if (msg.startsWith('__KAIRO_FORM_DRAFT__:')) {
        try {
          const parsed = JSON.parse(msg.slice('__KAIRO_FORM_DRAFT__:'.length)) as {
            url?: string;
            pageTitle?: string;
            fieldLabel?: string;
            text?: string;
          };
          if (parsed.url && parsed.text && parsed.fieldLabel) {
            onFormDraftRef.current?.({
              url: parsed.url,
              pageTitle: parsed.pageTitle || parsed.url,
              fieldLabel: parsed.fieldLabel,
              text: parsed.text,
            });
          }
        } catch {
          // ignore malformed draft payload
        }
      } else if (msg.startsWith('__KAIRO_PAGE_DIGEST__:')) {
        const digest = msg.slice('__KAIRO_PAGE_DIGEST__:'.length).trim();
        if (digest) onPageDigestRef.current?.(tabId, digest);
      } else if (msg.startsWith('__IMIX_SCROLL_DIR__:')) {
        const parts = msg.slice('__IMIX_SCROLL_DIR__:'.length).split(':');
        const dir = parts[0];
        const y = Number(parts[1]);
        if (dir === 'up' || dir === 'down') {
          onScrollDirectionRef.current?.(dir, Number.isFinite(y) ? y : undefined);
        }
      } else if (msg.startsWith('__IMIX_SCROLL_RATIO__:')) {
        if (!syncScrollEnabledRef.current) return;
        const ratio = Number(msg.slice('__IMIX_SCROLL_RATIO__:'.length));
        if (Number.isFinite(ratio)) {
          onScrollRatioRef.current?.(Math.min(1, Math.max(0, ratio)));
        }
      } else if (msg.startsWith('__IMIX_TEXT_SELECTION__:')) {
        try {
          const parsed = JSON.parse(msg.slice('__IMIX_TEXT_SELECTION__:'.length)) as {
            text?: string;
            x?: number;
            y?: number;
          };
          if (parsed.text) {
            const rect = wv.getBoundingClientRect();
            onTextSelectedRef.current?.({
              text: parsed.text,
              x: Math.round(rect.left + (parsed.x || 200)),
              y: Math.round(rect.top + (parsed.y || 140)),
            });
          }
        } catch {
          // ignore malformed selection payload
        }
      } else if (msg.startsWith('__IMIX_GESTURE__:')) {
        const code = msg.slice('__IMIX_GESTURE__:'.length).trim();
        if (code) onMouseGestureRef.current?.(code);
      }
    };

    const handleMediaStart = () => {
      onSyncMetaRef.current?.(tabId, { isAudible: true });
    };

    const handleMediaStop = () => {
      onSyncMetaRef.current?.(tabId, { isAudible: false });
    };

    wv.addEventListener('dom-ready', handleDomReady);
    wv.addEventListener('did-start-loading', handleStartLoading);
    wv.addEventListener('did-stop-loading', handleStopLoading);
    wv.addEventListener('did-fail-load', handleFailLoad);
    wv.addEventListener('did-navigate', handleNavigate);
    wv.addEventListener('did-navigate-in-page', handleNavigate);
    wv.addEventListener('page-title-updated', handleTitle);
    wv.addEventListener('page-favicon-updated', handleFavicon);
    wv.addEventListener('found-in-page', handleFoundInPage);
    wv.addEventListener('console-message', handleConsoleMessage);
    wv.addEventListener('media-started-playing', handleMediaStart);
    wv.addEventListener('media-stopped-playing', handleMediaStop);

    return () => {
      wv.removeEventListener('dom-ready', handleDomReady);
      wv.removeEventListener('did-start-loading', handleStartLoading);
      wv.removeEventListener('did-stop-loading', handleStopLoading);
      wv.removeEventListener('did-fail-load', handleFailLoad);
      wv.removeEventListener('did-navigate', handleNavigate);
      wv.removeEventListener('did-navigate-in-page', handleNavigate);
      wv.removeEventListener('page-title-updated', handleTitle);
      wv.removeEventListener('page-favicon-updated', handleFavicon);
      wv.removeEventListener('found-in-page', handleFoundInPage);
      wv.removeEventListener('console-message', handleConsoleMessage);
      wv.removeEventListener('media-started-playing', handleMediaStart);
      wv.removeEventListener('media-stopped-playing', handleMediaStop);
    };
  }, [tabId]);

  // Live toggle Cosmetic Ad Hiding if user changes AdBlock level
  useEffect(() => {
    const wv = webviewRef.current;
    if (!isReady || !wv) return;
    if (adBlockLevel === 'off') {
      if (adCssKeyRef.current) {
        wv.removeInsertedCSS(adCssKeyRef.current).catch(() => {});
        adCssKeyRef.current = null;
      }
    } else {
      wv.insertCSS(AD_COSMETIC_CSS)
        .then((key) => {
          adCssKeyRef.current = key;
        })
        .catch(() => {});
      wv.executeJavaScript(AD_COLLAPSE_SCRIPT, false).catch(() => {});
    }
  }, [adBlockLevel, isReady]);

  // Listen to Back / Forward / Reload / InsertText commands from Kairo's top toolbar & Snippets Vault
  useEffect(() => {
    const onCommand = (event: Event) => {
      const detail = (
        event as CustomEvent<{ tabId: string; command: WebViewCommand; payload?: string }>
      ).detail;
      if (!detail || detail.tabId !== tabId || !webviewRef.current) return;
      const wv = webviewRef.current;
      try {
        if (detail.command === 'back' && wv.canGoBack()) wv.goBack();
        else if (detail.command === 'forward' && wv.canGoForward()) wv.goForward();
        else if (detail.command === 'reload') {
          setLoadError(null);
          wv.reload();
        } else if (detail.command === 'insertText' && typeof detail.payload === 'string') {
          const safeTextJson = JSON.stringify(detail.payload);
          wv.executeJavaScript(
            `(function(txt){
              var el = document.activeElement;
              if (!el) return false;
              if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
                var start = el.selectionStart || 0;
                var end = el.selectionEnd || 0;
                var val = el.value || '';
                el.value = val.slice(0, start) + txt + val.slice(end);
                el.selectionStart = el.selectionEnd = start + txt.length;
                el.dispatchEvent(new Event('input', { bubbles: true }));
                return true;
              }
              if (el.isContentEditable) {
                document.execCommand('insertText', false, txt);
                return true;
              }
              return false;
            })(${safeTextJson});`,
            true
          ).catch(() => {});
        } else if (detail.command === 'print') {
          if (typeof wv.print === 'function') wv.print();
          else wv.executeJavaScript('window.print();', true).catch(() => {});
        } else if (detail.command === 'devtools') {
          if (typeof wv.openDevTools === 'function') wv.openDevTools();
        } else if (detail.command === 'mute') {
          if (typeof wv.setAudioMuted === 'function') wv.setAudioMuted(true);
        } else if (detail.command === 'unmute') {
          if (typeof wv.setAudioMuted === 'function') wv.setAudioMuted(false);
        } else if (detail.command === 'bilingual') {
          const apiBase = JSON.stringify(window.location.origin);
          wv.executeJavaScript(
            `(async function(origin){
              var existing = document.querySelectorAll('.imix-bilingual-line');
              if (existing.length > 0) {
                existing.forEach(function(el){ el.remove(); });
                return;
              }
              var els = Array.from(document.querySelectorAll('article p, main p, p, h1, h2, h3'))
                .filter(function(el){
                  var t = (el.innerText || '').trim();
                  return t.length >= 20 && t.length <= 650 && !el.closest('nav,footer,header,script,style');
                })
                .slice(0, 18);
              var sample = els.slice(0, 3).map(function(e){ return e.innerText; }).join(' ');
              var isVi = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(sample);
              var target = isVi ? 'en' : 'vi';
              for (var i = 0; i < els.length; i++) {
                var el = els[i];
                var txt = (el.innerText || '').trim().slice(0, 520);
                try {
                  var resp = await fetch('https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=' + target + '&dt=t&q=' + encodeURIComponent(txt));
                  if (!resp.ok) continue;
                  var data = await resp.json();
                  var tr = Array.isArray(data && data[0]) ? data[0].map(function(s){ return s && s[0] ? s[0] : ''; }).join('').trim() : '';
                  if (!tr) continue;
                  var div = document.createElement('div');
                  div.className = 'imix-bilingual-line';
                  div.textContent = tr;
                  div.style.cssText = 'margin:6px 0 10px 0;padding:6px 10px;border-radius:8px;background:rgba(16,185,129,0.1);color:#047857;font-size:0.92em;line-height:1.55;font-weight:400;';
                  el.insertAdjacentElement('afterend', div);
                } catch (e) {}
              }
            })(${apiBase});`,
            true
          ).catch(() => {});
        } else if (detail.command === 'mediaControl' && detail.payload) {
          wv.executeJavaScript(
            `(function(cfg){
              var mediaEls = Array.from(document.querySelectorAll('video, audio'));
              mediaEls.forEach(function(m){
                if (typeof cfg.speed === 'number' && cfg.speed >= 0.5 && cfg.speed <= 3) {
                  try { m.playbackRate = cfg.speed; } catch (e) {}
                }
                if (typeof cfg.gain === 'number' && cfg.gain >= 1 && cfg.gain <= 3) {
                  try {
                    var AC = window.AudioContext || window.webkitAudioContext;
                    if (AC) {
                      if (!m.__imixGainNode) {
                        var ctx = window.__imixMediaCtx || (window.__imixMediaCtx = new AC());
                        var src = ctx.createMediaElementSource(m);
                        var gn = ctx.createGain();
                        src.connect(gn);
                        gn.connect(ctx.destination);
                        m.__imixGainNode = gn;
                      }
                      if (window.__imixMediaCtx && window.__imixMediaCtx.state === 'suspended') {
                        window.__imixMediaCtx.resume().catch(function(){});
                      }
                      m.__imixGainNode.gain.value = cfg.gain;
                    }
                  } catch (e) {}
                }
              });
              if (cfg.pip) {
                var vid = document.querySelector('video');
                if (vid && document.pictureInPictureEnabled && vid.requestPictureInPicture) {
                  vid.requestPictureInPicture().catch(function(){});
                }
              }
            })(${detail.payload});`,
            true
          ).catch(() => {});
        } else if (detail.command === 'autofill' && detail.payload) {
          wv.executeJavaScript(
            `(function(profile){
              var SENSITIVE = /pass|pwd|otp|cvv|cvc|pin|secret|token|captcha/i;
              var inputs = Array.from(document.querySelectorAll('input, textarea'));
              var setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value');
              var taSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value');
              var filled = 0;
              inputs.forEach(function(el){
                if (el.disabled || el.readOnly) return;
                var type = (el.type || 'text').toLowerCase();
                if (/^(hidden|password|submit|button|checkbox|radio|file|image|reset)$/.test(type)) return;
                var rect = el.getBoundingClientRect();
                if (rect.width < 10 || rect.height < 10) return;
                var lbl = '';
                if (el.id) {
                  var lEl = document.querySelector('label[for="' + CSS.escape(el.id) + '"]');
                  if (lEl) lbl = lEl.innerText || '';
                }
                var hint = ((el.name || '') + ' ' + (el.id || '') + ' ' + (el.placeholder || '') + ' ' + (el.getAttribute('aria-label') || '') + ' ' + (el.autocomplete || '') + ' ' + lbl).toLowerCase();
                if (SENSITIVE.test(hint)) return;
                var val = '';
                if (/mail|e-mail/.test(hint) || type === 'email') val = profile.email || '';
                else if (/phone|tel|mobile|sdt|điện thoại|dien thoai/.test(hint) || type === 'tel') val = profile.phone || '';
                else if (/tax|mst|mã số thuế|ma so thue|cccd|cmnd/.test(hint)) val = profile.taxId || '';
                else if (/company|công ty|cong ty|doanh nghiệp|don vi|đơn vị|org/.test(hint)) val = profile.companyName || '';
                else if (/address|địa chỉ|dia chi|street/.test(hint)) val = profile.address || '';
                else if (/bank.*acc|account.*num|stk|số tài khoản|so tai khoan/.test(hint)) val = profile.bankAccount || '';
                else if (/bank|ngân hàng|ngan hang/.test(hint)) val = profile.bankName || '';
                else if (/website|url|domain/.test(hint)) val = profile.website || '';
                else if (/name|họ tên|ho ten|fullname|full_name|người liên hệ/.test(hint)) val = profile.fullName || profile.companyName || '';
                if (!val) return;
                if (el.tagName === 'TEXTAREA' && taSetter && taSetter.set) taSetter.set.call(el, val);
                else if (setter && setter.set) setter.set.call(el, val);
                else el.value = val;
                el.dispatchEvent(new Event('input', { bubbles: true }));
                el.dispatchEvent(new Event('change', { bubbles: true }));
                filled++;
              });
              return filled;
            })(${detail.payload});`,
            true
          ).catch(() => {});
        } else if (detail.command === 'scrollTop') {
          wv.executeJavaScript('window.scrollTo({ top: 0, behavior: "smooth" });', true).catch(() => {});
        } else if (detail.command === 'scrollBottom') {
          wv.executeJavaScript(
            'window.scrollTo({ top: Math.max(document.body.scrollHeight, document.documentElement.scrollHeight), behavior: "smooth" });',
            true
          ).catch(() => {});
        }
      } catch {
        // ignore if webview not yet attached
      }
    };
    window.addEventListener('kairo-webview-command', onCommand);
    return () => window.removeEventListener('kairo-webview-command', onCommand);
  }, [tabId]);

  // Live Zoom sync
  useEffect(() => {
    if (!isReady || !webviewRef.current) return;
    try {
      webviewRef.current.setZoomFactor(zoomPercent / 100);
    } catch {
      // ignore
    }
  }, [zoomPercent, isReady]);

  // Live Per-Tab Audio Mute sync
  useEffect(() => {
    if (!isReady || !webviewRef.current) return;
    try {
      webviewRef.current.setAudioMuted?.(Boolean(isMuted));
    } catch {
      // ignore
    }
  }, [isMuted, isReady]);

  // Live Dark Web CSS toggle
  useEffect(() => {
    const wv = webviewRef.current;
    if (!isReady || !wv) return;
    if (darkWeb) {
      wv.insertCSS(DARK_WEB_CSS)
        .then((key) => {
          darkCssKeyRef.current = key;
        })
        .catch(() => {});
    } else if (darkCssKeyRef.current) {
      wv.removeInsertedCSS(darkCssKeyRef.current).catch(() => {});
      darkCssKeyRef.current = null;
    }
  }, [darkWeb, isReady]);

  // Native Chromium Find-in-Page (Ctrl+F)
  useEffect(() => {
    if (findOpen && isPrimary) {
      findInputRef.current?.focus();
    } else if (!findOpen && isReady && webviewRef.current) {
      try {
        webviewRef.current.stopFindInPage('clearSelection');
      } catch {
        // ignore
      }
      setFindQuery('');
      setFindMatches({ active: 0, total: 0 });
    }
  }, [findOpen, isPrimary, isReady]);

  useEffect(() => {
    if (!isReady || !webviewRef.current || !findOpen) return;
    const q = findQuery.trim();
    if (!q) {
      try {
        webviewRef.current.stopFindInPage('clearSelection');
      } catch {
        // ignore
      }
      setFindMatches({ active: 0, total: 0 });
      return;
    }
    try {
      webviewRef.current.findInPage(q);
    } catch {
      // ignore
    }
  }, [findQuery, findOpen, isReady]);

  const stepFind = (forward: boolean) => {
    const q = findQuery.trim();
    if (!q || !isReady || !webviewRef.current) return;
    try {
      webviewRef.current.findInPage(q, { forward, findNext: true });
    } catch {
      // ignore
    }
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-white dark:bg-[#0B1120]">
      {isWebLoading && (
        <div className="absolute top-0 left-0 right-0 z-20 h-0.5 bg-sky-500/20 overflow-hidden pointer-events-none">
          <div className="h-full w-1/2 bg-sky-500 animate-pulse" />
        </div>
      )}

      {isPrimary && findOpen && (
        <div className="absolute top-3 right-4 z-30 flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-700 shadow-xl text-xs">
          <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <input
            ref={findInputRef}
            type="text"
            value={findQuery}
            onChange={(e) => setFindQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                stepFind(!e.shiftKey);
              } else if (e.key === 'Escape') {
                onCloseFind();
              }
            }}
            placeholder="Tìm trên trang..."
            className="w-44 bg-transparent text-slate-900 dark:text-white focus:outline-none placeholder:text-slate-400"
          />
          <span className="text-[11px] font-mono text-slate-500 tabular-nums px-1">
            {findMatches.total > 0
              ? `${findMatches.active}/${findMatches.total}`
              : findQuery.trim()
              ? '0/0'
              : ''}
          </span>
          <button
            type="button"
            onClick={() => stepFind(false)}
            title="Kết quả trước"
            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
          >
            <ChevronUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => stepFind(true)}
            title="Kết quả tiếp theo"
            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onCloseFind}
            title="Đóng tìm kiếm (ESC)"
            className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {loadError && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-50 dark:bg-[#0B1120] p-6">
          <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-3 text-amber-600 dark:text-amber-400">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h2 className="font-display font-semibold text-base text-slate-900 dark:text-white">
                Không thể tải trang web này
              </h2>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{loadError}</p>
            <p className="text-xs font-mono text-slate-500 break-all">{url}</p>
            <button
              type="button"
              onClick={() => {
                setLoadError(null);
                setIsWebLoading(true);
                webviewRef.current?.reload();
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium text-white bg-sky-600 hover:bg-sky-700"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Thử lại
            </button>
          </div>
        </div>
      )}

      {googleSignInBlocked && (
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-30 max-w-lg w-[calc(100%-2rem)] bg-slate-900/95 text-white border border-slate-700 rounded-2xl p-4 shadow-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="text-xs leading-relaxed">
            <p className="font-semibold text-sm">Google chặn đăng nhập trong tab nhúng?</p>
            <p className="text-slate-300 mt-0.5">
              Bấm nút bên cạnh để xóa cookie lỗi cũ và đăng nhập qua cửa sổ Chromium độc lập (tự đồng bộ lại YouTube).
            </p>
          </div>
          <button
            type="button"
            onClick={async () => {
              const bridge = getDesktopBridge();
              if (!bridge?.openGoogleSignIn) return;
              const currentBlockedUrl = lastLoadedUrlRef.current;
              const targetAuthUrl =
                currentBlockedUrl && /accounts\.google\.com/i.test(currentBlockedUrl)
                  ? currentBlockedUrl
                  : 'https://accounts.google.com/ServiceLogin';
              const result = await bridge.openGoogleSignIn(targetAuthUrl, isIncognito, workspaceId);
              setGoogleSignInBlocked(false);
              if (result?.signedIn) {
                webviewRef.current?.reload();
              } else {
                webviewRef.current?.reload();
              }
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-sky-600 hover:bg-sky-500 text-white whitespace-nowrap shrink-0"
          >
            <LogIn className="w-3.5 h-3.5" />
            Đăng nhập Google
          </button>
        </div>
      )}

      {React.createElement('webview', {
        ref: webviewRef,
        src: initialUrlRef.current,
        partition: isIncognito
          ? 'kairo-incognito'
          : partitionOverride || `persist:kairo-${workspaceId || 'personal'}`,
        allowpopups: 'true',
        webpreferences: 'nativeWindowOpen=yes',
        className: 'flex w-full h-full border-0',
      })}
    </div>
  );
});

