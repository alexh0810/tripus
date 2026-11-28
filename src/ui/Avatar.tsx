import type { ReactNode } from 'react';
import type { Player } from '../model/types';
import { usePhotoUrl } from '../store/usePhotoUrl';

const SIZE = {
  sm: { box: 'size-[30px] border-2 text-[13px]', ring: 2 },
  md: { box: 'size-12 border-[3px] text-xl', ring: 3 },
  lg: { box: 'size-[60px] border-[3px] text-2xl', ring: 3 },
};

export const initialOf = (name: string) => name.trim().charAt(0).toUpperCase() || '?';

type Props = { player: Player; size?: keyof typeof SIZE; src?: string; empty?: ReactNode };

export function Avatar({ player, size = 'md', src, empty }: Props) {
  const stored = usePhotoUrl(player.avatarPhotoId);
  const url = src ?? stored;
  const s = SIZE[size];
  return (
    <span
      className={`inline-flex flex-none items-center justify-center overflow-hidden rounded-full border-white bg-yellow font-display font-semibold text-ink ${s.box}`}
      style={{ boxShadow: `0 0 0 ${s.ring}px ${player.color}` }}
    >
      {url ? <img src={url} alt="" className="size-full object-cover" /> : (empty ?? initialOf(player.name))}
    </span>
  );
}
