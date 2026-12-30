import React from 'react';
import { WeatherCondition } from '../../shared/types';
import { CityAtmosphere } from '../themes/cityThemes';

interface Props {
  atmosphere: CityAtmosphere;
  colorMode: 'light' | 'dark';
  weather: WeatherCondition;
}

/**
 * Lightweight, GPU-composited animated city-responsive background.
 * Uses floating blurred colour orbs, slow ambient drift, and tasteful city/weather cues
 * while respecting prefers-reduced-motion and never blocking clicks.
 */
export const AnimatedCityBackground: React.FC<Props> = ({
  atmosphere,
  colorMode,
  weather,
}) => {
  const isDark = colorMode === 'dark';
  const showSnow = atmosphere.themeName === 'Mountain Escape' || weather === 'chilly';
  const showRain = weather === 'rainy';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0 transition-colors duration-700"
      style={{
        backgroundColor: isDark ? atmosphere.pageBgDarkHex : atmosphere.pageBgHex,
      }}
    >
      {/* City-specific full-screen destination photograph carried across the entire app */}
      {atmosphere.heroPhoto && (
        <img
          key={atmosphere.heroPhoto}
          src={atmosphere.heroPhoto}
          alt=""
          className="absolute inset-0 w-full h-full object-cover scale-105 wt-bg-drift transition-opacity duration-700"
          style={{ opacity: isDark ? 0.24 : 0.22 }}
          loading="eager"
          decoding="async"
        />
      )}

      {/* Slowly moving gradient mesh backdrop */}
      <div
        className="absolute -inset-[20%] wt-bg-drift opacity-90 transition-all duration-700"
        style={{
          backgroundImage: isDark
            ? atmosphere.overlayDarkGradient
            : atmosphere.overlayGradient,
        }}
      />

      {/* Floating colour orb 1 */}
      <div
        className="absolute -top-24 -left-24 w-[28rem] h-[28rem] rounded-full blur-3xl wt-orb-float-slow transition-colors duration-700"
        style={{
          backgroundColor: atmosphere.orbColors[0],
          opacity: isDark ? 0.34 : 0.42,
        }}
      />

      {/* Floating colour orb 2 */}
      <div
        className="absolute top-[22%] -right-28 w-[32rem] h-[32rem] rounded-full blur-3xl wt-orb-float-rev transition-colors duration-700"
        style={{
          backgroundColor: atmosphere.orbColors[1],
          opacity: isDark ? 0.28 : 0.38,
        }}
      />

      {/* Floating colour orb 3 */}
      <div
        className="absolute -bottom-32 left-[28%] w-[30rem] h-[30rem] rounded-full blur-3xl wt-orb-float-slow transition-colors duration-700"
        style={{
          backgroundColor: atmosphere.orbColors[2],
          opacity: isDark ? 0.26 : 0.34,
        }}
      />

      {/* Subtle architectural / dot lattice texture */}
      <div
        className="absolute inset-0 opacity-[0.045]"
        style={{
          backgroundImage: isDark
            ? 'radial-gradient(#FAF9F6 1px, transparent 1px)'
            : 'radial-gradient(#26354A 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />

      {/* Gentle seasonal particles (snowfall for Manali / chilly, rain streaks for rainy weather) */}
      {showSnow && (
        <div className="absolute inset-0 overflow-hidden">
          {[8, 19, 31, 44, 57, 68, 79, 91].map((leftPct, i) => (
            <span
              key={leftPct}
              className="absolute top-[-10px] w-2 h-2 rounded-full bg-white/75 wt-snow-fall"
              style={{
                left: `${leftPct}%`,
                animationDelay: `${i * 1.1}s`,
                animationDuration: `${9 + (i % 4) * 2}s`,
              }}
            />
          ))}
        </div>
      )}

      {showRain && (
        <div className="absolute inset-0 overflow-hidden opacity-25">
          {[10, 22, 34, 48, 61, 73, 86].map((leftPct, i) => (
            <span
              key={leftPct}
              className="absolute top-[-40px] w-[1.5px] h-10 bg-sky-500/70 rounded-full wt-rain-fall"
              style={{
                left: `${leftPct}%`,
                animationDelay: `${i * 0.35}s`,
                animationDuration: `${1.4 + (i % 3) * 0.3}s`,
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
};
