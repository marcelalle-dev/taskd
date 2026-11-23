// ============================================================
// Icons.tsx : les petites icônes du site, dessinées en SVG.
// Un SVG est une image décrite par du code : elle reste nette à
// toutes les tailles et prend la couleur du texte (currentColor).
// Utilisation : <MailIcon /> ou <MailIcon size={20} />
// ============================================================

import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

// Réglages communs à toutes les icônes "au trait".
// aria-hidden : les icônes sont décoratives, le texte à côté suffit.
function base({ size = 24, ...rest }: IconProps): SVGProps<SVGSVGElement> {
  return {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
    ...rest,
  };
}

export const ArrowLeftIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M20 12H4M10 6l-6 6 6 6" strokeWidth={2} />
  </svg>
);
export const ChevronDownIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M6 9l6 6 6-6" strokeWidth={2} />
  </svg>
);
export const ChevronLeftIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M14 7l-5 5 5 5" />
  </svg>
);
export const ChevronRightIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M10 7l5 5-5 5" />
  </svg>
);
export const CheckIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M5 12.5l4.5 4.5L19 7.5" strokeWidth={2.4} />
  </svg>
);
// La croix rouge dans un carré arrondi (retirer une pièce jointe)
export const CloseSquareIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <rect x="3" y="3" width="18" height="18" rx="6" />
    <path d="M9 9l6 6M15 9l-6 6" />
  </svg>
);
export const CloseIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M6 6l12 12M18 6L6 18" strokeWidth={2} />
  </svg>
);
export const MenuIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M4 7h16M4 12h16M4 17h16" strokeWidth={2} />
  </svg>
);
export const ChatIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M4 6.5A2.5 2.5 0 016.5 4h11A2.5 2.5 0 0120 6.5v8a2.5 2.5 0 01-2.5 2.5H10l-4 3v-3a2 2 0 01-2-2V6.5z" />
    <path d="M8 9h8M8 12.5h5" />
  </svg>
);
export const BellIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M6 16v-5a6 6 0 1112 0v5l1.5 2h-15L6 16z" />
    <path d="M10 20.5a2 2 0 004 0" />
  </svg>
);
export const BriefcaseIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <rect x="3.5" y="7" width="17" height="12" rx="3" />
    <path d="M9 7V5.5A1.5 1.5 0 0110.5 4h3A1.5 1.5 0 0115 5.5V7M3.5 12h17" />
  </svg>
);
export const MailIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <rect x="3" y="5" width="18" height="14" rx="3" />
    <path d="M4 7l8 6 8-6" />
  </svg>
);
export const PhoneIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M6.5 3.5l3 .5 1 4-2 1.5a12 12 0 006 6l1.5-2 4 1 .5 3a2 2 0 01-2 2A17 17 0 014.5 5.5a2 2 0 012-2z" />
    <path d="M14.5 3.5a6 6 0 016 6M14.5 7a2.5 2.5 0 012.5 2.5" />
  </svg>
);
export const StarIcon = ({ filled = true, ...p }: IconProps & { filled?: boolean }) => (
  <svg {...base(p)} fill={filled ? "currentColor" : "none"} strokeWidth={1.4}>
    <path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9L12 3.5z" />
  </svg>
);
export const TrophyIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M8 4h8v5a4 4 0 01-8 0V4zM8 6H5a3 3 0 003 4M16 6h3a3 3 0 01-3 4M12 13v4M9 20h6M10 17h4" />
  </svg>
);
export const ClockIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
    <path d="M12 8v4.5l3 1.5" />
  </svg>
);
export const TasksIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <rect x="4" y="4" width="16" height="16" rx="4" />
    <path d="M8 10h8M8 14h5" />
  </svg>
);
export const BoltIcon = (p: IconProps) => (
  <svg {...base(p)} fill="currentColor" stroke="none">
    <path d="M13 2L5 13.5h5.5L10 22l8-11.5h-5.5L13 2z" />
  </svg>
);
export const KeyIcon = (p: IconProps) => (
  <svg {...base(p)} strokeWidth={2}>
    <circle cx="8" cy="12" r="3.5" />
    <path d="M11.5 12H21M18 12v3M15 12v2" />
  </svg>
);
export const SearchIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="M16 16l4.5 4.5" />
  </svg>
);
export const FileIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M14 3H7.5A2.5 2.5 0 005 5.5v13A2.5 2.5 0 007.5 21h9a2.5 2.5 0 002.5-2.5V8l-5-5z" />
    <path d="M14 3v5h5" />
  </svg>
);
export const PlusIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M12 5v14M5 12h14" strokeWidth={2} />
  </svg>
);
export const TrashIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 12.5h9l1-12.5" />
  </svg>
);
export const LogoutIcon = (p: IconProps) => (
  <svg {...base(p)}>
    <path d="M14 4h3.5A2.5 2.5 0 0120 6.5v11a2.5 2.5 0 01-2.5 2.5H14M10 16l-4-4 4-4M6 12h10" />
  </svg>
);

// --- Réseaux sociaux : pastilles blanches du pied de page ---
const social = ({ size = 40, ...rest }: IconProps): SVGProps<SVGSVGElement> => ({
  width: size,
  height: size,
  viewBox: "0 0 40 40",
  "aria-hidden": true,
  ...rest,
});

export const FacebookIcon = (p: IconProps) => (
  <svg {...social(p)}>
    <circle cx="20" cy="20" r="20" fill="#fff" />
    <path
      fill="var(--color-navy)"
      d="M22 40V25.5h4.6l.7-5.4H22v-3.4c0-1.6.4-2.6 2.7-2.6h2.8V9.3a38 38 0 00-4.1-.2c-4.1 0-6.9 2.5-6.9 7v3.9h-4.6v5.4h4.6V40z"
    />
  </svg>
);
export const LinkedInIcon = (p: IconProps) => (
  <svg {...social(p)}>
    <circle cx="20" cy="20" r="20" fill="#fff" />
    <path
      fill="var(--color-navy)"
      d="M12.3 16.4h3.6V28h-3.6zM14.1 10.6a2.1 2.1 0 110 4.2 2.1 2.1 0 010-4.2zM18.2 16.4h3.5V18c.5-.9 1.7-1.9 3.5-1.9 3.7 0 4.4 2.4 4.4 5.6V28H26v-5.6c0-1.3 0-3-1.9-3s-2.1 1.4-2.1 2.9V28h-3.7z"
    />
  </svg>
);
export const TwitterIcon = (p: IconProps) => (
  <svg {...social(p)}>
    <circle cx="20" cy="20" r="20" fill="#fff" />
    <path
      fill="var(--color-navy)"
      d="M30 13.6a8 8 0 01-2.4.6 4.1 4.1 0 001.8-2.3 8.2 8.2 0 01-2.6 1 4.1 4.1 0 00-7 3.7 11.6 11.6 0 01-8.4-4.3 4.1 4.1 0 001.3 5.5 4 4 0 01-1.9-.5 4.1 4.1 0 003.3 4 4.1 4.1 0 01-1.8.1 4.1 4.1 0 003.8 2.8A8.2 8.2 0 0110 26a11.6 11.6 0 0017.9-10.3A8.3 8.3 0 0030 13.6z"
    />
  </svg>
);
