import React, { useState } from 'react';
import { EyeOff, Paintbrush, ShieldCheck, Trash2, X } from 'lucide-react';

interface BlurBox {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

interface DemoPrivacyOverlayProps {
  active: boolean;
  onExit: () => void;
}

export const DemoPrivacyOverlay: React.FC<DemoPrivacyOverlayProps> = ({ active, onExit }) => {
  const [drawMode, setDrawMode] = useState(false);
  const [boxes, setBoxes] = useState<BlurBox[]>([]);
  const [draft, setDraft] = useState<{ startX: number; startY: number; curX: number; curY: number } | null>(null);

  if (!active) return null;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drawMode) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDraft({
      startX: e.clientX,
      startY: e.clientY,
      curX: e.clientX,
      curY: e.clientY,
    });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draft) return;
    setDraft((prev) => (prev ? { ...prev, curX: e.clientX, curY: e.clientY } : null));
  };

  const handlePointerUp = () => {
    if (!draft) return;
    const x = Math.min(draft.startX, draft.curX);
    const y = Math.min(draft.startY, draft.curY);
    const w = Math.abs(draft.curX - draft.startX);
    const h = Math.abs(draft.curY - draft.startY);
    if (w >= 24 && h >= 18) {
      setBoxes((prev) => [
        ...prev,
        { id: `blur_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, x, y, w, h },
      ]);
    }
    setDraft(null);
  };

  const draftRect = draft
    ? {
        x: Math.min(draft.startX, draft.curX),
        y: Math.min(draft.startY, draft.curY),
        w: Math.abs(draft.curX - draft.startX),
        h: Math.abs(draft.curY - draft.startY),
      }
    : null;

  return (
    <>
      {/* Interactive Fullscreen Draw Canvas (only blocks pointer events while drawMode is ON) */}
      {drawMode && (
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          className="fixed inset-0 z-[55] cursor-crosshair bg-sky-500/[0.04]"
        >
          <div className="fixed top-4 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-full bg-slate-900/90 text-white text-xs font-medium shadow-lg pointer-events-none">
            Kéo thả chuột trên màn hình để vẽ ô che mờ thông tin nhạy cảm
          </div>
          {draftRect && draftRect.w > 4 && draftRect.h > 4 && (
            <div
              style={{
                left: draftRect.x,
                top: draftRect.y,
                width: draftRect.w,
                height: draftRect.h,
              }}
              className="fixed rounded-xl border-2 border-dashed border-sky-400 bg-slate-900/35 backdrop-blur-md pointer-events-none"
            />
          )}
        </div>
      )}

      {/* Rendered Privacy Blur Masks */}
      {boxes.map((box) => (
        <div
          key={box.id}
          style={{
            left: box.x,
            top: box.y,
            width: box.w,
            height: box.h,
          }}
          className="fixed z-[56] group rounded-xl border border-white/25 bg-slate-900/45 backdrop-blur-xl shadow-lg flex items-center justify-center select-none"
        >
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-white/75 tracking-wide uppercase pointer-events-none">
            <EyeOff className="w-3 h-3" />
            Đã che mờ
          </span>
          <button
            type="button"
            onClick={() => setBoxes((prev) => prev.filter((b) => b.id !== box.id))}
            title="Gỡ ô che mờ này"
            className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-2.5 -right-2.5 w-6 h-6 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center shadow-md"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}

      {/* Compact Floating Control Bar */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[60] flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-slate-950/92 text-white border border-sky-400/35 shadow-2xl backdrop-blur-xl">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300 pr-1">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="hidden sm:inline">Chia sẻ màn hình an toàn</span>
          <span className="sm:hidden">Demo</span>
        </span>

        <span className="w-px h-4 bg-white/15" />

        <button
          type="button"
          onClick={() => setDrawMode((v) => !v)}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
            drawMode
              ? 'bg-sky-500 text-white shadow-sm'
              : 'bg-white/10 hover:bg-white/20 text-white'
          }`}
        >
          <Paintbrush className="w-3.5 h-3.5" />
          {drawMode ? 'Đang vẽ ô che...' : 'Vẽ ô che mờ'}
          {boxes.length > 0 && (
            <span className="px-1.5 py-0.2 rounded-md bg-black/30 text-[10px]">{boxes.length}</span>
          )}
        </button>

        {boxes.length > 0 && (
          <button
            type="button"
            onClick={() => setBoxes([])}
            title="Xóa hết các ô che mờ"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-white/10 hover:bg-rose-500/80 text-white transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Xóa ô che</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            setDrawMode(false);
            setBoxes([]);
            onExit();
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white transition-colors"
        >
          <X className="w-3.5 h-3.5" />
          Thoát <span className="hidden md:inline font-mono text-[10px] opacity-80">(Alt+M)</span>
        </button>
      </div>
    </>
  );
};
