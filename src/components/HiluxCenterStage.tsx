import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Flame,
  Fuel,
  Gauge,
  Pause,
  Play,
  RotateCw,
  ShieldAlert,
  Thermometer,
  Zap,
} from 'lucide-react';
import {
  CanBusData,
  GearPosition,
  HILUX_360_FRAMES,
  HILUX_COLORS,
  HiluxColor,
} from '../types/launcher';
import { GrSportBadge, ToyotaEmblem } from './ToyotaIcons';
import { HiluxHeadlightLedLayer, LedEffectPhase } from './HiluxHeadlightLedLayer';

export type EngineSequenceStage = 'idle' | 'cranking' | 'revving' | 'turbo';

interface HiluxCenterStageProps {
  color: HiluxColor;
  headlightsOn: boolean;
  ledPhase: LedEffectPhase;
  ledTriggerKey: number;
  hudExpanded: boolean;
  onTapHilux: () => void;
  onDoubleTapHilux: () => void;
  hazardLightsOn: boolean;
  hazardBlinkOn: boolean;
  onToggleHazardLights: () => void;
  engineSequenceStage: EngineSequenceStage;
  turboBoostBar: number;
  orbit360Auto: boolean;
  onToggleOrbit360: () => void;
  canData: CanBusData;
  overheatThreshold: number;
  customAssets: Partial<Record<HiluxColor, string>>;
  onOpenObd2: () => void;
  dtcCount: number;
}

const GEARS: GearPosition[] = ['P', 'R', 'N', 'D', '4', '3', '2', 'L'];

