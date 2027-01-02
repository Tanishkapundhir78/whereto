import React from 'react';
import {
  Clock,
  Coffee,
  Compass,
  Dices,
  Gem,
  Landmark,
  MapPin,
  Mountain,
  Sparkles,
  Sun,
} from 'lucide-react';
import { BudgetTier, MoodTag, PlaceCategory } from '../../shared/types';
import { CityThemeConfig } from '../themes/cityThemes';

export interface DiscoveryIntentCard {
  id: string;
  label: string;
  subtitle: string;
  photo: string;
  icon: React.ReactNode;
  apply: {
    mood?: MoodTag | 'any';
    category?: PlaceCategory | 'any';
    budgetTier?: BudgetTier | 'any';
    hiddenGemsOnly?: boolean;
    searchQuery?: string;
    openEvening?: boolean;
    surprise?: boolean;
    focusMap?: boolean;
  };
}

const PLAN_CARDS: DiscoveryIntentCard[] = [
  {
    id: 'beautiful',
    label: 'Take Me Somewhere Beautiful',
    subtitle: 'Scenic viewpoints & aesthetic spots',
    photo: 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=700&q=80',
    icon: <Sun className="w-4 h-4" />,
    apply: { mood: 'main-character', category: 'any', hiddenGemsOnly: false, searchQuery: '' },
  },
  {
    id: 'hidden',
    label: 'Show Me Hidden Gems',
    subtitle: 'Quiet local favorites away from crowds',
    photo: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=700&q=80',
    icon: <Gem className="w-4 h-4" />,
    apply: { hiddenGemsOnly: true, category: 'any', mood: 'any', searchQuery: '' },
  },
  {
    id: 'history',
    label: 'I Want to Explore History',
    subtitle: 'Forts, palaces, stepwells & museums',
    photo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/41/East_facade_Hawa_Mahal_Jaipur_from_ground_level_%28July_2022%29_-_img_01.jpg/700px-East_facade_Hawa_Mahal_Jaipur_from_ground_level_%28July_2022%29_-_img_01.jpg',
    icon: <Landmark className="w-4 h-4" />,
    apply: { searchQuery: 'historical', category: 'any', mood: 'any', hiddenGemsOnly: false },
  },
  {
    id: 'cafe',
    label: 'Find Me a Beautiful Café',
    subtitle: 'Specialty coffee, warm corners & vibes',
    photo: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=700&q=80',
    icon: <Coffee className="w-4 h-4" />,
    apply: { category: 'cafe', mood: 'any', hiddenGemsOnly: false, searchQuery: '' },
  },
  {
    id: 'peaceful',
    label: 'Somewhere Peaceful, Please',
    subtitle: 'Calm spaces to unwind & reset',
    photo: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=700&q=80',
    icon: <Sparkles className="w-4 h-4" />,
    apply: { mood: 'cozy', category: 'any', hiddenGemsOnly: false, searchQuery: '' },
  },
  {
    id: 'surprise',
    label: 'Surprise Me!',
    subtitle: 'Spin a verified unexpected gem',
    photo: 'https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=700&q=80',
    icon: <Dices className="w-4 h-4" />,
    apply: { surprise: true },
  },
  {
    id: 'adventure',
    label: 'Something Adventurous',
    subtitle: 'Ridges, hikes & bold outings',
    photo: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=700&q=80',
    icon: <Mountain className="w-4 h-4" />,
    apply: { mood: 'thrill', category: 'any', hiddenGemsOnly: false, searchQuery: '' },
  },
  {
    id: 'evening',
    label: 'Perfect Evening Out',
    subtitle: 'One-tap timed chai → sunset → dinner',
    photo: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=700&q=80',
    icon: <Clock className="w-4 h-4" />,
    apply: { openEvening: true },
  },
  {
    id: 'nearby',
    label: 'Explore Somewhere Nearby',
    subtitle: 'Live map & distances from you',
    photo: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=700&q=80',
    icon: <MapPin className="w-4 h-4" />,
    apply: { focusMap: true },
  },
];

