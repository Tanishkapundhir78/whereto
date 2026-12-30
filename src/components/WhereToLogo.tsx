import React from 'react';

interface LogoProps {
  variant?: 'primary' | 'icon' | 'compact';
  tone?: 'light' | 'dark';
  className?: string;
}

/**
 * Abstract geometric WhereTo brand mark:
 * Interlocking diamond-compass & flowing horizon "W" pathway (no generic pin).
 */
export const WhereToLogo: React.FC<LogoProps> = ({
  variant = 'primary',
  tone = 'light',
  className = '',
}) => {
  const textColor = tone === 'dark' ? '#FAF9F6' : '#182232';
  const dotColor = tone === 'dark' ? '#F6EDC9' : '#E05A47';
  const size = variant === 'compact' ? 32 : variant === 'icon' ? 38 : 42;

  const mark = (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="WhereTo compass pathway mark"
      className="shrink-0"
    >
      <defs>
        <linearGradient id="wtPrismGrad" x1="4" y1="8" x2="60" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF7A59" />
          <stop offset="48%" stopColor="#D64C86" />
          <stop offset="100%" stopColor="#5B5CE6" />
        </linearGradient>
      </defs>
      {/* Rotated compass-prism rounded square */}
      <rect
        x="10"
        y="10"
        width="44"
        height="44"
        rx="14"
        fill="url(#wtPrismGrad)"
      />
      {/* Abstract sweeping W / journey pathway ribbon */}
      <path
        d="M17.5 23.5L24.5 41L32 27.5L39.5 41L46.5 23.5"
        stroke="#FAF9F6"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Horizon star / spark above the center peak */}
      <path
        d="M32 14.5L33.7 18.3L37.5 20L33.7 21.7L32 25.5L30.3 21.7L26.5 20L30.3 18.3L32 14.5Z"
        fill="#F6EDC9"
      />
    </svg>
  );

  if (variant === 'icon') {
    return <span className={`inline-flex items-center ${className}`}>{mark}</span>;
  }

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      {mark}
      <span
        className={`font-editorial leading-none tracking-tight ${
          variant === 'compact' ? 'text-2xl' : 'text-[1.85rem] sm:text-[2.1rem]'
        }`}
        style={{ color: textColor }}
      >
        WhereTo
        <span style={{ color: dotColor }}>.</span>
      </span>
    </span>
  );
};
