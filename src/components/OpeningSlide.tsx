import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Compass, Globe2, Sparkles } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onEnter: (initialCitySlug?: string, openMapFocus?: boolean) => void;
}

const SLIDE_HIGHLIGHTS = [
  { city: 'Jaipur · Rajasthan', mood: 'Sandstone Jharokha Golden Hour' },
  { city: 'Goa · Konkan Coast', mood: 'Cliffside Sundowners & Palm Cafes' },
  { city: 'Manali · Himachal', mood: 'Cedar Trails & Misty Bakeries' },
  { city: 'Tokyo · Shibuya', mood: 'Midnight Vinyl Bars & Kissaten' },
  { city: 'Paris · Le Marais', mood: 'Candlelit Courtyards & Espresso' },
];

export const OpeningSlide: React.FC<Props> = ({ isOpen, onEnter }) => {
  const [highlightIdx, setHighlightIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const rot = setInterval(() => {
      setHighlightIdx((i) => (i + 1) % SLIDE_HIGHLIGHTS.length);
    }, 1100);
    return () => clearInterval(rot);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || paused) return;
    const timer = setTimeout(() => {
      onEnter();
    }, 3600);
    return () => clearTimeout(timer);
  }, [isOpen, paused, onEnter]);

  const active = SLIDE_HIGHLIGHTS[highlightIdx];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 1, y: 0 }}
          exit={{
            y: '-100%',
            opacity: 0.9,
            transition: { duration: 0.75, ease: [0.22, 1, 0.36, 1] },
          }}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          className="fixed inset-0 z-[1200] bg-[#07080E] text-[#FAF6F0] flex flex-col justify-between p-6 sm:p-10 overflow-hidden select-none"
        >
          {/* Ambient Kinetic Aura */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <motion.div
              animate={{ scale: [1, 1.18, 1], rotate: [0, 25, 0] }}
              transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -top-32 -left-24 w-[36rem] h-[36rem] rounded-full bg-gradient-to-br from-[#D94E5C]/30 via-[#E89B3C]/20 to-transparent blur-3xl"
            />
            <motion.div
              animate={{ scale: [1.1, 0.95, 1.1], rotate: [0, -20, 0] }}
              transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -bottom-32 -right-24 w-[38rem] h-[38rem] rounded-full bg-gradient-to-tl from-[#08D9D6]/25 via-[#9D4EDD]/20 to-transparent blur-3xl"
            />
            {/* Orbital Radar Rings */}
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 42, repeat: Infinity, ease: 'linear' }}
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[540px] h-[540px] sm:w-[760px] sm:h-[760px] rounded-full border border-white/[0.06] border-dashed"
            />
            <motion.div
              animate={{ rotate: -360 }}
              transition={{ duration: 60, repeat: Infinity, ease: 'linear' }}
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[380px] h-[380px] sm:w-[540px] sm:h-[540px] rounded-full border border-white/[0.08]"
            />
          </div>

          {/* Top Bar */}
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="relative z-10 flex items-center justify-between"
          >
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white/[0.06] border border-white/10 backdrop-blur-md text-[11px] font-mono-tech tracking-widest uppercase">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              Real-Time Outing Intelligence · ≥ 3.0★ Verified
            </div>

            <button
              type="button"
              onClick={() => onEnter()}
              className="px-4 py-1.5 rounded-full text-xs font-semibold text-white/75 hover:text-white border border-white/15 hover:border-white/35 transition cursor-pointer"
            >
              Skip Intro →
            </button>
          </motion.div>

          {/* Centerpiece Animated Typography & Emblem */}
          <div className="relative z-10 max-w-4xl mx-auto text-center space-y-6 my-auto">
            <motion.div
              initial={{ scale: 0.75, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="mx-auto w-16 h-16 rounded-3xl bg-gradient-to-tr from-[#D94E5C] via-[#E89B3C] to-[#08D9D6] p-[1px] shadow-[0_0_50px_rgba(232,155,60,0.35)]"
            >
              <div className="w-full h-full rounded-[23px] bg-[#0B0D16] flex items-center justify-center">
                <motion.div
                  animate={{ rotate: [0, 18, -12, 0] }}
                  transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                >
                  <Compass className="w-8 h-8 text-amber-300" />
                </motion.div>
              </div>
            </motion.div>

            <div className="overflow-hidden">
              <motion.h1
                initial={{ y: '100%', opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.8, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
                className="font-editorial text-6xl sm:text-8xl lg:text-[7rem] leading-[0.95] tracking-tight"
              >
                Whereto<span className="text-amber-400 italic">.</span>
              </motion.h1>
            </div>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.35 }}
              className="text-sm sm:text-lg text-white/75 max-w-xl mx-auto leading-relaxed"
            >
              Aesthetic places, live weather vibes, hidden gems & smart squad budgets across every{' '}
              <span className="text-white font-semibold">State, District & City</span>.
            </motion.p>

            {/* Live Cycling City + Vibe Ticker */}
            <div className="h-9 flex items-center justify-center">
              <AnimatePresence mode="wait">
                <motion.div
                  key={active.city}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.28 }}
                  className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/[0.08] border border-white/15 text-xs font-mono-tech"
                >
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-amber-300 font-bold">{active.city}</span>
                  <span className="text-white/40">·</span>
                  <span className="text-white/80">{active.mood}</span>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Primary CTA Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.5 }}
              className="flex flex-wrap items-center justify-center gap-3 pt-2"
            >
              <button
                type="button"
                onClick={() => onEnter('jaipur')}
                className="group px-7 py-3.5 rounded-full bg-gradient-to-r from-[#D94E5C] via-[#E89B3C] to-[#F4A261] text-white font-bold text-sm shadow-[0_12px_40px_rgba(217,78,92,0.4)] hover:scale-[1.03] active:scale-[0.98] transition flex items-center gap-2 cursor-pointer"
              >
                Enter Whereto
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>

              <button
                type="button"
                onClick={() => onEnter(undefined, true)}
                className="px-6 py-3.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/20 text-white font-semibold text-sm backdrop-blur-md transition flex items-center gap-2 cursor-pointer"
              >
                <Globe2 className="w-4 h-4 text-cyan-300" />
                Explore Live States & Cities Map
              </button>
            </motion.div>
          </div>

          {/* Bottom Progress Bar */}
          <div className="relative z-10 max-w-md mx-auto w-full space-y-2">
            <div className="flex justify-between text-[10px] font-mono-tech uppercase tracking-widest text-white/45">
              <span>{paused ? 'Paused on hover' : 'Launching live experience'}</span>
              <span>No gatekeeping · 3.0★+</span>
            </div>
            <div className="h-1 w-full rounded-full bg-white/10 overflow-hidden">
              <motion.div
                initial={{ width: '0%' }}
                animate={{ width: paused ? undefined : '100%' }}
                transition={{ duration: 3.5, ease: 'linear' }}
                className="h-full bg-gradient-to-r from-[#D94E5C] via-[#E89B3C] to-[#08D9D6]"
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
