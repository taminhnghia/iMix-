export type EmailTone = 'formal' | 'friendly' | 'concise';

export interface BilingualEmailTemplate {
  id: string;
  category: string;
  title: string;
  subjectVi: string;
  bodyVi: string;
  subjectEn: string;
  bodyEn: string;
}

export const BILINGUAL_EMAIL_TEMPLATES: BilingualEmailTemplate[] = [
  {
    id: 'tpl-quote',
    category: 'Báo giá',
    title: 'Gửi báo giá & đề xuất hợp tác',
    subjectVi: 'Báo giá dịch vụ & Đề xuất triển khai – [Tên Công ty]',
    bodyVi:
      'Kính gửi Anh/Chị [Tên Khách hàng],\n\nCảm ơn Anh/Chị đã quan tâm đến giải pháp của chúng tôi. Tôi xin gửi kèm bảng báo giá chi tiết và lộ trình triển khai dự kiến theo nhu cầu trao đổi.\n\nNếu Anh/Chị cần điều chỉnh hạng mục hoặc sắp xếp buổi trao đổi ngắn 15 phút để làm rõ thêm, xin vui lòng phản hồi email này.\n\nTrân trọng,\n[Tên của bạn]',
    subjectEn: 'Quotation & Implementation Proposal – [Company Name]',
    bodyEn:
      'Dear [Client Name],\n\nThank you for your interest in our solution. Please find attached our detailed quotation and proposed rollout timeline tailored to your requirements.\n\nShould you wish to adjust any scope items or schedule a brief 15-minute call to walk through the details, please feel free to reply to this email.\n\nBest regards,\n[Your Name]',
  },
  {
    id: 'tpl-followup',
    category: 'Chăm sóc KH',
    title: 'Theo dõi sau cuộc họp / báo giá',
    subjectVi: 'Trao đổi tiếp theo về [Tên Dự án / Báo giá]',
    bodyVi:
      'Chào Anh/Chị [Tên Khách hàng],\n\nTôi xin phép gửi email hỏi thăm tiến độ xem xét đề xuất chúng tôi đã gửi vào ngày [Ngày].\n\nHiện đội ngũ đã sẵn sàng hỗ trợ dùng thử hoặc giải đáp thêm các thắc mắc kỹ thuật bất cứ lúc nào thuận tiện cho Anh/Chị.\n\nRất mong nhận được phản hồi từ Anh/Chị.\n\nTrân trọng,\n[Tên của bạn]',
    subjectEn: 'Following up on [Project / Proposal Name]',
    bodyEn:
      'Hi [Client Name],\n\nI hope your week is going well. I wanted to follow up on the proposal we sent over on [Date] and see if you have any questions.\n\nOur team is ready to arrange a quick walkthrough or assist with any technical details whenever it is convenient for you.\n\nLooking forward to your thoughts.\n\nWarm regards,\n[Your Name]',
  },
  {
    id: 'tpl-payment',
    category: 'Công nợ',
    title: 'Nhắc thanh toán & xác nhận hóa đơn',
    subjectVi: 'Nhắc thanh toán hóa đơn số [Số HĐ] – Hạn ngày [Ngày]',
    bodyVi:
      'Kính gửi Bộ phận Kế toán / Anh/Chị [Tên],\n\nChúng tôi xin gửi lời nhắc nhẹ về hóa đơn số [Số HĐ] với tổng giá trị [Số tiền], đến hạn thanh toán vào ngày [Ngày].\n\nNếu Quý công ty đã hoàn tất chuyển khoản, xin vui lòng bỏ qua thông báo này hoặc gửi giúp ủy nhiệm chi để chúng tôi đối soát nhanh.\n\nXin chân thành cảm ơn sự hợp tác của Quý công ty.\n\nTrân trọng,\n[Tên của bạn]',
    subjectEn: 'Friendly Payment Reminder: Invoice #[Invoice No.] – Due [Date]',
    bodyEn:
      'Dear Accounts Team / [Name],\n\nThis is a friendly reminder regarding Invoice #[Invoice No.] for [Amount], which is scheduled for payment on [Date].\n\nIf the payment has already been processed, please disregard this message or share the transfer slip so we can reconcile it promptly.\n\nThank you for your continued partnership.\n\nBest regards,\n[Your Name]',
  },
  {
    id: 'tpl-meeting',
    category: 'Lịch họp',
    title: 'Đặt lịch họp nhanh 30 phút',
    subjectVi: 'Mời họp trao đổi về [Chủ đề] – [Ngày/Giờ]',
    bodyVi:
      'Chào Anh/Chị [Tên],\n\nTôi muốn mời Anh/Chị tham gia buổi họp trực tuyến khoảng 30 phút để thống nhất phương án cho [Chủ đề].\n\nKhung giờ đề xuất:\n- Lựa chọn 1: [Thứ/Ngày], lúc [Giờ]\n- Lựa chọn 2: [Thứ/Ngày], lúc [Giờ]\n\nAnh/Chị vui lòng chọn khung giờ phù hợp để tôi gửi link họp nhé.\n\nCảm ơn Anh/Chị,\n[Tên của bạn]',
    subjectEn: 'Meeting Request: [Topic] – [Date/Time]',
    bodyEn:
      'Hi [Name],\n\nI would like to invite you to a quick 30-minute call to align on [Topic].\n\nProposed time slots:\n- Option 1: [Day/Date] at [Time]\n- Option 2: [Day/Date] at [Time]\n\nPlease let me know which slot works best for you, and I will send over the calendar invite.\n\nBest,\n[Your Name]',
  },
  {
    id: 'tpl-job',
    category: 'Ứng tuyển',
    title: 'Ứng tuyển vị trí / Phỏng vấn (ViecAI)',
    subjectVi: 'Ứng tuyển vị trí [Tên Vị trí] – [Họ và tên]',
    bodyVi:
      'Kính gửi Bộ phận Tuyển dụng [Tên Công ty],\n\nTôi viết email này để ứng tuyển vào vị trí [Tên Vị trí]. Với kinh nghiệm thực tế về [Kỹ năng chính], tôi tin mình có thể đóng góp hiệu quả ngay cho đội ngũ.\n\nTôi xin đính kèm CV chi tiết bên dưới và rất mong có cơ hội trao đổi thêm trong buổi phỏng vấn.\n\nTrân trọng,\n[Họ và tên] · [Số điện thoại]',
    subjectEn: 'Application for [Role Title] – [Full Name]',
    bodyEn:
      'Dear [Company Name] Hiring Team,\n\nI am writing to express my strong interest in the [Role Title] position. With hands-on experience in [Key Skills], I am confident in my ability to deliver immediate value to your team.\n\nPlease find my resume attached for your review. I would welcome the opportunity to discuss how my background aligns with your goals.\n\nSincerely,\n[Full Name] · [Phone Number]',
  },
  {
    id: 'tpl-internal',
    category: 'Nội bộ',
    title: 'Báo cáo tiến độ & xin phê duyệt (ERP/Office)',
    subjectVi: 'Cập nhật tiến độ [Tên Công việc] & Đề xuất phê duyệt',
    bodyVi:
      'Chào Anh/Chị [Tên Quản lý],\n\nEm xin cập nhật nhanh tiến độ hạng mục [Tên Công việc]:\n1. Đã hoàn thành: [Nội dung]\n2. Đang triển khai: [Nội dung]\n3. Cần hỗ trợ / phê duyệt: [Nội dung]\n\nNhờ Anh/Chị xem qua và phản hồi để nhóm triển khai bước tiếp theo đúng hạn ạ.\n\nEm cảm ơn Anh/Chị,\n[Tên của bạn]',
    subjectEn: 'Status Update: [Task Name] & Approval Request',
    bodyEn:
      'Hi [Manager Name],\n\nHere is a quick status update on [Task Name]:\n1. Completed: [Details]\n2. In progress: [Details]\n3. Pending approval / support: [Details]\n\nCould you please review and confirm so the team can proceed on schedule?\n\nThank you,\n[Your Name]',
  },
];

