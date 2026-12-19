export type SlashCommandId =
  | 'ai'
  | 'vocab'
  | 'offline'
  | 'zapper'
  | 'note'
  | 'listen'
  | 'send'
  | 'pomodoro'
  | 'backup'
  | 'lang'
  | 'split'
  | 'vertical'
  | 'compact'
  | 'focus'
  | 'incognito'
  | 'pdf';

export interface SlashCommandDef {
  id: SlashCommandId;
  command: string;
  aliases: string[];
  label: string;
  labelEn: string;
  description: string;
  descriptionEn: string;
}

export const SLASH_COMMANDS: SlashCommandDef[] = [
  {
    id: 'ai',
    command: '/ai',
    aliases: ['/tomtat', '/digest', '/summary'],
    label: 'Tóm tắt nhanh AI',
    labelEn: 'AI Quick Summary',
    description: 'Tóm tắt ý chính & hành động từ trang đang mở',
    descriptionEn: 'Summarize key points & action items from the current page',
  },
  {
    id: 'vocab',
    command: '/vocab',
    aliases: ['/flashcard', '/fc', '/tuvung'],
    label: 'Tạo Flashcards từ trang',
    labelEn: 'Generate Flashcards',
    description: 'Trích xuất từ vựng & thuật ngữ vào kho Flashcards',
    descriptionEn: 'Extract vocabulary & terms into your Flashcard studio',
  },
  {
    id: 'offline',
    command: '/offline',
    aliases: ['/luu', '/vault'],
    label: 'Kho đọc Offline',
    labelEn: 'Offline Reading Vault',
    description: 'Lưu trang hiện tại đọc không cần mạng hoặc mở kho',
    descriptionEn: 'Save current page for offline reading or open vault',
  },
  {
    id: 'zapper',
    command: '/zapper',
    aliases: ['/xoa', '/zap', '/clean'],
    label: 'Xóa phần tử thừa (Zapper)',
    labelEn: 'Element Zapper',
    description: 'Bật chế độ bấm ẩn banner/popup phiền phức',
    descriptionEn: 'Click to permanently hide annoying banners or popups',
  },
  {
    id: 'note',
    command: '/note',
    aliases: ['/ghichu', '/notes'],
    label: 'Ghi chú nhanh',
    labelEn: 'Quick Notes',
    description: 'Mở bảng Ghi chú bên cạnh trang web',
    descriptionEn: 'Open side Notes panel next to the current webpage',
  },
  {
    id: 'listen',
    command: '/listen',
    aliases: ['/nghe', '/audio', '/podcast'],
    label: 'Thêm vào Hàng chờ nghe',
    labelEn: 'Add to Listen Queue',
    description: 'Nghe đọc bài viết nối tiếp kiểu Podcast',
    descriptionEn: 'Queue article for podcast-style text-to-speech playback',
  },
  {
    id: 'pomodoro',
    command: '/pomodoro',
    aliases: ['/pomo', '/timer', '/taptrung'],
    label: 'Hẹn giờ tập trung Pomodoro',
    labelEn: 'Pomodoro Focus Timer',
    description: 'Bật đồng hồ 25/5 phút & ẩn xao nhãng ở Tab mới',
    descriptionEn: 'Start 25/5 focus timer and hide New Tab distractions',
  },
  {
    id: 'send',
    command: '/send',
    aliases: ['/gui', '/handoff'],
    label: 'Gửi Tab sang thiết bị khác',
    labelEn: 'Send Tab to Device',
    description: 'Đẩy trang đang xem sang điện thoại hoặc máy tính khác',
    descriptionEn: 'Push the active tab to your phone or another computer',
  },
  {
    id: 'backup',
    command: '/backup',
    aliases: ['/saoluu', '/restore', '/export'],
    label: 'Sao lưu & Khôi phục cấu hình',
    labelEn: 'Backup & Restore Profile',
    description: 'Xuất hoặc nhập trọn bộ dữ liệu (.imix-backup.json)',
    descriptionEn: 'Export or import your full browser profile (.imix-backup.json)',
  },
  {
    id: 'lang',
    command: '/lang',
    aliases: ['/vi', '/en', '/ngonngu', '/language'],
    label: 'Đổi ngôn ngữ (VI ↔ EN)',
    labelEn: 'Switch Language (VI ↔ EN)',
    description: 'Chuyển đổi nhanh giao diện Tiếng Việt / English',
    descriptionEn: 'Instantly switch interface between Vietnamese and English',
  },
  {
    id: 'split',
    command: '/split',
    aliases: ['/chiadoi'],
    label: 'Chia đôi màn hình',
    labelEn: 'Split View',
    description: 'Mở 2 trang web song song trong cùng cửa sổ',
    descriptionEn: 'View two websites side by side in the same window',
  },
  {
    id: 'vertical',
    command: '/vertical',
    aliases: ['/tabdoc', '/tabs'],
    label: 'Chuyển Tab dọc / Tab ngang',
    labelEn: 'Toggle Vertical / Horizontal Tabs',
    description: 'Đổi bố cục thanh tab kiểu Arc / Edge',
    descriptionEn: 'Switch between sidebar vertical tabs and classic top tabs',
  },
  {
    id: 'compact',
    command: '/compact',
    aliases: ['/gon', '/mini'],
    label: 'Giao diện siêu gọn',
    labelEn: 'Compact UI Mode',
    description: 'Thu mỏng thanh tab & thanh địa chỉ tối đa diện tích',
    descriptionEn: 'Slim down tab bar & toolbar for maximum screen space',
  },
  {
    id: 'focus',
    command: '/focus',
    aliases: ['/fullscreen', '/toanmanhinh'],
    label: 'Chế độ Tập trung toàn màn hình',
    labelEn: 'Fullscreen Focus Mode',
    description: 'Ẩn toàn bộ thanh công cụ (nhấn Esc để thoát)',
    descriptionEn: 'Hide all browser toolbars (press Esc to exit)',
  },
  {
    id: 'incognito',
    command: '/incognito',
    aliases: ['/andanh', '/private'],
    label: 'Mở tab Ẩn danh mới',
    labelEn: 'New Incognito Tab',
    description: 'Duyệt riêng tư không lưu lịch sử',
    descriptionEn: 'Browse privately without saving history or cache',
  },
  {
    id: 'pdf',
    command: '/pdf',
    aliases: ['/print', '/in'],
    label: 'In hoặc lưu PDF',
    labelEn: 'Print or Save as PDF',
    description: 'Mở hộp thoại in / xuất PDF cho trang hiện tại',
    descriptionEn: 'Open print / export PDF dialog for the current page',
  },
];

export function matchSlashCommands(rawInput: string): SlashCommandDef[] {
  const q = rawInput.trim().toLowerCase();
  if (!q.startsWith('/')) return [];
  if (q === '/') return SLASH_COMMANDS.slice(0, 8);
  const scored = SLASH_COMMANDS.filter((c) => {
    if (c.command.startsWith(q)) return true;
    if (c.aliases.some((a) => a.startsWith(q))) return true;
    const stripped = q.slice(1);
    if (!stripped) return true;
    return (
      c.label.toLowerCase().includes(stripped) ||
      c.labelEn.toLowerCase().includes(stripped) ||
      c.description.toLowerCase().includes(stripped) ||
      c.descriptionEn.toLowerCase().includes(stripped)
    );
  });
  return scored.slice(0, 7);
}
