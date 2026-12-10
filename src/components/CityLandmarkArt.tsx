import React from 'react';
import { motion } from 'framer-motion';
import { LayoutArchitecture } from '../themes/cityThemes';

interface Props {
  layoutMode: LayoutArchitecture;
  cityName: string;
}

export const CityLandmarkArt: React.FC<Props> = ({ layoutMode, cityName }) => {
  if (layoutMode === 'editorial-arch') {
    // Jaipur: Jharokha arch + Hawa Mahal silhouette + warm sun
    return (
      <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
        <motion.svg
          viewBox="0 0 260 220"
          className="w-full h-full max-w-[260px]"
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6 }}
        >
          <defs>
            <linearGradient id="jaipurSun" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F6BD60" />
              <stop offset="100%" stopColor="#D4515C" />
            </linearGradient>
          </defs>
          <motion.circle
            cx="130"
            cy="72"
            r="44"
            fill="url(#jaipurSun)"
            opacity="0.85"
            animate={{ y: [0, -4, 0] }}
            transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
          />
          {/* Outer Jharokha Arch Frame */}
          <path
            d="M35 205 L35 110 Q35 55 130 30 Q225 55 225 110 L225 205 Z"
            fill="none"
            stroke="#C84652"
            strokeWidth="2.5"
            opacity="0.7"
          />
          {/* Scalloped inner arch */}
          <path
            d="M55 205 L55 118 Q70 98 85 110 Q105 78 130 62 Q155 78 175 110 Q190 98 205 118 L205 205 Z"
            fill="#FBE4DF"
            stroke="#D4515C"
            strokeWidth="2"
          />
          {/* Hawa Mahal windows */}
          <rect x="82" y="132" width="22" height="32" rx="11" fill="#D4515C" opacity="0.85" />
          <rect x="119" y="122" width="22" height="42" rx="11" fill="#B83B47" />
          <rect x="156" y="132" width="22" height="32" rx="11" fill="#D4515C" opacity="0.85" />
          <line x1="25" y1="205" x2="235" y2="205" stroke="#C84652" strokeWidth="2.5" />
        </motion.svg>
      </div>
    );
  }

  if (layoutMode === 'cyber-bento') {
    // Tokyo: Neon Shibuya skyline + electric sun disc
    return (
      <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
        <motion.svg
          viewBox="0 0 260 220"
          className="w-full h-full max-w-[260px]"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <motion.circle
            cx="155"
            cy="72"
            r="38"
            fill="#FF2E63"
            opacity="0.85"
            animate={{ scale: [1, 1.05, 1] }}
            transition={{ duration: 3.5, repeat: Infinity }}
          />
          <rect x="35" y="105" width="32" height="95" rx="3" fill="#1E2038" stroke="#08D9D6" strokeWidth="1.5" />
          <rect x="75" y="75" width="38" height="125" rx="3" fill="#191A2E" stroke="#FF2E63" strokeWidth="1.5" />
          {/* Tokyo Tower inspired spire */}
          <path d="M135 200 L152 60 L169 200 Z" fill="none" stroke="#08D9D6" strokeWidth="2" />
          <line x1="142" y1="140" x2="162" y2="140" stroke="#FF2E63" strokeWidth="2" />
          <rect x="180" y="95" width="42" height="105" rx="3" fill="#1E2038" stroke="#9D4EDD" strokeWidth="1.5" />
          {/* Neon window ticks */}
          <line x1="85" y1="95" x2="103" y2="95" stroke="#08D9D6" strokeWidth="2.5" />
          <line x1="85" y1="112" x2="103" y2="112" stroke="#08D9D6" strokeWidth="2.5" />
          <line x1="190" y1="115" x2="212" y2="115" stroke="#FF2E63" strokeWidth="2.5" />
          <text x="36" y="46" fill="#08D9D6" fontSize="13" fontFamily="JetBrains Mono, monospace">
            東京 // LIVE
          </text>
        </motion.svg>
      </div>
    );
  }

  if (layoutMode === 'coastal-wave') {
    // Goa: Palms + waves + sunset orb
    return (
      <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
        <motion.svg
          viewBox="0 0 260 220"
          className="w-full h-full max-w-[260px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <motion.circle
            cx="145"
            cy="86"
            r="40"
            fill="#FF6B6B"
            opacity="0.82"
            animate={{ y: [0, 4, 0] }}
            transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
          />
          <path d="M55 180 Q72 125 66 78" stroke="#008C99" strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M66 78 Q42 66 28 84 M66 78 Q55 52 75 46 M66 78 Q92 60 102 80 M66 78 Q88 86 92 104" stroke="#10B981" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <motion.path
            d="M20 165 Q65 148 110 165 T200 165 T250 165"
            fill="none"
            stroke="#00A8B5"
            strokeWidth="3.5"
            strokeLinecap="round"
            animate={{ x: [-6, 6, -6] }}
            transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
          />
          <path
            d="M25 185 Q75 170 125 185 T235 185"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </motion.svg>
      </div>
    );
  }

  if (layoutMode === 'art-deco') {
    // Mumbai: Art Deco stepped arch + golden sea reflection
    return (
      <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
        <motion.svg viewBox="0 0 260 220" className="w-full h-full max-w-[260px]">
          <circle cx="130" cy="82" r="36" fill="#F7B801" opacity="0.88" />
          <path
            d="M45 190 L45 120 L70 120 L70 90 L95 90 L95 65 L165 65 L165 90 L190 90 L190 120 L215 120 L215 190"
            fill="none"
            stroke="#F7B801"
            strokeWidth="2.2"
          />
          <path d="M35 160 Q130 130 225 160" fill="none" stroke="#38BDF8" strokeWidth="2.5" />
          <line x1="70" y1="176" x2="190" y2="176" stroke="#F7B801" strokeWidth="2" opacity="0.7" />
          <line x1="92" y1="190" x2="168" y2="190" stroke="#F7B801" strokeWidth="2" opacity="0.45" />
        </motion.svg>
      </div>
    );
  }

  if (layoutMode === 'indie-zine') {
    // Bengaluru: Botanical canopy + star stickers
    return (
      <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
        <motion.svg viewBox="0 0 260 220" className="w-full h-full max-w-[260px]">
          <circle cx="130" cy="112" r="56" fill="#E2F3E7" stroke="#2D6A4F" strokeWidth="2" strokeDasharray="6 4" />
          <path d="M130 170 L130 92" stroke="#2D6A4F" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="110" cy="90" r="24" fill="#52B788" opacity="0.75" />
          <circle cx="150" cy="88" r="26" fill="#40916C" opacity="0.75" />
          <circle cx="130" cy="68" r="24" fill="#2D6A4F" opacity="0.82" />
          <motion.path
            d="M196 58 L201 69 L212 70 L203 77 L206 88 L196 82 L186 88 L189 77 L180 70 L191 69 Z"
            fill="#8B5CF6"
            animate={{ rotate: [0, 12, 0] }}
            transition={{ duration: 4, repeat: Infinity }}
          />
        </motion.svg>
      </div>
    );
  }

  // Paris / Magazine Atelier
  return (
    <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
      <motion.svg viewBox="0 0 260 220" className="w-full h-full max-w-[260px]">
        <circle cx="168" cy="62" r="26" fill="#C99B3B" opacity="0.7" />
        <path
          d="M50 200 L50 110 Q50 42 130 42 Q210 42 210 110 L210 200"
          fill="none"
          stroke="#7B1E3A"
          strokeWidth="2"
        />
        <path d="M130 48 L112 195 M130 48 L148 195 M116 145 L144 145 M120 112 L140 112" stroke="#7B1E3A" strokeWidth="2.5" />
        <text x="72" y="212" fill="#7B1E3A" fontSize="10" fontFamily="JetBrains Mono, monospace">
          {cityName.toUpperCase()} · ATELIER
        </text>
      </motion.svg>
    </div>
  );
};