interface Props {
  cityName: string;
  energySlider: number; // 0 = Peaceful, 100 = Energetic
  activeBudget: BudgetTier | 'any';
  theme: CityThemeConfig;
  onPickCard: (card: DiscoveryIntentCard) => void;
  onChangeEnergy: (val: number) => void;
  onSelectBudgetCard: (tier: BudgetTier | 'any') => void;
}

export const WhatsThePlanSection: React.FC<Props> = ({
  cityName,
  energySlider,
  activeBudget,
  theme,
  onPickCard,
  onChangeEnergy,
  onSelectBudgetCard,
}) => {
  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-xs font-mono-tech uppercase tracking-[0.14em] font-bold text-[var(--wt-accent-text)] flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5" />
            Effortless Discovery · {cityName}
          </div>
          <h2 className="font-editorial text-3xl sm:text-4xl mt-0.5">
            What’s the plan today?
          </h2>
        </div>

        {/* Interactive Peaceful <-> Energetic Slider */}
        <div
          className="px-4 py-2.5 rounded-2xl border flex items-center gap-3 shadow-xs"
          style={{ backgroundColor: 'var(--wt-warm-white)', borderColor: 'var(--wt-border)' }}
        >
          <span className="text-xs font-semibold text-[#224B31]">Peaceful</span>
          <input
            type="range"
            min={0}
            max={100}
            value={energySlider}
            aria-label="Mood energy slider from Peaceful to Energetic"
            onChange={(e) => onChangeEnergy(Number(e.target.value))}
            className="w-28 sm:w-36 accent-[#C97860] cursor-pointer"
          />
          <span className="text-xs font-semibold text-[#9D4E38]">Energetic</span>
        </div>
      </div>

      {/* Large Photo-Led Intent Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {PLAN_CARDS.map((card) => (
          <button
            key={card.id}
            type="button"
            onClick={() => onPickCard(card)}
            className="group relative h-36 rounded-2xl overflow-hidden text-left border border-white/50 shadow-md hover:-translate-y-1 hover:shadow-xl transition-all duration-300 cursor-pointer"
          >
            <img
              src={card.photo}
              alt={card.label}
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/82 via-black/38 to-black/15" />
            <div className="relative z-10 h-full p-4 flex flex-col justify-between text-[#FAF9F6]">
              <span className="w-8 h-8 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center border border-white/30">
                {card.icon}
              </span>
              <div>
                <div className="font-bold text-base leading-tight">{card.label}</div>
                <div className="text-xs text-white/80 mt-0.5">{card.subtitle}</div>
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* Quick Budget Pill Cards */}
      <div className="flex flex-wrap items-center gap-2">
        <span className={`text-xs font-mono-tech uppercase font-bold mr-1 ${theme.textMuted}`}>
          Budget:
        </span>
        {(
          [
            { key: 'any', label: 'Any Budget', bg: 'var(--wt-warm-white)', color: 'var(--wt-text)' },
            { key: 'pocket', label: 'Pocket (Under ₹400)', bg: 'var(--wt-sage)', color: 'var(--wt-sage-text)' },
            { key: 'mid', label: 'Mid (₹400–₹950)', bg: 'var(--wt-powder)', color: 'var(--wt-powder-text)' },
            { key: 'splurge', label: 'Premium Experience', bg: 'var(--wt-butter)', color: 'var(--wt-butter-text)' },
          ] as const
        ).map((b) => {
          const active = activeBudget === b.key;
          return (
            <button
              key={b.key}
              type="button"
              onClick={() => onSelectBudgetCard(b.key)}
              style={
                active
                  ? { backgroundColor: '#26354A', color: '#FAF9F6', borderColor: '#26354A' }
                  : { backgroundColor: b.bg, color: b.color, borderColor: 'rgba(38,53,74,0.16)' }
              }
              className="px-4 py-1.5 rounded-full border text-xs font-bold cursor-pointer transition hover:opacity-90"
            >
              {b.label}
            </button>
          );
        })}
      </div>
    </section>
  );
};
