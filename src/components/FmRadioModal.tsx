import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Radio,
  Signal,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { FM_RADIO_STATIONS, FmRadioStation } from '../types/launcher';
import { audioEngine } from '../utils/audioEngine';

interface FmRadioModalProps {
  isOpen: boolean;
  onClose: () => void;
  frequency: number;
  onChangeFrequency: (freq: number) => void;
  volume: number;
}

export const FmRadioModal: React.FC<FmRadioModalProps> = ({
  isOpen,
  onClose,
  frequency,
  onChangeFrequency,
  volume,
}) => {
  const [stereo, setStereo] = useState(true);
  const [afEnabled, setAfEnabled] = useState(true);
  const [muted, setMuted] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const staticAudioRef = useRef<AudioContext | null>(null);

  const matchedStation: FmRadioStation | undefined = FM_RADIO_STATIONS.find(
    (s) => Math.abs(s.freq - frequency) < 0.08
  );

  // Brief authentic FM tuner static hiss when changing frequency
  const playTunerSweep = () => {
    if (muted || volume === 0) return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!staticAudioRef.current) staticAudioRef.current = new AudioCtx();
      const ctx = staticAudioRef.current;
      if (ctx.state === 'suspended') void ctx.resume();

      const now = ctx.currentTime;
      const len = Math.floor(ctx.sampleRate * 0.14);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.5;
      }

      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2200, now);
      bp.Q.value = 1.6;

      const gain = ctx.createGain();
      const level = Math.min(0.08, (volume / 100) * 0.07);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(level, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

      src.connect(bp);
      bp.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.14);
    } catch {
      // Ignore Web Audio restrictions
    }
  };

  useEffect(() => {
    return () => {
      if (staticAudioRef.current) {
        void staticAudioRef.current.close();
        staticAudioRef.current = null;
      }
    };
  }, []);

  if (!isOpen) return null;

  const tuneTo = (nextFreq: number) => {
    const clamped = Number(Math.min(108.0, Math.max(87.5, nextFreq)).toFixed(1));
    onChangeFrequency(clamped);
    playTunerSweep();
  };

  const seekPreset = (dir: -1 | 1) => {
    audioEngine.playTouchBeep();
    setIsScanning(true);
    playTunerSweep();
    window.setTimeout(() => {
      setIsScanning(false);
      if (dir > 0) {
        const next = FM_RADIO_STATIONS.find((s) => s.freq > frequency + 0.05) || FM_RADIO_STATIONS[0];
        onChangeFrequency(next.freq);
      } else {
        const prevList = FM_RADIO_STATIONS.filter((s) => s.freq < frequency - 0.05);
        const prev = prevList[prevList.length - 1] || FM_RADIO_STATIONS[FM_RADIO_STATIONS.length - 1];
        onChangeFrequency(prev.freq);
      }
    }, 220);
  };

  const signalStrength = matchedStation ? 5 : 2;

  return (
    <div
      className="absolute inset-0 z-50 bg-[#08090C] flex flex-col overflow-hidden"
      role="dialog"
      aria-label="Rádio FM Automotivo Toyota"
    >
      {/* Header */}
      <div className="px-4 py-3 bg-[#0D0F14] border-b border-[#222630] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-[#EB0A1E] text-white flex items-center justify-center shrink-0">
            <Radio className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-display text-lg font-extrabold tracking-wide text-white leading-none">
              RÁDIO FM · TOYOTA DSP
            </h2>
            <p className="text-[11px] text-zinc-400 mt-0.5">
              Sintonizador FM Estéreo RDS · Banda 87.5 – 108.0 MHz
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="min-w-[42px] min-h-[42px] bg-[#171A22] hover:bg-[#EB0A1E] border border-[#2B2F3A] text-white flex items-center justify-center transition-colors"
          aria-label="Fechar Rádio FM"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Main Digital FM Tuner Display */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-4 overflow-y-auto">
        <div className="bg-[#0F1218] border border-[#252A36] p-5 flex flex-col items-center relative overflow-hidden">
          <div className="w-full flex items-center justify-between text-[10px] font-mono-num text-zinc-400">
            <div className="flex items-center gap-2">
              <span className="px-1.5 py-0.5 bg-[#EB0A1E] text-white font-bold">FM1</span>
              <span className={stereo ? 'text-emerald-400 font-bold' : 'text-zinc-500'}>
                {stereo ? 'STEREO' : 'MONO'}
              </span>
              <span className={afEnabled ? 'text-white' : 'text-zinc-600'}>RDS · AF</span>
            </div>

            <div className="flex items-center gap-1" aria-label="Força do sinal FM">
              <Signal className="w-3.5 h-3.5 text-[#EB0A1E]" />
              <div className="flex items-end gap-0.5 h-3">
                {[1, 2, 3, 4, 5].map((bar) => (
                  <span
                    key={bar}
                    className={`w-1 ${bar <= signalStrength ? 'bg-emerald-400' : 'bg-zinc-700'}`}
                    style={{ height: `${bar * 2 + 2}px` }}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-baseline gap-2">
            <span className="font-mono-num text-6xl font-extrabold tracking-tight text-white">
              {frequency.toFixed(1)}
            </span>
            <span className="font-display text-xl font-bold text-[#EB0A1E]">MHz</span>
          </div>

          <div className="mt-2 text-center">
            <div className="font-display text-base font-bold text-white tracking-wide">
              {isScanning
                ? 'PROCURANDO EMISSORA FM...'
                : matchedStation
                ? matchedStation.name
                : 'FREQUÊNCIA MANUAL FM'}
            </div>
            <div className="text-xs font-mono-num text-zinc-400 mt-0.5">
              {matchedStation
                ? `${matchedStation.rdsText} · ${matchedStation.city}`
                : 'Sintonize um preset abaixo ou deslize o dial'}
            </div>
          </div>

          {/* Visual Frequency Scale Slider */}
          <div className="w-full mt-5" data-no-gesture="true">
            <input
              type="range"
              min={87.5}
              max={108.0}
              step={0.1}
              value={frequency}
              onChange={(e) => tuneTo(Number(e.target.value))}
              aria-label="Dial de frequência FM"
              className="w-full h-2 accent-[#EB0A1E] cursor-pointer"
            />
            <div className="flex justify-between font-mono-num text-[10px] text-zinc-500 mt-1.5">
              <span>88</span>
              <span>92</span>
              <span>96</span>
              <span>100</span>
              <span>104</span>
              <span>108 MHz</span>
            </div>
          </div>

          {/* Seek & Fine Tune Buttons */}
          <div className="w-full grid grid-cols-5 gap-2 mt-4">
            <button
              type="button"
              onClick={() => seekPreset(-1)}
              className="min-h-[44px] bg-[#161922] hover:bg-[#232735] border border-[#2B303D] text-white text-xs font-bold flex items-center justify-center gap-1"
            >
              <ChevronLeft className="w-4 h-4 text-[#EB0A1E]" />
              <span>SEEK</span>
            </button>
            <button
              type="button"
              onClick={() => tuneTo(frequency - 0.1)}
              className="min-h-[44px] bg-[#161922] hover:bg-[#232735] border border-[#2B303D] text-white font-mono-num text-xs font-bold"
            >
              -0.1
            </button>
            <button
              type="button"
              onClick={() => {
                audioEngine.playTouchBeep();
                setMuted((m) => !m);
              }}
              className={`min-h-[44px] border flex items-center justify-center transition-colors ${
                muted
                  ? 'bg-[#2A1013] border-[#EB0A1E] text-[#EB0A1E]'
                  : 'bg-[#EB0A1E] border-[#EB0A1E] text-white'
              }`}
              aria-label={muted ? 'Ativar áudio do rádio' : 'Silenciar rádio'}
            >
              {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>
            <button
              type="button"
              onClick={() => tuneTo(frequency + 0.1)}
              className="min-h-[44px] bg-[#161922] hover:bg-[#232735] border border-[#2B303D] text-white font-mono-num text-xs font-bold"
            >
              +0.1
            </button>
            <button
              type="button"
              onClick={() => seekPreset(1)}
              className="min-h-[44px] bg-[#161922] hover:bg-[#232735] border border-[#2B303D] text-white text-xs font-bold flex items-center justify-center gap-1"
            >
              <span>SEEK</span>
              <ChevronRight className="w-4 h-4 text-[#EB0A1E]" />
            </button>
          </div>

          <div className="w-full flex items-center justify-center gap-2 mt-3">
            <button
              type="button"
              onClick={() => {
                audioEngine.playTouchBeep();
                setStereo((s) => !s);
              }}
              className={`px-3 py-1 border text-[11px] font-bold ${
                stereo
                  ? 'bg-[#1E1315] border-[#EB0A1E] text-white'
                  : 'bg-[#14171F] border-[#292D38] text-zinc-400'
              }`}
            >
              ST / MONO
            </button>
            <button
              type="button"
              onClick={() => {
                audioEngine.playTouchBeep();
                setAfEnabled((a) => !a);
              }}
              className={`px-3 py-1 border text-[11px] font-bold ${
                afEnabled
                  ? 'bg-[#1E1315] border-[#EB0A1E] text-white'
                  : 'bg-[#14171F] border-[#292D38] text-zinc-400'
              }`}
            >
              RDS / AF
            </button>
          </div>
        </div>

        {/* Saved FM Preset Grid (6 Stations) */}
        <div>
          <div className="text-[11px] font-bold tracking-wider uppercase text-zinc-400 mb-2">
            ESTAÇÕES MEMORIZADAS (PARAÍBA &amp; NORDESTE)
          </div>
          <div className="grid grid-cols-2 gap-2">
            {FM_RADIO_STATIONS.map((station, idx) => {
              const active = matchedStation?.freq === station.freq;
              return (
                <button
                  key={station.freq}
                  type="button"
                  onClick={() => {
                    audioEngine.playTouchBeep(true);
                    tuneTo(station.freq);
                  }}
                  className={`p-3 border text-left transition-colors ${
                    active
                      ? 'bg-[#210D10] border-[#EB0A1E] text-white'
                      : 'bg-[#12151C] border-[#242834] hover:border-zinc-500 text-zinc-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono-num text-base font-extrabold text-white">
                      {station.freq.toFixed(1)}
                    </span>
                    <span className="font-mono-num text-[10px] text-[#EB0A1E] font-bold">
                      P{idx + 1}
                    </span>
                  </div>
                  <div className="text-xs font-semibold truncate mt-0.5">{station.name}</div>
                  <div className="text-[10px] text-zinc-400 truncate">{station.genre}</div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
