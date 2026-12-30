import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, Sparkles, Star } from 'lucide-react';
import { MoodTag, PlaceCategory, ScoredPlace } from '../../shared/types';
import { CityThemeConfig } from '../themes/cityThemes';

interface Props {
  places: ScoredPlace[];
  cityName: string;
  activeMood: MoodTag | 'any';
  theme: CityThemeConfig;
  onSelectPlace: (place: ScoredPlace) => void;
  onSelectClusterMood?: (mood: MoodTag | 'any') => void;
}

const CATEGORY_COLORS: Record<PlaceCategory, string> = {
  cafe: '#E59A3C',
  rooftop: '#E05A47',
  bookstore: '#2A9D8F',
  gallery: '#8B5CF6',
  viewpoint: '#38BDF8',
  nightlife: '#EC4899',
  eatery: '#F97316',
  'hidden-spot': '#FACC15',
};

const MOOD_SECTOR_ANGLES: Record<MoodTag, number> = {
  cozy: 0,
  'deep-work': Math.PI * 0.25,
  artsy: Math.PI * 0.5,
  'main-character': Math.PI * 0.75,
  romantic: Math.PI,
  'chill-social': Math.PI * 1.25,
  'late-night': Math.PI * 1.5,
  thrill: Math.PI * 1.75,
};

