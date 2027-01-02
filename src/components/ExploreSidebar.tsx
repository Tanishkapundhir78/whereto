import React from 'react';
import {
  Activity,
  BookOpen,
  Calendar,
  Camera,
  ChevronLeft,
  ChevronRight,
  Clock,
  CloudSun,
  Coffee,
  Compass,
  Flame,
  Gem,
  Landmark,
  MapPin,
  Mountain,
  Palette,
  ShoppingBag,
  Sparkles,
  Trees,
  Utensils,
  Wallet,
  Wine,
  X,
} from 'lucide-react';
import { BudgetTier, MoodTag, PlaceCategory } from '../../shared/types';
import { CityThemeConfig } from '../themes/cityThemes';

export interface SidebarFilterAction {
  id: string;
  label: string;
  category?: PlaceCategory | 'any';
  mood?: MoodTag | 'any';
  hiddenGemsOnly?: boolean;
  budgetTier?: BudgetTier | 'any';
  searchQuery?: string;
  focusMode?: 'list' | 'live' | 'map' | 'galaxy' | 'style';
  sortHint?: 'nearby' | 'trending' | 'quiet';
}

interface Props {
  collapsed: boolean;
  mobileOpen: boolean;
  activeId: string;
  theme: CityThemeConfig;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
  onSelect: (action: SidebarFilterAction) => void;
}

const EXPLORE_ITEMS: Array<SidebarFilterAction & { icon: React.ReactNode }> = [
  { id: 'all', label: 'Discover Everything', category: 'any', mood: 'any', hiddenGemsOnly: false, budgetTier: 'any', searchQuery: '', focusMode: 'list', icon: <Compass className="w-4 h-4" /> },
  { id: 'nearby', label: 'Nearby Places', sortHint: 'nearby', focusMode: 'map', icon: <MapPin className="w-4 h-4" /> },
  { id: 'trending', label: 'Trending Experiences', sortHint: 'trending', focusMode: 'list', icon: <Flame className="w-4 h-4" /> },
  { id: 'hidden-gems', label: 'Hidden Gems', hiddenGemsOnly: true, focusMode: 'list', icon: <Gem className="w-4 h-4" /> },
];

const CATEGORY_ITEMS: Array<SidebarFilterAction & { icon: React.ReactNode }> = [
  { id: 'cat-history', label: 'Historical Places', category: 'any', mood: 'any', budgetTier: 'any', hiddenGemsOnly: false, searchQuery: 'historical', focusMode: 'list', icon: <Landmark className="w-4 h-4" /> },
  { id: 'cat-cafes', label: 'Cafés & Coffee', category: 'cafe', mood: 'any', budgetTier: 'any', hiddenGemsOnly: false, searchQuery: '', focusMode: 'list', icon: <Coffee className="w-4 h-4" /> },
  { id: 'cat-restaurants', label: 'Restaurants', category: 'eatery', mood: 'any', budgetTier: 'any', hiddenGemsOnly: false, searchQuery: '', focusMode: 'list', icon: <Utensils className="w-4 h-4" /> },
  { id: 'cat-parks', label: 'Parks & Gardens', category: 'viewpoint', mood: 'any', budgetTier: 'any', hiddenGemsOnly: false, searchQuery: '', focusMode: 'list', icon: <Trees className="w-4 h-4" /> },
  { id: 'cat-shopping', label: 'Shopping & Markets', category: 'any', mood: 'any', budgetTier: 'any', hiddenGemsOnly: false, searchQuery: 'old city', focusMode: 'list', icon: <ShoppingBag className="w-4 h-4" /> },
  { id: 'cat-museums', label: 'Museums & Galleries', category: 'gallery', mood: 'any', budgetTier: 'any', hiddenGemsOnly: false, searchQuery: '', focusMode: 'list', icon: <Palette className="w-4 h-4" /> },
  { id: 'cat-religious', label: 'Heritage & Culture', category: 'any', mood: 'artsy', budgetTier: 'any', hiddenGemsOnly: false, searchQuery: '', focusMode: 'list', icon: <Sparkles className="w-4 h-4" /> },
  { id: 'cat-adventure', label: 'Adventure & Outdoor', category: 'any', mood: 'thrill', budgetTier: 'any', hiddenGemsOnly: false, searchQuery: '', focusMode: 'list', icon: <Mountain className="w-4 h-4" /> },
  { id: 'cat-viewpoints', label: 'Scenic Viewpoints', category: 'viewpoint', mood: 'any', budgetTier: 'any', hiddenGemsOnly: false, searchQuery: '', focusMode: 'list', icon: <Camera className="w-4 h-4" /> },
  { id: 'cat-cultural', label: 'Cultural Experiences', category: 'any', mood: 'artsy', budgetTier: 'any', hiddenGemsOnly: false, searchQuery: '', focusMode: 'list', icon: <BookOpen className="w-4 h-4" /> },
  { id: 'cat-entertainment', label: 'Evening & Nightlife', category: 'nightlife', mood: 'any', budgetTier: 'any', hiddenGemsOnly: false, searchQuery: '', focusMode: 'list', icon: <Wine className="w-4 h-4" /> },
  { id: 'cat-aesthetic', label: 'Aesthetic Places', category: 'any', mood: 'main-character', budgetTier: 'any', hiddenGemsOnly: false, searchQuery: '', focusMode: 'list', icon: <Sparkles className="w-4 h-4" /> },
];

