import type { Player } from '../model/types';
import { Avatar } from './Avatar';

export function GroupToken({ players }: { players: Player[] }) {
  return (
    <div role="img" aria-label={`Group: ${players.map(p => p.name).join(', ')}`}
      className="pointer-events-none flex flex-col items-center">
      <div className="flex items-center rounded-full bg-white py-1 pr-1.5 pl-3.5 shadow-pop-line">
        {players.map(p => (
          <span key={p.id} className="-ml-2.5 flex"><Avatar player={p} size="sm" /></span>
        ))}
      </div>
      <div className="size-0 border-x-[7px] border-t-8 border-x-transparent border-t-white" />
    </div>
  );
}
