import React, { useEffect, useRef, useState } from 'react';
import {
  classifySegmentDirection,
  matchGestureCode,
  type GestureActionId,
  type GestureDefinition,
} from '../lib/mouseGestures';

interface MouseGestureOverlayProps {
  enabled: boolean;
  onAction: (action: GestureActionId) => void;
}

export const MouseGestureOverlay: React.FC<MouseGestureOverlayProps> = ({ enabled, onAction }) => {
  const [points, setPoints] = useState<Array<{ x: number; y: number }>>([]);
  const [matched, setMatched] = useState<GestureDefinition | null>(null);
  const [codeDisplay, setCodeDisplay] = useState('');

  const activeRef = useRef(false);
  const movedRef = useRef(false);
  const suppressContextUntilRef = useRef(0);
  const anchorRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const codeRef = useRef('');
  const onActionRef = useRef(onAction);
  onActionRef.current = onAction;

  useEffect(() => {
    if (!enabled) return;

    const onMouseDown = (e: MouseEvent) => {
      if (e.button !== 2) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      activeRef.current = true;
      movedRef.current = false;
      codeRef.current = '';
      anchorRef.current = { x: e.clientX, y: e.clientY };
      setPoints([{ x: e.clientX, y: e.clientY }]);
      setMatched(null);
      setCodeDisplay('');
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!activeRef.current) return;
      const dx = e.clientX - anchorRef.current.x;
      const dy = e.clientY - anchorRef.current.y;
      if (!movedRef.current && Math.hypot(dx, dy) >= 24) {
        movedRef.current = true;
      }
      if (!movedRef.current) return;

      setPoints((prev) => {
        const last = prev[prev.length - 1];
        if (last && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 6) return prev;
        return [...prev.slice(-80), { x: e.clientX, y: e.clientY }];
      });

      const dir = classifySegmentDirection(dx, dy);
      if (dir) {
        anchorRef.current = { x: e.clientX, y: e.clientY };
        const prevCode = codeRef.current;
        if (!prevCode.endsWith(dir) && prevCode.length < 3) {
          const nextCode = prevCode + dir;
          codeRef.current = nextCode;
          setCodeDisplay(nextCode);
          setMatched(matchGestureCode(nextCode));
        }
      }
    };

    const finishGesture = () => {
      if (!activeRef.current) return;
      activeRef.current = false;
      const didMove = movedRef.current;
      const finalCode = codeRef.current;
      movedRef.current = false;
      codeRef.current = '';
      setPoints([]);
      setMatched(null);
      setCodeDisplay('');

      if (didMove) {
        suppressContextUntilRef.current = Date.now() + 260;
        const found = matchGestureCode(finalCode);
        if (found) {
          onActionRef.current(found.action);
        }
      }
    };

    const onContextMenu = (e: MouseEvent) => {
      if (Date.now() < suppressContextUntilRef.current) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    window.addEventListener('mousedown', onMouseDown, true);
    window.addEventListener('mousemove', onMouseMove, true);
    window.addEventListener('mouseup', finishGesture, true);
    window.addEventListener('contextmenu', onContextMenu, true);

    return () => {
      window.removeEventListener('mousedown', onMouseDown, true);
      window.removeEventListener('mousemove', onMouseMove, true);
      window.removeEventListener('mouseup', finishGesture, true);
      window.removeEventListener('contextmenu', onContextMenu, true);
    };
  }, [enabled]);

  if (!enabled || points.length < 2) return null;

  const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <div className="fixed inset-0 z-[70] pointer-events-none select-none">
      <svg className="w-full h-full">
        <polyline
          points={polylinePoints}
          fill="none"
          stroke="#0284c7"
          strokeWidth={4}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeOpacity={0.85}
        />
      </svg>

      {codeDisplay && (
        <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 px-5 py-3 rounded-2xl bg-slate-950/88 text-white border border-sky-400/40 shadow-2xl backdrop-blur-md flex items-center gap-3">
          <span className="text-xl font-bold text-sky-400 tracking-wider">
            {matched ? matched.arrows : codeDisplay}
          </span>
          <span className="text-xs font-semibold">
            {matched ? matched.label : 'Cử chỉ chưa gán lệnh'}
          </span>
        </div>
      )}
    </div>
  );
};
