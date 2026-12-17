import React, { useState } from 'react';
import {
  ChevronDown,
  ExternalLink,
  ListMusic,
  Pause,
  Play,
  Repeat,
  Shuffle,
  SkipBack,
  SkipForward,
  Sliders,
  Volume2,
} from 'lucide-react';
import {
  POWERAMP_COVER_URL,
  POWERAMP_PACKAGE_ID,
  POWERAMP_PLAY_STORE_URL,
  TrackItem,
} from '../types/launcher';
import { GrSportBadge, ToyotaEmblem } from './ToyotaIcons';

interface FullscreenPowerampModalProps {
  isOpen: boolean;
  onClose: () => void;
  tracks: TrackItem[];
  trackIndex: number;
  isPlaying: boolean;
  elapsedSec: number;
  volume: number;
  onSelectTrack: (idx: number) => void;
  onTogglePlay: () => void;
  onPrevTrack: () => void;
  onNextTrack: () => void;
  onSeek: (sec: number) => void;
  onVolumeChange: (val: number) => void;
}

const DSP_PRESETS: Record<string, number[]> = {
  'Toyota Bass': [82, 76, 64, 52, 48, 56, 62, 70, 74, 68],
  'GR Sport': [72, 68, 60, 58, 62, 68, 76, 82, 78, 72],
  'Nordeste / Forró': [78, 72, 62, 64, 70, 74, 76, 72, 68, 64],
  'Estúdio Flat': [55, 55, 55, 55, 55, 55, 55, 55, 55, 55],
};

