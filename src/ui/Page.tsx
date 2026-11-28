import type { ReactNode } from 'react';

export function Page({ children }: { children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-10 overflow-y-auto bg-paper">
      <div className="mx-auto flex max-w-md flex-col gap-4 px-6 pt-[max(1rem,env(safe-area-inset-top))] pb-9">
        {children}
      </div>
    </div>
  );
}
