import { useEffect, useState } from 'react';

export const IMIX_APP_VERSION = '2.2.0';
export const IMIX_GITHUB_REPO = 'taminhnghia/Imix';
export const IMIX_RELEASES_PAGE_URL = `https://github.com/${IMIX_GITHUB_REPO}/releases/latest`;

export interface ImixReleaseInfo {
  version: string;
  releaseUrl: string;
  publishedAt?: string;
  windowsExeUrl: string;
  windowsArtifact: string;
  macArmDmgUrl: string;
  macArmArtifact: string;
  macIntelDmgUrl: string;
  macIntelArtifact: string;
  androidApkUrl: string;
  androidArtifact: string;
}

export function buildFallbackReleaseInfo(version = IMIX_APP_VERSION): ImixReleaseInfo {
  const cleanVer = version.replace(/^v/i, '') || IMIX_APP_VERSION;
  const base = `https://github.com/${IMIX_GITHUB_REPO}/releases/latest/download`;
  const windowsArtifact = `iMix-Browser-Setup-${cleanVer}.exe`;
  const macArmArtifact = `iMix-Browser-${cleanVer}-arm64.dmg`;
  const macIntelArtifact = `iMix-Browser-${cleanVer}-x64.dmg`;
  const androidArtifact = `iMix-Browser-v${cleanVer}-Android.apk`;

  return {
    version: cleanVer,
    releaseUrl: IMIX_RELEASES_PAGE_URL,
    windowsExeUrl: `${base}/${windowsArtifact}`,
    windowsArtifact,
    macArmDmgUrl: `${base}/${macArmArtifact}`,
    macArmArtifact,
    macIntelDmgUrl: `${base}/${macIntelArtifact}`,
    macIntelArtifact,
    androidApkUrl: `${base}/${androidArtifact}`,
    androidArtifact,
  };
}

const CACHE_KEY = 'imix_latest_release_cache_v1';
const CACHE_TTL_MS = 15 * 60 * 1000;

let inFlightPromise: Promise<ImixReleaseInfo> | null = null;

async function fetchLatestImixRelease(): Promise<ImixReleaseInfo> {
  const fallback = buildFallbackReleaseInfo(IMIX_APP_VERSION);
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { savedAt: number; data: ImixReleaseInfo };
      if (parsed?.data?.version && Date.now() - parsed.savedAt < CACHE_TTL_MS) {
        return parsed.data;
      }
    }
  } catch {
    // ignore storage errors
  }

  try {
    const res = await fetch(`https://api.github.com/repos/${IMIX_GITHUB_REPO}/releases/latest`, {
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (!res.ok) return fallback;
    const json = (await res.json()) as {
      tag_name?: string;
      html_url?: string;
      published_at?: string;
      assets?: Array<{ name?: string; browser_download_url?: string }>;
    };

    const tagVer = String(json.tag_name || '').replace(/^v/i, '').trim() || IMIX_APP_VERSION;
    const computed = buildFallbackReleaseInfo(tagVer);
    const assets = Array.isArray(json.assets) ? json.assets : [];

    const findAsset = (pred: (name: string) => boolean) =>
      assets.find((a) => typeof a.name === 'string' && typeof a.browser_download_url === 'string' && pred(a.name.toLowerCase()));

    const winAsset = findAsset((n) => n.endsWith('.exe'));
    const macArmAsset = findAsset((n) => n.endsWith('.dmg') && (n.includes('arm64') || n.includes('apple')));
    const macIntelAsset = findAsset((n) => n.endsWith('.dmg') && (n.includes('x64') || n.includes('intel')));
    const macAnyAsset = findAsset((n) => n.endsWith('.dmg'));
    const apkAsset = findAsset((n) => n.endsWith('.apk'));

    const resolved: ImixReleaseInfo = {
      version: tagVer,
      releaseUrl: json.html_url || IMIX_RELEASES_PAGE_URL,
      publishedAt: json.published_at,
      windowsExeUrl: winAsset?.browser_download_url || computed.windowsExeUrl,
      windowsArtifact: winAsset?.name || computed.windowsArtifact,
      macArmDmgUrl: macArmAsset?.browser_download_url || macAnyAsset?.browser_download_url || computed.macArmDmgUrl,
      macArmArtifact: macArmAsset?.name || macAnyAsset?.name || computed.macArmArtifact,
      macIntelDmgUrl: macIntelAsset?.browser_download_url || computed.macIntelDmgUrl,
      macIntelArtifact: macIntelAsset?.name || computed.macIntelArtifact,
      androidApkUrl: apkAsset?.browser_download_url || computed.androidApkUrl,
      androidArtifact: apkAsset?.name || computed.androidArtifact,
    };

    try {
      sessionStorage.setItem(CACHE_KEY, JSON.stringify({ savedAt: Date.now(), data: resolved }));
    } catch {
      // ignore storage errors
    }
    return resolved;
  } catch {
    return fallback;
  }
}

export function useLatestImixRelease(): ImixReleaseInfo {
  const [release, setRelease] = useState<ImixReleaseInfo>(() => buildFallbackReleaseInfo(IMIX_APP_VERSION));

  useEffect(() => {
    let active = true;
    if (!inFlightPromise) {
      inFlightPromise = fetchLatestImixRelease().finally(() => {
        inFlightPromise = null;
      });
    }
    inFlightPromise.then((info) => {
      if (active) setRelease(info);
    });
    return () => {
      active = false;
    };
  }, []);

  return release;
}
