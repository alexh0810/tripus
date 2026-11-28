import { useEffect, useRef } from 'react';

export function Toast({ message, onDone }: { message: string; onDone: () => void }) {
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => done.current(), 2600);
    return () => clearTimeout(t);
  }, [message]);
  if (!message) return null;
  return (
    <div role="status"
      className="fixed inset-x-5 bottom-[max(1.75rem,env(safe-area-inset-bottom))] z-50 rounded-2xl bg-ink px-4 py-3.5 text-[15px] font-bold text-white shadow-toast">
      {message}
    </div>
  );
}
