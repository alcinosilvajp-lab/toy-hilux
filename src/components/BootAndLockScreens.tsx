import React from 'react';
import { Camera, Lock, Unlock, X } from 'lucide-react';
import { GrSportBadge, ToyotaEmblem } from './ToyotaIcons';

interface BootScreenProps {
  mode: 'on' | 'off';
}

export const ToyotaBootScreen: React.FC<BootScreenProps> = ({ mode }) => (
  <div className="absolute inset-0 z-50 bg-[#050506] flex flex-col items-center justify-center px-8 text-center select-none overflow-hidden">
    {/* Dynamic Twin-Headlight LED Welcome Sweep on Ignition */}
    {mode === 'on' && (
      <div
        className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 flex items-center justify-center"
        aria-hidden="true"
      >
        <div
          className="w-[92%] h-24 animate-boot-led-sweep"
          style={{
            background:
              'radial-gradient(ellipse at 22% 50%, rgba(215,238,255,0.62) 0%, rgba(160,210,255,0.18) 30%, transparent 54%), radial-gradient(ellipse at 78% 50%, rgba(215,238,255,0.62) 0%, rgba(160,210,255,0.18) 30%, transparent 54%), linear-gradient(90deg, transparent 0%, rgba(185,225,255,0.35) 22%, rgba(255,255,255,0.88) 50%, rgba(185,225,255,0.35) 78%, transparent 100%)',
            backgroundSize: '100% 100%, 100% 100%, 100% 2px',
            backgroundPosition: 'center, center, center',
            backgroundRepeat: 'no-repeat',
          }}
        />
      </div>
    )}

    <ToyotaEmblem className="relative z-10 w-36 h-24 text-white" />

    <div className="relative z-10 w-56 h-[2px] bg-[#1E2026] mt-7 overflow-hidden">
      <div className="h-full bg-[#EB0A1E] origin-left animate-boot-sweep" />
    </div>

    <div className="relative z-10 font-display text-3xl font-extrabold tracking-[0.26em] text-white mt-5">
      TOYOTA
    </div>

    <div className="relative z-10 flex items-center gap-2.5 mt-3">
      <GrSportBadge className="h-5" />
      <span className="text-xs font-mono-num tracking-wider text-zinc-400">
        {mode === 'off'
          ? 'DESLIGANDO SISTEMA HILUX SRV...'
          : 'IGNIÇÃO LED · HILUX SRV 2013 3.0 D-4D'}
      </span>
    </div>
  </div>
);

interface LockScreenProps {
  timeStr: string;
  dateStr: string;
  voltage: number;
  onUnlock: () => void;
}

export const ToyotaLockScreen: React.FC<LockScreenProps> = ({
  timeStr,
  dateStr,
  voltage,
  onUnlock,
}) => (
  <div className="absolute inset-0 z-50 flex flex-col items-center justify-between py-12 px-8 select-none toyota-racing-bg">
    <div className="flex flex-col items-center gap-3">
      <ToyotaEmblem className="w-16 h-11 text-white" />
      <GrSportBadge className="h-5" />
    </div>

    <div className="text-center">
      <div className="font-mono-num text-7xl font-bold tracking-tight text-white leading-none">
        {timeStr}
      </div>
      <div className="text-sm text-zinc-300 mt-3 capitalize">{dateStr}</div>
      <div className="text-xs font-mono-num text-zinc-400 mt-4 flex items-center justify-center gap-2">
        <span>Toyota Hilux SRV 2013</span>
        <span aria-hidden="true">·</span>
        <span>Bateria {voltage.toFixed(1)}V</span>
        <span aria-hidden="true">·</span>
        <span>3.0 D-4D</span>
      </div>
    </div>

    <button
      onClick={onUnlock}
      className="min-h-[54px] px-8 bg-[#EB0A1E] hover:bg-[#C90819] text-white font-display text-lg font-bold tracking-widest flex items-center gap-3 transition-transform active:scale-[0.98]"
    >
      <Unlock className="w-5 h-5" />
      TOQUE PARA DESBLOQUEAR
    </button>
  </div>
);

interface ReverseCameraProps {
  onClose: () => void;
}

export const ReverseCameraOverlay: React.FC<ReverseCameraProps> = ({ onClose }) => (
  <div className="absolute inset-0 z-50 bg-[#08090C] flex flex-col justify-between p-4 select-none">
    <div className="flex items-center justify-between border-b border-[#252830] pb-2.5">
      <div className="flex items-center gap-2.5">
        <Camera className="w-5 h-5 text-[#EB0A1E]" />
        <span className="font-display text-lg font-bold tracking-wider text-white">
          CÂMERA DE RÉ — CAN BUS ATIVO (MARCHA R)
        </span>
      </div>
      <button
        onClick={onClose}
        className="min-w-[44px] min-h-[44px] bg-[#1A1D24] hover:bg-[#EB0A1E] flex items-center justify-center text-white"
        aria-label="Fechar câmera de ré"
      >
        <X className="w-5 h-5" />
      </button>
    </div>

    {/* Simulated AHD Reverse Camera Feed with Dynamic Parking Guidelines */}
    <div className="relative flex-1 my-3 bg-[#101318] border border-[#252830] overflow-hidden flex items-center justify-center">
      <svg viewBox="0 0 600 420" className="w-full h-full">
        <defs>
          <linearGradient id="asphaltGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#141820" />
            <stop offset="100%" stopColor="#1E222A" />
          </linearGradient>
        </defs>
        <rect width="600" height="420" fill="url(#asphaltGrad)" />
        {/* Horizon & Ground Grid */}
        <line x1="0" y1="110" x2="600" y2="110" stroke="#2D3340" strokeWidth="1.5" />

        {/* Dynamic Parking Distance Lines (Green / Yellow / Red Toyota Guidelines) */}
        <path d="M 190 150 L 95 400" stroke="#22C55E" strokeWidth="4" fill="none" />
        <path d="M 410 150 L 505 400" stroke="#22C55E" strokeWidth="4" fill="none" />

        <line x1="172" y1="195" x2="428" y2="195" stroke="#22C55E" strokeWidth="2.5" strokeDasharray="10 6" />
        <text x="440" y="199" fill="#22C55E" fontSize="13" fontFamily="JetBrains Mono">2.0m</text>

        <line x1="142" y1="275" x2="458" y2="275" stroke="#F59E0B" strokeWidth="3" strokeDasharray="10 6" />
        <text x="470" y="279" fill="#F59E0B" fontSize="13" fontFamily="JetBrains Mono">1.0m</text>

        <line x1="112" y1="355" x2="488" y2="355" stroke="#EB0A1E" strokeWidth="4" />
        <text x="498" y="359" fill="#EB0A1E" fontSize="13" fontWeight="700" fontFamily="JetBrains Mono">0.4m</text>
      </svg>

      <div className="absolute bottom-3 left-3 bg-black/80 border border-[#EB0A1E] px-3 py-1.5 text-xs font-mono-num text-white">
        VERIFIQUE OS ARREDORES · SENSOR ESTACIONAMENTO ATIVO
      </div>
    </div>

    <div className="flex items-center justify-between text-xs text-zinc-400">
      <div className="flex items-center gap-2">
        <Lock className="w-3.5 h-3.5 text-zinc-500" />
        <span>Entrada CVBS / AHD 720p nativa da multimídia Android</span>
      </div>
      <button
        onClick={onClose}
        className="min-h-[42px] px-4 bg-[#EB0A1E] text-white font-semibold"
      >
        Voltar ao Launcher
      </button>
    </div>
  </div>
);
