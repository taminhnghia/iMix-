export type FlashcardDeck =
  | 'Giao tiếp'
  | 'Công việc'
  | 'Công nghệ'
  | 'Từ web'
  | 'ERP & Kế toán'
  | 'IT & AI'
  | 'IELTS';

export interface FlashcardItem {
  id: string;
  frontEn: string;
  backVi: string;
  phonetic?: string;
  exampleEn?: string;
  deck: FlashcardDeck;
  sourceUrl?: string;
  box: number; // 0 = new, 1..4 = SRS mastery levels
  intervalDays: number;
  nextReviewAtMs: number;
  reviewCount: number;
  createdAtMs: number;
}

export type FlashcardRating = 'again' | 'hard' | 'good' | 'easy';

export interface FlashcardStreak {
  streakDays: number;
  reviewedToday: number;
  dailyGoal: number;
  lastStudyDate: string | null; // YYYY-MM-DD local date
  dailyHistory?: Record<string, number>; // YYYY-MM-DD -> cards reviewed
}

export interface FlashcardDayPoint {
  date: string;
  label: string;
  count: number;
  isToday: boolean;
}

const FLASHCARDS_STORAGE_KEY = 'imix_english_flashcards_v1';
const FLASHCARD_STREAK_KEY = 'imix_english_flashcard_streak_v1';

