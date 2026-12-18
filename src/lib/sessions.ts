import type { WorkspaceId } from '../types/browser';

export type SessionContainerId = 'default' | 'work' | 'personal2' | 'client' | 'sandbox';

export interface SessionContainerMeta {
  id: SessionContainerId;
  label: string;
  shortLabel: string;
  description: string;
  dotClass: string;
  badgeClass: string;
  ringClass: string;
  partition: string | null; // null = inherit active profile partition
  ephemeral?: boolean;
}

export const SESSION_CONTAINERS: SessionContainerMeta[] = [
  {
    id: 'default',
    label: 'Phiên chính',
    shortLabel: 'Chính',
    description: 'Dùng chung phiên đăng nhập hồ sơ hiện tại',
    dotClass: 'bg-sky-500',
    badgeClass: 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/25',
    ringClass: 'ring-sky-500/40',
    partition: null,
  },
  {
    id: 'work',
    label: 'Công ty / ERP',
    shortLabel: 'Công ty',
    description: 'Tách riêng Zalo/Gmail/NexoERP công ty',
    dotClass: 'bg-emerald-500',
    badgeClass: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
    ringClass: 'ring-emerald-500/40',
    partition: 'persist:imix-session-work',
  },
  {
    id: 'personal2',
    label: 'Tài khoản phụ 2',
    shortLabel: 'Phụ 2',
    description: 'Đăng nhập song song Zalo/Facebook/Gmail thứ 2',
    dotClass: 'bg-amber-500',
    badgeClass: 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25',
    ringClass: 'ring-amber-500/40',
    partition: 'persist:imix-session-personal2',
  },
  {
    id: 'client',
    label: 'Khách hàng',
    shortLabel: 'Khách',
    description: 'Tách biệt cookie dự án & tài khoản khách hàng',
    dotClass: 'bg-violet-500',
    badgeClass: 'bg-violet-500/12 text-violet-700 dark:text-violet-300 border-violet-500/25',
    ringClass: 'ring-violet-500/40',
    partition: 'persist:imix-session-client',
  },
  {
    id: 'sandbox',
    label: 'Phiên tạm (RAM)',
    shortLabel: 'Tạm',
    description: 'Tự xóa cookie khi đóng ứng dụng',
    dotClass: 'bg-rose-500',
    badgeClass: 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/25',
    ringClass: 'ring-rose-500/40',
    partition: 'imix-session-sandbox',
    ephemeral: true,
  },
];

export function getSessionContainer(id?: SessionContainerId | null): SessionContainerMeta {
  return SESSION_CONTAINERS.find((c) => c.id === id) || SESSION_CONTAINERS[0];
}

export function resolveTabPartition(
  sessionContainerId: SessionContainerId | undefined,
  activeProfilePartition: string,
  workspaceId: WorkspaceId,
  isIncognito: boolean
): string {
  if (isIncognito) return 'kairo-incognito';
  const meta = getSessionContainer(sessionContainerId);
  if (meta.partition) return meta.partition;
  return activeProfilePartition || `persist:kairo-${workspaceId || 'personal'}`;
}