export const VibeGalaxyView: React.FC<Props> = ({
  places,
  cityName,
  activeMood,
  theme,
  onSelectPlace,
  onSelectClusterMood,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const resetCamRef = useRef<(() => void) | null>(null);
  const [hovered, setHovered] = useState<ScoredPlace | null>(null);
  const [ready, setReady] = useState(false);

  // Position each place deterministically by vibe similarity so similar places cluster into constellations
  const starNodes = useMemo(() => {
    return places.map((place, idx) => {
      const primaryMood = place.moods[0] || 'cozy';
      const baseAngle = MOOD_SECTOR_ANGLES[primaryMood] ?? 0;
      const jitterAngle = ((idx % 5) - 2) * 0.16;
      const angle = baseAngle + jitterAngle;
      const radius = 2.6 + ((idx * 1.37) % 3.6);
      const y = (((place.hiddenGemScore % 11) - 5) * 0.26);
      return {
        place,
        x: Math.cos(angle) * radius,
        y,
        z: Math.sin(angle) * radius,
        color: CATEGORY_COLORS[place.category] || '#E05A47',
        size: 0.22 + Math.min(0.28, Math.log10(Math.max(40, place.reviewCount)) * 0.065),
        isBright:
          (activeMood === 'any' || place.moods.includes(activeMood)) &&
          place.intelligenceScore >= 65,
      };
    });
  }, [places, activeMood]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let rafId = 0;
    let cleanup: (() => void) | null = null;

    (async () => {
      const THREE = await import('three');
      if (disposed || !container) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(
        50,
        container.clientWidth / Math.max(1, container.clientHeight),
        0.1,
        120
      );
      const INITIAL_Z = 12.8;
      camera.position.set(0, 2.2, INITIAL_Z);
      camera.lookAt(0, 0, 0);

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(dpr);
      renderer.setSize(container.clientWidth, container.clientHeight);
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const group = new THREE.Group();
      scene.add(group);

      // Ambient galaxy background dust
      const dustCount = 900;
      const dustPos = new Float32Array(dustCount * 3);
      for (let i = 0; i < dustCount; i++) {
        const r = 1.5 + Math.random() * 8.5;
        const a = Math.random() * Math.PI * 2;
        dustPos[i * 3] = Math.cos(a) * r;
        dustPos[i * 3 + 1] = (Math.random() - 0.5) * 3.2;
        dustPos[i * 3 + 2] = Math.sin(a) * r;
      }
      const dustGeo = new THREE.BufferGeometry();
      dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
      const dustMat = new THREE.PointsMaterial({
        size: 0.06,
        color: theme.isDark ? '#CBD5E1' : '#4B433F',
        transparent: true,
        opacity: theme.isDark ? 0.42 : 0.28,
      });
      group.add(new THREE.Points(dustGeo, dustMat));

      // Constellation lines connecting places that share a primary vibe
      const linePositions: number[] = [];
      for (let i = 0; i < starNodes.length; i++) {
        for (let j = i + 1; j < starNodes.length; j++) {
          if (starNodes[i].place.moods[0] === starNodes[j].place.moods[0]) {
            linePositions.push(
              starNodes[i].x,
              starNodes[i].y,
              starNodes[i].z,
              starNodes[j].x,
              starNodes[j].y,
              starNodes[j].z
            );
          }
        }
      }
      if (linePositions.length > 0) {
        const lineGeo = new THREE.BufferGeometry();
        lineGeo.setAttribute(
          'position',
          new THREE.Float32BufferAttribute(linePositions, 3)
        );
        const lineMat = new THREE.LineBasicMaterial({
          color: theme.isDark ? '#64748B' : '#94A3B8',
          transparent: true,
          opacity: 0.35,
        });
        group.add(new THREE.LineSegments(lineGeo, lineMat));
      }

      // Interactive Place Stars (Mesh spheres + outer halo)
      const hitMeshes: InstanceType<typeof THREE.Mesh>[] = [];
      const sphereGeo = new THREE.SphereGeometry(1, 20, 20);

      starNodes.forEach((node) => {
        const brightness = node.isBright
          ? Math.max(0.55, node.place.intelligenceScore / 100)
          : 0.24;

        const mat = new THREE.MeshBasicMaterial({
          color: node.color,
          transparent: true,
          opacity: brightness,
        });
        const mesh = new THREE.Mesh(sphereGeo, mat);
        mesh.position.set(node.x, node.y, node.z);
        mesh.scale.setScalar(node.size);
        mesh.userData = { place: node.place };
        group.add(mesh);
        hitMeshes.push(mesh);

        // Soft outer glow halo for bright matching stars
        if (node.isBright) {
          const haloMat = new THREE.MeshBasicMaterial({
            color: node.color,
            transparent: true,
            opacity: 0.22,
          });
          const halo = new THREE.Mesh(sphereGeo, haloMat);
          halo.position.copy(mesh.position);
          halo.scale.setScalar(node.size * 2.15);
          group.add(halo);
        }
      });

      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();
      let isDragging = false;
      let movedDuringDrag = false;
      let prevX = 0;
      let prevY = 0;
      let rotY = 0;
      let rotX = 0.22;
      let velY = 0;
      let velX = 0;
      let zoomDist = INITIAL_Z;
      let pinchStartDist = 0;
      let flyTarget: { x: number; y: number; z: number } | null = null;
      const activePointers = new Map<number, { x: number; y: number }>();

      const getPointerNdc = (clientX: number, clientY: number) => {
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      };

      const onPointerDown = (e: PointerEvent) => {
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (activePointers.size === 2) {
          const pts = Array.from(activePointers.values());
          pinchStartDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          return;
        }
        isDragging = true;
        movedDuringDrag = false;
        prevX = e.clientX;
        prevY = e.clientY;
      };

      const onPointerMove = (e: PointerEvent) => {
        if (activePointers.has(e.pointerId)) {
          activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        }
        if (activePointers.size === 2) {
          const pts = Array.from(activePointers.values());
          const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          if (pinchStartDist > 0) {
            const delta = pinchStartDist - dist;
            zoomDist = Math.max(4.5, Math.min(20, zoomDist + delta * 0.03));
            pinchStartDist = dist;
          }
          return;
        }

        getPointerNdc(e.clientX, e.clientY);
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(hitMeshes, false);
        setHovered(hits.length > 0 ? (hits[0].object.userData.place as ScoredPlace) : null);

        if (!isDragging) return;
        const dx = e.clientX - prevX;
        const dy = e.clientY - prevY;
        if (Math.abs(dx) > 3 || Math.abs(dy) > 3) movedDuringDrag = true;
        prevX = e.clientX;
        prevY = e.clientY;
        velY += dx * 0.0028;
        velX += dy * 0.002;
      };

      const onPointerUp = (e: PointerEvent) => {
        activePointers.delete(e.pointerId);
        if (!movedDuringDrag && e.button === 0) {
          getPointerNdc(e.clientX, e.clientY);
          raycaster.setFromCamera(pointer, camera);
          const hits = raycaster.intersectObjects(hitMeshes, false);
          if (hits.length > 0) {
            const picked = hits[0].object.userData.place as ScoredPlace;
            const pos = new THREE.Vector3();
            hits[0].object.getWorldPosition(pos);
            flyTarget = { x: pos.x * 0.55, y: pos.y + 0.8, z: pos.z + 4.8 };
            setTimeout(() => {
              onSelectPlace(picked);
            }, 280);
          }
        }
        isDragging = false;
      };

      const onWheel = (e: WheelEvent) => {
        e.preventDefault();
        zoomDist = Math.max(4.8, Math.min(20, zoomDist + e.deltaY * 0.01));
      };

      const dom = renderer.domElement;
      dom.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      dom.addEventListener('wheel', onWheel, { passive: false });

      resetCamRef.current = () => {
        flyTarget = null;
        zoomDist = INITIAL_Z;
        rotX = 0.22;
        velX = 0;
        velY = 0;
        camera.position.set(0, 2.2, INITIAL_Z);
        camera.lookAt(0, 0, 0);
      };

      const onResize = () => {
        if (!container) return;
        camera.aspect = container.clientWidth / Math.max(1, container.clientHeight);
        camera.updateProjectionMatrix();
        renderer.setSize(container.clientWidth, container.clientHeight);
      };
      window.addEventListener('resize', onResize);

      setReady(true);
      const start = performance.now();

      const animate = (now: number) => {
        if (disposed) return;
        rafId = requestAnimationFrame(animate);
        if (document.hidden) return;

        const t = (now - start) / 1000;
        rotY += velY;
        rotX = Math.max(-0.5, Math.min(0.85, rotX + velX));
        velX *= 0.9;
        velY *= 0.9;

        group.rotation.y = t * 0.05 + rotY;
        group.rotation.x = rotX;

        if (flyTarget) {
          camera.position.x += (flyTarget.x - camera.position.x) * 0.1;
          camera.position.y += (flyTarget.y - camera.position.y) * 0.1;
          camera.position.z += (flyTarget.z - camera.position.z) * 0.1;
        } else {
          camera.position.x += (0 - camera.position.x) * 0.06;
          camera.position.y += (2.2 - camera.position.y) * 0.06;
          camera.position.z += (zoomDist - camera.position.z) * 0.08;
        }
        camera.lookAt(0, 0, 0);
        renderer.render(scene, camera);
      };

      rafId = requestAnimationFrame(animate);

      cleanup = () => {
        cancelAnimationFrame(rafId);
        dom.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        dom.removeEventListener('wheel', onWheel);
        window.removeEventListener('resize', onResize);
        dustGeo.dispose();
        dustMat.dispose();
        sphereGeo.dispose();
        renderer.dispose();
      };
    })();

    return () => {
      disposed = true;
      cleanup?.();
    };
  }, [starNodes, theme.isDark, onSelectPlace]);

  return (
    <section
      className="rounded-[var(--wt-radius-panel)] border overflow-hidden shadow-lg text-[#FAF9F6]"
      style={{ backgroundColor: '#26354A', borderColor: 'rgba(250,249,246,0.16)' }}
    >
      <div className="px-5 py-3.5 border-b border-white/15 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-bold">
          <Sparkles className="w-4 h-4 text-[#F6EDC9]" />
          <span>Vibe Galaxy · {cityName}</span>
          <span className="text-xs font-normal text-[#DCEAF5]">
            Drag to orbit, pinch/scroll to zoom, tap any star to fly in
          </span>
        </div>

        <button
          type="button"
          onClick={() => resetCamRef.current?.()}
          className="px-3 py-1.5 rounded-full border border-white/25 text-xs font-semibold flex items-center gap-1.5 text-[#FAF9F6] hover:bg-white/10 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Galaxy
        </button>
      </div>

      {/* Interactive Constellation Cluster Filter */}
      {onSelectClusterMood && (
        <div className="px-5 py-2.5 border-b border-white/15 flex items-center gap-2 overflow-x-auto">
          <span className="text-[11px] font-mono-tech uppercase tracking-wider shrink-0 text-[#DCEAF5]">
            Constellations:
          </span>
          {(
            [
              { key: 'any', label: 'All Stars' },
              { key: 'cozy', label: 'Peaceful' },
              { key: 'thrill', label: 'Adventurous' },
              { key: 'romantic', label: 'Romantic' },
              { key: 'chill-social', label: 'Social' },
              { key: 'artsy', label: 'Food & Art' },
              { key: 'main-character', label: 'Photography' },
            ] as Array<{ key: MoodTag | 'any'; label: string }>
          ).map((cluster) => (
            <button
              key={cluster.key}
              type="button"
              onClick={() => onSelectClusterMood(cluster.key)}
              className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap border cursor-pointer transition ${
                activeMood === cluster.key
                  ? 'bg-[#C97860] text-white border-[#C97860]'
                  : 'border-white/25 text-[#FAF9F6] hover:bg-white/10'
              }`}
            >
              {cluster.label}
            </button>
          ))}
        </div>
      )}

      {/* 3D Galaxy Canvas */}
      <div
        className={`relative h-[430px] sm:h-[480px] w-full ${
          theme.isDark ? 'bg-[#070B16]' : 'bg-[#F5EDE0]'
        }`}
      >
        {!ready && (
          <div className="absolute inset-0 flex items-center justify-center text-xs font-mono-tech opacity-70">
            Mapping {places.length} vibe constellations...
          </div>
        )}

        <div
          ref={containerRef}
          style={{ touchAction: 'none' }}
          className="w-full h-full cursor-grab active:cursor-grabbing"
        />

        {/* Hover Star Tooltip */}
        {hovered && (
          <div className="pointer-events-none absolute top-4 left-4 z-20 px-4 py-2.5 rounded-2xl bg-[#0B1020]/90 text-[#FAF5ED] backdrop-blur-md shadow-xl border border-white/15 max-w-xs">
            <div className="flex items-center gap-2 text-xs font-mono-tech text-amber-300">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              {hovered.rating.toFixed(1)} · {hovered.intelligenceScore}% match
            </div>
            <div className="font-bold text-sm mt-0.5">{hovered.name}</div>
            <div className="text-xs text-white/75">{hovered.summaryReason}</div>
          </div>
        )}

        {/* Category Color Legend */}
        <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-20 flex flex-wrap items-center gap-2">
          {(['cafe', 'rooftop', 'bookstore', 'gallery', 'viewpoint', 'nightlife'] as PlaceCategory[]).map(
            (cat) => (
              <span
                key={cat}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0B1020]/85 text-[#FAF5ED] text-[11px] font-medium"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: CATEGORY_COLORS[cat] }}
                />
                {cat}
              </span>
            )
          )}
        </div>
      </div>

      {/* Accessible Constellation Strip for Keyboard & Mobile Tap */}
      <div className={`px-4 py-3 border-t flex items-center gap-2 overflow-x-auto ${theme.border}`}>
        <span className={`text-xs font-mono-tech uppercase tracking-wider shrink-0 ${theme.textMuted}`}>
          Stars:
        </span>
        {places.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => onSelectPlace(p)}
            className={`px-3 py-1 rounded-full border text-xs font-medium whitespace-nowrap flex items-center gap-1.5 ${theme.border} hover:opacity-85 cursor-pointer`}
          >
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: CATEGORY_COLORS[p.category] || '#E05A47' }}
            />
            {p.name} ({p.intelligenceScore}%)
          </button>
        ))}
      </div>
    </section>
  );
};
