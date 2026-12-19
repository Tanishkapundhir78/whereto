import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, MapPin, RotateCcw, Sparkles, Star } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onComplete: () => void;
}

const VERTEX_SHADER = /* glsl */ `
  uniform float uProgress;
  uniform float uTime;
  uniform float uFlyProgress;
  uniform float uPixelRatio;
  uniform float uIsMobile;

  attribute vec3 aRandomPos;
  attribute vec3 aTargetPos;
  attribute float aSize;
  attribute float aPhase;
  attribute float aSeed;
  attribute vec3 aColor;

  varying vec3 vColor;
  varying float vAlpha;

  float easeInOutCubic(float t) {
    return t < 0.5
      ? 4.0 * t * t * t
      : 1.0 - pow(-2.0 * t + 2.0, 3.0) / 2.0;
  }

  void main() {
    float p = easeInOutCubic(clamp(uProgress, 0.0, 1.0));
    vec3 pos = mix(aRandomPos, aTargetPos, p);

    float driftAmp = mix(0.32, 0.045, p);
    pos.x += sin(uTime * 0.7 + aPhase) * driftAmp;
    pos.y += cos(uTime * 0.55 + aPhase * 1.2) * driftAmp * 0.8;

    if (uFlyProgress > 0.001) {
      vec3 dir = normalize(pos + vec3(0.001, 0.002, 0.001));
      float burst = easeInOutCubic(uFlyProgress);
      pos += dir * (burst * (4.0 + aSeed * 8.0));
      pos.z += burst * 4.0;
    }

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float baseSize = aSize * uPixelRatio;
    float distScale = 14.0 / max(2.0, -mvPosition.z);
    gl_PointSize = clamp(baseSize * distScale, 2.0, uIsMobile > 0.5 ? 18.0 : 26.0);

    float gate = aSeed < 0.12 ? 1.0 : smoothstep(0.05, 0.6, p);
    vColor = aColor;
    vAlpha = gate * 0.58 * (1.0 - smoothstep(0.45, 1.0, uFlyProgress));
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;
    float soft = smoothstep(0.5, 0.12, d);
    gl_FragColor = vec4(vColor, soft * vAlpha);
  }
`;

const PREVIEW_CARDS = [
  {
    city: 'Jaipur · Rajasthan',
    title: 'Curious Life Coffee Roasters',
    reason: 'Cozy + sunlit courtyard + ₹480',
    rating: '4.7',
    photo: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=800&q=80',
  },
  {
    city: 'Udaipur · Rajasthan',
    title: 'Upre by 1559 AD (Lake Pichola)',
    reason: 'Golden hour + lakefront terrace + ₹950',
    rating: '4.7',
    photo: 'https://images.unsplash.com/photo-1695956353120-54ce5e91632b?auto=format&fit=crop&w=800&q=80',
  },
  {
    city: 'Goa · Konkan Coast',
    title: 'Baba Au Rhum Jungle Bakery',
    reason: 'Breezy + morning brunch + ₹750',
    rating: '4.6',
    photo: 'https://images.unsplash.com/photo-1559925393-8be0ec4767c8?auto=format&fit=crop&w=800&q=80',
  },
];

