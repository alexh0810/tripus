import type { Place } from '../model/types';
import { EatIcon, HomeIcon, VisitIcon } from '../ui/icons';
import { usePalette } from '../ui/theme';

export function Pin({ place, faded = false, onOpen }: { place: Place; faded?: boolean; onOpen?: () => void }) {
  const reached = place.reachedAt != null;
  const C = usePalette();
  const accent = place.category === 'visit' ? C.navy : C.eat;
  const Icon = place.category === 'visit' ? VisitIcon : EatIcon;
  return (
    <button type="button" aria-label={place.name} onClick={onOpen} data-reached={reached} data-faded={faded}
      className="flex size-11 items-center justify-center rounded-full border-[3px] bg-white p-0 shadow-[0_3px_0_rgba(30,30,36,0.18)]"
      style={{ borderColor: reached ? accent : C.ringIdle, opacity: faded ? 0.35 : undefined }}>
      <Icon style={{ color: reached ? accent : C.pinIdle }} />
    </button>
  );
}

export function HomePin() {
  return (
    <div className="flex flex-col items-center">
      <span className="flex size-10 items-center justify-center rounded-full border-[3px] border-ink bg-white text-ink">
        <HomeIcon />
      </span>
      <span className="mt-0.5 rounded-full bg-ink px-2 font-display text-[11px] font-medium text-white">Home</span>
    </div>
  );
}
