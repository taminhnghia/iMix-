import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  BookOpen,
  Check,
  CheckCircle2,
  Download,
  Flame,
  GraduationCap,
  HelpCircle,
  Keyboard,
  Languages,
  ListPlus,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import {
  detectIsVietnamese,
  exportFlashcardsCsv,
  getLast7DaysStudyChart,
  lookupEnglishDictionary,
  SPECIALIZED_VOCAB_PACKS,
  type FlashcardDeck,
  type FlashcardItem,
  type FlashcardRating,
  type FlashcardStreak,
  type SpecializedVocabPack,
} from '../lib/flashcards';

interface FlashcardsModalProps {
  open: boolean;
  cards: FlashcardItem[];
  streak?: FlashcardStreak;
  onClose: () => void;
  onRateCard: (id: string, rating: FlashcardRating) => void;
  onAddCard: (input: {
    frontEn: string;
    backVi: string;
    phonetic?: string;
    exampleEn?: string;
    deck: FlashcardDeck;
    sourceUrl?: string;
  }) => void;
  onUpdateCard?: (
    id: string,
    patch: Partial<Pick<FlashcardItem, 'frontEn' | 'backVi' | 'phonetic' | 'exampleEn' | 'deck'>>
  ) => void;
  onDeleteCard: (id: string) => void;
}

const DECKS: FlashcardDeck[] = [
  'Giao tiếp',
  'Công việc',
  'Công nghệ',
  'ERP & Kế toán',
  'IT & AI',
  'IELTS',
  'Từ web',
];

