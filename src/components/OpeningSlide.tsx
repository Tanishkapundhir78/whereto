import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Compass, Globe2, MapPin, Sparkles, Star } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onEnter: (initialCitySlug?: string, openMapFocus?: boolean) => void;
}

const SLIDE_HIGHLIGHTS = [
  {
    city: 'Jaipur · Rajasthan',
    slug: 'jaipur',
    mood: 'Sandstone Jharokha Golden Hour',
    rating: '4.9★',
    photo: 'https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=800&q=80',
  },
  {
    city: 'Goa · Konkan Coast',
    slug: 'goa',
    mood: 'Cliffside Sundowners & Palm Cafes',
    rating: '4.8★',
    photo: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=800&q=80',
  },
  {
    city: 'Manali · Himachal',
    slug: 'manali',
    mood: 'Cedar Trails & Misty Bakeries',
    rating: '4.7★',
    photo: 'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=800&q=80',
  },
  {
    city: 'Udaipur · Rajasthan',
    slug: 'udaipur',
    mood: 'Lake Pichola Dusk Terraces',
    rating: '4.8★',
    photo: 'https://images.unsplash.com/photo-1695956353120-54ce5e91632b?auto=format&fit=crop&w=800&q=80',
  },
  {
    city: 'Mumbai · Maharashtra',
    slug: 'mumbai',
    mood: 'Marine Drive Midnight & Cacao Labs',
    rating: '4.9★',
    photo: 'https://images.unsplash.com/photo-1566552881560-0be862a7c445?auto=format&fit=crop&w=800&q=80',
  },
];

