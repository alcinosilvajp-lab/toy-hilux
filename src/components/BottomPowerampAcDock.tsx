import React from 'react';
import {
  Fan,
  LayoutGrid,
  Mic,
  Pause,
  Play,
  Power,
  Radio,
  RefreshCw,
  SkipBack,
  SkipForward,
  Snowflake,
  Volume2,
  Wind,
} from 'lucide-react';
import { AcState, POWERAMP_COVER_URL, TrackItem } from '../types/launcher';
import { ToyotaEmblem } from './ToyotaIcons';

interface BottomPowerampAcDockProps {
  track: TrackItem;
  isPlaying: boolean;
  elapsedSec: number;
  volume: number;
  onTogglePlay: () => void;
  onPrevTrack: () => void;
  onNextTrack: () => void;
  onVolumeChange: (val: number) => void;
  acState: AcState;
  onUpdateAc: (patch: Partial<AcState>) => void;
  onOpenYouTube: () => void;
  onOpenFmRadio: () => void;
  fmFrequency: number;
  onOpenAppDrawer: () => void;
  onOpenFullscreenPlayer: () => void;
  onOpenVoiceAssistant: () => void;
  isVoiceListening: boolean;
  isWakeArmed?: boolean;
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const BottomPowerampAcDock: React.FC<BottomPowerampAcDockProps> = ({
  track,
  isPlaying,
  elapsedSec,
  volume,
  onTogglePlay,
  onPrevTrack,
  onNextTrack,
  onVolumeChange,
  acState,
  onUpdateAc,
  onOpenYouTube,
  onOpenFmRadio,
  fmFrequency,
  onOpenAppDrawer,
  onOpenFullscreenPlayer,
  onOpenVoiceAssistant,
  isVoiceListening,
  isWakeArmed = false,
}) => {
  const progressRatio = Math.min(1, elapsedSec / Math.max(1, track.durationSec));

  const cycleAirflow = () => {
    const order: AcState['airflow'][] = ['face', 'face_feet', 'feet', 'defrost'];
    const idx = order.indexOf(acState.airflow);
    onUpdateAc({ airflow: order[(idx + 1) % order.length], power: true });
  };

  const airflowLabel: Record<AcState['airflow'], string> = {
    face: 'Rosto',
    face_feet: 'Misto',
    feet: 'Pés',
    defrost: 'Para-brisa',
  };

  return (
    <section className="bg-[#0D0E12] shrink-0 flex flex-col select-none">
      {/* 1. POWERAMP TOYOTA EDITION PLAYER (Tap cover icon or track info to open fullscreen) */}
      <div className="px-4 py-2.5 border-b border-[#20232B] flex items-center gap-3">
        {/* Custom Red Toyota Poweramp Cover Icon Button */}
        <button
          type="button"
          onClick={onOpenFullscreenPlayer}
          title="Abrir player de música em tela cheia"
          aria-label="Abrir Poweramp em tela cheia"
          className="relative w-14 h-14 shrink-0 border border-[#EB0A1E]/85 hover:border-white bg-[#14161B] overflow-hidden transition-transform active:scale-95 group"
        >
          <img
            src={POWERAMP_COVER_URL}
            alt="Capa Poweramp Toyota Racing"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
          />
          <div className="absolute bottom-0.5 right-0.5 bg-black/80 px-1 py-0.5">
            <ToyotaEmblem className="w-3.5 h-2.5 text-[#EB0A1E]" />
          </div>
        </button>

        {/* Track info + progress bar (also taps to open fullscreen player) */}
        <button
          type="button"
          onClick={onOpenFullscreenPlayer}
          className="flex-1 min-w-0 text-left group"
          aria-label="Abrir player de música em tela cheia"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold tracking-wider text-[#EB0A1E] uppercase">
              POWERAMP · TELA CHEIA
            </span>
            <span className="text-[10px] font-mono-num text-zinc-400">
              {formatTime(elapsedSec)} / {formatTime(track.durationSec)}
            </span>
          </div>
          <div className="text-sm font-bold text-white group-hover:text-[#FF7B87] transition-colors truncate mt-0.5">
            {track.title}
          </div>
          <div className="text-xs text-zinc-400 truncate">{track.artist}</div>
          <div className="h-1 bg-[#22252E] mt-1.5 overflow-hidden">
            <div
              className="h-full bg-[#EB0A1E] transition-transform origin-left duration-300"
              style={{ transform: `scaleX(${progressRatio})` }}
            />
          </div>
        </button>

        {/* Transport Controls + Equalizer */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Lightweight EQ bars */}
          <div className="hidden sm:flex items-end gap-0.5 h-6 mr-1" aria-hidden="true">
            {[0.4, 0.9, 0.65, 1.0].map((delay, i) => (
              <span
                key={i}
                className="w-1 bg-[#EB0A1E] origin-bottom"
                style={{
                  height: '18px',
                  animation: isPlaying ? `eqBar ${0.55 + i * 0.14}s ease-in-out ${delay * 0.2}s infinite` : 'none',
                  transform: isPlaying ? undefined : 'scaleY(0.25)',
                }}
              />
            ))}
          </div>

          <button
            onClick={onPrevTrack}
            className="min-w-[44px] min-h-[44px] bg-[#171920] hover:bg-[#232732] flex items-center justify-center text-white transition-colors"
            aria-label="Música anterior"
          >
            <SkipBack className="w-4 h-4" />
          </button>
          <button
            onClick={onTogglePlay}
            className="min-w-[46px] min-h-[46px] bg-[#EB0A1E] hover:bg-[#C90819] flex items-center justify-center text-white transition-colors"
            aria-label={isPlaying ? 'Pausar Poweramp' : 'Tocar Poweramp'}
          >
            {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
          </button>
          <button
            onClick={onNextTrack}
            className="min-w-[44px] min-h-[44px] bg-[#171920] hover:bg-[#232732] flex items-center justify-center text-white transition-colors"
            aria-label="Próxima música"
          >
            <SkipForward className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Volume Quick Strip */}
      <div className="px-4 py-1.5 bg-[#0A0B0E] border-b border-[#1E2129] flex items-center gap-3">
        <Volume2 className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
        <input
          type="range"
          min={0}
          max={100}
          value={volume}
          onChange={(e) => onVolumeChange(Number(e.target.value))}
          aria-label="Volume multimídia"
          className="flex-1 h-1.5 accent-[#EB0A1E] cursor-pointer"
        />
        <span className="font-mono-num text-[11px] text-zinc-300 w-8 text-right">{volume}%</span>
      </div>

      {/* 2. CAN BOX DIGITAL AIR CONDITIONING BAR */}
      <div className="px-4 py-2.5 bg-[#111318] border-b border-[#22252E] flex items-center justify-between gap-2">
        {/* Power & Temp Down / Display / Up */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => onUpdateAc({ power: !acState.power })}
            className={`min-w-[44px] min-h-[44px] flex items-center justify-center border transition-colors ${
              acState.power
                ? 'bg-[#EB0A1E] border-[#EB0A1E] text-white'
                : 'bg-[#181B22] border-[#2A2E38] text-zinc-400'
            }`}
            aria-label="Ligar ou desligar ar-condicionado"
          >
            <Power className="w-4 h-4" />
          </button>

          <button
            onClick={() =>
              onUpdateAc({
                power: true,
                autoMode: false,
                temp: Math.max(16, acState.temp - 1),
              })
            }
            className="min-w-[40px] min-h-[44px] bg-[#181B22] hover:bg-[#242833] text-white font-bold text-lg"
            aria-label="Diminuir temperatura"
          >
            −
          </button>

          <div className="w-16 text-center">
            <div
              className={`font-mono-num text-xl font-bold leading-none ${
                acState.power ? 'text-white' : 'text-zinc-500'
              }`}
            >
              {acState.power ? `${acState.temp}°C` : 'OFF'}
            </div>
            <div className="text-[9px] text-zinc-400 mt-0.5">CAN A/C</div>
          </div>

          <button
            onClick={() =>
              onUpdateAc({
                power: true,
                autoMode: false,
                temp: Math.min(30, acState.temp + 1),
              })
            }
            className="min-w-[40px] min-h-[44px] bg-[#181B22] hover:bg-[#242833] text-white font-bold text-lg"
            aria-label="Aumentar temperatura"
          >
            +
          </button>
        </div>

        {/* Fan Speed Control (0–7 bars) */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() =>
              onUpdateAc({
                power: true,
                fanSpeed: acState.fanSpeed >= 7 ? 1 : acState.fanSpeed + 1,
              })
            }
            className="min-h-[44px] px-2.5 bg-[#181B22] hover:bg-[#242833] border border-[#2A2E38] flex items-center gap-2"
            aria-label="Velocidade da ventilação"
          >
            <Fan
              className={`w-4 h-4 ${acState.power ? 'text-[#EB0A1E]' : 'text-zinc-500'}`}
            />
            <div className="flex items-end gap-0.5 h-4">
              {[1, 2, 3, 4, 5, 6, 7].map((level) => (
                <span
                  key={level}
                  className={`w-1 transition-colors ${
                    acState.power && level <= acState.fanSpeed ? 'bg-[#EB0A1E]' : 'bg-zinc-700'
                  }`}
                  style={{ height: `${5 + level * 1.6}px` }}
                />
              ))}
            </div>
          </button>
        </div>

        {/* Quick A/C Feature Buttons */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => onUpdateAc({ power: true, acCooling: !acState.acCooling })}
            className={`min-h-[44px] px-2.5 text-xs font-bold border transition-colors whitespace-nowrap shrink-0 ${
              acState.power && acState.acCooling
                ? 'bg-[#EB0A1E] border-[#EB0A1E] text-white'
                : 'bg-[#181B22] border-[#2A2E38] text-zinc-400'
            }`}
          >
            <span className="flex items-center gap-1">
              <Snowflake className="w-3.5 h-3.5" />
              A/C
            </span>
          </button>

          <button
            onClick={() =>
              onUpdateAc({ power: true, autoMode: !acState.autoMode, acCooling: true })
            }
            className={`min-h-[44px] px-2.5 text-xs font-bold border transition-colors whitespace-nowrap shrink-0 ${
              acState.power && acState.autoMode
                ? 'bg-white border-white text-[#0A0A0B]'
                : 'bg-[#181B22] border-[#2A2E38] text-zinc-400'
            }`}
          >
            AUTO
          </button>

          <button
            onClick={() => onUpdateAc({ power: true, recirculate: !acState.recirculate })}
            className={`min-w-[40px] min-h-[44px] flex items-center justify-center border transition-colors ${
              acState.power && acState.recirculate
                ? 'bg-[#261418] border-[#EB0A1E] text-white'
                : 'bg-[#181B22] border-[#2A2E38] text-zinc-400'
            }`}
            title="Recirculação interna"
            aria-label="Recirculação do ar"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          <button
            onClick={cycleAirflow}
            className="min-h-[44px] px-2 flex items-center gap-1 bg-[#181B22] hover:bg-[#242833] border border-[#2A2E38] text-[11px] text-zinc-200 whitespace-nowrap shrink-0"
            title="Direção do fluxo de ar"
          >
            <Wind className="w-3.5 h-3.5 text-[#EB0A1E]" />
            <span className="hidden sm:inline">{airflowLabel[acState.airflow]}</span>
          </button>
        </div>
      </div>

      {/* 3. SYSTEM DOCK: YouTube, Rádio FM, Apps OS, and Offline Assistente Hilux Voice Button */}
      <div className="px-3 py-2 bg-[#090A0D] grid grid-cols-5 gap-1.5">
        <button
          type="button"
          onClick={onOpenYouTube}
          className="min-h-[48px] flex flex-col items-center justify-center gap-0.5 bg-[#161113] border border-[#2C2023] hover:border-[#FF0000] text-zinc-100 transition-colors"
          aria-label="Abrir YouTube"
        >
          <span className="w-6 h-4 bg-[#FF0000] flex items-center justify-center">
            <Play className="w-2.5 h-2.5 fill-white text-white ml-0.5" />
          </span>
          <span className="text-[10px] font-semibold whitespace-nowrap">YouTube</span>
        </button>

        <button
          type="button"
          onClick={onOpenFmRadio}
          className="min-h-[48px] flex flex-col items-center justify-center gap-0.5 bg-[#14161C] border border-[#262933] hover:border-[#EB0A1E] text-zinc-200 transition-colors"
          aria-label="Abrir Rádio FM"
        >
          <Radio className="w-4 h-4 text-[#EB0A1E]" />
          <span className="text-[10px] font-semibold whitespace-nowrap font-mono-num">
            FM {fmFrequency.toFixed(1)}
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenAppDrawer}
          className="min-h-[48px] flex flex-col items-center justify-center gap-0.5 bg-[#1B1214] border border-[#EB0A1E]/75 hover:bg-[#EB0A1E] text-white transition-colors"
          aria-label="Abrir gaveta Apps OS"
        >
          <LayoutGrid className="w-4 h-4" />
          <span className="text-[10px] font-bold whitespace-nowrap">Apps OS</span>
        </button>

        <button
          type="button"
          onClick={onOpenVoiceAssistant}
          className={`col-span-2 min-h-[48px] px-3 flex items-center justify-center gap-2 border transition-all ${
            isWakeArmed
              ? 'bg-emerald-600 border-white text-white shadow-[0_0_18px_rgba(16,185,129,0.55)]'
              : isVoiceListening
              ? 'bg-[#EB0A1E] border-white text-white shadow-[0_0_18px_rgba(235,10,30,0.55)]'
              : 'bg-[#190F11] border-[#EB0A1E] hover:bg-[#EB0A1E] text-white'
          }`}
          aria-label="Ativar Assistente de Voz Ei Hilux"
        >
          <div
            className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
              isWakeArmed
                ? 'bg-white text-emerald-600'
                : isVoiceListening
                ? 'bg-white text-[#EB0A1E]'
                : 'bg-[#EB0A1E] text-white'
            }`}
          >
            <Mic className="w-4 h-4" />
          </div>
          <div className="text-left leading-tight min-w-0">
            <div className="font-display text-xs font-extrabold tracking-wider uppercase truncate">
              {isWakeArmed
                ? 'ESTOU AQUI'
                : isVoiceListening
                ? 'DIGA "EI HILUX"'
                : 'ASSISTENTE HILUX'}
            </div>
            <div className="text-[9.5px] text-zinc-200/90 truncate">
              {isWakeArmed
                ? 'Pode responder'
                : isVoiceListening
                ? 'Só ativa com "Ei Hilux"'
                : 'Ei Hilux · IA Google'}
            </div>
          </div>
        </button>
      </div>
    </section>
  );
};
