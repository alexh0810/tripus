import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant = 'primary' | 'maps' | 'secondary';

const VARIANT: Record<Variant, string> = {
  primary: 'h-14 bg-crimson text-white text-lg shadow-pop-crimson',
  maps: 'h-13 bg-navy text-white text-[17px] shadow-pop-navy',
  secondary: 'h-12 border-2 border-line bg-white text-ink text-base shadow-pop-line',
};

const BASE =
  'inline-flex w-full flex-none items-center justify-center gap-2 rounded-full px-5 font-display font-semibold no-underline ' +
  'transition-transform active:translate-y-1 active:shadow-none disabled:opacity-60 disabled:active:translate-y-0';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; href?: string; children: ReactNode };

export function Button({ variant = 'primary', href, className = '', children, ...rest }: Props) {
  const cls = `${BASE} ${VARIANT[variant]} ${className}`;
  if (href) {
    return <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>{children}</a>;
  }
  return <button type="button" className={cls} {...rest}>{children}</button>;
}

export function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} onClick={onClick}
      className="flex size-11 flex-none items-center justify-center rounded-full bg-white text-ink shadow-card">
      {children}
    </button>
  );
}