export function polishTextWithTone(rawText: string, lang: 'vi' | 'en', tone: EmailTone): string {
  const clean = rawText
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  if (!clean) return '';

  const hasGreeting =
    lang === 'vi'
      ? /^(kính gửi|chào|thân gửi|dear|hi)/i.test(clean)
      : /^(dear|hi|hello|good morning|good afternoon)/i.test(clean);
  const hasSignoff =
    lang === 'vi'
      ? /(trân trọng|cảm ơn|thân ái|regards|thanks)/i.test(clean.slice(-80))
      : /(regards|sincerely|best|thank you|thanks)/i.test(clean.slice(-80));

  const prefix = hasGreeting
    ? ''
    : lang === 'vi'
    ? tone === 'formal'
      ? 'Kính gửi Anh/Chị,\n\n'
      : tone === 'friendly'
      ? 'Chào Anh/Chị,\n\n'
      : 'Chào Anh/Chị,\n'
    : tone === 'formal'
    ? 'Dear Sir/Madam,\n\n'
    : tone === 'friendly'
    ? 'Hi there,\n\n'
    : 'Hi,\n';

  const suffix = hasSignoff
    ? ''
    : lang === 'vi'
    ? tone === 'formal'
      ? '\n\nRất mong nhận được phản hồi từ Anh/Chị.\nTrân trọng,'
      : tone === 'friendly'
      ? '\n\nCảm ơn Anh/Chị nhiều, chúc Anh/Chị một ngày tốt lành!'
      : '\n\nCảm ơn Anh/Chị!'
    : tone === 'formal'
    ? '\n\nThank you for your time and consideration.\nBest regards,'
    : tone === 'friendly'
    ? '\n\nThanks so much, and have a great day ahead!\nWarm regards,'
    : '\n\nThanks,\nBest,';

  return `${prefix}${clean}${suffix}`;
}