export const FlashcardsModal: React.FC<FlashcardsModalProps> = ({
  open,
  cards,
  streak,
  onClose,
  onRateCard,
  onAddCard,
  onUpdateCard,
  onDeleteCard,
}) => {
  const [tab, setTab] = useState<'study' | 'dictation' | 'quiz' | 'manage'>('study');
  const [selectedDeck, setSelectedDeck] = useState<'all' | FlashcardDeck>('all');
  const [direction, setDirection] = useState<'en-vi' | 'vi-en'>('en-vi');
  const [flipped, setFlipped] = useState(false);
  const [cardCursor, setCardCursor] = useState(0);
  const [sessionDone, setSessionDone] = useState(0);

  // Dictation (Nghe & Chép chính tả) state
  const [dictIndex, setDictIndex] = useState(0);
  const [dictInput, setDictInput] = useState('');
  const [dictChecked, setDictChecked] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [dictHintChars, setDictHintChars] = useState(0);
  const [dictShowMeaning, setDictShowMeaning] = useState(true);
  const [dictStreak, setDictStreak] = useState(0);
  const [importedPackNotice, setImportedPackNotice] = useState<string | null>(null);

  // Quiz state
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizAnswerId, setQuizAnswerId] = useState<string | null>(null);
  const [quizStreak, setQuizStreak] = useState(0);
  const [quizCorrectTotal, setQuizCorrectTotal] = useState(0);

  // Manage & Create Card state
  const [searchQuery, setSearchQuery] = useState('');
  const [inputText, setInputText] = useState('');
  const [translatedOutput, setTranslatedOutput] = useState('');
  const [phoneticInput, setPhoneticInput] = useState('');
  const [exampleInput, setExampleInput] = useState('');
  const [newCardDeck, setNewCardDeck] = useState<FlashcardDeck>('Từ web');
  const [translating, setTranslating] = useState(false);
  const [inputIsVi, setInputIsVi] = useState(true);

  // Bulk import state
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [bulkRunning, setBulkRunning] = useState(false);
  const [bulkNotice, setBulkNotice] = useState<string | null>(null);

  // Inline Edit Card state
  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [editFrontEn, setEditFrontEn] = useState('');
  const [editBackVi, setEditBackVi] = useState('');
  const [editPhonetic, setEditPhonetic] = useState('');
  const [editExample, setEditExample] = useState('');
  const [editDeck, setEditDeck] = useState<FlashcardDeck>('Từ web');

  const startEditingCard = (card: FlashcardItem, jumpToManage = false) => {
    setEditingCardId(card.id);
    setEditFrontEn(card.frontEn);
    setEditBackVi(card.backVi);
    setEditPhonetic(card.phonetic || '');
    setEditExample(card.exampleEn || '');
    setEditDeck(card.deck);
    if (jumpToManage) {
      setTab('manage');
    }
  };

  const handleSaveCardEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCardId || !onUpdateCard) return;
    const en = editFrontEn.trim();
    const vi = editBackVi.trim();
    if (!en || !vi) return;
    onUpdateCard(editingCardId, {
      frontEn: en,
      backVi: vi,
      phonetic: editPhonetic.trim() || undefined,
      exampleEn: editExample.trim() || undefined,
      deck: editDeck,
    });
    setEditingCardId(null);
  };

  const filteredCards = useMemo(() => {
    if (selectedDeck === 'all') return cards;
    return cards.filter((c) => c.deck === selectedDeck);
  }, [cards, selectedDeck]);

  const studyQueue = useMemo(() => {
    const now = Date.now();
    const due = filteredCards.filter((c) => c.nextReviewAtMs <= now);
    return due.length > 0 ? due : filteredCards;
  }, [filteredCards]);

  const dueCount = useMemo(() => {
    const now = Date.now();
    return cards.filter((c) => c.nextReviewAtMs <= now).length;
  }, [cards]);

  const masteredCount = useMemo(() => cards.filter((c) => c.box >= 3).length, [cards]);

  const currentCard = studyQueue[cardCursor % Math.max(1, studyQueue.length)] || null;
  const dictCard = filteredCards[dictIndex % Math.max(1, filteredCards.length)] || null;

  const quizCard = filteredCards[quizIndex % Math.max(1, filteredCards.length)] || null;
  const quizOptions = useMemo(() => {
    if (!quizCard) return [];
    const pool = cards.filter((c) => c.id !== quizCard.id);
    const shuffled = [...pool].sort((a, b) => {
      const ha = (a.id.charCodeAt(a.id.length - 1) + quizIndex * 7) % 19;
      const hb = (b.id.charCodeAt(b.id.length - 1) + quizIndex * 7) % 19;
      return ha - hb;
    });
    const opts = [quizCard, ...shuffled.slice(0, 3)];
    return opts.sort((a, b) => a.frontEn.localeCompare(b.frontEn));
  }, [quizCard, cards, quizIndex]);

  useEffect(() => {
    if (!open) return;
    setFlipped(false);
  }, [open, cardCursor, selectedDeck, direction]);

  // Keyboard shortcuts while studying cards (Space = Flip, 1/2/3/4 = Rate)
  useEffect(() => {
    if (!open || tab !== 'study' || !currentCard) return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA')) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((v) => !v);
      } else if (flipped && ['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault();
        const map: Record<string, FlashcardRating> = {
          '1': 'again',
          '2': 'hard',
          '3': 'good',
          '4': 'easy',
        };
        onRateCard(currentCard.id, map[e.key]);
        setSessionDone((n) => n + 1);
        setFlipped(false);
        setCardCursor((i) => i + 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, tab, currentCard, flipped, onRateCard]);

  if (!open) return null;

  const speakText = (text: string, lang: 'en' | 'vi', rate = 0.95) => {
    if (!text || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === 'en' ? 'en-US' : 'vi-VN';
    u.rate = rate;
    window.speechSynthesis.speak(u);
  };

  const handleAutoTranslateNewCard = async () => {
    const clean = inputText.trim();
    if (!clean || translating) return;
    setTranslating(true);
    const isVi = detectIsVietnamese(clean);
    setInputIsVi(isVi);
    const toLang = isVi ? 'en' : 'vi';
    try {
      const res = await fetch(`/api/translate?text=${encodeURIComponent(clean)}&to=${toLang}`);
      if (res.ok) {
        const data = (await res.json()) as { translated?: string };
        const result = (data.translated || '').trim();
        setTranslatedOutput(result);
        const enTerm = isVi ? result : clean;
        const dict = await lookupEnglishDictionary(enTerm);
        if (dict.phonetic) setPhoneticInput(dict.phonetic);
        if (dict.exampleEn) setExampleInput(dict.exampleEn);
      }
    } finally {
      setTranslating(false);
    }
  };

  const handleCreateCard = (e: React.FormEvent) => {
    e.preventDefault();
    const first = inputText.trim();
    const second = translatedOutput.trim();
    if (!first || !second) return;
    const isVi = inputIsVi;
    onAddCard({
      frontEn: isVi ? second : first,
      backVi: isVi ? first : second,
      phonetic: phoneticInput.trim() || undefined,
      exampleEn: exampleInput.trim() || undefined,
      deck: newCardDeck,
    });
    setInputText('');
    setTranslatedOutput('');
    setPhoneticInput('');
    setExampleInput('');
  };

  const handleExportCsv = () => {
    const csv = exportFlashcardsCsv(cards);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `imix-english-flashcards-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleBulkImport = async () => {
    if (bulkRunning) return;
    const rawLines = bulkText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 40);
    if (rawLines.length === 0) return;

    setBulkRunning(true);
    setBulkNotice(null);
    let added = 0;

    try {
      // Process in small parallel batches of 4 for fast throughput without rate-limiting
      for (let i = 0; i < rawLines.length; i += 4) {
        const batch = rawLines.slice(i, i + 4);
        const results = await Promise.all(
          batch.map(async (line) => {
            const sepMatch = line.match(/^(.+?)\s*(?:\||—|–|\t|\s-\s|:\s)\s*(.+)$/);
            if (sepMatch) {
              const left = sepMatch[1].trim();
              const right = sepMatch[2].trim();
              if (!left || !right) return null;
              const leftIsVi = detectIsVietnamese(left) && !detectIsVietnamese(right);
              return {
                frontEn: leftIsVi ? right : left,
                backVi: leftIsVi ? left : right,
              };
            }
            const isVi = detectIsVietnamese(line);
            const toLang = isVi ? 'en' : 'vi';
            try {
              const res = await fetch(`/api/translate?text=${encodeURIComponent(line)}&to=${toLang}`);
              if (!res.ok) return null;
              const data = (await res.json()) as { translated?: string };
              const translated = (data.translated || '').trim();
              if (!translated) return null;
              return {
                frontEn: isVi ? translated : line,
                backVi: isVi ? line : translated,
              };
            } catch {
              return null;
            }
          })
        );

        for (const item of results) {
          if (!item) continue;
          const dup = cards.some(
            (c) => c.frontEn.toLowerCase() === item.frontEn.toLowerCase()
          );
          if (dup) continue;
          onAddCard({
            frontEn: item.frontEn,
            backVi: item.backVi,
            deck: newCardDeck,
          });
          added += 1;
        }
      }

      if (added > 0) {
        setBulkText('');
        setBulkNotice(`Đã dịch & nhập ${added} thẻ mới vào bộ "${newCardDeck}".`);
      } else {
        setBulkNotice('Không có thẻ mới nào được thêm (có thể các từ đã tồn tại).');
      }
      window.setTimeout(() => setBulkNotice(null), 3500);
    } finally {
      setBulkRunning(false);
    }
  };

  const chartPoints = getLast7DaysStudyChart(streak);
  const chartMax = Math.max(streak?.dailyGoal || 5, ...chartPoints.map((p) => p.count), 1);
  const weekTotal = chartPoints.reduce((acc, p) => acc + p.count, 0);

  const manageFiltered = cards.filter((c) => {
    if (selectedDeck !== 'all' && c.deck !== selectedDeck) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      c.frontEn.toLowerCase().includes(q) ||
      c.backVi.toLowerCase().includes(q) ||
      (c.exampleEn || '').toLowerCase().includes(q)
    );
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden text-slate-900 dark:text-slate-100"
      >
        {/* Top Bar */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0">
              <GraduationCap className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2 className="font-display text-sm font-semibold">Học Tiếng Anh Flashcards</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {cards.length} thẻ · {dueCount} cần ôn · {masteredCount} đã thuộc
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-0.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
              {(
                [
                  { id: 'study', label: 'Ôn tập' },
                  { id: 'dictation', label: 'Nghe & Gõ' },
                  { id: 'quiz', label: 'Trắc nghiệm' },
                  { id: 'manage', label: 'Kho từ & Gói' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                    tab === item.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Deck Filter & Direction Controls */}
        <div className="px-5 py-2.5 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-950/40 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 overflow-x-auto">
            {(['all', ...DECKS] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => {
                  setSelectedDeck(d);
                  setCardCursor(0);
                  setQuizIndex(0);
                  setQuizAnswerId(null);
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                  selectedDeck === d
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                }`}
              >
                {d === 'all' ? 'Tất cả' : d}
              </button>
            ))}
          </div>

          {tab !== 'manage' && tab !== 'dictation' && (
            <button
              type="button"
              onClick={() => setDirection((dir) => (dir === 'en-vi' ? 'vi-en' : 'en-vi'))}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <ArrowLeftRight className="w-3.5 h-3.5 text-sky-500" />
              {direction === 'en-vi' ? 'Anh → Việt' : 'Việt → Anh'}
            </button>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {/* TAB 1: SPACED REPETITION FLIP STUDY */}
          {tab === 'study' && (
            <div className="max-w-xl mx-auto space-y-5">
              {!currentCard ? (
                <div className="text-center py-12 space-y-3">
                  <BookOpen className="w-8 h-8 mx-auto text-slate-400" />
                  <p className="text-sm text-slate-500">Chưa có thẻ nào trong bộ này.</p>
                  <button
                    type="button"
                    onClick={() => setTab('manage')}
                    className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-medium"
                  >
                    Tạo thẻ mới ngay
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <span>
                      Bộ: {currentCard.deck} · Mức nhớ {currentCard.box}/4
                    </span>
                    <span>Đã ôn phiên này: {sessionDone} thẻ</span>
                  </div>

                  {/* Interactive Flashcard Stage */}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setFlipped((v) => !v)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') setFlipped((v) => !v);
                    }}
                    className={`min-h-[250px] rounded-2xl border p-6 flex flex-col justify-between cursor-pointer select-none transition-all duration-200 ${
                      flipped
                        ? 'bg-sky-50/70 dark:bg-sky-500/10 border-sky-200 dark:border-sky-500/30'
                        : 'bg-slate-50/80 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 hover:border-sky-400/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        {!flipped
                          ? direction === 'en-vi'
                            ? 'Mặt trước · Tiếng Anh'
                            : 'Mặt trước · Tiếng Việt'
                          : direction === 'en-vi'
                          ? 'Đáp án · Tiếng Việt'
                          : 'Đáp án · Tiếng Anh'}
                      </span>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            speakText(currentCard.frontEn, 'en', 0.95);
                          }}
                          title="Nghe phát âm chuẩn (1x)"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium text-sky-600 dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-slate-800"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          Nghe
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            speakText(currentCard.frontEn, 'en', 0.68);
                          }}
                          title="Nghe chậm 0.7x để luyện phát âm"
                          className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-mono text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          0.7x
                        </button>
                        {onUpdateCard && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              startEditingCard(currentCard, true);
                            }}
                            title="Sửa thẻ này"
                            className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-sky-600 dark:hover:text-sky-400 hover:bg-sky-50 dark:hover:bg-slate-800"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteCard(currentCard.id);
                            setFlipped(false);
                          }}
                          title="Xóa thẻ này"
                          className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/15"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="py-6 text-center space-y-2.5">
                      {!flipped ? (
                        <>
                          <p className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
                            {direction === 'en-vi' ? currentCard.frontEn : currentCard.backVi}
                          </p>
                          {direction === 'en-vi' && currentCard.phonetic && (
                            <p className="text-sm font-mono text-sky-600 dark:text-sky-400">
                              {currentCard.phonetic}
                            </p>
                          )}
                        </>
                      ) : (
                        <>
                          <p className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-sky-700 dark:text-sky-300 text-balance">
                            {direction === 'en-vi' ? currentCard.backVi : currentCard.frontEn}
                          </p>
                          {currentCard.phonetic && (
                            <p className="text-sm font-mono text-slate-500 dark:text-slate-400">
                              {currentCard.frontEn} · {currentCard.phonetic}
                            </p>
                          )}
                          {currentCard.exampleEn && (
                            <p className="text-sm text-slate-600 dark:text-slate-300 italic max-w-md mx-auto pt-2 leading-relaxed">
                              "{currentCard.exampleEn}"
                            </p>
                          )}
                        </>
                      )}
                    </div>

                    <p className="text-center text-xs text-slate-400">
                      {flipped ? 'Chọn mức độ ghi nhớ bên dưới (phím 1–4)' : 'Bấm vào thẻ hoặc nhấn Space để lật xem đáp án'}
                    </p>
                  </div>

                  {/* SRS Rating Controls */}
                  {flipped ? (
                    <div className="grid grid-cols-4 gap-2">
                      {(
                        [
                          { id: 'again', label: 'Chưa nhớ', hint: '1 phút', cls: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25 hover:bg-rose-500/20' },
                          { id: 'hard', label: 'Hơi khó', hint: '12 giờ', cls: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25 hover:bg-amber-500/20' },
                          { id: 'good', label: 'Đã nhớ', hint: '3 ngày', cls: 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/25 hover:bg-sky-500/20' },
                          { id: 'easy', label: 'Quá dễ', hint: '7+ ngày', cls: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25 hover:bg-emerald-500/20' },
                        ] as const
                      ).map((btn) => (
                        <button
                          key={btn.id}
                          type="button"
                          onClick={() => {
                            onRateCard(currentCard.id, btn.id);
                            setSessionDone((n) => n + 1);
                            setFlipped(false);
                            setCardCursor((i) => i + 1);
                          }}
                          className={`py-2.5 px-2 rounded-xl border text-center transition-colors ${btn.cls}`}
                        >
                          <p className="text-xs font-semibold">{btn.label}</p>
                          <p className="text-[11px] opacity-75">{btn.hint}</p>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="flex justify-center">
                      <button
                        type="button"
                        onClick={() => setFlipped(true)}
                        className="px-6 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold transition-colors"
                      >
                        Lật thẻ xem đáp án (Space)
                      </button>
                    </div>
                  )}
                  {/* 7-Day Study Activity Chart */}
                  <div className="rounded-2xl bg-slate-50/90 dark:bg-slate-950/50 border border-slate-200/80 dark:border-slate-800 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
                        <BarChart3 className="w-3.5 h-3.5 text-sky-500" />
                        Tiến độ ôn tập 7 ngày qua
                      </span>
                      <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-semibold">
                          <Flame className="w-3.5 h-3.5" />
                          {streak?.streakDays || 0} ngày liên tiếp
                        </span>
                        <span>Tổng tuần: {weekTotal} thẻ</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-7 gap-2 items-end h-20 pt-2">
                      {chartPoints.map((pt) => {
                        const pct = pt.count > 0 ? Math.max(16, Math.round((pt.count / chartMax) * 100)) : 6;
                        const hitGoal = pt.count >= (streak?.dailyGoal || 5);
                        return (
                          <div key={pt.date} className="flex flex-col items-center gap-1 h-full justify-end">
                            <span className="text-[10px] font-mono tabular-nums text-slate-500 dark:text-slate-400 leading-none">
                              {pt.count > 0 ? pt.count : ''}
                            </span>
                            <div className="w-full max-w-[30px] flex-1 flex items-end">
                              <div
                                title={`${pt.date}: ${pt.count} thẻ`}
                                style={{ height: `${pct}%` }}
                                className={`w-full rounded-t-md transition-all duration-300 ${
                                  pt.count === 0
                                    ? 'bg-slate-200 dark:bg-slate-800'
                                    : hitGoal
                                    ? 'bg-emerald-500 dark:bg-emerald-400'
                                    : pt.isToday
                                    ? 'bg-sky-500'
                                    : 'bg-sky-400/75 dark:bg-sky-500/70'
                                }`}
                              />
                            </div>
                            <span
                              className={`text-[10px] font-medium leading-none ${
                                pt.isToday
                                  ? 'text-sky-600 dark:text-sky-400 font-bold'
                                  : 'text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              {pt.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB 1.5: DICTATION & SHADOWING (NGHE & GÕ CHÍNH TẢ) */}
          {tab === 'dictation' && (
            <div className="max-w-xl mx-auto space-y-5">
              {!dictCard ? (
                <p className="text-center text-sm text-slate-500 py-10">
                  Chưa có thẻ từ vựng trong bộ này để luyện nghe chép chính tả.
                </p>
              ) : (
                <>
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <span className="inline-flex items-center gap-1.5">
                      <Keyboard className="w-3.5 h-3.5 text-sky-500" />
                      Nghe & Gõ lại chính xác · Chuỗi đúng: {dictStreak}
                    </span>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={dictShowMeaning}
                        onChange={(e) => setDictShowMeaning(e.target.checked)}
                        className="accent-sky-600"
                      />
                      Hiện nghĩa Việt
                    </label>
                  </div>

                  <div className="rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 p-6 text-center space-y-4">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => speakText(dictCard.frontEn, 'en', 0.95)}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-sm"
                      >
                        <Volume2 className="w-4 h-4" />
                        Nghe phát âm (1x)
                      </button>
                      <button
                        type="button"
                        onClick={() => speakText(dictCard.frontEn, 'en', 0.65)}
                        className="px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono hover:bg-slate-100 dark:hover:bg-slate-800"
                        title="Nghe chậm 0.65x"
                      >
                        Chậm 0.65x
                      </button>
                    </div>

                    {dictShowMeaning && (
                      <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                        Nghĩa: <span className="text-sky-700 dark:text-sky-300">{dictCard.backVi}</span>
                      </p>
                    )}

                    {/* Character slots / Hint mask */}
                    <div className="flex flex-wrap items-center justify-center gap-1 font-mono text-base pt-1">
                      {dictCard.frontEn.split('').map((ch, idx) => {
                        const typed = dictInput[idx];
                        const isSpace = ch === ' ' || ch === '-';
                        if (isSpace) {
                          return (
                            <span key={idx} className="w-3 text-slate-400">
                              {ch === '-' ? '-' : ''}
                            </span>
                          );
                        }
                        if (dictChecked !== 'idle') {
                          const match = typed && typed.toLowerCase() === ch.toLowerCase();
                          return (
                            <span
                              key={idx}
                              className={`w-6 h-7 rounded-md flex items-center justify-center font-bold border ${
                                match
                                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                                  : 'bg-rose-500/15 border-rose-500/40 text-rose-700 dark:text-rose-300'
                              }`}
                            >
                              {ch}
                            </span>
                          );
                        }
                        const revealed = idx < dictHintChars;
                        return (
                          <span
                            key={idx}
                            className="w-6 h-7 rounded-md flex items-center justify-center border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300"
                          >
                            {revealed ? ch : typed ? '•' : '_'}
                          </span>
                        );
                      })}
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const expected = dictCard.frontEn.trim().toLowerCase();
                        const actual = dictInput.trim().toLowerCase();
                        if (!actual) return;
                        if (actual === expected) {
                          setDictChecked('correct');
                          setDictStreak((s) => s + 1);
                          onRateCard(dictCard.id, 'good');
                          speakText(dictCard.frontEn, 'en', 0.95);
                        } else {
                          setDictChecked('wrong');
                          setDictStreak(0);
                          onRateCard(dictCard.id, 'again');
                        }
                      }}
                      className="flex flex-col sm:flex-row gap-2 max-w-md mx-auto pt-2"
                    >
                      <input
                        type="text"
                        value={dictInput}
                        onChange={(e) => {
                          setDictInput(e.target.value);
                          if (dictChecked !== 'idle') setDictChecked('idle');
                        }}
                        placeholder="Gõ lại từ/cụm tiếng Anh bạn vừa nghe..."
                        autoComplete="off"
                        spellCheck={false}
                        className="flex-1 px-3.5 py-2.5 rounded-xl text-sm font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                      />
                      <button
                        type="submit"
                        disabled={!dictInput.trim()}
                        className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-40 whitespace-nowrap"
                      >
                        Kiểm tra
                      </button>
                    </form>

                    <div className="flex items-center justify-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          setDictHintChars((c) => Math.min(dictCard.frontEn.length, c + 1))
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <HelpCircle className="w-3.5 h-3.5 text-amber-500" />
                        Gợi ý +1 chữ cái
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDictIndex((i) => i + 1);
                          setDictInput('');
                          setDictChecked('idle');
                          setDictHintChars(0);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-sky-600 hover:bg-sky-700 text-white"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Từ tiếp theo
                      </button>
                    </div>

                    {dictChecked !== 'idle' && (
                      <div
                        className={`rounded-xl p-3 text-xs font-medium ${
                          dictChecked === 'correct'
                            ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                            : 'bg-rose-500/12 text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {dictChecked === 'correct' ? (
                          <span>
                            Chính xác tuyệt đối! {dictCard.frontEn} {dictCard.phonetic || ''}
                          </span>
                        ) : (
                          <span>
                            Đáp án đúng: <strong className="font-mono">{dictCard.frontEn}</strong>{' '}
                            {dictCard.phonetic || ''} — hãy thử nghe lại rồi bấm Từ tiếp theo.
                          </span>
                        )}
                        {dictCard.exampleEn && (
                          <p className="mt-1 italic opacity-85">"{dictCard.exampleEn}"</p>
                        )}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB 2: QUICK 4-CHOICE QUIZ */}
          {tab === 'quiz' && (
            <div className="max-w-xl mx-auto space-y-5">
              {!quizCard || quizOptions.length < 2 ? (
                <p className="text-center text-sm text-slate-500 py-10">
                  Cần ít nhất 2 thẻ để luyện trắc nghiệm nhanh.
                </p>
              ) : (
                <>
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <span>Chuỗi đúng liên tiếp: {quizStreak}</span>
                    <span>Tổng câu đúng: {quizCorrectTotal}</span>
                  </div>

                  <div className="rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 p-6 text-center space-y-2">
                    <p className="text-xs text-slate-500">
                      Chọn nghĩa đúng ({direction === 'en-vi' ? 'Anh → Việt' : 'Việt → Anh'})
                    </p>
                    <p className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                      {direction === 'en-vi' ? quizCard.frontEn : quizCard.backVi}
                    </p>
                    {direction === 'en-vi' && (
                      <button
                        type="button"
                        onClick={() => speakText(quizCard.frontEn, 'en')}
                        className="inline-flex items-center gap-1 text-xs text-sky-600 dark:text-sky-400 hover:underline pt-1"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        Nghe phát âm {quizCard.phonetic || ''}
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {quizOptions.map((opt) => {
                      const isCorrect = opt.id === quizCard.id;
                      const isChosen = quizAnswerId === opt.id;
                      let style =
                        'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-sky-400';
                      if (quizAnswerId) {
                        if (isCorrect) {
                          style =
                            'bg-emerald-500/15 border-emerald-500 text-emerald-800 dark:text-emerald-200';
                        } else if (isChosen) {
                          style = 'bg-rose-500/15 border-rose-500 text-rose-800 dark:text-rose-200';
                        } else {
                          style = 'opacity-50 border-slate-200 dark:border-slate-800';
                        }
                      }
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={Boolean(quizAnswerId)}
                          onClick={() => {
                            setQuizAnswerId(opt.id);
                            if (isCorrect) {
                              setQuizStreak((s) => s + 1);
                              setQuizCorrectTotal((t) => t + 1);
                              onRateCard(quizCard.id, 'good');
                              speakText(quizCard.frontEn, 'en');
                            } else {
                              setQuizStreak(0);
                              onRateCard(quizCard.id, 'again');
                            }
                          }}
                          className={`p-3.5 rounded-xl border text-left text-xs font-medium transition-all ${style}`}
                        >
                          <span className="flex items-center justify-between gap-2">
                            <span>{direction === 'en-vi' ? opt.backVi : opt.frontEn}</span>
                            {quizAnswerId && isCorrect && (
                              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {quizAnswerId && (
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                        {quizAnswerId === quizCard.id
                          ? 'Chính xác! Tiếp tục giữ phong độ.'
                          : `Đáp án đúng: ${direction === 'en-vi' ? quizCard.backVi : quizCard.frontEn}`}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setQuizAnswerId(null);
                          setQuizIndex((i) => i + 1);
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Câu tiếp theo
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* TAB 3: CREATE WITH VN->EN AUTO TRANSLATE, SPECIALIZED PACKS & DECK MANAGER */}
          {tab === 'manage' && (
            <div className="space-y-5">
              {/* 1-Click Specialized Domain Vocabulary Packs */}
              <div className="rounded-2xl bg-sky-50/60 dark:bg-sky-500/10 border border-sky-200/70 dark:border-sky-500/20 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold text-sky-900 dark:text-sky-200">
                    Bộ từ vựng chuyên ngành cài sẵn (1 chạm nạp vào kho)
                  </h3>
                  {importedPackNotice && (
                    <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                      {importedPackNotice}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {SPECIALIZED_VOCAB_PACKS.map((pack: SpecializedVocabPack) => {
                    const existingCount = pack.cards.filter((pc) =>
                      cards.some((c) => c.frontEn.toLowerCase() === pc.frontEn.toLowerCase())
                    ).length;
                    const allAdded = existingCount >= pack.cards.length;
                    return (
                      <button
                        key={pack.id}
                        type="button"
                        disabled={allAdded}
                        onClick={() => {
                          let added = 0;
                          for (const item of pack.cards) {
                            const exists = cards.some(
                              (c) => c.frontEn.toLowerCase() === item.frontEn.toLowerCase()
                            );
                            if (!exists) {
                              onAddCard({
                                frontEn: item.frontEn,
                                backVi: item.backVi,
                                phonetic: item.phonetic,
                                exampleEn: item.exampleEn,
                                deck: pack.deck,
                              });
                              added += 1;
                            }
                          }
                          setImportedPackNotice(
                            added > 0
                              ? `Đã thêm ${added} từ từ gói ${pack.title}!`
                              : `Bạn đã có đủ từ trong gói ${pack.title}.`
                          );
                          window.setTimeout(() => setImportedPackNotice(null), 2600);
                        }}
                        className={`p-2.5 rounded-xl border text-left transition-colors ${
                          allAdded
                            ? 'bg-emerald-500/10 border-emerald-500/25 opacity-75'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-sky-500'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-semibold truncate">{pack.title}</span>
                          {allAdded ? (
                            <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          ) : (
                            <Plus className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                          )}
                        </div>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                          {pack.subtitle}
                        </p>
                        <p className="text-[10px] font-mono text-sky-600 dark:text-sky-400 mt-1 tabular-nums">
                          {existingCount}/{pack.cards.length} từ
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Smart Auto-Translate Card Creator */}
              <form
                onSubmit={handleCreateCard}
                className="rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-sky-500" />
                    Tạo thẻ mới thông minh (Gõ Tiếng Việt → Tự dịch sang Tiếng Anh & lấy phiên âm)
                  </h3>
                  <select
                    value={newCardDeck}
                    onChange={(e) => setNewCardDeck(e.target.value as FlashcardDeck)}
                    className="px-2 py-1 rounded-lg text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  >
                    {DECKS.map((d) => (
                      <option key={d} value={d}>
                        Bộ: {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-slate-500">
                      Nhập từ / câu Tiếng Việt (hoặc Tiếng Anh)
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={inputText}
                        onChange={(e) => {
                          setInputText(e.target.value);
                          setInputIsVi(detectIsVietnamese(e.target.value));
                        }}
                        placeholder="VD: tối ưu hóa quy trình, đàm phán..."
                        className="flex-1 min-w-0 px-3 py-2 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                      />
                      <button
                        type="button"
                        disabled={!inputText.trim() || translating}
                        onClick={() => void handleAutoTranslateNewCard()}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold bg-sky-600 hover:bg-sky-700 text-white disabled:opacity-50 whitespace-nowrap shrink-0"
                      >
                        {translating ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Languages className="w-3.5 h-3.5" />
                        )}
                        Dịch tự động
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-slate-500">
                      {inputIsVi ? 'Nghĩa Tiếng Anh (tự điền hoặc chỉnh)' : 'Nghĩa Tiếng Việt'}
                    </label>
                    <input
                      type="text"
                      value={translatedOutput}
                      onChange={(e) => setTranslatedOutput(e.target.value)}
                      placeholder="VD: streamline workflow, negotiate..."
                      className="w-full px-3 py-2 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    value={phoneticInput}
                    onChange={(e) => setPhoneticInput(e.target.value)}
                    placeholder="Phiên âm IPA (VD: /ˈstriːm.laɪn/)"
                    className="px-3 py-2 rounded-xl text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={exampleInput}
                    onChange={(e) => setExampleInput(e.target.value)}
                    placeholder="Câu ví dụ Tiếng Anh (không bắt buộc)"
                    className="sm:col-span-2 px-3 py-2 rounded-xl text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-end">
                  <button
                    type="submit"
                    disabled={!inputText.trim() || !translatedOutput.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-45"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Lưu vào bộ thẻ Flashcards
                  </button>
                </div>
              </form>

              {/* Collapsible Bulk Import with Auto-Translate */}
              <div className="rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setBulkOpen((v) => !v)}
                  className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left hover:bg-slate-100/80 dark:hover:bg-slate-900/60 transition-colors"
                >
                  <span className="inline-flex items-center gap-2 text-xs font-semibold">
                    <ListPlus className="w-4 h-4 text-sky-500" />
                    Nhập hàng loạt từ vựng (Dán danh sách mỗi dòng 1 từ → Tự dịch & tạo thẻ)
                  </span>
                  <span className="text-[11px] font-semibold text-sky-600 dark:text-sky-400">
                    {bulkOpen ? 'Thu gọn' : 'Mở rộng'}
                  </span>
                </button>

                {bulkOpen && (
                  <div className="px-4 pb-4 pt-1 space-y-2.5 border-t border-slate-200/70 dark:border-slate-800">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Mỗi dòng 1 từ (VD: <code className="font-mono">negotiate</code> hoặc{' '}
                      <code className="font-mono">quyết toán</code>) hoặc cặp{' '}
                      <code className="font-mono">English - Tiếng Việt</code>. Tối đa 40 dòng/lần vào bộ{' '}
                      <strong>{newCardDeck}</strong>.
                    </p>
                    <textarea
                      rows={4}
                      value={bulkText}
                      onChange={(e) => setBulkText(e.target.value)}
                      placeholder={'milestone - cột mốc dự án\nscalable\nbáo cáo dòng tiền\nconsensus | sự đồng thuận'}
                      className="w-full px-3 py-2 rounded-xl text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500/40 resize-y"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                        {bulkNotice || ''}
                      </span>
                      <button
                        type="button"
                        disabled={bulkRunning || !bulkText.trim()}
                        onClick={() => void handleBulkImport()}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold disabled:opacity-45"
                      >
                        {bulkRunning ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="w-3.5 h-3.5" />
                        )}
                        {bulkRunning ? 'Đang dịch & nhập...' : 'Dịch & Nhập hàng loạt'}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Card List Search & Export */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm từ vựng trong kho..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-xl text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  Xuất CSV (Anki/Excel)
                </button>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                {manageFiltered.map((card) => {
                  const isEditing = editingCardId === card.id;
                  if (isEditing) {
                    return (
                      <form
                        key={card.id}
                        onSubmit={handleSaveCardEdit}
                        className="p-3.5 bg-sky-50/70 dark:bg-sky-500/10 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-sky-700 dark:text-sky-300">
                            Đang chỉnh sửa thẻ Flashcard
                          </span>
                          <select
                            value={editDeck}
                            onChange={(e) => setEditDeck(e.target.value as FlashcardDeck)}
                            className="px-2 py-1 rounded-lg text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                          >
                            {DECKS.map((d) => (
                              <option key={d} value={d}>
                                Bộ: {d}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={editFrontEn}
                            onChange={(e) => setEditFrontEn(e.target.value)}
                            placeholder="Tiếng Anh"
                            required
                            className="px-3 py-1.5 rounded-lg text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                          />
                          <input
                            type="text"
                            value={editBackVi}
                            onChange={(e) => setEditBackVi(e.target.value)}
                            placeholder="Nghĩa Tiếng Việt"
                            required
                            className="px-3 py-1.5 rounded-lg text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                          />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <input
                            type="text"
                            value={editPhonetic}
                            onChange={(e) => setEditPhonetic(e.target.value)}
                            placeholder="Phiên âm IPA"
                            className="px-3 py-1.5 rounded-lg text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:outline-none"
                          />
                          <input
                            type="text"
                            value={editExample}
                            onChange={(e) => setEditExample(e.target.value)}
                            placeholder="Câu ví dụ Tiếng Anh"
                            className="sm:col-span-2 px-3 py-1.5 rounded-lg text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:outline-none"
                          />
                        </div>
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingCardId(null)}
                            className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            Hủy
                          </button>
                          <button
                            type="submit"
                            disabled={!editFrontEn.trim() || !editBackVi.trim()}
                            className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-sky-600 hover:bg-sky-700 text-white disabled:opacity-45"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Lưu chỉnh sửa
                          </button>
                        </div>
                      </form>
                    );
                  }

                  return (
                    <div
                      key={card.id}
                      className="px-3.5 py-2.5 flex items-center justify-between gap-3 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-semibold text-slate-900 dark:text-white">
                            {card.frontEn}
                          </span>
                          {card.phonetic && (
                            <span className="text-[11px] font-mono text-sky-600 dark:text-sky-400">
                              {card.phonetic}
                            </span>
                          )}
                          <span className="text-[11px] text-slate-400">
                            · {card.deck} · Mức {card.box}/4
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 truncate">
                          {card.backVi}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => speakText(card.frontEn, 'en')}
                          title="Nghe phát âm"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-sky-600 hover:bg-sky-500/10"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                        {onUpdateCard && (
                          <button
                            type="button"
                            onClick={() => startEditingCard(card)}
                            title="Sửa thẻ"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-sky-600 hover:bg-sky-500/10"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onDeleteCard(card.id)}
                          title="Xóa thẻ"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-500/10"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
                {manageFiltered.length === 0 && (
                  <p className="p-6 text-center text-xs text-slate-400">
                    Không tìm thấy từ vựng phù hợp.
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
