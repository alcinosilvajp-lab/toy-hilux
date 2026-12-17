import React, { useEffect, useRef } from 'react';
import { HILUX_COLORS, HiluxColor, VFX_CINEMA_FRAMES } from '../types/launcher';

interface HiluxCinemaVideoPlayerProps {
  direction: 'toMonster' | 'toHilux';
  hiluxColor: HiluxColor;
  customStockUrl?: string;
  customMonsterUrl?: string;
  onComplete: () => void;
}

interface CinemaBeat {
  src: string;
  start: number; // normalized [0..1]
  end: number;
  zoomFrom: number;
  zoomTo: number;
  panXFrom: number;
  panXTo: number;
  panYFrom: number;
  panYTo: number;
  tiltFrom: number; // radians
  tiltTo: number;
  shakeAt?: number;
  shakePower?: number;
  flareColor?: string;
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  hue: number;
}

interface RainStreak {
  x: number;
  y: number;
  len: number;
  speed: number;
  alpha: number;
}

// Preload live-action IMAX frames once at module level so double-tap playback starts instantly
const IMAGE_CACHE = new Map<string, HTMLImageElement>();

function preloadImage(url: string): HTMLImageElement {
  const existing = IMAGE_CACHE.get(url);
  if (existing) return existing;
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.src = url;
  IMAGE_CACHE.set(url, img);
  return img;
}

Object.values(VFX_CINEMA_FRAMES).forEach(preloadImage);
HILUX_COLORS.forEach((c) => preloadImage(c.imageUrl));

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - clamp01(t), 3);
}

