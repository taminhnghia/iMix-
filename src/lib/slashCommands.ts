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
  description: string;
}

export const SLASH_COMMANDS: SlashCommandDef[] = [
  {
    id: 'ai',
    command: '/ai',
    aliases: ['/tomtat', '/digest', '/summary'],
    label: 'Tóm tắt nhanh AI',
    description: 'Tóm tắt ý chính & hành động từ trang đang mở',
  },
  {
    id: 'vocab',
    command: '/vocab',
    aliases: ['/flashcard', '/fc', '/tuvung'],
    label: 'Tạo Flashcards từ trang',
    description: 'Trích xuất từ vựng & thuật ngữ vào kho Flashcards',
  },
  {
    id: 'offline',
    command: '/offline',
    aliases: ['/luu', '/vault'],
    label: 'Kho đọc Offline',
    description: 'Lưu trang hiện tại đọc không cần mạng hoặc mở kho',
  },
  {
    id: 'zapper',
    command: '/zapper',
    aliases: ['/xoa', '/zap', '/clean'],
    label: 'Xóa phần tử thừa (Zapper)',
    description: 'Bật chế độ bấm ẩn banner/popup phiền phức',
  },
  {
    id: 'note',
    command: '/note',
    aliases: ['/ghichu', '/notes'],
    label: 'Ghi chú nhanh',
    description: 'Mở bảng Ghi chú bên cạnh trang web',
  },
  {
    id: 'listen',
    command: '/listen',
    aliases: ['/nghe', '/audio', '/podcast'],
    label: 'Thêm vào Hàng chờ nghe',
    description: 'Nghe đọc bài viết nối tiếp kiểu Podcast',
  },
  {
    id: 'pomodoro',
    command: '/pomodoro',
    aliases: ['/pomo', '/timer', '/taptrung'],
    label: 'Hẹn giờ tập trung Pomodoro',
    description: 'Bật đồng hồ 25/5 phút & ẩn xao nhãng ở Tab mới',
  },
  {
    id: 'send',
    command: '/send',
    aliases: ['/gui', '/handoff'],
    label: 'Gửi Tab sang thiết bị khác',
    description: 'Đẩy trang đang xem sang điện thoại hoặc máy tính khác',
  },
  {
    id: 'backup',
    command: '/backup',
    aliases: ['/saoluu', '/restore', '/export'],
    label: 'Sao lưu & Khôi phục cấu hình',
    description: 'Xuất hoặc nhập trọn bộ dữ liệu (.imix-backup.json)',
  },
  {
    id: 'split',
    command: '/split',
    aliases: ['/chiadoi'],
    label: 'Chia đôi màn hình',
    description: 'Mở 2 trang web song song trong cùng cửa sổ',
  },
  {
    id: 'vertical',
    command: '/vertical',
    aliases: ['/tabdoc', '/tabs'],
    label: 'Chuyển Tab dọc / Tab ngang',
    description: 'Đổi bố cục thanh tab kiểu Arc / Edge',
  },
  {
    id: 'compact',
    command: '/compact',
    aliases: ['/gon', '/mini'],
    label: 'Giao diện siêu gọn',
    description: 'Thu mỏng thanh tab & thanh địa chỉ tối đa diện tích',
  },
  {
    id: 'focus',
    command: '/focus',
    aliases: ['/fullscreen', '/toanmanhinh'],
    label: 'Chế độ Tập trung toàn màn hình',
    description: 'Ẩn toàn bộ thanh công cụ (nhấn Esc để thoát)',
  },
  {
    id: 'incognito',
    command: '/incognito',
    aliases: ['/andanh', '/private'],
    label: 'Mở tab Ẩn danh mới',
    description: 'Duyệt riêng tư không lưu lịch sử',
  },
  {
    id: 'pdf',
    command: '/pdf',
    aliases: ['/print', '/in'],
    label: 'In hoặc lưu PDF',
    description: 'Mở hộp thoại in / xuất PDF cho trang hiện tại',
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
      c.description.toLowerCase().includes(stripped)
    );
  });
  return scored.slice(0, 7);
}
