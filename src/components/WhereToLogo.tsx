import React from 'react';

interface LogoProps {
  variant?: 'primary' | 'icon' | 'compact';
  tone?: 'light' | 'dark';
  className?: string;
}

/**
 * Distinctive WhereTo brand mark:
 * A sleek rounded location pin enclosing a compass-inspired journey "W" pathway.
 */
export const WhereToLogo: React.FC<LogoProps> = ({
  variant = 'primary',
  tone = 'light',
  className = '',
}) => {
  const textColor = tone === 'dark' ? '#FAF9F6' : '#1F2B3D';
  const subDotColor = tone === 'dark' ? '#F6EDC9' : '#E05A47';
  const size = variant === 'compact' ? 32 : variant === 'icon' ? 36 : 38;

  const mark = (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="WhereTo logo icon"
      className="shrink-0 drop-shadow-sm"
    >
      <defs>
        <linearGradient id="wtLogoGrad" x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E05A47" />
          <stop offset="52%" stopColor="#D4577A" />
          <stop offset="100%" stopColor="#6D5BD0" />
        </linearGradient>
      </defs>
      {/* Pin + Compass Silhouette */}
      <path
        d="M32 4C18.745 4 8 14.55 8 27.56C8 43.3 27.7 57.9 30.8 60.1C31.52 60.62 32.48 60.62 33.2 60.1C36.3 57.9 56 43.3 56 27.56C56 14.55 45.255 4 32 4Z"
        fill="url(#wtLogoGrad)"
      />
      {/* Inner compass ring */}
      <circle cx="32" cy="27" r="15.5" fill="rgba(250,249,246,0.14)" stroke="rgba(250,249,246,0.45)" strokeWidth="1.5" />
      {/* Stylized "W" pathway */}
      <path
        d="M19.5 22L24.5 34.5L32 23.5L39.5 34.5L44.5 22"
        stroke="#FAF9F6"
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* North star compass dot */}
      <circle cx="32" cy="17" r="2.6" fill="#F6EDC9" />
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
          variant === 'compact' ? 'text-xl' : 'text-2xl sm:text-[1.7rem]'
        }`}
        style={{ color: textColor }}
      >
        WhereTo
        <span style={{ color: subDotColor }}>.</span>
      </span>
    </span>
  );
};