function getLocalDateStamp(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function pruneDailyHistory(history: Record<string, number> | undefined): Record<string, number> {
  if (!history || typeof history !== 'object') return {};
  const cutoff = getLocalDateStamp(new Date(Date.now() - 14 * 86_400_000));
  const next: Record<string, number> = {};
  for (const [k, v] of Object.entries(history)) {
    if (k >= cutoff && Number.isFinite(Number(v)) && Number(v) >= 0) {
      next[k] = Math.round(Number(v));
    }
  }
  return next;
}

export function getLast7DaysStudyChart(streak?: FlashcardStreak): FlashcardDayPoint[] {
  const dayNames = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const history = streak?.dailyHistory || {};
  const todayStamp = getLocalDateStamp();
  const points: FlashcardDayPoint[] = [];
  for (let i = 6; i >= 0; i -= 1) {
    const dt = new Date(Date.now() - i * 86_400_000);
    const stamp = getLocalDateStamp(dt);
    const isToday = stamp === todayStamp;
    const rawCount =
      typeof history[stamp] === 'number'
        ? history[stamp]
        : isToday
        ? streak?.reviewedToday || 0
        : 0;
    points.push({
      date: stamp,
      label: isToday ? 'Nay' : dayNames[dt.getDay()],
      count: Math.max(0, rawCount),
      isToday,
    });
  }
  return points;
}

export function loadFlashcardStreak(): FlashcardStreak {
  const today = getLocalDateStamp();
  const yesterday = getLocalDateStamp(new Date(Date.now() - 86_400_000));
  try {
    const raw = localStorage.getItem(FLASHCARD_STREAK_KEY);
    if (!raw) {
      return {
        streakDays: 0,
        reviewedToday: 0,
        dailyGoal: 5,
        lastStudyDate: null,
        dailyHistory: {},
      };
    }
    const parsed = JSON.parse(raw) as Partial<FlashcardStreak>;
    const last = typeof parsed.lastStudyDate === 'string' ? parsed.lastStudyDate : null;
    const history = pruneDailyHistory(parsed.dailyHistory);
    if (last === today) {
      const reviewed = Math.max(0, Number(parsed.reviewedToday) || 0);
      if (reviewed > 0 && !history[today]) history[today] = reviewed;
      return {
        streakDays: Math.max(1, Number(parsed.streakDays) || 1),
        reviewedToday: reviewed,
        dailyGoal: Math.max(3, Number(parsed.dailyGoal) || 5),
        lastStudyDate: today,
        dailyHistory: history,
      };
    }
    if (last === yesterday) {
      return {
        streakDays: Math.max(1, Number(parsed.streakDays) || 1),
        reviewedToday: 0,
        dailyGoal: Math.max(3, Number(parsed.dailyGoal) || 5),
        lastStudyDate: yesterday,
        dailyHistory: history,
      };
    }
    return {
      streakDays: 0,
      reviewedToday: 0,
      dailyGoal: Math.max(3, Number(parsed.dailyGoal) || 5),
      lastStudyDate: last,
      dailyHistory: history,
    };
  } catch {
    return { streakDays: 0, reviewedToday: 0, dailyGoal: 5, lastStudyDate: null, dailyHistory: {} };
  }
}

export function recordFlashcardStudy(prev: FlashcardStreak): FlashcardStreak {
  const today = getLocalDateStamp();
  const yesterday = getLocalDateStamp(new Date(Date.now() - 86_400_000));
  let nextStreak = prev.streakDays;
  let nextReviewed = prev.reviewedToday;

  if (prev.lastStudyDate === today) {
    nextReviewed = prev.reviewedToday + 1;
    nextStreak = Math.max(1, prev.streakDays);
  } else if (prev.lastStudyDate === yesterday) {
    nextStreak = prev.streakDays + 1;
    nextReviewed = 1;
  } else {
    nextStreak = 1;
    nextReviewed = 1;
  }

  const nextHistory = pruneDailyHistory({
    ...(prev.dailyHistory || {}),
    [today]: nextReviewed,
  });

  const next: FlashcardStreak = {
    streakDays: nextStreak,
    reviewedToday: nextReviewed,
    dailyGoal: prev.dailyGoal || 5,
    lastStudyDate: today,
    dailyHistory: nextHistory,
  };
  try {
    localStorage.setItem(FLASHCARD_STREAK_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

const VI_DIACRITICS_RE =
  /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;

export function detectIsVietnamese(text: string): boolean {
  return VI_DIACRITICS_RE.test(text);
}

const NOW = Date.now();

export const STARTER_FLASHCARDS: FlashcardItem[] = [
  {
    id: 'fc-starter-1',
    frontEn: 'streamline',
    backVi: 'tinh gọn, tối ưu hóa quy trình',
    phonetic: '/ˈstriːm.laɪn/',
    exampleEn: 'We redesigned the workflow to streamline daily approvals.',
    deck: 'Công việc',
    box: 0,
    intervalDays: 0,
    nextReviewAtMs: NOW,
    reviewCount: 0,
    createdAtMs: NOW - 12000,
  },
  {
    id: 'fc-starter-2',
    frontEn: 'on the same page',
    backVi: 'cùng chung quan điểm, hiểu thống nhất',
    phonetic: '/ɒn ðə seɪm peɪdʒ/',
    exampleEn: 'Let us have a quick call so everyone is on the same page.',
    deck: 'Giao tiếp',
    box: 0,
    intervalDays: 0,
    nextReviewAtMs: NOW,
    reviewCount: 0,
    createdAtMs: NOW - 11000,
  },
  {
    id: 'fc-starter-3',
    frontEn: 'follow up',
    backVi: 'theo dõi tiếp, phản hồi nối tiếp',
    phonetic: '/ˈfɒl.əʊ ʌp/',
    exampleEn: 'I will follow up with the client tomorrow morning.',
    deck: 'Công việc',
    box: 0,
    intervalDays: 0,
    nextReviewAtMs: NOW,
    reviewCount: 0,
    createdAtMs: NOW - 10000,
  },
  {
    id: 'fc-starter-4',
    frontEn: 'scalable',
    backVi: 'có khả năng mở rộng quy mô linh hoạt',
    phonetic: '/ˈskeɪ.lə.bəl/',
    exampleEn: 'Our cloud architecture is fast and scalable.',
    deck: 'Công nghệ',
    box: 0,
    intervalDays: 0,
    nextReviewAtMs: NOW,
    reviewCount: 0,
    createdAtMs: NOW - 9000,
  },
  {
    id: 'fc-starter-5',
    frontEn: 'take into account',
    backVi: 'cân nhắc đến, tính đến yếu tố nào đó',
    phonetic: '/teɪk ˈɪn.tuː əˈkaʊnt/',
    exampleEn: 'Please take the shipping timeline into account.',
    deck: 'Giao tiếp',
    box: 0,
    intervalDays: 0,
    nextReviewAtMs: NOW,
    reviewCount: 0,
    createdAtMs: NOW - 8000,
  },
  {
    id: 'fc-starter-6',
    frontEn: 'bottleneck',
    backVi: 'điểm nghẽn (làm chậm cả hệ thống/quy trình)',
    phonetic: '/ˈbɒt.əl.nek/',
    exampleEn: 'Manual data entry was the biggest bottleneck in our team.',
    deck: 'Công việc',
    box: 0,
    intervalDays: 0,
    nextReviewAtMs: NOW,
    reviewCount: 0,
    createdAtMs: NOW - 7000,
  },
  {
    id: 'fc-starter-7',
    frontEn: 'latency',
    backVi: 'độ trễ (thời gian phản hồi mạng/hệ thống)',
    phonetic: '/ˈleɪ.tən.si/',
    exampleEn: 'Edge caching reduced page latency to under 80 milliseconds.',
    deck: 'Công nghệ',
    box: 0,
    intervalDays: 0,
    nextReviewAtMs: NOW,
    reviewCount: 0,
    createdAtMs: NOW - 6000,
  },
  {
    id: 'fc-starter-8',
    frontEn: 'make sense',
    backVi: 'hợp lý, có lý, dễ hiểu',
    phonetic: '/meɪk sens/',
    exampleEn: 'Your proposal makes a lot of sense for our Q3 budget.',
    deck: 'Giao tiếp',
    box: 0,
    intervalDays: 0,
    nextReviewAtMs: NOW,
    reviewCount: 0,
    createdAtMs: NOW - 5000,
  },
];

export function loadFlashcards(): FlashcardItem[] {
  try {
    const raw = localStorage.getItem(FLASHCARDS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(FLASHCARDS_STORAGE_KEY, JSON.stringify(STARTER_FLASHCARDS));
      return STARTER_FLASHCARDS;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return STARTER_FLASHCARDS;
    return parsed as FlashcardItem[];
  } catch {
    return STARTER_FLASHCARDS;
  }
}

export function saveFlashcards(items: FlashcardItem[]): void {
  try {
    localStorage.setItem(FLASHCARDS_STORAGE_KEY, JSON.stringify(items.slice(0, 500)));
  } catch {
    // ignore storage quota errors
  }
}

export function rateFlashcard(card: FlashcardItem, rating: FlashcardRating): FlashcardItem {
  const now = Date.now();
  const DAY = 86_400_000;
  let nextBox = card.box;
  let nextIntervalDays = card.intervalDays;
  let nextReviewAtMs = now;

  if (rating === 'again') {
    nextBox = 0;
    nextIntervalDays = 0;
    nextReviewAtMs = now + 60_000; // Review again in 1 minute
  } else if (rating === 'hard') {
    nextBox = Math.max(1, card.box);
    nextIntervalDays = Math.max(0.5, card.intervalDays || 0.5);
    nextReviewAtMs = now + Math.round(nextIntervalDays * DAY);
  } else if (rating === 'good') {
    nextBox = Math.min(4, card.box + 1);
    const schedule = [1, 1, 3, 7, 16];
    nextIntervalDays = schedule[nextBox] ?? 16;
    nextReviewAtMs = now + nextIntervalDays * DAY;
  } else {
    nextBox = Math.min(4, card.box + 2);
    const schedule = [2, 4, 8, 15, 30];
    nextIntervalDays = schedule[nextBox] ?? 30;
    nextReviewAtMs = now + nextIntervalDays * DAY;
  }

  return {
    ...card,
    box: nextBox,
    intervalDays: nextIntervalDays,
    nextReviewAtMs,
    reviewCount: card.reviewCount + 1,
  };
}

export async function lookupEnglishDictionary(
  wordOrPhrase: string
): Promise<{ phonetic?: string; exampleEn?: string }> {
  const clean = wordOrPhrase.trim().toLowerCase();
  if (!clean || clean.includes(' ') || !/^[a-z-]{2,28}$/.test(clean)) {
    return {};
  }
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 2200);
    const res = await fetch(
      `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(clean)}`,
      { signal: controller.signal }
    );
    window.clearTimeout(timer);
    if (!res.ok) return {};
    const data = (await res.json()) as Array<{
      phonetic?: string;
      phonetics?: Array<{ text?: string }>;
      meanings?: Array<{ definitions?: Array<{ example?: string }> }>;
    }>;
    const entry = data?.[0];
    if (!entry) return {};
    const phonetic =
      entry.phonetic || entry.phonetics?.find((p) => Boolean(p.text))?.text || undefined;
    let exampleEn: string | undefined;
    for (const m of entry.meanings || []) {
      const found = m.definitions?.find((d) => Boolean(d.example))?.example;
      if (found) {
        exampleEn = found;
        break;
      }
    }
    return { phonetic, exampleEn };
  } catch {
    return {};
  }
}

export function exportFlashcardsCsv(cards: FlashcardItem[]): string {
  const escape = (val?: string) => `"${(val || '').replace(/"/g, '""')}"`;
  const header = 'English,Vietnamese,Phonetic,Example,Deck';
  const rows = cards.map((c) =>
    [escape(c.frontEn), escape(c.backVi), escape(c.phonetic), escape(c.exampleEn), escape(c.deck)].join(',')
  );
  return `\uFEFF${header}\n${rows.join('\n')}`;
}

export interface SpecializedVocabPack {
  id: string;
  title: string;
  subtitle: string;
  deck: FlashcardDeck;
  cards: Array<{
    frontEn: string;
    backVi: string;
    phonetic: string;
    exampleEn: string;
  }>;
}

export const SPECIALIZED_VOCAB_PACKS: SpecializedVocabPack[] = [
  {
    id: 'pack-erp',
    title: 'ERP & Kế toán',
    subtitle: 'Hóa đơn, công nợ, tồn kho, doanh thu',
    deck: 'ERP & Kế toán',
    cards: [
      { frontEn: 'accounts receivable', backVi: 'khoản phải thu (công nợ khách hàng)', phonetic: '/əˌkaʊnts rɪˈsiː.və.bəl/', exampleEn: 'Please reconcile accounts receivable before month-end closing.' },
      { frontEn: 'accounts payable', backVi: 'khoản phải trả (công nợ nhà cung cấp)', phonetic: '/əˌkaʊnts ˈpeɪ.ə.bəl/', exampleEn: 'The ERP system tracks all accounts payable automatically.' },
      { frontEn: 'purchase order', backVi: 'đơn đặt hàng mua (PO)', phonetic: '/ˈpɜː.tʃəs ˈɔː.dər/', exampleEn: 'Send the signed purchase order to the supplier today.' },
      { frontEn: 'reconciliation', backVi: 'đối soát sổ sách / ngân hàng', phonetic: '/ˌrek.ənˌsɪl.iˈeɪ.ʃən/', exampleEn: 'Bank reconciliation takes only five minutes in NexoERP.' },
      { frontEn: 'inventory turnover', backVi: 'vòng quay hàng tồn kho', phonetic: '/ˈɪn.vən.tər.i ˈtɜːnˌəʊ.vər/', exampleEn: 'Higher inventory turnover improves cash flow.' },
      { frontEn: 'profit margin', backVi: 'biên lợi nhuận', phonetic: '/ˈprɒf.ɪt ˈmɑː.dʒɪn/', exampleEn: 'Lowering logistics cost increased our profit margin by 4%.' },
      { frontEn: 'cash flow', backVi: 'dòng tiền', phonetic: '/ˈkæʃ fləʊ/', exampleEn: 'Positive cash flow keeps operations stable during peak season.' },
      { frontEn: 'depreciation', backVi: 'khấu hao tài sản', phonetic: '/dɪˌpriː.ʃiˈeɪ.ʃən/', exampleEn: 'Monthly depreciation is posted to the general ledger.' },
    ],
  },
  {
    id: 'pack-it-ai',
    title: 'IT & AI',
    subtitle: 'Triển khai, API, dữ liệu, mô hình AI',
    deck: 'IT & AI',
    cards: [
      { frontEn: 'deployment', backVi: 'triển khai phần mềm lên môi trường chạy thật', phonetic: '/dɪˈplɔɪ.mənt/', exampleEn: 'Zero-downtime deployment keeps users online during upgrades.' },
      { frontEn: 'throughput', backVi: 'thông lượng xử lý (số tác vụ/giây)', phonetic: '/ˈθruː.pʊt/', exampleEn: 'Optimizing database indexes doubled our API throughput.' },
      { frontEn: 'inference', backVi: 'suy luận của mô hình AI', phonetic: '/ˈɪn.fər.əns/', exampleEn: 'On-device inference protects user privacy and reduces latency.' },
      { frontEn: 'fine-tuning', backVi: 'tinh chỉnh mô hình AI theo dữ liệu riêng', phonetic: '/ˌfaɪnˈtjuː.nɪŋ/', exampleEn: 'Fine-tuning improved domain accuracy for legal documents.' },
      { frontEn: 'endpoint', backVi: 'điểm cuối API (đường dẫn dịch vụ)', phonetic: '/ˈend.pɔɪnt/', exampleEn: 'All private endpoints require bearer token authentication.' },
      { frontEn: 'redundancy', backVi: 'dự phòng hệ thống (chống gián đoạn)', phonetic: '/rɪˈdʌn.dən.si/', exampleEn: 'Multi-region redundancy guarantees 99.95% uptime.' },
      { frontEn: 'webhook', backVi: 'cơ chế tự gửi thông báo sự kiện giữa các hệ thống', phonetic: '/ˈweb.hʊk/', exampleEn: 'The payment gateway triggers a webhook once an order is paid.' },
      { frontEn: 'benchmark', backVi: 'chuẩn đo hiệu năng / so chuẩn', phonetic: '/ˈbentʃ.mɑːk/', exampleEn: 'We ran a speed benchmark across five browsers.' },
    ],
  },
  {
    id: 'pack-office',
    title: 'Giao tiếp Công sở',
    subtitle: 'Họp hành, đàm phán, email chuyên nghiệp',
    deck: 'Công việc',
    cards: [
      { frontEn: 'touch base', backVi: 'liên hệ nhanh để cập nhật tình hình', phonetic: '/tʌtʃ beɪs/', exampleEn: 'Let us touch base on Friday afternoon to review milestones.' },
      { frontEn: 'deliverable', backVi: 'sản phẩm / hạng mục bàn giao', phonetic: '/dɪˈlɪv.ər.ə.bəl/', exampleEn: 'Every project deliverable is listed in the signed contract.' },
      { frontEn: 'stakeholder', backVi: 'bên liên quan (khách hàng, lãnh đạo, đối tác)', phonetic: '/ˈsteɪkˌhəʊl.dər/', exampleEn: 'We aligned all key stakeholders before launching the new feature.' },
      { frontEn: 'circle back', backVi: 'quay lại trao đổi sau về vấn đề đó', phonetic: '/ˈsɜː.kəl bæk/', exampleEn: 'Let me check the numbers and circle back to you tomorrow.' },
      { frontEn: 'feasible', backVi: 'khả thi, thực hiện được', phonetic: '/ˈfiː.zə.bəl/', exampleEn: 'Is it feasible to deliver the beta version by next Monday?' },
      { frontEn: 'prioritize', backVi: 'ưu tiên thứ tự quan trọng', phonetic: '/praɪˈɒr.ə.taɪz/', exampleEn: 'We should prioritize high-impact tasks first.' },
      { frontEn: 'action item', backVi: 'đầu việc cụ thể cần thực hiện sau cuộc họp', phonetic: '/ˈæk.ʃən ˈaɪ.təm/', exampleEn: 'I will summarize all action items in a follow-up email.' },
      { frontEn: 'consensus', backVi: 'sự đồng thuận chung', phonetic: '/kənˈsen.səs/', exampleEn: 'The team reached a clear consensus on the Q4 roadmap.' },
    ],
  },
  {
    id: 'pack-ielts',
    title: 'IELTS Core 7.0+',
    subtitle: 'Từ vựng học thuật viết & nói điểm cao',
    deck: 'IELTS',
    cards: [
      { frontEn: 'mitigate', backVi: 'giảm thiểu (rủi ro, tác động tiêu cực)', phonetic: '/ˈmɪt.ɪ.ɡeɪt/', exampleEn: 'Remote work can help mitigate urban traffic congestion.' },
      { frontEn: 'ubiquitous', backVi: 'phổ biến khắp nơi, có mặt ở mọi nơi', phonetic: '/juːˈbɪk.wɪ.təs/', exampleEn: 'Smartphones have become ubiquitous in modern classrooms.' },
      { frontEn: 'sustainable', backVi: 'bền vững, thân thiện lâu dài', phonetic: '/səˈsteɪ.nə.bəl/', exampleEn: 'Cities must invest in sustainable public transportation.' },
      { frontEn: 'catalyst', backVi: 'chất xúc tác, động lực thúc đẩy thay đổi', phonetic: '/ˈkæt.əl.ɪst/', exampleEn: 'High-speed internet acted as a catalyst for digital commerce.' },
      { frontEn: 'disparity', backVi: 'sự chênh lệch, khoảng cách bất bình đẳng', phonetic: '/dɪˈspær.ə.ti/', exampleEn: 'Education policies aim to narrow the income disparity.' },
      { frontEn: 'pragmatic', backVi: 'thực tế, thiết thực', phonetic: '/præɡˈmæt.ɪk/', exampleEn: 'Governments need a pragmatic approach to energy transition.' },
      { frontEn: 'resilient', backVi: 'kiên cường, phục hồi nhanh sau khó khăn', phonetic: '/rɪˈzɪl.jənt/', exampleEn: 'Small businesses proved remarkably resilient after the downturn.' },
      { frontEn: 'unprecedented', backVi: 'chưa từng có tiền lệ', phonetic: '/ʌnˈpres.ɪ.den.tɪd/', exampleEn: 'Generative AI is advancing at an unprecedented pace.' },
    ],
  },
];