const BAND_LABELS = ['31', '62', '125', '250', '500', '1K', '2K', '4K', '8K', '16K'];

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const FullscreenPowerampModal: React.FC<FullscreenPowerampModalProps> = ({
  isOpen,
  onClose,
  tracks,
  trackIndex,
  isPlaying,
  elapsedSec,
  volume,
  onSelectTrack,
  onTogglePlay,
  onPrevTrack,
  onNextTrack,
  onSeek,
  onVolumeChange,
}) => {
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const [activeTab, setActiveTab] = useState<'queue' | 'eq'>('queue');
  const [eqPreset, setEqPreset] = useState<string>('Toyota Bass');
  const [bands, setBands] = useState<number[]>(DSP_PRESETS['Toyota Bass']);

  if (!isOpen) return null;

  const currentTrack = tracks[trackIndex] || tracks[0];

  const handleSelectPreset = (name: string) => {
    setEqPreset(name);
    setBands([...DSP_PRESETS[name]]);
  };

  return (
    <div className="absolute inset-0 z-50 bg-[#08090C] flex flex-col overflow-hidden select-none">
      {/* Thin Toyota Racing Red Accent Top Line */}
      <div className="h-[2px] w-full bg-[#EB0A1E] shrink-0" />

      {/* Header */}
      <div className="px-4 py-3 bg-[#0E1015] border-b border-[#232630] flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <ToyotaEmblem className="w-7 h-5 text-[#EB0A1E] shrink-0" />
          <GrSportBadge className="h-4 shrink-0" />
          <div className="min-w-0">
            <h2 className="font-display text-lg font-extrabold tracking-wider text-white leading-none truncate">
              POWERAMP · PLAY STORE
            </h2>
            <p className="text-[11px] font-mono-num text-zinc-400 truncate mt-0.5">
              {POWERAMP_PACKAGE_ID} · INTEGRADO PADRÃO
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <a
            href={POWERAMP_PLAY_STORE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] px-3 bg-[#151820] hover:bg-[#222633] border border-[#EB0A1E]/75 text-[11px] font-bold text-white flex items-center gap-1.5 transition-colors whitespace-nowrap"
            title="Abrir / Instalar Poweramp oficial na Google Play Store"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#EB0A1E]" />
            Play Store
          </a>
          <button
            onClick={onClose}
            className="min-h-[44px] px-3.5 bg-[#191C24] hover:bg-[#EB0A1E] border border-[#2C303C] text-xs font-bold text-white flex items-center gap-1.5 transition-colors shrink-0"
            aria-label="Minimizar player de música"
          >
            <ChevronDown className="w-4 h-4" />
            Painel
          </button>
        </div>
      </div>

      {/* Main Scrollable Fullscreen Player Body */}
      <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col justify-between gap-4 toyota-racing-bg">
        {/* Hero Cover Art + Live Track Details */}
        <div className="flex flex-col items-center text-center gap-3.5 pt-1">
          <div className="relative w-52 h-52 sm:w-56 sm:h-56 border-2 border-[#EB0A1E] bg-[#121419] shadow-[0_18px_42px_rgba(0,0,0,0.85)] overflow-hidden shrink-0">
            <img
              src={POWERAMP_COVER_URL}
              alt="Capa Poweramp Toyota Racing"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute top-2 left-2 bg-black/80 border border-[#EB0A1E]/80 px-2 py-0.5 text-[10px] font-mono-num font-bold text-white">
              {currentTrack.bpm} BPM
            </div>
            <div className="absolute bottom-2 right-2 bg-black/85 px-2 py-1 flex items-center gap-1.5">
              <ToyotaEmblem className="w-5 h-3.5 text-[#EB0A1E]" />
              <span className="text-[10px] font-display font-bold tracking-wider text-white">
                HILUX SRV
              </span>
            </div>
          </div>

          <div className="w-full max-w-md space-y-1">
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-wide text-white leading-tight truncate">
              {currentTrack.title}
            </h1>
            <p className="text-sm font-medium text-zinc-300 truncate">{currentTrack.artist}</p>
            <p className="text-xs text-zinc-500 truncate">{currentTrack.album}</p>
          </div>

          {/* Live Compositor-Only Spectrum Visualizer Bars */}
          <div className="flex items-end justify-center gap-1 h-7 w-full max-w-xs" aria-hidden="true">
            {[0.4, 0.85, 0.6, 1.0, 0.72, 0.95, 0.5, 0.88, 0.66, 0.92, 0.55, 0.78].map(
              (seed, i) => (
                <span
                  key={i}
                  className="w-1.5 bg-[#EB0A1E] origin-bottom"
                  style={{
                    height: '26px',
                    animation: isPlaying
                      ? `eqBar ${0.46 + (i % 4) * 0.14}s ease-in-out ${seed * 0.25}s infinite`
                      : 'none',
                    transform: isPlaying ? undefined : 'scaleY(0.18)',
                  }}
                />
              )
            )}
          </div>
        </div>

        {/* Interactive Scrubber + Transport Controls + Volume */}
        <div className="w-full max-w-lg mx-auto space-y-4">
          {/* Progress Scrubber */}
          <div className="space-y-1">
            <input
              type="range"
              min={0}
              max={currentTrack.durationSec}
              value={Math.min(elapsedSec, currentTrack.durationSec)}
              onChange={(e) => onSeek(Number(e.target.value))}
              aria-label="Posição da música"
              className="w-full h-2 accent-[#EB0A1E] cursor-pointer"
            />
            <div className="flex items-center justify-between font-mono-num text-xs text-zinc-400">
              <span>{formatTime(elapsedSec)}</span>
              <span>{formatTime(currentTrack.durationSec)}</span>
            </div>
          </div>

          {/* Giant Driver-Safe Transport Row */}
          <div className="flex items-center justify-center gap-3 sm:gap-4">
            <button
              onClick={() => setShuffle((s) => !s)}
              className={`min-w-[46px] min-h-[46px] flex items-center justify-center border transition-colors ${
                shuffle
                  ? 'bg-[#260D11] border-[#EB0A1E] text-[#EB0A1E]'
                  : 'bg-[#14171E] border-[#262A34] text-zinc-400 hover:text-white'
              }`}
              aria-label="Modo aleatório"
            >
              <Shuffle className="w-4 h-4" />
            </button>

            <button
              onClick={onPrevTrack}
              className="min-w-[54px] min-h-[54px] bg-[#161920] hover:bg-[#232732] border border-[#2C303C] flex items-center justify-center text-white transition-colors"
              aria-label="Música anterior"
            >
              <SkipBack className="w-6 h-6" />
            </button>

            <button
              onClick={onTogglePlay}
              className="min-w-[68px] min-h-[68px] bg-[#EB0A1E] hover:bg-[#C90819] flex items-center justify-center text-white shadow-[0_0_24px_rgba(235,10,30,0.45)] transition-transform active:scale-95"
              aria-label={isPlaying ? 'Pausar' : 'Reproduzir'}
            >
              {isPlaying ? <Pause className="w-8 h-8" /> : <Play className="w-8 h-8 ml-1" />}
            </button>

            <button
              onClick={onNextTrack}
              className="min-w-[54px] min-h-[54px] bg-[#161920] hover:bg-[#232732] border border-[#2C303C] flex items-center justify-center text-white transition-colors"
              aria-label="Próxima música"
            >
              <SkipForward className="w-6 h-6" />
            </button>

            <button
              onClick={() => setRepeat((r) => !r)}
              className={`min-w-[46px] min-h-[46px] flex items-center justify-center border transition-colors ${
                repeat
                  ? 'bg-[#260D11] border-[#EB0A1E] text-[#EB0A1E]'
                  : 'bg-[#14171E] border-[#262A34] text-zinc-400 hover:text-white'
              }`}
              aria-label="Repetir faixa"
            >
              <Repeat className="w-4 h-4" />
            </button>
          </div>

          {/* Volume Bar */}
          <div className="bg-[#111319] border border-[#232630] px-3.5 py-2.5 flex items-center gap-3">
            <Volume2 className="w-4 h-4 text-[#EB0A1E] shrink-0" />
            <input
              type="range"
              min={0}
              max={100}
              value={volume}
              onChange={(e) => onVolumeChange(Number(e.target.value))}
              aria-label="Volume Poweramp"
              className="flex-1 h-1.5 accent-[#EB0A1E] cursor-pointer"
            />
            <span className="font-mono-num text-xs font-bold text-white w-10 text-right">
              {volume}%
            </span>
          </div>
        </div>

        {/* Bottom Switchable Panel: Playlist Queue | 10-Band DSP Equalizer */}
        <div className="w-full max-w-lg mx-auto bg-[#0E1016] border border-[#242833] flex flex-col">
          <div className="grid grid-cols-2 border-b border-[#242833] bg-[#0A0B0F]">
            <button
              onClick={() => setActiveTab('queue')}
              className={`min-h-[42px] text-xs font-bold flex items-center justify-center gap-2 transition-colors ${
                activeTab === 'queue'
                  ? 'bg-[#EB0A1E] text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <ListMusic className="w-4 h-4" />
              Fila de Músicas ({tracks.length})
            </button>
            <button
              onClick={() => setActiveTab('eq')}
              className={`min-h-[42px] text-xs font-bold flex items-center justify-center gap-2 transition-colors ${
                activeTab === 'eq'
                  ? 'bg-[#EB0A1E] text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Sliders className="w-4 h-4" />
              Equalizador DSP
            </button>
          </div>

          {activeTab === 'queue' ? (
            <div className="divide-y divide-[#1E212B]">
              {tracks.map((item, idx) => {
                const active = idx === trackIndex;
                return (
                  <button
                    key={item.id}
                    onClick={() => onSelectTrack(idx)}
                    className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition-colors ${
                      active
                        ? 'bg-[#1D0D10] text-white'
                        : 'hover:bg-[#151820] text-zinc-300'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-6 text-center font-mono-num text-xs font-bold shrink-0 ${
                          active ? 'text-[#EB0A1E]' : 'text-zinc-500'
                        }`}
                      >
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">{item.title}</div>
                        <div className="text-[11px] text-zinc-400 truncate">{item.artist}</div>
                      </div>
                    </div>
                    <span className="font-mono-num text-[11px] text-zinc-400 shrink-0">
                      {formatTime(item.durationSec)}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="p-3.5 space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {Object.keys(DSP_PRESETS).map((preset) => (
                  <button
                    key={preset}
                    onClick={() => handleSelectPreset(preset)}
                    className={`px-2.5 py-1.5 text-[11px] font-semibold border transition-colors ${
                      eqPreset === preset
                        ? 'bg-[#EB0A1E] border-[#EB0A1E] text-white'
                        : 'bg-[#141720] border-[#292E3A] text-zinc-300 hover:border-zinc-500'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-10 gap-1.5 items-end h-24 pt-2">
                {bands.map((val, idx) => (
                  <button
                    key={BAND_LABELS[idx]}
                    type="button"
                    onClick={() => {
                      setEqPreset('Personalizado');
                      setBands((prev) =>
                        prev.map((v, i) => (i === idx ? (v >= 90 ? 35 : v + 15) : v))
                      );
                    }}
                    className="h-full flex flex-col items-center justify-end gap-1 group"
                    title={`Ajustar banda ${BAND_LABELS[idx]} Hz`}
                  >
                    <div className="w-full flex-1 bg-[#171A22] flex items-end overflow-hidden border border-[#262B36]">
                      <div
                        className="w-full bg-[#EB0A1E] group-hover:bg-[#FF2E40] transition-all"
                        style={{ height: `${val}%` }}
                      />
                    </div>
                    <span className="font-mono-num text-[9px] text-zinc-400">
                      {BAND_LABELS[idx]}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