export const OpeningSlide: React.FC<Props> = ({ isOpen, onEnter }) => {
  const [highlightIdx, setHighlightIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const rot = setInterval(() => {
      setHighlightIdx((i) => (i + 1) % SLIDE_HIGHLIGHTS.length);
    }, 1400);
    return () => clearInterval(rot);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || paused) return;
    const timer = setTimeout(() => {
      onEnter();
    }, 4500);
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
            opacity: 0.92,
            transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] },
          }}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          className="fixed inset-0 z-[1200] bg-[#06070D] text-[#FAF6F0] flex flex-col justify-between p-6 sm:p-10 overflow-hidden select-none"
        >
          {/* Animated Ambient Mesh & Glass Backdrop */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <motion.div
              animate={{ scale: [1, 1.2, 1], x: [0, 30, 0], y: [0, -20, 0] }}
              transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -top-32 -left-24 w-[38rem] h-[38rem] rounded-full bg-gradient-to-br from-[#E04F5F]/35 via-[#E89B3C]/22 to-transparent blur-3xl"
            />
            <motion.div
              animate={{ scale: [1.1, 0.95, 1.1], x: [0, -24, 0], y: [0, 26, 0] }}
              transition={{ duration: 13, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -bottom-32 -right-24 w-[40rem] h-[40rem] rounded-full bg-gradient-to-tl from-[#08D9D6]/28 via-[#9D4EDD]/24 to-transparent blur-3xl"
            />
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 48, repeat: Infinity, ease: 'linear' }}
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[560px] h-[560px] sm:w-[820px] sm:h-[820px] rounded-full border border-white/[0.06] border-dashed"
            />
          </div>

          {/* Top Glass Header */}
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="relative z-10 flex items-center justify-between"
          >
            <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-white/[0.07] border border-white/15 backdrop-blur-xl text-[11px] font-mono-tech tracking-widest uppercase shadow-lg">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              All-India & Global Real-Time Outing Intelligence
            </div>

            <button
              type="button"
              onClick={() => onEnter()}
              className="px-4 py-2 rounded-full text-xs font-semibold text-white/80 hover:text-white bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 backdrop-blur-xl transition cursor-pointer"
            >
              Skip Intro →
            </button>
          </motion.div>

          {/* Main Split Showcase */}
          <div className="relative z-10 max-w-6xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center my-auto">
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.65 }}
                className="mx-auto lg:mx-0 w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#E04F5F] via-[#E89B3C] to-[#08D9D6] p-[1px] shadow-[0_0_45px_rgba(232,155,60,0.35)]"
              >
                <div className="w-full h-full rounded-[15px] bg-[#0B0D16]/95 backdrop-blur-xl flex items-center justify-center">
                  <Compass className="w-7 h-7 text-amber-300" />
                </div>
              </motion.div>

              <div className="overflow-hidden">
                <motion.h1
                  initial={{ y: '100%', opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.8, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
                  className="font-editorial text-6xl sm:text-8xl lg:text-[6.8rem] leading-[0.94] tracking-tight"
                >
                  Whereto<span className="text-amber-400 italic">.</span>
                </motion.h1>
              </div>

              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.25 }}
                className="text-sm sm:text-lg text-white/75 max-w-xl mx-auto lg:mx-0 leading-relaxed"
              >
                Curated <span className="text-white font-semibold">3.0★+</span> cafes, rooftops & hidden gems across{' '}
                <span className="text-amber-300 font-semibold">every state & city of India</span> — synced to your mood, live weather, time, distance & budget.
              </motion.p>

              {/* Quick City Launchers */}
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2">
                {SLIDE_HIGHLIGHTS.map((item, idx) => (
                  <button
                    key={item.slug}
                    type="button"
                    onClick={() => onEnter(item.slug)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold backdrop-blur-xl border transition cursor-pointer ${
                      idx === highlightIdx
                        ? 'bg-white/20 border-amber-300/60 text-white shadow-md'
                        : 'bg-white/[0.05] border-white/10 text-white/65 hover:text-white'
                    }`}
                  >
                    {item.city.split(' · ')[0]}
                  </button>
                ))}
              </div>

              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.4 }}
                className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-1"
              >
                <button
                  type="button"
                  onClick={() => onEnter(active.slug)}
                  className="group px-7 py-3.5 rounded-full bg-gradient-to-r from-[#E04F5F] via-[#E89B3C] to-[#F4A261] text-white font-bold text-sm shadow-[0_12px_40px_rgba(224,79,95,0.45)] hover:scale-[1.03] active:scale-[0.98] transition flex items-center gap-2 cursor-pointer"
                >
                  Explore {active.city.split(' · ')[0]}
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </button>

                <button
                  type="button"
                  onClick={() => onEnter(undefined, true)}
                  className="px-6 py-3.5 rounded-full bg-white/[0.08] hover:bg-white/[0.15] border border-white/20 text-white font-semibold text-sm backdrop-blur-xl transition flex items-center gap-2 cursor-pointer"
                >
                  <Globe2 className="w-4 h-4 text-cyan-300" />
                  Open All-India Live Map
                </button>
              </motion.div>
            </div>

            {/* Glassmorphic Floating Real-Photo Preview Card */}
            <div className="lg:col-span-5 hidden sm:flex justify-center">
              <AnimatePresence mode="wait">
                <motion.div
                  key={active.slug}
                  initial={{ opacity: 0, y: 18, scale: 0.96, rotate: -1 }}
                  animate={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
                  exit={{ opacity: 0, y: -14, scale: 0.96 }}
                  transition={{ duration: 0.45 }}
                  onClick={() => onEnter(active.slug)}
                  className="cursor-pointer relative w-full max-w-sm rounded-[2rem] overflow-hidden border border-white/20 bg-white/[0.08] backdrop-blur-2xl shadow-[0_30px_80px_rgba(0,0,0,0.65)] group"
                >
                  <div className="relative h-72 w-full overflow-hidden">
                    <img
                      src={active.photo}
                      alt={active.city}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
                    <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
                      <span className="px-3 py-1 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-xs font-bold flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        {active.rating}
                      </span>
                      <span className="px-3 py-1 rounded-full bg-emerald-400/90 text-slate-950 text-[11px] font-bold">
                        LIVE NOW
                      </span>
                    </div>
                    <div className="absolute bottom-4 left-5 right-5 space-y-1">
                      <div className="text-xs font-mono-tech text-amber-300 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        {active.city}
                      </div>
                      <div className="text-lg font-bold text-white leading-snug">
                        {active.mood}
                      </div>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* Bottom Progress Bar */}
          <div className="relative z-10 max-w-md mx-auto w-full space-y-2">
            <div className="flex justify-between text-[10px] font-mono-tech uppercase tracking-widest text-white/45">
              <span>{paused ? 'Paused — click any city above' : 'Launching live experience'}</span>
              <span>Real-time weather · GPS distance · ≥ 3.0★</span>
            </div>
            <div className="h-1 w-full rounded-full bg-white/10 overflow-hidden">
              <motion.div
                initial={{ width: '0%' }}
                animate={{ width: paused ? undefined : '100%' }}
                transition={{ duration: 4.4, ease: 'linear' }}
                className="h-full bg-gradient-to-r from-[#E04F5F] via-[#E89B3C] to-[#08D9D6]"
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