function drawCoverFrame(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cw: number,
  ch: number,
  zoom: number,
  panX: number,
  panY: number,
  tiltRad: number,
  alpha: number
) {
  if (!img.complete || img.naturalWidth === 0 || alpha <= 0.005) return;

  const imgAspect = img.naturalWidth / img.naturalHeight;
  const canvasAspect = cw / ch;
  let drawW = cw;
  let drawH = ch;
  if (imgAspect > canvasAspect) {
    drawH = ch;
    drawW = ch * imgAspect;
  } else {
    drawW = cw;
    drawH = cw / imgAspect;
  }

  ctx.save();
  ctx.globalAlpha = clamp01(alpha);
  ctx.translate(cw * 0.5 + panX * cw, ch * 0.5 + panY * ch);
  ctx.rotate(tiltRad);
  ctx.scale(zoom, zoom);
  ctx.drawImage(img, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
  ctx.restore();
}

export const HiluxCinemaVideoPlayer: React.FC<HiluxCinemaVideoPlayerProps> = ({
  direction,
  hiluxColor,
  customStockUrl,
  customMonsterUrl,
  onComplete,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const colorMeta = HILUX_COLORS.find((c) => c.id === hiluxColor) || HILUX_COLORS[0];
    const stockSrc = customStockUrl || colorMeta.imageUrl;
    const finalRealCarSrc = customMonsterUrl || VFX_CINEMA_FRAMES.realCar;

    // 6-Shot Live-Action Blockbuster Video Sequence (4.2s forward / 3.2s reverse)
    const forwardBeats: CinemaBeat[] = [
      {
        src: VFX_CINEMA_FRAMES.launch,
        start: 0.0,
        end: 0.21,
        zoomFrom: 1.04,
        zoomTo: 1.18,
        panXFrom: -0.02,
        panXTo: 0.03,
        panYFrom: 0.01,
        panYTo: -0.02,
        tiltFrom: -0.015,
        tiltTo: 0.022,
        shakeAt: 0.06,
        shakePower: 9,
        flareColor: 'rgba(255, 130, 45, 0.55)',
      },
      {
        src: VFX_CINEMA_FRAMES.split,
        start: 0.17,
        end: 0.42,
        zoomFrom: 1.16,
        zoomTo: 1.03,
        panXFrom: 0.02,
        panXTo: -0.02,
        panYFrom: -0.02,
        panYTo: 0.02,
        tiltFrom: 0.028,
        tiltTo: -0.018,
        shakeAt: 0.26,
        shakePower: 12,
        flareColor: 'rgba(255, 70, 30, 0.65)',
      },
      {
        src: VFX_CINEMA_FRAMES.slam,
        start: 0.38,
        end: 0.64,
        zoomFrom: 1.02,
        zoomTo: 1.17,
        panXFrom: -0.015,
        panXTo: 0.01,
        panYFrom: -0.03,
        panYTo: 0.02,
        tiltFrom: -0.02,
        tiltTo: 0.012,
        shakeAt: 0.44,
        shakePower: 18, // Thunderous 3-point knee-drop ground slam!
        flareColor: 'rgba(235, 10, 30, 0.78)',
      },
      {
        src: VFX_CINEMA_FRAMES.titan,
        start: 0.6,
        end: 0.81,
        zoomFrom: 1.14,
        zoomTo: 1.02,
        panXFrom: 0,
        panXTo: 0,
        panYFrom: 0.03,
        panYTo: -0.02,
        tiltFrom: 0.01,
        tiltTo: 0,
        shakeAt: 0.64,
        shakePower: 8,
        flareColor: 'rgba(56, 189, 248, 0.65)',
      },
      {
        src: VFX_CINEMA_FRAMES.morphCar,
        start: 0.77,
        end: 0.93,
        zoomFrom: 1.05,
        zoomTo: 1.14,
        panXFrom: 0.015,
        panXTo: -0.01,
        panYFrom: 0,
        panYTo: 0,
        tiltFrom: -0.012,
        tiltTo: 0,
        shakeAt: 0.84,
        shakePower: 14, // Heavy mechanical suspension lock onto wet asphalt!
        flareColor: 'rgba(255, 245, 230, 0.7)',
      },
      {
        src: finalRealCarSrc,
        start: 0.89,
        end: 1.0,
        zoomFrom: 1.08,
        zoomTo: 1.01,
        panXFrom: 0,
        panXTo: 0,
        panYFrom: 0,
        panYTo: 0,
        tiltFrom: 0,
        tiltTo: 0,
        flareColor: 'rgba(235, 10, 30, 0.35)',
      },
    ];

    const reverseBeats: CinemaBeat[] = [
      {
        src: VFX_CINEMA_FRAMES.morphCar,
        start: 0.0,
        end: 0.3,
        zoomFrom: 1.02,
        zoomTo: 1.15,
        panXFrom: 0,
        panXTo: 0.02,
        panYFrom: 0,
        panYTo: -0.01,
        tiltFrom: 0,
        tiltTo: 0.015,
        shakeAt: 0.08,
        shakePower: 10,
        flareColor: 'rgba(235, 10, 30, 0.55)',
      },
      {
        src: VFX_CINEMA_FRAMES.titan,
        start: 0.25,
        end: 0.54,
        zoomFrom: 1.12,
        zoomTo: 1.02,
        panXFrom: -0.01,
        panXTo: 0.01,
        panYFrom: -0.02,
        panYTo: 0.01,
        tiltFrom: 0.015,
        tiltTo: -0.012,
        shakeAt: 0.32,
        shakePower: 11,
        flareColor: 'rgba(56, 189, 248, 0.55)',
      },
      {
        src: VFX_CINEMA_FRAMES.split,
        start: 0.49,
        end: 0.8,
        zoomFrom: 1.04,
        zoomTo: 1.16,
        panXFrom: 0.01,
        panXTo: -0.01,
        panYFrom: 0.01,
        panYTo: 0,
        tiltFrom: -0.015,
        tiltTo: 0,
        shakeAt: 0.58,
        shakePower: 12,
        flareColor: 'rgba(255, 110, 35, 0.6)',
      },
      {
        src: stockSrc,
        start: 0.74,
        end: 1.0,
        zoomFrom: 1.1,
        zoomTo: 1.0,
        panXFrom: 0,
        panXTo: 0,
        panYFrom: 0,
        panYTo: 0,
        tiltFrom: 0,
        tiltTo: 0,
        flareColor: 'rgba(255, 255, 255, 0.3)',
      },
    ];

    const beats = direction === 'toMonster' ? forwardBeats : reverseBeats;
    const loadedImgs = beats.map((b) => preloadImage(b.src));

    // Seed live cinema particles (sparks + rain streaks)
    const sparks: SparkParticle[] = Array.from({ length: 95 }, () => ({
      x: Math.random(),
      y: 0.55 + Math.random() * 0.45,
      vx: (Math.random() - 0.5) * 0.45,
      vy: -(0.22 + Math.random() * 0.65),
      life: Math.random(),
      maxLife: 0.45 + Math.random() * 0.85,
      size: 1.2 + Math.random() * 2.8,
      hue: 12 + Math.random() * 28,
    }));

    const rain: RainStreak[] = Array.from({ length: 75 }, () => ({
      x: Math.random(),
      y: Math.random(),
      len: 14 + Math.random() * 24,
      speed: 1.4 + Math.random() * 1.3,
      alpha: 0.1 + Math.random() * 0.18,
    }));

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(240, parent.clientWidth);
      const h = Math.max(180, parent.clientHeight);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    const durationMs = direction === 'toMonster' ? 4200 : 3100;
    const startMs = performance.now();
    let prevMs = startMs;
    let rafId = 0;
    let finished = false;

    const renderFrame = (nowMs: number) => {
      const dt = Math.min(0.05, (nowMs - prevMs) / 1000);
      prevMs = nowMs;

      const t = clamp01((nowMs - startMs) / durationMs);
      const parent = canvas.parentElement;
      const cw = parent ? Math.max(240, parent.clientWidth) : 420;
      const ch = parent ? Math.max(180, parent.clientHeight) : 260;

      // Dark cinema base
      ctx.fillStyle = '#050608';
      ctx.fillRect(0, 0, cw, ch);

      // Compute active camera shake from impact beats
      let shakeX = 0;
      let shakeY = 0;
      let flashAlpha = 0;
      let activeFlare = 'rgba(235, 10, 30, 0.45)';

      beats.forEach((b) => {
        if (b.shakeAt !== undefined && b.shakePower) {
          const dist = t - b.shakeAt;
          if (dist >= 0 && dist < 0.14) {
            const decay = 1 - dist / 0.14;
            const amp = b.shakePower * decay * decay;
            shakeX += Math.sin(nowMs * 0.09) * amp;
            shakeY += Math.cos(nowMs * 0.11) * amp * 0.7;
            flashAlpha = Math.max(flashAlpha, decay * 0.38);
          }
        }
        if (t >= b.start && t <= b.end && b.flareColor) {
          activeFlare = b.flareColor;
        }
      });

      ctx.save();
      ctx.translate(shakeX, shakeY);

      // Render overlapping photorealistic cinema shots with smooth optical cross-dissolve
      beats.forEach((b, idx) => {
        if (t < b.start - 0.01 || t > b.end + 0.01) return;
        const localT = clamp01((t - b.start) / Math.max(0.001, b.end - b.start));
        const eased = easeOutCubic(localT);

        // Smooth fade-in over first 18% of beat, fade-out over last 18% (except final hold)
        let alpha = 1;
        if (idx > 0 && localT < 0.22) {
          alpha = clamp01(localT / 0.22);
        }
        if (idx < beats.length - 1 && localT > 0.78) {
          alpha = Math.min(alpha, clamp01((1 - localT) / 0.22));
        }

        const zoom = b.zoomFrom + (b.zoomTo - b.zoomFrom) * eased;
        const panX = b.panXFrom + (b.panXTo - b.panXFrom) * eased;
        const panY = b.panYFrom + (b.panYTo - b.panYFrom) * eased;
        const tilt = b.tiltFrom + (b.tiltTo - b.tiltFrom) * eased;

        drawCoverFrame(ctx, loadedImgs[idx], cw, ch, zoom, panX, panY, tilt, alpha);
      });

      // Live falling diagonal rain streaks (IMAX night wet atmosphere)
      ctx.save();
      ctx.strokeStyle = 'rgba(210, 232, 255, 0.22)';
      ctx.lineWidth = 1;
      for (let i = 0; i < rain.length; i++) {
        const r = rain[i];
        r.y += r.speed * dt;
        r.x -= r.speed * 0.16 * dt;
        if (r.y > 1.05) {
          r.y = -0.05;
          r.x = Math.random() * 1.15;
        }
        const rx = r.x * cw;
        const ry = r.y * ch;
        ctx.globalAlpha = r.alpha * (1 - t * 0.45);
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - r.len * 0.18, ry + r.len);
        ctx.stroke();
      }
      ctx.restore();

      // Live glowing metallic sparks bursting across the cinema frame
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < sparks.length; i++) {
        const s = sparks[i];
        s.life += dt;
        if (s.life > s.maxLife) {
          s.life = 0;
          s.x = 0.2 + Math.random() * 0.6;
          s.y = 0.62 + Math.random() * 0.35;
          s.vx = (Math.random() - 0.5) * 0.55;
          s.vy = -(0.28 + Math.random() * 0.72);
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 0.52 * dt; // Gravity arc

        const alpha = (1 - s.life / s.maxLife) * (0.95 - t * 0.3);
        if (alpha <= 0.02) continue;

        const sx = s.x * cw;
        const sy = s.y * ch;
        ctx.strokeStyle = `hsla(${s.hue}, 100%, 66%, ${alpha})`;
        ctx.lineWidth = s.size;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx - s.vx * 18, sy - s.vy * 18);
        ctx.stroke();
      }

      // Anamorphic horizontal IMAX lens flare streak
      const flareY = ch * (0.44 + Math.sin(t * Math.PI * 2) * 0.06);
      const flareGrad = ctx.createLinearGradient(0, flareY, cw, flareY);
      flareGrad.addColorStop(0, 'rgba(0,0,0,0)');
      flareGrad.addColorStop(0.5, activeFlare);
      flareGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = flareGrad;
      ctx.globalAlpha = 0.26 + flashAlpha * 0.9;
      ctx.fillRect(0, flareY - 2, cw, 4);

      // Dynamic LED Headlight & Roof Lightbar Ignition Strobe as the real 37" Monster Hilux locks in
      if (direction === 'toMonster' && t >= 0.78) {
        const ledT = clamp01((t - 0.78) / 0.22);
        const strobe = 0.55 + 0.45 * Math.abs(Math.sin(ledT * Math.PI * 3.5));

        const drawLedPoint = (px: number, py: number, rad: number, inner: string, outer: string) => {
          const g = ctx.createRadialGradient(px, py, 0, px, py, rad);
          g.addColorStop(0, inner);
          g.addColorStop(0.45, outer);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(px, py, rad, 0, Math.PI * 2);
          ctx.fill();
        };

        ctx.globalAlpha = strobe * 0.95;
        // Twin LED Headlights (6500K White + Toyota Red Demon-Eye Halo)
        drawLedPoint(cw * 0.38, ch * 0.43, cw * 0.13, 'rgba(255,255,255,1)', 'rgba(235,10,30,0.45)');
        drawLedPoint(cw * 0.17, ch * 0.425, cw * 0.1, 'rgba(255,255,255,0.95)', 'rgba(235,10,30,0.4)');
        // Roof LED Lightbar Sweep Burst
        drawLedPoint(cw * 0.51, ch * 0.13, cw * 0.16, 'rgba(255,255,255,1)', 'rgba(185,228,255,0.48)');

        // Crisp Horizontal LED Lens Streak across headlights
        const ledBar = ctx.createLinearGradient(0, ch * 0.43, cw * 0.78, ch * 0.43);
        ledBar.addColorStop(0, 'rgba(235,10,30,0)');
        ledBar.addColorStop(0.22, 'rgba(255,255,255,0.92)');
        ledBar.addColorStop(0.48, 'rgba(255,255,255,1)');
        ledBar.addColorStop(0.75, 'rgba(235,10,30,0.55)');
        ledBar.addColorStop(1, 'rgba(235,10,30,0)');
        ctx.fillStyle = ledBar;
        ctx.fillRect(0, ch * 0.424, cw * 0.78, Math.max(3, ch * 0.016));
      }
      ctx.restore();

      // Impact optical flash burst on heavy mechanical slams
      if (flashAlpha > 0.01) {
        ctx.fillStyle = `rgba(255, 225, 200, ${flashAlpha})`;
        ctx.fillRect(0, 0, cw, ch);
      }

      ctx.restore(); // End camera shake transform

      // Cinema 2.39:1 Letterbox Bars + Subtle Vignette
      const barH = Math.round(ch * 0.065);
      ctx.fillStyle = '#050507';
      ctx.fillRect(0, 0, cw, barH);
      ctx.fillRect(0, ch - barH, cw, barH);

      // Thin Toyota Red Cinema Progress Hairline along bottom letterbox bar
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(0, ch - 3, cw, 3);
      ctx.fillStyle = '#EB0A1E';
      ctx.fillRect(0, ch - 3, cw * t, 3);

      if (t >= 1 && !finished) {
        finished = true;
        window.setTimeout(() => onCompleteRef.current(), 240);
        return;
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [direction, hiluxColor, customStockUrl, customMonsterUrl]);

  return (
    <div className="relative w-full h-full bg-black overflow-hidden">
      <canvas ref={canvasRef} className="block w-full h-full" />
      <div className="pointer-events-none absolute top-2.5 left-3 bg-[#090A0D]/85 border border-[#EB0A1E] px-2.5 py-0.5 text-[10px] font-mono-num text-white tracking-wider">
        {direction === 'toMonster'
          ? 'FILME VFX · HILUX SRV 2013 → HILUX MONSTER 37" REAL'
          : 'FILME VFX · RETORNANDO HILUX SRV 2013'}
      </div>
    </div>
  );
};
