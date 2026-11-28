import { useRef, useState, type PointerEvent, type ReactNode } from 'react';

type Snap = 'peek' | 'half' | 'full';
const ORDER: Snap[] = ['peek', 'half', 'full'];
const PEEK = 150;
const TOP_GAP = 120;

const heights = (vh: number): Record<Snap, number> => ({ peek: PEEK, half: Math.round(vh * 0.5), full: vh - TOP_GAP });

export const sheetHeight = (snap: Snap, vh: number) => heights(vh)[snap];

export function Sheet({ header, children }: { header: ReactNode; children: ReactNode }) {
  const [snap, setSnap] = useState<Snap>('half');
  const [drag, setDrag] = useState<number | null>(null);
  const start = useRef<{ y: number; h: number } | null>(null);
  const dragged = useRef(false);
  const h = heights(window.innerHeight);

  const down = (e: PointerEvent<HTMLButtonElement>) => {
    start.current = { y: e.clientY, h: h[snap] };
    dragged.current = false;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const move = (e: PointerEvent<HTMLButtonElement>) => {
    const s = start.current;
    if (!s) return;
    if (Math.abs(e.clientY - s.y) > 6) dragged.current = true;
    if (dragged.current) setDrag(Math.min(h.full, Math.max(PEEK, s.h + s.y - e.clientY)));
  };
  const up = () => {
    start.current = null;
    if (drag == null) return;
    setSnap(ORDER.reduce((best, k) => (Math.abs(h[k] - drag) < Math.abs(h[best] - drag) ? k : best)));
    setDrag(null);
  };
  const click = () => {
    if (dragged.current) { dragged.current = false; return; }
    setSnap(ORDER[(ORDER.indexOf(snap) + 1) % ORDER.length]);
  };

  return (
    <section data-snap={snap}
      className="absolute inset-x-0 bottom-0 flex flex-col rounded-t-[28px] bg-paper shadow-sheet"
      style={{ height: drag ?? h[snap], transition: drag == null ? 'height 250ms ease' : 'none' }}>
      <button type="button" aria-label="Resize list" onPointerDown={down} onPointerMove={move}
        onPointerUp={up} onPointerCancel={up} onClick={click}
        className="flex h-8 w-full flex-none touch-none items-center justify-center">
        <span className="h-[5px] w-10 rounded-full bg-handle" />
      </button>
      {header}
      <div className="flex flex-1 flex-col gap-2.5 overflow-y-auto overscroll-contain px-5 pt-3.5 pb-[max(1.75rem,env(safe-area-inset-bottom))]">
        {children}
      </div>
    </section>
  );
}
