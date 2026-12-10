import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Compass,
  Globe2,
  Layers,
  Loader2,
  MapPin,
  Maximize2,
  Minimize2,
  Search,
  Sparkles,
} from 'lucide-react';
import { CityMeta, GeoStateRegion, ScoredPlace } from '../../shared/types';
import { CityThemeConfig } from '../themes/cityThemes';

interface Props {
  cities: CityMeta[];
  geoStates: GeoStateRegion[];
  currentCity: CityMeta;
  places: ScoredPlace[];
  theme: CityThemeConfig;
  initialWorldMode?: boolean;
  onSelectCity: (slug: string) => void;
  onSelectPlace: (place: ScoredPlace) => void;
  onCityDiscovered: (city: CityMeta, message: string) => void;
}

type MapLayerMode = 'street' | 'satellite' | 'terrain';

export const RealTimeMap: React.FC<Props> = ({
  cities,
  geoStates,
  currentCity,
  places,
  theme,
  initialWorldMode = false,
  onSelectCity,
  onSelectPlace,
  onCityDiscovered,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  const [mapMode, setMapMode] = useState<'city' | 'world'>(initialWorldMode ? 'world' : 'city');
  const [layerMode, setLayerMode] = useState<MapLayerMode>('street');
  const [expanded, setExpanded] = useState(false);
  const [selectedStateId, setSelectedStateId] = useState<string>('rajasthan');
  const [pinLoading, setPinLoading] = useState(false);
  const [mapQuery, setMapQuery] = useState('');
  const [statusNote, setStatusNote] = useState<string>(
    `Showing ${places.length} verified ≥3.0★ spots in ${currentCity.name}, ${currentCity.region}`
  );

  const activeState = useMemo(
    () => geoStates.find((s) => s.id === selectedStateId) || geoStates[0] || null,
    [geoStates, selectedStateId]
  );

  // Sync selected state dropdown when currentCity changes
  useEffect(() => {
    const match = geoStates.find((s) =>
      s.places.some((p) => p.name.toLowerCase() === currentCity.name.toLowerCase())
    );
    if (match) setSelectedStateId(match.id);
  }, [currentCity.name, geoStates]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [currentCity.lat, currentCity.lng],
      zoom: initialWorldMode ? 5 : 12,
      zoomControl: false,
      attributionControl: false,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);
    const layerGroup = L.layerGroup().addTo(map);

    mapInstanceRef.current = map;
    markersLayerRef.current = layerGroup;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markersLayerRef.current = null;
      tileLayerRef.current = null;
    };
  }, []);

  // Re-measure Leaflet when map height toggles
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    const t = setTimeout(() => map.invalidateSize(), 260);
    return () => clearTimeout(t);
  }, [expanded]);

  // Update tile layer cleanly (Street OSM / Real Satellite / Terrain)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    if (layerMode === 'satellite') {
      tileLayerRef.current = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        { maxZoom: 18 }
      ).addTo(map);
    } else if (layerMode === 'terrain') {
      tileLayerRef.current = L.tileLayer(
        'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
        { maxZoom: 17, subdomains: 'abc' }
      ).addTo(map);
    } else {
      tileLayerRef.current = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        className: theme.isDark ? 'map-tiles-dark' : 'map-tiles-editorial',
      }).addTo(map);
    }
  }, [theme.isDark, layerMode]);

  const jumpToNamedPlace = async (query: string, displayLabel?: string) => {
    setPinLoading(true);
    setStatusNote(`Scanning live spots & weather for ${displayLabel || query}...`);
    try {
      const res = await fetch('/api/discovery/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cityQuery: query }),
      });
      const data = (await res.json()) as { city: CityMeta | null; message: string };
      setStatusNote(data.message);
      if (data.city) {
        onCityDiscovered(data.city, data.message);
        setMapMode('city');
      }
    } finally {
      setPinLoading(false);
    }
  };

  // Click anywhere on map -> reverse geocode State, District & City + discover spots
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const onMapClick = async (e: L.LeafletMouseEvent) => {
      const { lat, lng } = e.latlng;
      setPinLoading(true);
      setStatusNote(
        `Locating district & city at (${lat.toFixed(2)}, ${lng.toFixed(2)}) & scanning ≥3.0★ spots...`
      );

      try {
        const res = await fetch('/api/discovery/reverse', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lat, lng }),
        });
        const data = (await res.json()) as {
          city: CityMeta | null;
          addedPlaces: unknown[];
          message: string;
        };
        setStatusNote(data.message);
        if (data.city) {
          onCityDiscovered(data.city, data.message);
          setMapMode('city');
        }
      } catch {
        setStatusNote('Reverse lookup failed — try selecting a state or district above.');
      } finally {
        setPinLoading(false);
      }
    };

    map.on('click', onMapClick);
    return () => {
      map.off('click', onMapClick);
    };
  }, [onCityDiscovered]);

  // Plot markers depending on mode (All States & Districts vs Active City Spots)
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layerGroup = markersLayerRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();

    if (mapMode === 'world') {
      if (activeState) {
        map.flyTo([activeState.lat, activeState.lng], activeState.type === 'global' ? 4 : 6, {
          duration: 0.9,
        });
      } else {
        map.flyTo([22.8, 79.0], 4, { duration: 0.9 });
      }

      // Plot all States & Districts from GeoDirectory
      geoStates.forEach((state) => {
        const isSelectedState = state.id === selectedStateId;
        state.places.forEach((hub) => {
          const indexedCity = cities.find(
            (c) => c.name.toLowerCase() === hub.name.toLowerCase()
          );
          const isCurrent = indexedCity?.slug === currentCity.slug;

          const marker = L.circleMarker([hub.lat, hub.lng], {
            radius: isCurrent ? 10 : isSelectedState ? 8 : 6,
            color: '#ffffff',
            weight: 2,
            fillColor: isCurrent
              ? '#e11d48'
              : isSelectedState
                ? '#f59e0b'
                : indexedCity
                  ? '#0ea5e9'
                  : '#8b5cf6',
            fillOpacity: 0.94,
          });

          marker.bindTooltip(
            `<div style="min-width:170px">
              <strong>${hub.name}</strong> · <span style="opacity:.8">${state.name}</span><br/>
              <span style="font-size:11px;color:#cbd5e1">${hub.district}</span><br/>
              <span style="font-size:11px;color:#fbbf24">${hub.vibeNote}</span>
            </div>`,
            { direction: 'top', offset: [0, -8] }
          );

          marker.on('click', (ev) => {
            L.DomEvent.stopPropagation(ev);
            if (indexedCity) {
              onSelectCity(indexedCity.slug);
              setMapMode('city');
            } else {
              jumpToNamedPlace(`${hub.name}, ${state.name}, ${state.country}`, `${hub.name} (${hub.district})`);
            }
          });

          marker.addTo(layerGroup);
        });
      });

      // Also plot any extra custom discovered cities not in geoDirectory
      cities.forEach((c) => {
        const alreadyInGeo = geoStates.some((s) =>
          s.places.some((p) => p.name.toLowerCase() === c.name.toLowerCase())
        );
        if (alreadyInGeo) return;
        const marker = L.circleMarker([c.lat, c.lng], {
          radius: 8,
          color: '#ffffff',
          weight: 2,
          fillColor: '#10b981',
          fillOpacity: 0.95,
        });
        marker.bindTooltip(
          `<strong>${c.name}</strong> · ${c.region}<br/><span style="font-size:11px">Click to view spots</span>`,
          { direction: 'top', offset: [0, -8] }
        );
        marker.on('click', (ev) => {
          L.DomEvent.stopPropagation(ev);
          onSelectCity(c.slug);
          setMapMode('city');
        });
        marker.addTo(layerGroup);
      });
    } else {
      map.flyTo([currentCity.lat, currentCity.lng], 12, { duration: 0.85 });
      setStatusNote(
        `${places.length} verified ≥3.0★ spots in ${currentCity.name}, ${currentCity.region} · Click anywhere on map to pin another district or city`
      );

      places.forEach((place) => {
        const fill = place.isHiddenGem
          ? '#d946ef'
          : theme.isDark
            ? '#08d9d6'
            : '#e11d48';

        const marker = L.circleMarker([place.lat, place.lng], {
          radius: place.isHiddenGem ? 9 : 7.5,
          color: '#ffffff',
          weight: 2,
          fillColor: fill,
          fillOpacity: 0.95,
        });

        marker.bindTooltip(
          `<div style="min-width:170px">
            <strong>${place.name}</strong><br/>
            <span>★ ${place.rating.toFixed(1)} · ${place.neighborhood}</span><br/>
            <span style="color:#94a3b8">~${place.currencySymbol}${place.avgCostPerPerson}/head · Click for Budget</span>
          </div>`,
          { direction: 'top', offset: [0, -8] }
        );

        marker.on('click', (ev) => {
          L.DomEvent.stopPropagation(ev);
          onSelectPlace(place);
        });

        marker.addTo(layerGroup);
      });
    }
  }, [
    mapMode,
    geoStates,
    selectedStateId,
    activeState,
    cities,
    currentCity,
    places,
    theme.isDark,
    onSelectCity,
    onSelectPlace,
  ]);

  const handleMapSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mapQuery.trim()) return;
    await jumpToNamedPlace(mapQuery.trim());
    setMapQuery('');
  };

  return (
    <section
      className={`rounded-[2rem] border overflow-hidden shadow-xl transition-all ${theme.surfaceElevated} ${theme.border}`}
    >
      {/* Top Interactive State / District / City Bar */}
      <div className={`px-5 py-4 border-b space-y-3 ${theme.border}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Mode Switcher */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setMapMode('city')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                mapMode === 'city'
                  ? `${theme.accentBg} text-white shadow-sm`
                  : `${theme.border} border opacity-80 hover:opacity-100`
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              {currentCity.name} Spots ({places.length})
            </button>

            <button
              type="button"
              onClick={() => setMapMode('world')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                mapMode === 'world'
                  ? `${theme.accentBg} text-white shadow-sm`
                  : `${theme.border} border opacity-80 hover:opacity-100`
              }`}
            >
              <Globe2 className="w-3.5 h-3.5" />
              All States & Districts Map
            </button>
          </div>

          {/* Real-World Map Style Switcher (Street / Satellite / Terrain) + Expand */}
          <div className="flex items-center gap-1.5">
            <div className={`inline-flex items-center p-0.5 rounded-full border ${theme.border}`}>
              <Layers className="w-3.5 h-3.5 mx-2 opacity-60" />
              {(['street', 'satellite', 'terrain'] as MapLayerMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setLayerMode(m)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold capitalize transition cursor-pointer ${
                    layerMode === m ? `${theme.accentBg} text-white` : 'opacity-70 hover:opacity-100'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setExpanded((e) => !e)}
              title={expanded ? 'Compact map' : 'Expand map'}
              className={`p-2 rounded-full border ${theme.border} hover:opacity-80 cursor-pointer`}
            >
              {expanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Cascading State -> District/City Selector + Free Search */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
          <div className="md:col-span-3">
            <select
              aria-label="Choose State or Region"
              value={selectedStateId}
              onChange={(e) => {
                setSelectedStateId(e.target.value);
                setMapMode('world');
              }}
              className={`w-full px-3.5 py-2 rounded-full border text-xs font-semibold bg-transparent ${theme.border}`}
            >
              {geoStates.map((st) => (
                <option key={st.id} value={st.id} className="text-slate-900">
                  {st.type === 'global' ? `🌍 ${st.name}` : `📍 ${st.name} (${st.places.length})`}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4">
            <select
              aria-label="Choose District or City"
              value={currentCity.name}
              onChange={(e) => {
                const chosenName = e.target.value;
                const existing = cities.find(
                  (c) => c.name.toLowerCase() === chosenName.toLowerCase()
                );
                if (existing) {
                  onSelectCity(existing.slug);
                  setMapMode('city');
                } else if (activeState) {
                  const hub = activeState.places.find((p) => p.name === chosenName);
                  jumpToNamedPlace(
                    `${chosenName}, ${activeState.name}, ${activeState.country}`,
                    hub ? `${hub.name} (${hub.district})` : chosenName
                  );
                }
              }}
              className={`w-full px-3.5 py-2 rounded-full border text-xs font-semibold bg-transparent ${theme.border}`}
            >
              {activeState && (
                <option value="" disabled className="text-slate-900">
                  Pick District / City in {activeState.name}...
                </option>
              )}
              {activeState?.places.map((p) => (
                <option key={p.name} value={p.name} className="text-slate-900">
                  {p.name} — {p.district}
                </option>
              ))}
            </select>
          </div>

          <form onSubmit={handleMapSearch} className="md:col-span-5 flex items-center gap-2">
            <div className={`flex-1 flex items-center gap-2 px-3.5 py-2 rounded-full border ${theme.border}`}>
              <Search className="w-3.5 h-3.5 opacity-60 shrink-0" />
              <input
                value={mapQuery}
                onChange={(e) => setMapQuery(e.target.value)}
                placeholder="Type any town, district, state or country..."
                className="w-full bg-transparent text-xs outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={pinLoading || !mapQuery.trim()}
              className={`px-4 py-2 rounded-full text-xs font-bold text-white ${theme.accentBg} disabled:opacity-50 cursor-pointer`}
            >
              {pinLoading ? 'Scanning...' : 'Explore'}
            </button>
          </form>
        </div>
      </div>

      {/* Live Map Canvas */}
      <div className={`relative w-full transition-all duration-300 ${expanded ? 'h-[560px]' : 'h-[400px] sm:h-[440px]'}`}>
        <div ref={mapContainerRef} className="w-full h-full z-10" />

        {/* Floating Live Telemetry Pill */}
        <div className="pointer-events-none absolute left-4 bottom-4 right-14 z-[400] flex flex-wrap items-center gap-2">
          <div className="pointer-events-auto inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-black/75 text-white backdrop-blur-md text-xs shadow-lg border border-white/10">
            {pinLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400 shrink-0" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            )}
            <span>{statusNote}</span>
          </div>

          <div className="inline-flex items-center gap-3 px-3 py-1.5 rounded-full bg-black/70 text-white backdrop-blur-md text-[11px] border border-white/10">
            {mapMode === 'city' ? (
              <>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block" /> Top Pick
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-fuchsia-500 inline-block" /> Hidden Gem
                </span>
              </>
            ) : (
              <>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" /> Selected State
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-violet-400 inline-block" /> Discoverable District
                </span>
              </>
            )}
            <span className="hidden sm:flex items-center gap-1 opacity-80">
              <Compass className="w-3 h-3" /> Click anywhere on map
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
