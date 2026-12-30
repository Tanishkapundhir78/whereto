import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Globe2,
  Layers,
  Loader2,
  MapPin,
  Maximize2,
  Minimize2,
  Search,
  Sparkles,
} from 'lucide-react';
import { CityMeta, GeoStateRegion, PlaceCategory, ScoredPlace } from '../../shared/types';
import { CityThemeConfig } from '../themes/cityThemes';

interface Props {
  cities: CityMeta[];
  geoStates: GeoStateRegion[];
  currentCity: CityMeta;
  places: ScoredPlace[];
  highlightedPlaceId?: string | null;
  userCoords?: { lat: number; lng: number } | null;
  theme: CityThemeConfig;
  initialWorldMode?: boolean;
  onSelectCity: (slug: string) => void;
  onSelectPlace: (place: ScoredPlace) => void;
  onHighlightPlace: (place: ScoredPlace) => void;
  onCityDiscovered: (city: CityMeta, message: string) => void;
}

type MapLayerMode = 'street' | 'satellite' | 'terrain';

interface ClusterBucket<T> {
  lat: number;
  lng: number;
  items: T[];
}

function clusterPoints<T extends { lat: number; lng: number }>(
  items: T[],
  cellDeg: number
): ClusterBucket<T>[] {
  if (cellDeg <= 0) {
    return items.map((item) => ({ lat: item.lat, lng: item.lng, items: [item] }));
  }
  const buckets = new Map<string, T[]>();
  for (const item of items) {
    const gx = Math.floor(item.lat / cellDeg);
    const gy = Math.floor(item.lng / cellDeg);
    const key = `${gx}:${gy}`;
    const arr = buckets.get(key) || [];
    arr.push(item);
    buckets.set(key, arr);
  }
  const out: ClusterBucket<T>[] = [];
  buckets.forEach((arr) => {
    const lat = arr.reduce((s, p) => s + p.lat, 0) / arr.length;
    const lng = arr.reduce((s, p) => s + p.lng, 0) / arr.length;
    out.push({ lat, lng, items: arr });
  });
  return out;
}