export const HiluxCenterStage: React.FC<HiluxCenterStageProps> = ({
  color,
  headlightsOn,
  ledPhase,
  ledTriggerKey,
  hudExpanded,
  onTapHilux,
  onDoubleTapHilux,
  hazardLightsOn,
  hazardBlinkOn,
  onToggleHazardLights,
  engineSequenceStage,
  turboBoostBar,
  orbit360Auto,
  onToggleOrbit360,
  canData,
  overheatThreshold,
  customAssets,
  onOpenObd2,
  dtcCount,
}) => {
  // Start at 315° (Hero Front-Left 3/4 view) and orbit continuously through 360°
  const [orbitDeg, setOrbitDeg] = useState(315);
  const [imgError, setImgError] = useState(false);
  const singleTapTimerRef = useRef<number | null>(null);

  const activeColorMeta = HILUX_COLORS[0];
  const isParked = canData.speed === 0;
  const isOverheat = canData.engineTemp > overheatThreshold;
  const isEngineAnimating = engineSequenceStage !== 'idle';
  const hasCustomOverride = Boolean(customAssets[color]);

  // Preload all 8 360° studio angles for zero-flicker smooth orbital transitions
  useEffect(() => {
    HILUX_360_FRAMES.forEach((frame) => {
      const pre = new Image();
      pre.src = frame.imageUrl;
    });
  }, []);

  useEffect(() => {
    setImgError(false);
  }, [customAssets, color]);

  useEffect(() => {
    return () => {
      if (singleTapTimerRef.current) {
        window.clearTimeout(singleTapTimerRef.current);
      }
    };
  }, []);

  // Snap smoothly to hero front 3/4 angle when startup/turbo rev sequence begins
  useEffect(() => {
    if (engineSequenceStage === 'cranking') {
      setOrbitDeg(315);
    }
  }, [engineSequenceStage]);

  // Continuous smooth 360° camera orbital movement (1 full 360° revolution every ~18 seconds)
  useEffect(() => {
    if (!orbit360Auto || isEngineAnimating || hasCustomOverride) return;
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.08, (now - lastTime) / 1000);
      lastTime = now;
      setOrbitDeg((prev) => (prev + dt * 20) % 360);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [orbit360Auto, isEngineAnimating, hasCustomOverride]);

  // Unified touch & mouse single-tap vs double-tap discriminator
  const handleStageTap = () => {
    if (singleTapTimerRef.current) {
      window.clearTimeout(singleTapTimerRef.current);
      singleTapTimerRef.current = null;
      onDoubleTapHilux();
      return;
    }

    singleTapTimerRef.current = window.setTimeout(() => {
      singleTapTimerRef.current = null;
      onTapHilux();
    }, 265);
  };

  // Compute current & next 360° studio frames and smooth crossfade blend
  const normalizedDeg = ((orbitDeg % 360) + 360) % 360;
  const frameStep = 45;
  const exactIndex = normalizedDeg / frameStep;
  const currIdx = Math.floor(exactIndex) % HILUX_360_FRAMES.length;
  const nextIdx = (currIdx + 1) % HILUX_360_FRAMES.length;
  const frac = exactIndex - Math.floor(exactIndex);

  // Smoothstep blend concentrated in the middle transition zone so each angle feels crisp yet fluid
  const blendRaw = Math.max(0, Math.min(1, (frac - 0.18) / 0.64));
  const blend = blendRaw * blendRaw * (3 - 2 * blendRaw);

  const currFrame = HILUX_360_FRAMES[currIdx];
  const nextFrame = HILUX_360_FRAMES[nextIdx];
  const displayFrame = blend > 0.5 ? nextFrame : currFrame;

  // Subtle 3D perspective glide matching camera orbit direction
  const orbitYawDeg = (frac - 0.5) * -10;
  const orbitShiftPx = (frac - 0.5) * -6;

  const rpmPct = Math.min(100, Math.round((canData.rpm / 5000) * 100));

  return (
    <section
      className={`relative flex-1 flex flex-col justify-between overflow-hidden select-none border-y transition-colors duration-100 ${
        isOverheat
          ? 'border-[#EB0A1E] monster-racing-bg'
          : hazardLightsOn && hazardBlinkOn
          ? 'border-amber-400 toyota-racing-bg'
          : 'border-[#22252C] toyota-racing-bg'
      }`}
    >
      {/* Thin Toyota Racing Red (or Amber Hazard Flash) Accent Hairline */}
      <div
        className={`h-[2px] w-full shrink-0 transition-colors duration-100 ${
          hazardLightsOn && hazardBlinkOn
            ? 'bg-gradient-to-r from-amber-500/20 via-amber-400 to-amber-500/20'
            : 'bg-gradient-to-r from-transparent via-[#EB0A1E] to-transparent'
        }`}
      />

      {/* Overheat Alert Banner (> 105°C) */}
      {isOverheat && (
        <div className="mx-3 mt-2 px-3 py-2 bg-[#EB0A1E] text-white flex items-center justify-between gap-2 animate-overheat z-30">
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span className="font-display text-sm font-bold tracking-wider truncate">
              ALERTA MOTOR: SUPERAQUECIMENTO {canData.engineTemp}°C (&gt;{overheatThreshold}°C)
            </span>
          </div>
          <button
            onClick={onOpenObd2}
            className="text-[11px] font-bold bg-black/30 px-2 py-0.5 hover:bg-black/50 whitespace-nowrap shrink-0"
          >
            ABRIR OBD2
          </button>
        </div>
      )}

      {/* Top Vehicle Title + 360° Live Angle Telemetry + Gear Strip */}
      <div className="relative z-10 px-4 pt-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <GrSportBadge className="h-4 shrink-0" />
          <div className="min-w-0">
            <h1 className="font-display text-xl font-extrabold tracking-wide text-white leading-none truncate">
              HILUX SRV 3.0 D-4D
            </h1>
            <div className="flex items-center gap-1.5 text-[11px] text-zinc-400 mt-0.5 truncate">
              <span>2013 · {activeColorMeta.label}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num text-zinc-200 flex items-center gap-1">
                <RotateCw
                  className={`w-3 h-3 text-[#EB0A1E] ${orbit360Auto && !isEngineAnimating ? 'animate-spin' : ''}`}
                  style={{ animationDuration: '6s' }}
                />
                360° {String(Math.round(normalizedDeg)).padStart(3, '0')}° · {displayFrame.label}
              </span>
            </div>
          </div>
        </div>

        {/* Gear Selector Strip P R N D 4 3 2 L */}
        <div
          className="flex items-center bg-[#121418] border border-[#262932] px-1.5 py-1 gap-0.5 shrink-0"
          aria-label="Marcha atual"
        >
          {GEARS.map((g) => {
            const active = canData.gear === g;
            return (
              <span
                key={g}
                className={`w-5 h-6 flex items-center justify-center font-mono-num text-xs font-bold transition-colors ${
                  active ? 'bg-[#EB0A1E] text-white' : 'text-zinc-500'
                }`}
              >
                {g}
              </span>
            );
          })}
        </div>
      </div>

      {/* Main Interactive Center Stage with Surrounding CAN Bus HUD */}
      <div className="relative z-10 flex-1 grid grid-cols-12 items-center px-3 py-1 gap-1 min-h-0">
        {/* LEFT HUD COLUMN: RPM & Speed */}
        <div className="col-span-3 flex flex-col justify-center gap-2.5 z-20">
          <div
            className={`border px-2.5 py-2 transition-colors ${
              isEngineAnimating
                ? 'bg-[#1A0D0F]/95 border-[#EB0A1E]'
                : hudExpanded
                ? 'bg-[#131011]/95 border-[#EB0A1E]/75'
                : 'bg-[#111317]/90 border-[#252830]'
            }`}
          >
            <div className="flex items-center justify-between text-[10px] text-zinc-400">
              <span>{isEngineAnimating ? 'TURBO VNT' : 'ROTAÇÃO'}</span>
              {isEngineAnimating ? (
                <Flame className="w-3 h-3 text-amber-400" />
              ) : (
                <Gauge className="w-3 h-3 text-zinc-400" />
              )}
            </div>
            <div className="font-mono-num text-xl font-bold text-white leading-tight mt-0.5">
              {canData.rpm}
            </div>
            <div className="text-[10px] text-zinc-400 font-mono-num flex items-center justify-between gap-1">
              <span>RPM · 1KD-FTV</span>
              {turboBoostBar > 0.05 && (
                <span className="text-amber-400 font-bold">{turboBoostBar.toFixed(2)}B</span>
              )}
            </div>
            <div className="h-1.5 bg-[#20232B] mt-1.5 overflow-hidden">
              <div
                className={`h-full transition-transform origin-left duration-100 ${
                  canData.rpm > 3000 ? 'bg-amber-400' : 'bg-[#EB0A1E]'
                }`}
                style={{ transform: `scaleX(${rpmPct / 100})` }}
              />
            </div>
          </div>

          <div
            className={`border px-2.5 py-2 transition-colors ${
              hudExpanded
                ? 'bg-[#121419]/95 border-[#EB0A1E]/70'
                : 'bg-[#111317]/90 border-[#252830]'
            }`}
          >
            <div className="text-[10px] text-zinc-400">VELOCIDADE</div>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="font-mono-num text-2xl font-bold text-white leading-none">
                {canData.speed}
              </span>
              <span className="text-[10px] text-zinc-400">km/h</span>
            </div>
            <div className="text-[10px] text-zinc-500 mt-1 font-mono-num">
              {isParked ? 'ESTACIONADO' : `MARCHA ${canData.gear}`}
            </div>
          </div>
        </div>

        {/* CENTER HILUX SRV 2013 PRATA 360° CAMERA INTERACTIVE STAGE */}
        <div
          className="col-span-6 relative h-full flex flex-col items-center justify-center cursor-pointer"
          onClick={handleStageTap}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onTapHilux();
            }
          }}
          aria-label="1 toque na Hilux Prata liga os faróis LED. 2 toques liga o pisca-alerta com som de partida e turbina."
        >
          {/* Dashboard OEM Hazard Turn-Signal Arrows (Left & Right) when Pisca-Alerta is ON */}
          {hazardLightsOn && (
            <div
              className="pointer-events-none absolute top-1 inset-x-2 z-30 flex items-center justify-between"
              aria-hidden="true"
            >
              <span
                className={`w-7 h-7 flex items-center justify-center border transition-opacity duration-75 ${
                  hazardBlinkOn
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-400 opacity-100'
                    : 'bg-transparent border-zinc-800 text-zinc-700 opacity-25'
                }`}
              >
                <ChevronLeft className="w-5 h-5 stroke-[3]" />
              </span>

              <span
                className={`px-2 py-0.5 text-[10px] font-display font-extrabold tracking-widest uppercase border transition-opacity duration-75 flex items-center gap-1 ${
                  hazardBlinkOn
                    ? 'bg-[#EB0A1E] border-amber-400 text-white opacity-100'
                    : 'bg-[#2A0B0E] border-[#EB0A1E]/40 text-red-200 opacity-50'
                }`}
              >
                <AlertTriangle className="w-3 h-3" />
                ALERTA
              </span>

              <span
                className={`w-7 h-7 flex items-center justify-center border transition-opacity duration-75 ${
                  hazardBlinkOn
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-400 opacity-100'
                    : 'bg-transparent border-zinc-800 text-zinc-700 opacity-25'
                }`}
              >
                <ChevronRight className="w-5 h-5 stroke-[3]" />
              </span>
            </div>
          )}

          {/* Turntable 360° platform ring underneath */}
          <div
            className="pointer-events-none absolute bottom-5 w-[92%] h-14 flex items-center justify-center opacity-100"
            aria-hidden="true"
          >
            <div
              className={`w-full h-full rounded-full border-2 border-dashed transition-colors duration-100 ${
                hazardLightsOn && hazardBlinkOn
                  ? 'border-amber-400/80'
                  : 'border-[#EB0A1E]/45'
              } ${orbit360Auto ? 'animate-turntable-ring' : ''}`}
            />
          </div>

          {/* 360° Orbital Camera Frame Stack */}
          <div
            className={`relative w-full max-w-[332px] aspect-[4/3] max-h-[228px] flex items-center justify-center ${
              isEngineAnimating ? 'animate-diesel-rev' : ''
            }`}
            style={
              !isEngineAnimating && !hasCustomOverride
                ? {
                    transform: `perspective(960px) rotateY(${orbitYawDeg.toFixed(2)}deg) translateX(${orbitShiftPx.toFixed(1)}px)`,
                  }
                : undefined
            }
          >
            {!imgError ? (
              <div className="relative w-full h-full flex items-center justify-center">
                {hasCustomOverride ? (
                  <img
                    src={customAssets[color] || activeColorMeta.imageUrl}
                    alt={`Toyota Hilux SRV 2013 ${activeColorMeta.label}`}
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    draggable={false}
                    className="w-full h-full object-contain pointer-events-none drop-shadow-[0_14px_20px_rgba(0,0,0,0.85)]"
                    style={{ mixBlendMode: 'lighten' }}
                  />
                ) : (
                  <>
                    {/* Base 360° Studio Frame */}
                    <img
                      src={currFrame.imageUrl}
                      alt={`Toyota Hilux SRV 2013 Prata — ${currFrame.label}`}
                      referrerPolicy="no-referrer"
                      onError={() => setImgError(true)}
                      draggable={false}
                      className="absolute inset-0 w-full h-full object-contain pointer-events-none drop-shadow-[0_14px_20px_rgba(0,0,0,0.85)]"
                      style={{
                        mixBlendMode: 'lighten',
                        opacity: 1 - blend,
                        transform: currFrame.flipX ? 'scaleX(-1)' : undefined,
                      }}
                    />
                    {/* Crossfading Next 360° Studio Frame */}
                    {blend > 0.01 && (
                      <img
                        src={nextFrame.imageUrl}
                        alt={`Toyota Hilux SRV 2013 Prata — ${nextFrame.label}`}
                        referrerPolicy="no-referrer"
                        draggable={false}
                        className="absolute inset-0 w-full h-full object-contain pointer-events-none drop-shadow-[0_14px_20px_rgba(0,0,0,0.85)]"
                        style={{
                          mixBlendMode: 'lighten',
                          opacity: blend,
                          transform: nextFrame.flipX ? 'scaleX(-1)' : undefined,
                        }}
                      />
                    )}
                  </>
                )}

                {/* Dynamic 360°-Calibrated LED Headlights + Synchronized Amber Hazard Flashers */}
                <HiluxHeadlightLedLayer
                  phase={
                    ledPhase === 'ignition'
                      ? 'ignition'
                      : headlightsOn
                      ? 'active'
                      : 'idle'
                  }
                  triggerKey={ledTriggerKey}
                  engineRunning={canData.rpm > 0}
                  hazardLightsOn={hazardLightsOn}
                  hazardBlinkOn={hazardBlinkOn}
                  angleDeg={hasCustomOverride ? 315 : displayFrame.deg}
                />
              </div>
            ) : (
              <div className="w-full h-48 bg-[#14161B] border border-[#EB0A1E]/50 flex flex-col items-center justify-center gap-2 p-4 text-center">
                <ToyotaEmblem className="w-12 h-8 text-[#EB0A1E]" />
                <span className="font-display text-lg font-bold text-white">
                  HILUX SRV 2013 — {activeColorMeta.shortLabel}
                </span>
              </div>
            )}
          </div>

          {/* Compact 360° Camera Orbit Control Strip + Tap Hint */}
          <div
            className="mt-1 flex items-center justify-center gap-1.5 z-30"
            data-no-gesture="true"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setOrbitDeg((d) => (d - 45 + 360) % 360)}
              className="w-6 h-6 bg-[#13161D]/90 border border-[#2A2E39] hover:border-[#EB0A1E] text-zinc-300 flex items-center justify-center"
              aria-label="Girar câmera 360 para esquerda"
              title="Girar ângulo anterior"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={onToggleOrbit360}
              className={`h-6 px-2 border text-[10px] font-mono-num font-bold flex items-center gap-1 transition-colors ${
                orbit360Auto
                  ? 'bg-[#1D0F12] border-[#EB0A1E]/80 text-white'
                  : 'bg-[#13161D] border-[#2A2E39] text-zinc-300 hover:border-[#EB0A1E]'
              }`}
              title="Pausar ou ativar rotação 360° automática"
            >
              {orbit360Auto ? <Pause className="w-2.5 h-2.5 text-[#EB0A1E]" /> : <Play className="w-2.5 h-2.5 text-[#EB0A1E]" />}
              <span>CÂMERA 360°</span>
            </button>

            <button
              type="button"
              onClick={() => setOrbitDeg((d) => (d + 45) % 360)}
              className="w-6 h-6 bg-[#13161D]/90 border border-[#2A2E39] hover:border-[#EB0A1E] text-zinc-300 flex items-center justify-center"
              aria-label="Girar câmera 360 para direita"
              title="Girar próximo ângulo"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="mt-1 flex items-center justify-center text-[10px] text-zinc-500 z-30 text-center">
            <span className="whitespace-nowrap">
              1 toque: LEDs · 2 toques: Alerta + Partida &amp; Turbina
            </span>
          </div>
        </div>

        {/* RIGHT HUD COLUMN: Engine Temp, Fuel, Voltage & OBD2 shortcut */}
        <div className="col-span-3 flex flex-col justify-center gap-2.5 z-20">
          <div
            className={`border px-2.5 py-2 transition-colors ${
              isOverheat
                ? 'bg-[#2C090D] border-[#EB0A1E]'
                : hudExpanded
                ? 'bg-[#121419]/95 border-[#EB0A1E]/70'
                : 'bg-[#111317]/90 border-[#252830]'
            }`}
          >
            <div className="flex items-center justify-between text-[10px] text-zinc-400">
              <span>TEMP. MOTOR</span>
              <Thermometer className={`w-3 h-3 ${isOverheat ? 'text-[#EB0A1E]' : 'text-zinc-400'}`} />
            </div>
            <div
              className={`font-mono-num text-xl font-bold leading-tight mt-0.5 ${
                isOverheat ? 'text-[#EB0A1E]' : 'text-white'
              }`}
            >
              {canData.engineTemp}°C
            </div>
            <div className="text-[10px] text-zinc-500 mt-0.5">
              {isOverheat ? 'CRÍTICO >105°C' : 'NORMAL 82–96°C'}
            </div>
          </div>

          <div
            className={`border px-2.5 py-2 transition-colors ${
              hudExpanded
                ? 'bg-[#121419]/95 border-[#EB0A1E]/70'
                : 'bg-[#111317]/90 border-[#252830]'
            }`}
          >
            <div className="flex items-center justify-between text-[10px] text-zinc-400">
              <span>DIESEL · BAT</span>
              <Fuel className="w-3 h-3 text-zinc-400" />
            </div>
            <div className="flex items-baseline justify-between mt-0.5 font-mono-num">
              <span className="text-base font-bold text-white">{canData.fuelLevel}%</span>
              <span className="text-xs text-zinc-300 flex items-center gap-0.5">
                <Zap className="w-3 h-3 text-[#EB0A1E]" />
                {canData.voltage.toFixed(1)}V
              </span>
            </div>
            <div className="h-1.5 bg-[#20232B] mt-1.5 overflow-hidden">
              <div
                className={`h-full transition-transform origin-left ${
                  canData.fuelLevel < 18 ? 'bg-[#EB0A1E]' : 'bg-zinc-200'
                }`}
                style={{ transform: `scaleX(${canData.fuelLevel / 100})` }}
              />
            </div>
          </div>

          <button
            onClick={onOpenObd2}
            className={`min-h-[38px] px-2.5 py-1.5 border text-left flex items-center justify-between gap-1 transition-colors ${
              dtcCount > 0
                ? 'bg-[#220B0E] border-[#EB0A1E] text-white'
                : 'bg-[#13151B] border-[#292D36] hover:border-[#EB0A1E] text-zinc-200'
            }`}
          >
            <span className="font-display text-xs font-bold tracking-wider whitespace-nowrap">
              OBD2 GR
            </span>
            {dtcCount > 0 ? (
              <span className="font-mono-num text-[11px] font-bold text-[#EB0A1E] flex items-center gap-1 whitespace-nowrap">
                <ShieldAlert className="w-3.5 h-3.5" />
                {dtcCount} DTC
              </span>
            ) : (
              <span className="font-mono-num text-[10px] text-emerald-400 whitespace-nowrap">
                ECU OK
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Bottom Status Strip: Live Startup/Turbo Telemetry, Pisca-Alerta Off Button, or Default Status */}
      <div className="relative z-20 px-4 pb-3 pt-1 flex items-center justify-center gap-2.5 text-[11px] font-mono-num text-zinc-300">
        {hazardLightsOn ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleHazardLights();
            }}
            className={`px-3 py-1 border font-bold tracking-wider flex items-center gap-2 transition-colors ${
              hazardBlinkOn
                ? 'bg-[#EB0A1E] border-amber-400 text-white'
                : 'bg-[#241013] border-[#EB0A1E] text-amber-200 hover:bg-[#331317]'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              {engineSequenceStage === 'cranking'
                ? 'PARTIDA 3.0 D-4D · ALERTA ATIVO'
                : engineSequenceStage === 'revving'
                ? `ACELERANDO · TURBINA ${turboBoostBar.toFixed(2)} BAR`
                : engineSequenceStage === 'turbo'
                ? 'ALÍVIO DE TURBINA · ALERTA ATIVO'
                : 'PISCA-ALERTA ATIVO · TOQUE P/ DESLIGAR'}
            </span>
          </button>
        ) : (
          <>
            <ToyotaEmblem className="w-5 h-3.5 text-[#EB0A1E] shrink-0" />
            <span className="truncate">
              {headlightsOn ? 'FARÓIS LED 6500K ATIVOS' : 'HILUX SRV 2013 PRATA · CAN ATIVO'}
            </span>
          </>
        )}
      </div>
    </section>
  );
};
