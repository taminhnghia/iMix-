export type EyeCareMode = 'off' | 'on' | 'schedule';

export interface EyeCareConfig {
  mode: EyeCareMode;
  warmth: number; // 15..55 (%)
  startHour: number; // 0..23 (default 19)
  endHour: number; // 0..23 (default 6)
}

const EYE_CARE_STORAGE_KEY = 'imix_eye_care_v1';

export const DEFAULT_EYE_CARE: EyeCareConfig = {
  mode: 'off',
  warmth: 28,
  startHour: 19,
  endHour: 6,
};

export function loadEyeCareConfig(): EyeCareConfig {
  try {
    const raw = localStorage.getItem(EYE_CARE_STORAGE_KEY);
    if (!raw) return DEFAULT_EYE_CARE;
    const parsed = JSON.parse(raw) as Partial<EyeCareConfig>;
    return {
      mode: parsed.mode === 'on' || parsed.mode === 'schedule' ? parsed.mode : 'off',
      warmth:
        typeof parsed.warmth === 'number'
          ? Math.min(55, Math.max(15, Math.round(parsed.warmth)))
          : DEFAULT_EYE_CARE.warmth,
      startHour:
        typeof parsed.startHour === 'number'
          ? Math.min(23, Math.max(0, Math.round(parsed.startHour)))
          : DEFAULT_EYE_CARE.startHour,
      endHour:
        typeof parsed.endHour === 'number'
          ? Math.min(23, Math.max(0, Math.round(parsed.endHour)))
          : DEFAULT_EYE_CARE.endHour,
    };
  } catch {
    return DEFAULT_EYE_CARE;
  }
}

export function saveEyeCareConfig(config: EyeCareConfig): void {
  try {
    localStorage.setItem(EYE_CARE_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore storage errors
  }
}

export function isEyeCareActiveNow(config: EyeCareConfig, nowDate = new Date()): boolean {
  if (config.mode === 'off') return false;
  if (config.mode === 'on') return true;
  const hour = nowDate.getHours();
  if (config.startHour === config.endHour) return true;
  if (config.startHour < config.endHour) {
    return hour >= config.startHour && hour < config.endHour;
  }
  // Overnight window (e.g., 19:00 -> 06:00)
  return hour >= config.startHour || hour < config.endHour;
}
