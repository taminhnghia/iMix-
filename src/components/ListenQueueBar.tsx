import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Headphones,
  ListMusic,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Trash2,
  X,
} from 'lucide-react';
import { ListenQueueItem, splitIntoSpeechChunks } from '../lib/listenQueue';

interface ListenQueueBarProps {
  isDark: boolean;
  items: ListenQueueItem[];
  onRemoveItem: (id: string) => void;
  onClearAll: () => void;
}

const SPEED_OPTIONS = [0.85, 1, 1.25, 1.5] as const;

export const ListenQueueBar: React.FC<ListenQueueBarProps> = ({
  isDark,
  items,
  onRemoveItem,
  onClearAll,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [rateIdx, setRateIdx] = useState(1); // 1x default
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [progressPct, setProgressPct] = useState(0);

  const chunksRef = useRef<string[]>([]);
  const chunkIdxRef = useRef(0);
  const playingRef = useRef(false);
  const activeIdxRef = useRef(0);
  const rateRef = useRef<number>(SPEED_OPTIONS[1]);
  const itemsRef = useRef<ListenQueueItem[]>(items);

  itemsRef.current = items;
  rateRef.current = SPEED_OPTIONS[rateIdx];

  // Clamp activeIndex if queue shrinks
  useEffect(() => {
    if (items.length === 0) {
      stopSpeech();
      setActiveIndex(0);
      setDrawerOpen(false);
    } else if (activeIndex >= items.length) {
      setActiveIndex(items.length - 1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.length]);

  const stopSpeech = useCallback(() => {
    playingRef.current = false;
    setIsPlaying(false);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }, []);

  const speakChunk = useCallback((itemIdx: number, cIdx: number) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const list = itemsRef.current;
    const item = list[itemIdx];
    if (!item) {
      stopSpeech();
      return;
    }

    const chunks = chunksRef.current;
    if (cIdx >= chunks.length) {
      // Auto-advance to next item in playlist!
      if (itemIdx + 1 < list.length) {
        const nextIdx = itemIdx + 1;
        activeIdxRef.current = nextIdx;
        setActiveIndex(nextIdx);
        chunksRef.current = splitIntoSpeechChunks(list[nextIdx].text);
        chunkIdxRef.current = 0;
        setProgressPct(0);
        speakChunk(nextIdx, 0);
      } else {
        stopSpeech();
        setProgressPct(100);
      }
      return;
    }

    chunkIdxRef.current = cIdx;
    setProgressPct(Math.round(((cIdx + 1) / Math.max(1, chunks.length)) * 100));

    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(chunks[cIdx]);
      utter.lang = item.lang || 'vi-VN';
      utter.rate = rateRef.current;
      utter.onend = () => {
        if (!playingRef.current) return;
        if (activeIdxRef.current !== itemIdx) return;
        speakChunk(itemIdx, cIdx + 1);
      };
      utter.onerror = () => {
        if (!playingRef.current) return;
        stopSpeech();
      };
      window.speechSynthesis.speak(utter);
    } catch {
      stopSpeech();
    }
  }, [stopSpeech]);

  const startItem = useCallback(
    (idx: number) => {
      const list = itemsRef.current;
      if (idx < 0 || idx >= list.length) return;
      activeIdxRef.current = idx;
      setActiveIndex(idx);
      chunksRef.current = splitIntoSpeechChunks(list[idx].text);
      chunkIdxRef.current = 0;
      playingRef.current = true;
      setIsPlaying(true);
      setProgressPct(0);
      speakChunk(idx, 0);
    },
    [speakChunk]
  );

  const handleTogglePlay = () => {
    if (items.length === 0) return;
    if (isPlaying) {
      stopSpeech();
    } else {
      if (chunksRef.current.length > 0 && activeIdxRef.current === activeIndex && chunkIdxRef.current < chunksRef.current.length) {
        playingRef.current = true;
        setIsPlaying(true);
        speakChunk(activeIndex, chunkIdxRef.current);
      } else {
        startItem(activeIndex);
      }
    }
  };

  const handlePrev = () => {
    if (items.length === 0) return;
    const prevIdx = Math.max(0, activeIndex - 1);
    startItem(prevIdx);
  };

  const handleNext = () => {
    if (items.length === 0) return;
    const nextIdx = (activeIndex + 1) % items.length;
    startItem(nextIdx);
  };

  const handleCycleSpeed = () => {
    const nextIdx = (rateIdx + 1) % SPEED_OPTIONS.length;
    setRateIdx(nextIdx);
    rateRef.current = SPEED_OPTIONS[nextIdx];
    if (playingRef.current) {
      speakChunk(activeIdxRef.current, chunkIdxRef.current);
    }
  };

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  if (items.length === 0) return null;

  const currentItem = items[activeIndex] || items[0];

  return (
    <div className="fixed bottom-4 right-4 z-[64] flex flex-col items-end gap-2 max-w-[calc(100vw-2rem)]">
      {/* Expandable Playlist Drawer */}
      {drawerOpen && (
        <div
          className={`w-80 sm:w-96 max-h-72 flex flex-col rounded-2xl border shadow-2xl overflow-hidden ${
            isDark
              ? 'bg-slate-900/95 border-slate-700 text-slate-100 backdrop-blur-md'
              : 'bg-white/95 border-slate-200 text-slate-900 backdrop-blur-md'
          }`}
        >
          <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-current/10">
            <div className="flex items-center gap-2 text-xs font-bold">
              <ListMusic className="w-4 h-4 text-indigo-500" />
              <span>Hàng chờ nghe ({items.length})</span>
            </div>
            <button
              type="button"
              onClick={() => {
                stopSpeech();
                onClearAll();
              }}
              className="text-[11px] font-medium text-rose-500 hover:underline"
            >
              Xóa tất cả
            </button>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-current/10">
            {items.map((item, idx) => {
              const isCurrent = idx === activeIndex;
              return (
                <div
                  key={item.id}
                  className={`flex items-center gap-2 px-3.5 py-2.5 text-xs ${
                    isCurrent
                      ? isDark
                        ? 'bg-indigo-500/15'
                        : 'bg-indigo-50'
                      : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => startItem(idx)}
                    className="flex-1 min-w-0 text-left"
                  >
                    <div className={`font-semibold truncate ${isCurrent ? 'text-indigo-500' : ''}`}>
                      {idx + 1}. {item.title}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">{item.domain}</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.id)}
                    className="p-1 rounded-md text-slate-400 hover:text-rose-500 shrink-0"
                    title="Xóa khỏi hàng chờ"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Compact Floating Audio Player Bar */}
      <div
        className={`w-80 sm:w-96 rounded-2xl border shadow-2xl overflow-hidden ${
          isDark
            ? 'bg-slate-900/95 border-slate-700/90 text-slate-100 backdrop-blur-md'
            : 'bg-white/95 border-slate-200 text-slate-900 backdrop-blur-md'
        }`}
      >
        {/* Thin progress line */}
        <div className={`h-1 w-full ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>
          <div
            className="h-full bg-gradient-to-r from-indigo-500 to-blue-500 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="flex items-center gap-2.5 px-3 py-2.5">
          <div className="w-8 h-8 rounded-xl bg-indigo-500/15 text-indigo-500 flex items-center justify-center shrink-0">
            <Headphones className="w-4 h-4" />
          </div>

          <div className="flex-1 min-w-0">
            <div className="text-xs font-bold truncate">{currentItem?.title}</div>
            <div className="text-[11px] text-slate-400 truncate">
              Bài {activeIndex + 1}/{items.length} · {currentItem?.domain}
            </div>
          </div>

          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={handlePrev}
              className={`p-1.5 rounded-lg transition-colors ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`}
              title="Bài trước"
            >
              <SkipBack className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleTogglePlay}
              className="p-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white transition-colors"
              title={isPlaying ? 'Tạm dừng' : 'Phát'}
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={handleNext}
              className={`p-1.5 rounded-lg transition-colors ${isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`}
              title="Bài tiếp theo"
            >
              <SkipForward className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleCycleSpeed}
              className={`px-1.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                isDark ? 'hover:bg-slate-800 text-indigo-400' : 'hover:bg-slate-100 text-indigo-600'
              }`}
              title="Đổi tốc độ đọc"
            >
              {SPEED_OPTIONS[rateIdx]}x
            </button>
            <button
              type="button"
              onClick={() => setDrawerOpen((v) => !v)}
              className={`p-1.5 rounded-lg transition-colors ${isDark ? 'hover:bg-slate-800 text-slate-400' : 'hover:bg-slate-100 text-slate-500'}`}
              title="Danh sách phát"
            >
              {drawerOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => {
                stopSpeech();
                onClearAll();
              }}
              className={`p-1.5 rounded-lg transition-colors ${isDark ? 'hover:bg-slate-800 text-slate-400 hover:text-rose-400' : 'hover:bg-slate-100 text-slate-500 hover:text-rose-600'}`}
              title="Đóng & xóa hàng chờ"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
