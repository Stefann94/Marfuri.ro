/* PROBĂ, doar pe local: logouri inventate pentru firmele de test, ca să vedem cum arată cardul
   când firmele își vor pune logoul lor. Se scoate când apar logourile reale. */
import type { ReactNode } from "react";

type Logo = { bg: string; mark: ReactNode };

const W = "#fff";

const LOGO: Record<string, Logo> = {
  Atlas: {
    bg: "#173a6b",
    mark: (
      <g fill="none" stroke={W} strokeWidth="2.2">
        <circle cx="20" cy="20" r="11" />
        <ellipse cx="20" cy="20" rx="5" ry="11" />
        <path d="M9 20h22M11 14h18M11 26h18" strokeWidth="1.6" />
      </g>
    ),
  },
  Cargo: {
    bg: "#fff",
    mark: (
      <g>
        <path d="M20 8 31 14v12l-11 6-11-6V14z" fill="#e8772e" />
        <path d="M20 20v12l11-6V14z" fill="#b9551a" />
        <path d="m9 14 11 6 11-6" fill="none" stroke="#fff" strokeWidth="1.4" />
      </g>
    ),
  },
  Unic: {
    bg: "#0f7c78",
    mark: <path d="M13 11v11a7 7 0 0 0 14 0V11" fill="none" stroke={W} strokeWidth="4" strokeLinecap="square" />,
  },
  Vest: {
    bg: "#fff",
    mark: (
      <g fill="#c8262c">
        <path d="M22 10 12 20l10 10h-6L6 20l10-10z" />
        <path d="M33 10 23 20l10 10h-6L17 20l10-10z" opacity=".55" />
      </g>
    ),
  },
  Nord: {
    bg: "#1d5fae",
    mark: (
      <g>
        <path d="M20 7 25 20 20 33 15 20z" fill={W} />
        <path d="M20 7 25 20H15z" fill="#9cc4f2" />
      </g>
    ),
  },
  Danubius: {
    bg: "#fff",
    mark: (
      <g fill="none" stroke="#1683b8" strokeWidth="3" strokeLinecap="round">
        <path d="M8 15c3-3 5-3 8 0s5 3 8 0 5-3 8 0" />
        <path d="M8 22c3-3 5-3 8 0s5 3 8 0 5-3 8 0" />
        <path d="M8 29c3-3 5-3 8 0s5 3 8 0 5-3 8 0" opacity=".5" />
      </g>
    ),
  },
  Trans: {
    bg: "#24272d",
    mark: (
      <g fill="#f2b632">
        <path d="M14 12h16l-3 5H11z" />
        <path d="M12 19h14l-3 5H9z" />
        <path d="M10 26h12l-3 5H7z" />
      </g>
    ),
  },
  Auto: {
    bg: "#2f8a3e",
    mark: (
      <g>
        <path d="M16 8h8l6 24H10z" fill={W} />
        <path d="M20 12v4M20 20v4M20 28v3" stroke="#2f8a3e" strokeWidth="2" />
      </g>
    ),
  },
  Prima: {
    bg: "#fff",
    mark: (
      <g>
        <rect x="9" y="9" width="22" height="22" fill="#c99a1b" />
        <path d="M17 15l4-3v17" fill="none" stroke={W} strokeWidth="3.4" strokeLinecap="square" />
      </g>
    ),
  },
  Rapid: {
    bg: "#d42b2b",
    mark: <path d="M23 6 11 22h8l-3 12 13-17h-8z" fill={W} />,
  },
  Euro: {
    bg: "#fff",
    mark: (
      <g fill="#2a4fa8">
        <path d="M11 10h18v4H16v4h11v4H16v4h13v4H11z" />
      </g>
    ),
  },
  Logis: {
    bg: "#5b3a9c",
    mark: (
      <g fill="none" stroke={W} strokeWidth="2.6">
        <path d="M20 8 30.4 14v12L20 32 9.6 26V14z" />
        <path d="M20 20V8M20 20l10.4 6M20 20 9.6 26" strokeWidth="1.8" />
      </g>
    ),
  },
  Dacia: {
    bg: "#fff",
    mark: (
      <g>
        <path d="M10 9h20v12c0 6-4.5 9.5-10 11-5.5-1.5-10-5-10-11z" fill="#7a1f2b" />
        <path d="M16 14v12h3.5a6 6 0 0 0 0-12z" fill="none" stroke={W} strokeWidth="2.6" />
      </g>
    ),
  },
  Terra: {
    bg: "#7a5a2e",
    mark: (
      <g>
        <circle cx="20" cy="20" r="11" fill="#e7c98f" />
        <path d="M9.5 23c4-5 7-6 10.5-2.5S27 20 30.5 18A11 11 0 0 1 9.5 23" fill="#4f8a3a" />
      </g>
    ),
  },
  Carpat: {
    bg: "#fff",
    mark: (
      <g>
        <path d="M5 31 15 13l6 10 4-6 10 14z" fill="#2c5e46" />
        <path d="m15 13 3.2 5.6L15 17l-2.5 2z" fill="#cfe3d8" />
      </g>
    ),
  },
  Alpin: {
    bg: "#14506e",
    mark: (
      <g>
        <path d="M6 31 20 9l14 22z" fill="#7fb6d6" />
        <path d="m20 9 5 8-3-1-2 3-2-3-3 1z" fill={W} />
      </g>
    ),
  },
  Delta: {
    bg: "#fff",
    mark: (
      <g>
        <path d="M20 8 33 31H7z" fill="#e25a1c" />
        <path d="M20 17 26 28H14z" fill="#fff" />
      </g>
    ),
  },
  Mega: {
    bg: "#111318",
    mark: <path d="M9 30V10h4l7 10 7-10h4v20h-4V17l-7 9.5L13 17v13z" fill="#ffd200" />,
  },
};

/** Logoul inventat al firmei, după primul cuvânt din nume; null pentru firmele fără logo. */
export function logoProba(firm: string): ReactNode {
  const l = LOGO[firm.split(/\s+/)[0]];
  if (!l) return null;
  return (
    <svg viewBox="0 0 40 40" width="40" height="40" aria-hidden>
      <rect width="40" height="40" fill={l.bg} />
      {l.mark}
    </svg>
  );
}