const SMART_ITEMS: Array<SidebarFilterAction & { icon: React.ReactNode }> = [
  { id: 'smart-mood', label: 'Explore by Mood', focusMode: 'galaxy', icon: <Sparkles className="w-4 h-4" /> },
  { id: 'smart-budget', label: 'Explore by Budget', budgetTier: 'pocket', focusMode: 'list', icon: <Wallet className="w-4 h-4" /> },
  { id: 'smart-weather', label: 'Explore by Weather', focusMode: 'live', icon: <CloudSun className="w-4 h-4" /> },
  { id: 'smart-time', label: 'By Available Time', focusMode: 'list', icon: <Clock className="w-4 h-4" /> },
  { id: 'smart-quiet', label: 'Less Crowded Places', sortHint: 'quiet', hiddenGemsOnly: true, focusMode: 'list', icon: <Activity className="w-4 h-4" /> },
  { id: 'smart-style', label: 'Style My Day', focusMode: 'style', icon: <Calendar className="w-4 h-4" /> },
];

export const ExploreSidebar: React.FC<Props> = ({
  collapsed,
  mobileOpen,
  activeId,
  theme,
  onToggleCollapse,
  onCloseMobile,
  onSelect,
}) => {
  const renderGroup = (title: string, items: Array<SidebarFilterAction & { icon: React.ReactNode }>) => (
    <div className="space-y-1">
      {!collapsed && (
        <div className={`px-3 pb-1 text-[10px] font-mono-tech uppercase tracking-[0.14em] font-bold ${theme.textMuted}`}>
          {title}
        </div>
      )}
      {items.map((item) => {
        const active = activeId === item.id;
        return (
          <button
            key={item.id}
            type="button"
            title={item.label}
            onClick={() => {
              onSelect(item);
              onCloseMobile();
            }}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
              active
                ? 'bg-[#26354A] text-[#FAF9F6] shadow-sm'
                : `${theme.textPrimary} hover:bg-black/6 dark:hover:bg-white/10`
            } ${collapsed ? 'justify-center px-2' : ''}`}
          >
            <span className={active ? 'text-[#F6EDC9]' : 'text-[var(--wt-accent-text)]'}>
              {item.icon}
            </span>
            {!collapsed && <span className="truncate">{item.label}</span>}
          </button>
        );
      })}
    </div>
  );

  const sidebarContent = (
    <div className="flex flex-col h-full gap-4 py-4 px-2.5 overflow-y-auto">
      <div className="flex items-center justify-between px-1.5">
        {!collapsed && (
          <span className={`text-xs font-mono-tech uppercase tracking-wider font-bold ${theme.textMuted}`}>
            Discover
          </span>
        )}
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className={`hidden md:inline-flex p-1.5 rounded-full border cursor-pointer ${theme.border} hover:opacity-80`}
        >
          {collapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close menu"
          className={`md:hidden p-1.5 rounded-full border cursor-pointer ${theme.border}`}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {renderGroup('Explore', EXPLORE_ITEMS)}
      <div className={`border-t ${theme.border}`} />
      {renderGroup('Categories', CATEGORY_ITEMS)}
      <div className={`border-t ${theme.border}`} />
      {renderGroup('Smart Discovery', SMART_ITEMS)}
    </div>
  );

  return (
    <>
      {/* Desktop Collapsible Left Sidebar */}
      <aside
        aria-label="Category navigation"
        className={`hidden md:block shrink-0 sticky top-[69px] h-[calc(100vh-69px)] border-r transition-all duration-200 ${theme.surface} ${theme.border} ${
          collapsed ? 'w-16' : 'w-56 lg:w-60'
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-[#0B1020]/55 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <aside
            aria-label="Mobile category navigation"
            className={`relative z-10 w-64 max-w-[82vw] h-full border-r shadow-2xl ${theme.surfaceElevated} ${theme.border}`}
          >
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
};
