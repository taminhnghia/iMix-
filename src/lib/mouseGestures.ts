export type GestureActionId =
  | 'back'
  | 'forward'
  | 'close-tab'
  | 'new-tab'
  | 'reload'
  | 'scroll-top'
  | 'scroll-bottom';

export interface GestureDefinition {
  code: string;
  action: GestureActionId;
  arrows: string;
  label: string;
}

export const MOUSE_GESTURE_MAP: GestureDefinition[] = [
  { code: 'L', action: 'back', arrows: '←', label: 'Quay lại trang trước' },
  { code: 'R', action: 'forward', arrows: '→', label: 'Tiến tới trang sau' },
  { code: 'DR', action: 'close-tab', arrows: '↓ →', label: 'Đóng tab hiện tại' },
  { code: 'RU', action: 'new-tab', arrows: '→ ↑', label: 'Mở Tab mới' },
  { code: 'LR', action: 'reload', arrows: '← →', label: 'Tải lại trang (F5)' },
  { code: 'U', action: 'scroll-top', arrows: '↑', label: 'Cuộn lên đầu trang' },
  { code: 'D', action: 'scroll-bottom', arrows: '↓', label: 'Cuộn xuống cuối trang' },
];

const GESTURE_ENABLED_KEY = 'imix_mouse_gestures_enabled_v1';

export function loadMouseGesturesEnabled(): boolean {
  try {
    const raw = localStorage.getItem(GESTURE_ENABLED_KEY);
    if (raw === null) return true;
    return raw === 'true';
  } catch {
    return true;
  }
}

export function saveMouseGesturesEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(GESTURE_ENABLED_KEY, String(enabled));
  } catch {
    // ignore storage errors
  }
}

export function matchGestureCode(code: string): GestureDefinition | null {
  return MOUSE_GESTURE_MAP.find((g) => g.code === code) || null;
}

export function classifySegmentDirection(dx: number, dy: number): 'L' | 'R' | 'U' | 'D' | null {
  const dist = Math.hypot(dx, dy);
  if (dist < 28) return null;
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx < 0 ? 'L' : 'R';
  }
  return dy < 0 ? 'U' : 'D';
}
