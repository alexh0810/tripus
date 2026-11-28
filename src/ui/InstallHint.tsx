import { useState } from 'react';
import { shouldShowInstallBanner } from '../platform/install';
import { CloseIcon } from './icons';

const KEY = 'tq-install-hint-dismissed';

function wasDismissed() {
  try { return localStorage.getItem(KEY) === '1'; } catch { return false; }
}

export function InstallHint() {
  const [hidden, setHidden] = useState(() => !shouldShowInstallBanner(wasDismissed()));
  if (hidden) return null;
  const dismiss = () => {
    try { localStorage.setItem(KEY, '1'); } catch { /* private mode: hide for this session only */ }
    setHidden(true);
  };
  return (
    <div role="note" className="flex flex-none items-center gap-2 rounded-2xl bg-yellow py-1 pr-1 pl-4 text-sm text-ink shadow-pop-yellow">
      <p className="m-0 flex-1">Add TripUs to your Home Screen so it opens without signal: tap <b>Share</b>, then <b>Add to Home Screen</b>.</p>
      <button type="button" aria-label="Dismiss" onClick={dismiss} className="flex size-11 flex-none items-center justify-center text-ink">
        <CloseIcon />
      </button>
    </div>
  );
}
