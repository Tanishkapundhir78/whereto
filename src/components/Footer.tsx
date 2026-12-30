import React from 'react';
import { ArrowUp, Check, Copy } from 'lucide-react';
import { CityMeta } from '../../shared/types';
import { CityThemeConfig } from '../themes/cityThemes';

export type FooterInfoPage = 'about' | 'contact' | 'privacy' | 'terms';

interface Props {
  city: CityMeta;
  theme: CityThemeConfig;
  shareableSiteUrl: string;
  siteLinkCopied: boolean;
  onCopySiteLink: () => void;
  onAction: (
    action:
      | 'explore'
      | 'hidden-gems'
      | 'plan-evening'
      | 'surprise'
      | 'map'
      | 'saved'
      | 'trips'
      | 'group'
      | 'outfit'
      | 'profile'
      | 'support'
      | FooterInfoPage
  ) => void;
}

export const Footer: React.FC<Props> = ({
  city,
  theme,
  shareableSiteUrl,
  siteLinkCopied,
  onCopySiteLink,
  onAction,
}) => {
  const year = new Date().getFullYear();

  return (
    <footer
      className="rounded-[var(--wt-radius-panel)] border p-6 sm:p-10 text-[#FAF9F6] shadow-xl space-y-8"
      style={{
        backgroundColor: theme.atmosphere.footerBgHex,
        borderColor: 'rgba(250,249,246,0.16)',
      }}
    >
      {/* Share Strip */}
      <div className="pb-6 border-b border-white/15 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="font-editorial text-2xl sm:text-3xl">
            Share {city.name} with your people
            <span style={{ color: theme.atmosphere.footerAccentHex }}>.</span>
          </div>
          <p className="text-sm text-white/75 mt-0.5">
            Theme: {theme.atmosphere.themeName} — {theme.atmosphere.taglineNote}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <input
            readOnly
            value={shareableSiteUrl}
            aria-label="Shareable site URL"
            className="flex-1 md:w-64 px-3.5 py-2 rounded-full border border-white/25 text-xs font-mono-tech bg-white/10 text-[#FAF9F6]"
          />
          <button
            type="button"
            onClick={onCopySiteLink}
            className="px-4 py-2 rounded-full font-bold text-xs flex items-center gap-1.5 cursor-pointer text-[#1F2B3D]"
            style={{ backgroundColor: theme.atmosphere.footerAccentHex }}
          >
            {siteLinkCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {siteLinkCopied ? 'Copied' : 'Copy Link'}
          </button>
        </div>
      </div>

      {/* 4-Column Professional Footer */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 text-sm">
        {/* Column 1: About WhereTo */}
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-white/15 border border-white/25 flex items-center justify-center">
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: theme.atmosphere.footerAccentHex }}
              />
            </div>
            <span className="font-editorial text-2xl tracking-tight">
              WhereTo<span style={{ color: theme.atmosphere.footerAccentHex }}>.</span>
            </span>
          </div>
          <p className="text-xs leading-relaxed text-white/80">
            WhereTo helps you decide where to go, eat, and unwind right now—matching verified
            3.0★+ destinations to your location, live weather, mood, budget, and time window.
          </p>
          <p
            className="text-xs font-semibold italic"
            style={{ color: theme.atmosphere.footerAccentHex }}
          >
            Discover places. Find your vibe. Make memories.
          </p>
        </div>

        {/* Column 2: Explore */}
        <div className="space-y-3">
          <h3 className="text-xs font-mono-tech uppercase tracking-wider font-bold text-white/60">
            Explore
          </h3>
          <ul className="space-y-2 text-xs text-white/85">
            <li>
              <button type="button" onClick={() => onAction('explore')} className="hover:text-white underline-offset-4 hover:underline cursor-pointer">
                Discover Places
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onAction('hidden-gems')} className="hover:text-white underline-offset-4 hover:underline cursor-pointer">
                Hidden Gems
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onAction('plan-evening')} className="hover:text-white underline-offset-4 hover:underline cursor-pointer">
                Plan My Evening
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onAction('surprise')} className="hover:text-white underline-offset-4 hover:underline cursor-pointer">
                Surprise Me
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onAction('map')} className="hover:text-white underline-offset-4 hover:underline cursor-pointer">
                Map Explorer
              </button>
            </li>
          </ul>
        </div>

        {/* Column 3: Your Experience */}
        <div className="space-y-3">
          <h3 className="text-xs font-mono-tech uppercase tracking-wider font-bold text-white/60">
            Your Experience
          </h3>
          <ul className="space-y-2 text-xs text-white/85">
            <li>
              <button type="button" onClick={() => onAction('saved')} className="hover:text-white underline-offset-4 hover:underline cursor-pointer">
                Saved Places
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onAction('trips')} className="hover:text-white underline-offset-4 hover:underline cursor-pointer">
                My Trips & Memory Map
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onAction('group')} className="hover:text-white underline-offset-4 hover:underline cursor-pointer">
                Group Planning
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onAction('outfit')} className="hover:text-white underline-offset-4 hover:underline cursor-pointer">
                Outfit Recommendations
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onAction('profile')} className="hover:text-white underline-offset-4 hover:underline cursor-pointer">
                My Profile
              </button>
            </li>
          </ul>
        </div>

        {/* Column 4: Information */}
        <div className="space-y-3">
          <h3 className="text-xs font-mono-tech uppercase tracking-wider font-bold text-white/60">
            Information
          </h3>
          <ul className="space-y-2 text-xs text-white/85">
            <li>
              <button type="button" onClick={() => onAction('about')} className="hover:text-white underline-offset-4 hover:underline cursor-pointer">
                About Us
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onAction('contact')} className="hover:text-white underline-offset-4 hover:underline cursor-pointer">
                Contact Us
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onAction('privacy')} className="hover:text-white underline-offset-4 hover:underline cursor-pointer">
                Privacy Policy
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onAction('terms')} className="hover:text-white underline-offset-4 hover:underline cursor-pointer">
                Terms and Conditions
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onAction('support')} className="hover:text-white underline-offset-4 hover:underline cursor-pointer">
                Help and Support
              </button>
            </li>
          </ul>
        </div>
      </div>

      {/* Bottom Legal / Closing Row */}
      <div className="pt-6 border-t border-white/15 flex flex-wrap items-center justify-between gap-4 text-xs text-white/75">
        <div>
          © {year} WhereTo. Built for curious explorers discovering real local experiences.
        </div>

        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-white/25 font-semibold text-[#FAF9F6] hover:bg-white/10 cursor-pointer"
        >
          <ArrowUp className="w-3.5 h-3.5" />
          Back to top
        </button>
      </div>
    </footer>
  );
};