export const RealTimeMap: React.FC<Props> = ({
  cities,
  geoStates,
  currentCity,
  places,
  highlightedPlaceId,
  userCoords,
  theme,
  initialWorldMode = false,
  onSelectCity,
  onSelectPlace,
  onHighlightPlace,
  onCityDiscovered,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  const [mapMode, setMapMode] = useState<'city' | 'world'>(initialWorldMode ? 'world' : 'city');
  const [layerMode, setLayerMode] = useState<MapLayerMode>('street');
  const [tilesLoading, setTilesLoading] = useState<boolean>(true);
  const [zoomLevel, setZoomLevel] = useState<number>(initialWorldMode ? 5 : 12);
  const [expanded, setExpanded] = useState(false);
  const [selectedStateId, setSelectedStateId] = useState<string>('rajasthan');
  const [mapCatFilter, setMapCatFilter] = useState<PlaceCategory | 'all'>('all');
  const [pinLoading, setPinLoading] = useState(false);
  const [mapQuery, setMapQuery] = useState('');
  const [statusNote, setStatusNote] = useState<string>(
    `Showing ${places.length} spots in ${currentCity.name}, ${currentCity.region}`
  );

  const activeState = useMemo(
    () => geoStates.find((s) => s.id === selectedStateId) || geoStates[0] || null,
    [geoStates, selectedStateId]
  );

  useEffect(() => {
    const match = geoStates.find((s) =>
      s.places.some((p) => p.name.toLowerCase() === currentCity.name.toLowerCase())
    );
    if (match) setSelectedStateId(match.id);
  }, [currentCity.name, geoStates]);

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

    map.on('zoomend', () => {
      setZoomLevel(map.getZoom());
    });

    mapInstanceRef.current = map;
    markersLayerRef.current = layerGroup;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markersLayerRef.current = null;
      tileLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    const t = setTimeout(() => map.invalidateSize(), 240);
    return () => clearTimeout(t);
  }, [expanded]);

  // Tile loading + skeleton state so tiles never show as blank white with floating pins
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    setTilesLoading(true);
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    let nextLayer: L.TileLayer;
    if (layerMode === 'satellite') {
      nextLayer = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        { maxZoom: 18 }
      );
    } else if (layerMode === 'terrain') {
      nextLayer = L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
        maxZoom: 17,
        subdomains: 'abc',
      });
    } else {
      nextLayer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        className: theme.isDark ? 'map-tiles-dark' : 'map-tiles-editorial',
      });
    }

    nextLayer.on('loading', () => setTilesLoading(true));
    nextLayer.on('load', () => setTilesLoading(false));
    nextLayer.addTo(map);
    tileLayerRef.current = nextLayer;

    const safety = setTimeout(() => setTilesLoading(false), 1800);
    return () => clearTimeout(safety);
  }, [theme.isDark, layerMode]);

  const jumpToNamedPlace = async (query: string, displayLabel?: string) => {
    setPinLoading(true);
    setStatusNote(`Locating ${displayLabel || query}...`);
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

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const onMapClick = async (e: L.LeafletMouseEvent) => {
      const { lat, lng } = e.latlng;
      setPinLoading(true);
      setStatusNote(`Resolving (${lat.toFixed(2)}, ${lng.toFixed(2)})...`);
      try {
        const res = await fetch('/api/discovery/reverse', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lat, lng }),
        });
        const data = (await res.json()) as { city: CityMeta | null; message: string };
        setStatusNote(data.message);
        if (data.city) {
          onCityDiscovered(data.city, data.message);
          setMapMode('city');
        }
      } catch {
        setStatusNote('Could not reverse-locate pin.');
      } finally {
        setPinLoading(false);
      }
    };

    map.on('click', onMapClick);
    return () => {
      map.off('click', onMapClick);
    };
  }, [onCityDiscovered]);

  // Camera fly when city or mode changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    if (mapMode === 'world') {
      if (activeState) {
        map.flyTo([activeState.lat, activeState.lng], activeState.type === 'global' ? 4 : 6, {
          duration: 0.7,
        });
      } else {
        map.flyTo([22.8, 79.0], 4, { duration: 0.7 });
      }
    } else {
      map.flyTo([currentCity.lat, currentCity.lng], 12, { duration: 0.7 });
    }
  }, [mapMode, currentCity.lat, currentCity.lng, activeState]);

  // Render clustered markers + highlight sync
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layerGroup = markersLayerRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();

    if (mapMode === 'world') {
      const stateHubs = geoStates.flatMap((st) =>
        st.places.map((hub) => ({ ...hub, stateName: st.name, stateId: st.id, country: st.country }))
      );
      const cellDeg = zoomLevel <= 4 ? 2.8 : zoomLevel <= 6 ? 0.9 : 0;
      const clusters = clusterPoints(stateHubs, cellDeg);

      clusters.forEach((bucket) => {
        if (bucket.items.length > 1) {
          const icon = L.divIcon({
            className: 'wt-cluster-pin',
            html: `<span>${bucket.items.length}</span>`,
            iconSize: [34, 34],
          });
          const m = L.marker([bucket.lat, bucket.lng], { icon });
          m.bindTooltip(`${bucket.items.length} cities in this region · Click to zoom`);
          m.on('click', (ev) => {
            L.DomEvent.stopPropagation(ev);
            map.flyTo([bucket.lat, bucket.lng], Math.min(9, zoomLevel + 2), { duration: 0.5 });
          });
          m.addTo(layerGroup);
          return;
        }

        const hub = bucket.items[0];
        const indexed = cities.find((c) => c.name.toLowerCase() === hub.name.toLowerCase());
        const isCurrent = indexed?.slug === currentCity.slug;
        const marker = L.circleMarker([hub.lat, hub.lng], {
          radius: isCurrent ? 10 : 7,
          color: '#ffffff',
          weight: 2,
          fillColor: isCurrent ? '#E05A47' : '#3B82F6',
          fillOpacity: 0.95,
        });
        marker.bindTooltip(
          `<strong>${hub.name}</strong> · ${hub.stateName}<br/><span style="font-size:11px;color:#cbd5e1">${hub.district}</span>`,
          { direction: 'top', offset: [0, -8] }
        );
        marker.on('click', (ev) => {
          L.DomEvent.stopPropagation(ev);
          if (indexed) {
            onSelectCity(indexed.slug);
            setMapMode('city');
          } else {
            jumpToNamedPlace(`${hub.name}, ${hub.stateName}, ${hub.country}`, hub.name);
          }
        });
        marker.addTo(layerGroup);
      });
    } else {
      const visiblePlaces =
        mapCatFilter === 'all' ? places : places.filter((p) => p.category === mapCatFilter);
      setStatusNote(`${visiblePlaces.length} spots in ${currentCity.name} · Tap pin for details & route distance`);

      // User / starting origin marker + route connector line to highlighted spot
      if (userCoords) {
        const userPin = L.circleMarker([userCoords.lat, userCoords.lng], {
          radius: 7,
          color: '#ffffff',
          weight: 2,
          fillColor: '#10B981',
          fillOpacity: 1,
        });
        userPin.bindTooltip('Your Starting Location');
        userPin.addTo(layerGroup);

        const targetSpot = visiblePlaces.find((p) => p.id === highlightedPlaceId);
        if (targetSpot) {
          L.polyline(
            [
              [userCoords.lat, userCoords.lng],
              [targetSpot.lat, targetSpot.lng],
            ],
            { color: '#E05A47', weight: 2.5, dashArray: '6, 6', opacity: 0.85 }
          ).addTo(layerGroup);
        }
      }

      const cellDeg = zoomLevel <= 10 ? 0.045 : zoomLevel <= 11 ? 0.014 : 0;
      const clusters = clusterPoints(visiblePlaces, cellDeg);

      clusters.forEach((bucket) => {
        if (bucket.items.length > 1) {
          const icon = L.divIcon({
            className: 'wt-cluster-pin',
            html: `<span>${bucket.items.length}</span>`,
            iconSize: [32, 32],
          });
          const m = L.marker([bucket.lat, bucket.lng], { icon });
          m.bindTooltip(`${bucket.items.length} places clustered · Click to zoom`);
          m.on('click', (ev) => {
            L.DomEvent.stopPropagation(ev);
            map.flyTo([bucket.lat, bucket.lng], Math.min(15, zoomLevel + 2), { duration: 0.45 });
          });
          m.addTo(layerGroup);
          return;
        }

        const place = bucket.items[0];
        const isSelected = place.id === highlightedPlaceId;
        const fill = place.isHiddenGem ? '#C026D3' : '#E05A47';

        const marker = L.circleMarker([place.lat, place.lng], {
          radius: isSelected ? 11 : 8,
          color: isSelected ? '#FAF5ED' : '#ffffff',
          weight: isSelected ? 3 : 2,
          fillColor: fill,
          fillOpacity: 0.96,
        });

        marker.bindTooltip(
          `<div>
            <strong>${place.name}</strong><br/>
            <span>★ ${place.rating.toFixed(1)} · ${place.distanceKm} km (${place.travelTimeText}) · ~${place.currencySymbol}${place.avgCostPerPerson}</span>
          </div>`,
          { direction: 'top', offset: [0, -8] }
        );

        marker.on('click', (ev) => {
          L.DomEvent.stopPropagation(ev);
          onHighlightPlace(place);
          onSelectPlace(place);
        });

        marker.addTo(layerGroup);
      });
    }
  }, [
    mapMode,
    zoomLevel,
    geoStates,
    cities,
    currentCity,
    places,
    highlightedPlaceId,
    userCoords,
    mapCatFilter,
    onSelectCity,
    onHighlightPlace,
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
      className={`rounded-[var(--wt-radius-panel)] border overflow-hidden shadow-lg ${theme.surfaceElevated} ${theme.border}`}
    >
      {/* Map Header Controls */}
      <div className={`px-4 sm:px-5 py-3.5 border-b space-y-3 ${theme.border}`}>
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setMapMode('city')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                mapMode === 'city'
                  ? 'bg-[#E05A47] text-white'
                  : `border ${theme.border} ${theme.textMuted}`
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              {currentCity.name} ({places.length})
            </button>

            <button
              type="button"
              onClick={() => setMapMode('world')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                mapMode === 'world'
                  ? 'bg-[#E05A47] text-white'
                  : `border ${theme.border} ${theme.textMuted}`
              }`}
            >
              <Globe2 className="w-3.5 h-3.5" />
              All States & Cities
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <div className={`inline-flex items-center p-0.5 rounded-full border ${theme.border}`}>
              <Layers className="w-3.5 h-3.5 mx-2 opacity-70" />
              {(['street', 'satellite', 'terrain'] as MapLayerMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setLayerMode(m)}
                  className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize transition cursor-pointer ${
                    layerMode === m ? 'bg-[#E05A47] text-white' : theme.textMuted
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setExpanded((e) => !e)}
              aria-label={expanded ? 'Collapse map' : 'Expand map'}
              className={`p-2 rounded-full border ${theme.border} cursor-pointer`}
            >
              {expanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Cascading State -> City selector + Search */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
          <div className="md:col-span-3">
            <select
              aria-label="Choose State"
              value={selectedStateId}
              onChange={(e) => {
                setSelectedStateId(e.target.value);
                setMapMode('world');
              }}
              className={`w-full px-3.5 py-2 rounded-full border text-xs font-semibold bg-transparent ${theme.border}`}
            >
              {geoStates.map((st) => (
                <option key={st.id} value={st.id} className="text-slate-900">
                  {st.name} ({st.places.length})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4">
            <select
              aria-label="Choose City or District"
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
                  jumpToNamedPlace(`${chosenName}, ${activeState.name}, ${activeState.country}`, chosenName);
                }
              }}
              className={`w-full px-3.5 py-2 rounded-full border text-xs font-semibold bg-transparent ${theme.border}`}
            >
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
                placeholder="Jump to any Indian city or district..."
                className="w-full bg-transparent text-xs outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={pinLoading || !mapQuery.trim()}
              className="px-4 py-2 rounded-full text-xs font-bold text-white bg-[#E05A47] hover:bg-[#c94836] disabled:opacity-50 cursor-pointer"
            >
              {pinLoading ? 'Scanning...' : 'Go'}
            </button>
          </form>
        </div>

        {/* Category Filter Strip inside Map */}
        {mapMode === 'city' && (
          <div className="flex items-center gap-1.5 overflow-x-auto pt-1">
            {(['all', 'cafe', 'rooftop', 'hidden-spot', 'viewpoint', 'eatery', 'bookstore', 'gallery', 'nightlife'] as const).map(
              (cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setMapCatFilter(cat)}
                  className={`px-3 py-1 rounded-full border text-[11px] font-semibold capitalize whitespace-nowrap cursor-pointer ${
                    mapCatFilter === cat
                      ? 'bg-[#0B1020] text-[#FAF5ED] border-[#0B1020]'
                      : `${theme.border} ${theme.textMuted}`
                  }`}
                >
                  {cat === 'all' ? 'All Categories' : cat.replace('-', ' ')}
                </button>
              )
            )}
          </div>
        )}
      </div>

      {/* Live Map Canvas with Skeleton Shimmer While Tiles Load */}
      <div className={`relative w-full transition-all duration-300 ${expanded ? 'h-[520px]' : 'h-[380px] sm:h-[420px]'}`}>
        {tilesLoading && (
          <div className="pointer-events-none absolute inset-0 z-[350] bg-gradient-to-br from-[#0B1020]/30 via-[#1E293B]/20 to-[#0B1020]/30 backdrop-blur-[2px] animate-pulse flex items-center justify-center">
            <div className="px-4 py-2 rounded-full bg-[#0B1020]/85 text-[#FAF5ED] text-xs font-mono-tech flex items-center gap-2 shadow-lg">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#E05A47]" />
              Loading map tiles...
            </div>
          </div>
        )}

        <div ref={mapContainerRef} className="w-full h-full z-10" />

        {/* Legend & Status Pill */}
        <div className="pointer-events-none absolute left-3 bottom-3 right-14 z-[400] flex flex-wrap items-center gap-2">
          <div className="pointer-events-auto inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#0B1020]/90 text-[#FAF5ED] backdrop-blur-md text-xs shadow-md">
            {pinLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#E05A47]" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-[#E05A47]" />
            )}
            <span>{statusNote}</span>
          </div>

          <div className="inline-flex items-center gap-3 px-3 py-1.5 rounded-full bg-[#0B1020]/85 text-[#FAF5ED] backdrop-blur-md text-xs">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#E05A47] inline-block" /> Top Pick
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#C026D3] inline-block" /> Hidden Gem
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