export const GalaxyIntro: React.FC<Props> = ({ isOpen, onComplete }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const resetViewRef = useRef<(() => void) | null>(null);
  const flyTriggerRef = useRef<(() => void) | null>(null);

  const [threeReady, setThreeReady] = useState(false);
  const [showContent, setShowContent] = useState(true);
  const [isLeaving, setIsLeaving] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [cardIdx, setCardIdx] = useState(0);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setIsLeaving(false);
    setShowContent(true);
    const rot = setInterval(() => {
      setCardIdx((i) => (i + 1) % PREVIEW_CARDS.length);
    }, 2600);
    return () => {
      clearInterval(rot);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || reducedMotion) return;
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let rafId = 0;
    let cleanupFn: (() => void) | null = null;

    (async () => {
      const THREE = await import('three');
      if (disposed || !container) return;

      const isMobile = window.innerWidth < 768;
      const COUNT = isMobile ? 2200 : 4800;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(
        48,
        container.clientWidth / Math.max(1, container.clientHeight),
        0.1,
        100
      );
      const INITIAL_CAM_POS = new THREE.Vector3(0, 0.3, 13.5);
      camera.position.copy(INITIAL_CAM_POS);
      camera.lookAt(0, 0, 0);

      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(dpr);
      renderer.setSize(container.clientWidth, container.clientHeight);
      renderer.setClearColor(0xfaf5ed, 0);
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      // Build an editorial 3D Compass & Arch Constellation on Warm Cream
      const randomPos = new Float32Array(COUNT * 3);
      const targetPos = new Float32Array(COUNT * 3);
      const colors = new Float32Array(COUNT * 3);
      const sizes = new Float32Array(COUNT);
      const phases = new Float32Array(COUNT);
      const seeds = new Float32Array(COUNT);

      const coral = new THREE.Color('#E05A47');
      const sandstone = new THREE.Color('#D98B48');
      const deepNavy = new THREE.Color('#1E2942');
      const sage = new THREE.Color('#6B8E78');

      const sculptureGroup = new THREE.Group();
      sculptureGroup.rotation.x = 0.2;
      sculptureGroup.rotation.y = -0.18;
      scene.add(sculptureGroup);

      for (let i = 0; i < COUNT; i++) {
        const i3 = i * 3;
        const seed = Math.random();
        seeds[i] = seed;
        phases[i] = Math.random() * Math.PI * 2;

        // Initial airy scatter
        randomPos[i3] = (Math.random() - 0.5) * 20;
        randomPos[i3 + 1] = (Math.random() - 0.5) * 14;
        randomPos[i3 + 2] = (Math.random() - 0.5) * 10;

        // Converge into concentric compass rings + floating horizon wave
        if (i < COUNT * 0.58) {
          const ringIdx = i % 3;
          const baseRadius = ringIdx === 0 ? 3.2 : ringIdx === 1 ? 4.6 : 6.0;
          const angle = (i / (COUNT * 0.58)) * Math.PI * 2 * 5 + (Math.random() - 0.5) * 0.25;
          const r = baseRadius + (Math.random() - 0.5) * 0.35;
          targetPos[i3] = Math.cos(angle) * r + 2.4;
          targetPos[i3 + 1] = Math.sin(angle) * r * 0.88;
          targetPos[i3 + 2] = Math.sin(angle * 2) * 0.8 + (Math.random() - 0.5) * 0.4;
        } else {
          // Graceful topographic wave ribbon across the light canvas
          const t = (Math.random() - 0.5) * 16;
          targetPos[i3] = t;
          targetPos[i3 + 1] = Math.sin(t * 0.45) * 1.6 + (Math.random() - 0.5) * 1.2 - 0.6;
          targetPos[i3 + 2] = Math.cos(t * 0.4) * 1.4 + (Math.random() - 0.5) * 0.8;
        }

        const c = new THREE.Color();
        const pick = Math.random();
        if (pick < 0.44) c.copy(coral);
        else if (pick < 0.72) c.copy(sandstone);
        else if (pick < 0.88) c.copy(deepNavy);
        else c.copy(sage);

        colors[i3] = c.r;
        colors[i3 + 1] = c.g;
        colors[i3 + 2] = c.b;
        sizes[i] = 2.0 + Math.random() * 2.6;
      }

      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(randomPos, 3));
      geometry.setAttribute('aRandomPos', new THREE.BufferAttribute(randomPos, 3));
      geometry.setAttribute('aTargetPos', new THREE.BufferAttribute(targetPos, 3));
      geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
      geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
      geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
      geometry.setAttribute('aScatterSeed', new THREE.BufferAttribute(seeds, 1));
      geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

      const uniforms = {
        uProgress: { value: 0 },
        uTime: { value: 0 },
        uFlyProgress: { value: 0 },
        uPixelRatio: { value: dpr },
        uIsMobile: { value: isMobile ? 1.0 : 0.0 },
      };

      const material = new THREE.ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        uniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.NormalBlending,
      });

      const points = new THREE.Points(geometry, material);
      sculptureGroup.add(points);

      let isDragging = false;
      let prevX = 0;
      let prevY = 0;
      let rotVelX = 0;
      let rotVelY = 0;
      let targetOrbitX = 0;
      let targetOrbitY = 0;
      let parallaxX = 0;
      let parallaxY = 0;
      let flying = false;
      let flyStartMs = 0;

      const onPointerDown = (e: PointerEvent) => {
        isDragging = true;
        prevX = e.clientX;
        prevY = e.clientY;
      };

      const onPointerMove = (e: PointerEvent) => {
        const nx = (e.clientX / window.innerWidth - 0.5) * 2;
        const ny = (e.clientY / window.innerHeight - 0.5) * 2;
        parallaxX = nx * 0.4;
        parallaxY = -ny * 0.25;
        if (!isDragging) return;
        const dx = e.clientX - prevX;
        const dy = e.clientY - prevY;
        prevX = e.clientX;
        prevY = e.clientY;
        rotVelY += dx * 0.002;
        rotVelX += dy * 0.0015;
      };

      const onPointerUp = () => {
        isDragging = false;
      };

      const domEl = renderer.domElement;
      domEl.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);

      resetViewRef.current = () => {
        targetOrbitX = 0;
        targetOrbitY = 0;
        rotVelX = 0;
        rotVelY = 0;
        camera.position.copy(INITIAL_CAM_POS);
        camera.lookAt(0, 0, 0);
      };

      flyTriggerRef.current = () => {
        if (flying) return;
        flying = true;
        flyStartMs = performance.now();
      };

      const onResize = () => {
        if (!container) return;
        camera.aspect = container.clientWidth / Math.max(1, container.clientHeight);
        camera.updateProjectionMatrix();
        renderer.setSize(container.clientWidth, container.clientHeight);
      };
      window.addEventListener('resize', onResize);

      let paused = document.hidden;
      const startTime = performance.now();
      let pausedOffset = 0;
      let lastHiddenAt = 0;

      const onVisibility = () => {
        if (document.hidden) {
          paused = true;
          lastHiddenAt = performance.now();
        } else {
          paused = false;
          if (lastHiddenAt > 0) pausedOffset += performance.now() - lastHiddenAt;
        }
      };
      document.addEventListener('visibilitychange', onVisibility);

      setThreeReady(true);

      const animate = (now: number) => {
        if (disposed) return;
        rafId = requestAnimationFrame(animate);
        if (paused) return;

        const elapsedSec = (now - startTime - pausedOffset) / 1000;
        uniforms.uTime.value = elapsedSec;
        uniforms.uProgress.value = Math.max(0, Math.min(1, elapsedSec / 2.8));

        targetOrbitY += rotVelY;
        targetOrbitX = Math.max(-0.45, Math.min(0.45, targetOrbitX + rotVelX));
        rotVelX *= 0.92;
        rotVelY *= 0.92;

        sculptureGroup.rotation.y = elapsedSec * 0.04 - 0.18 + targetOrbitY;
        sculptureGroup.rotation.x = 0.2 + targetOrbitX;

        if (flying) {
          const flyT = Math.min(1, (now - flyStartMs) / 650);
          uniforms.uFlyProgress.value = flyT;
          camera.position.z = INITIAL_CAM_POS.z - flyT * 7.5;
          camera.lookAt(0, 0, 0);
        } else {
          camera.position.x += (parallaxX - camera.position.x) * 0.05;
          camera.position.y += (INITIAL_CAM_POS.y + parallaxY - camera.position.y) * 0.05;
          camera.lookAt(0, 0, 0);
        }

        renderer.render(scene, camera);
      };

      rafId = requestAnimationFrame(animate);

      cleanupFn = () => {
        cancelAnimationFrame(rafId);
        domEl.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('resize', onResize);
        document.removeEventListener('visibilitychange', onVisibility);
        geometry.dispose();
        material.dispose();
        renderer.dispose();
      };
    })();

    return () => {
      disposed = true;
      cleanupFn?.();
    };
  }, [isOpen, reducedMotion]);

  if (!isOpen) return null;

  const handleEnter = () => {
    if (isLeaving) return;
    setIsLeaving(true);
    sessionStorage.setItem('whereto_intro_seen', '1');
    if (reducedMotion) {
      onComplete();
      return;
    }
    flyTriggerRef.current?.();
    setTimeout(() => {
      onComplete();
    }, 520);
  };

  const handleSkip = () => {
    sessionStorage.setItem('whereto_intro_seen', '1');
    setIsLeaving(true);
    setTimeout(() => {
      onComplete();
    }, 220);
  };

  const preview = PREVIEW_CARDS[cardIdx];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to Whereto"
      className={`fixed inset-0 z-[1200] bg-[#FAF5ED] text-[#161824] overflow-hidden select-none transition-opacity duration-300 ${
        isLeaving ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Warm Cream Ambient Glows matching the main app */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-32 -left-24 w-[34rem] h-[34rem] rounded-full bg-[#E05A47]/12 blur-3xl" />
        <div className="absolute -bottom-32 -right-24 w-[36rem] h-[36rem] rounded-full bg-[#D98B48]/14 blur-3xl" />
      </div>

      {/* Interactive Light Three.js Compass & Wave Canvas */}
      {!reducedMotion && (
        <div
          ref={containerRef}
          className={`absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing transition-opacity duration-700 ${
            threeReady ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}

      {/* Top Editorial Header matching the main app */}
      <header className="relative z-20 max-w-7xl mx-auto px-5 sm:px-8 pt-5 pb-2 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full bg-[#0B1020] flex items-center justify-center">
            <span className="w-3 h-3 rounded-full bg-[#E05A47]" />
          </div>
          <span className="font-editorial text-2xl tracking-tight">
            Whereto<span className="text-[#E05A47]">.</span>
          </span>
        </div>

        <button
          type="button"
          onClick={handleSkip}
          className="px-4 py-2 rounded-full text-xs font-semibold text-[#161824] bg-white/85 hover:bg-white border border-[#161824]/15 shadow-sm transition cursor-pointer"
        >
          Skip intro
        </button>
      </header>

      {/* Main Warm-Cream Editorial Hero Showcase */}
      <div className="relative z-20 max-w-7xl mx-auto px-5 sm:px-8 h-[calc(100%-76px)] overflow-y-auto flex items-center py-4">
        <div
          className={`w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center transition-all duration-500 ${
            showContent ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
          }`}
        >
          {/* Left Typography & Actions */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 border border-[#161824]/12 text-xs font-medium text-[#4B433F] shadow-sm">
              <Sparkles className="w-3.5 h-3.5 text-[#E05A47]" />
              Real-time place discovery across Jaipur & all of India
            </div>

            <h1 className="font-editorial text-5xl sm:text-7xl lg:text-[5.5rem] leading-[0.98] tracking-tight text-[#161824]">
              Every corner is a{' '}
              <span className="text-[#B83B2B] italic">place</span>
              <span className="text-[#E05A47]">.</span>
              <br />
              Find yours tonight.
            </h1>

            <p className="text-base sm:text-lg text-[#4B433F] max-w-xl leading-relaxed">
              Curated 3.0★+ cafes, sunset viewpoints, and hidden gems matched to your live weather, timing, mood, distance, and budget.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleEnter}
                className="group px-7 py-3.5 rounded-full bg-[#E05A47] hover:bg-[#c94836] text-white font-semibold text-sm shadow-[0_12px_32px_rgba(224,90,71,0.3)] transition transform hover:scale-[1.02] active:scale-[0.98] flex items-center gap-2 cursor-pointer"
              >
                Enter Whereto
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>

              <span className="text-xs font-mono-tech uppercase tracking-widest text-[#4B433F]/80 px-2">
                Where → To?
              </span>
            </div>
          </div>

          {/* Right Live Editorial Preview Card (Matches App's Light Cards) */}
          <div className="lg:col-span-5 hidden sm:flex justify-center lg:justify-end">
            <div
              onClick={handleEnter}
              className="cursor-pointer w-full max-w-sm rounded-[1.5rem] bg-white border border-[#161824]/12 shadow-[0_24px_60px_rgba(22,24,36,0.12)] overflow-hidden transition-transform duration-300 hover:-translate-y-1"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#EFE6D8]">
                <img
                  src={preview.photo}
                  alt={preview.title}
                  className="w-full h-full object-cover transition-all duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-[#0B1020]/85 text-[#FAF5ED]">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {preview.rating}
                  </span>
                  <span className="px-2.5 py-1 rounded-full text-xs font-mono-tech bg-white/95 text-[#161824] font-semibold">
                    Live preview
                  </span>
                </div>
              </div>

              <div className="p-5 space-y-2">
                <div className="text-xs font-mono-tech uppercase tracking-wider text-[#4B433F] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#E05A47]" />
                  {preview.city}
                </div>
                <h2 className="text-lg font-bold text-[#161824] leading-snug">
                  {preview.title}
                </h2>
                <p className="text-sm font-medium text-[#B83B2B]">
                  {preview.reason}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom-right Reset Camera Icon */}
      {!reducedMotion && (
        <button
          type="button"
          onClick={() => resetViewRef.current?.()}
          aria-label="Reset background particles"
          title="Reset view"
          className="fixed bottom-5 right-6 z-20 w-10 h-10 rounded-full bg-white/90 hover:bg-white border border-[#161824]/15 text-[#161824] shadow-sm flex items-center justify-center transition cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};
