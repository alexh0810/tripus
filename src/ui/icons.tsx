import type { ReactNode, SVGProps } from 'react';

type P = SVGProps<SVGSVGElement>;

const icon = (body: ReactNode, strokeWidth = 2.2) =>
  function Icon(props: P) {
    return (
      <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth}
        strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
        {body}
      </svg>
    );
  };

export const VisitIcon = icon(<path d="M3 21h18M5 21V10M9.5 21V10M14.5 21V10M19 21V10M2 10l10-6 10 6z" />);
export const EatIcon = icon(<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 21V3c-2 1.5-3 4-3 7h3" />);
export const ChevronLeftIcon = icon(<path d="M15 5l-7 7 7 7" />, 2.4);
export const ChevronRightIcon = icon(<path d="M9 5l7 7-7 7" />, 2.4);
export const CameraIcon = icon(<><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></>, 2);
export const CloseIcon = icon(<path d="M6 6l12 12M18 6L6 18" />);
export const HomeIcon = icon(<path d="M3 11l9-7 9 7M5 10v10h14V10" />);
export const SlidersIcon = icon(<><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></>);
export const BookIcon = icon(<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5M8 7h7M8 11h7" />);
export const ExternalIcon = icon(<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6" />, 2.4);
export const LocationIcon = icon(<><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></>, 2);
export const CheckIcon = icon(<path d="M5 12.5l4.5 4.5L19 7.5" />, 3);
export const ShareIcon = icon(<path d="M12 3v12M7 8l5-5 5 5M5 13v7h14v-7" />, 2.4);
export const ListIcon = icon(<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />, 2.4);
export const EditIcon = icon(<path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4" />, 2.2);
export const GripIcon = icon(<path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" />, 3.2);
