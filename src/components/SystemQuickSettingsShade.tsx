import React from 'react';
import {
  Activity,
  Bluetooth,
  Camera,
  ChevronUp,
  Cpu,
  Hand,
  Lightbulb,
  Lock,
  Moon,
  Power,
  Satellite,
  Sliders,
  Sun,
  Volume2,
  Wifi,
  X,
} from 'lucide-react';
import { GrSportBadge, ToyotaEmblem } from './ToyotaIcons';

interface SystemQuickSettingsShadeProps {
  isOpen: boolean;
  onClose: () => void;
  brightness: number;
  onBrightnessChange: (val: number) => void;
  volume: number;
  onVolumeChange: (val: number) => void;
  wifiEnabled: boolean;
  onToggleWifi: () => void;
  bluetoothEnabled: boolean;
  onToggleBluetooth: () => void;
  gpsEnabled: boolean;
  onToggleGps: () => void;
  nightDimMode: boolean;
  onToggleNightDim: () => void;
  headlightsOn: boolean;
  onToggleHeadlights: () => void;
  soundEffectsEnabled: boolean;
  onToggleSoundEffects: () => void;
  swcEnabled: boolean;
  onToggleSwcEnabled: () => void;
  gesturesEnabled: boolean;
  onToggleGesturesEnabled: () => void;
  onOpenSwc: () => void;
  onOpenObd2: () => void;
  onOpenHiddenConfig: () => void;
  onOpenReverseCam: () => void;
  onLockScreen: () => void;
  onRestartLauncher: () => void;
}

export const SystemQuickSettingsShade: React.FC<SystemQuickSettingsShadeProps> = ({
  isOpen,
  onClose,
  brightness,
  onBrightnessChange,
  volume,
  onVolumeChange,
  wifiEnabled,
  onToggleWifi,
  bluetoothEnabled,
  onToggleBluetooth,
  gpsEnabled,
  onToggleGps,
  nightDimMode,
  onToggleNightDim,
  headlightsOn,
  onToggleHeadlights,
  soundEffectsEnabled,
  onToggleSoundEffects,
  swcEnabled,
  onToggleSwcEnabled,
  gesturesEnabled,
  onToggleGesturesEnabled,
  onOpenSwc,
  onOpenObd2,
  onOpenHiddenConfig,
  onOpenReverseCam,
  onLockScreen,
  onRestartLauncher,
}) => {
  if (!isOpen) return null;

  const quickTiles = [
    {
      id: 'wifi',
      label: 'Wi-Fi',
      sub: wifiEnabled ? 'Conectado' : 'Desligado',
      active: wifiEnabled,
      icon: <Wifi className="w-4 h-4" />,
      onClick: onToggleWifi,
    },
    {
      id: 'bt',
      label: 'Bluetooth',
      sub: bluetoothEnabled ? 'OBD2 · Áudio' : 'Desligado',
      active: bluetoothEnabled,
      icon: <Bluetooth className="w-4 h-4" />,
      onClick: onToggleBluetooth,
    },
    {
      id: 'gps',
      label: 'GPS',
      sub: gpsEnabled ? 'Ativo' : 'Pausado',
      active: gpsEnabled,
      icon: <Satellite className="w-4 h-4" />,
      onClick: onToggleGps,
    },
    {
      id: 'led',
      label: 'Faróis LED',
      sub: headlightsOn ? '6500K ON' : 'Desligados',
      active: headlightsOn,
      icon: <Lightbulb className="w-4 h-4" />,
      onClick: onToggleHeadlights,
    },
    {
      id: 'night',
      label: 'Modo Noite',
      sub: nightDimMode ? 'Suave' : 'Normal',
      active: nightDimMode,
      icon: <Moon className="w-4 h-4" />,
      onClick: onToggleNightDim,
    },
    {
      id: 'sound',
      label: 'Bipes OS',
      sub: soundEffectsEnabled ? 'Ativados' : 'Silencioso',
      active: soundEffectsEnabled,
      icon: <Volume2 className="w-4 h-4" />,
      onClick: onToggleSoundEffects,
    },
    {
      id: 'swc',
      label: 'Volante SWC',
      sub: swcEnabled ? 'CAN Ativo' : 'Desativado',
      active: swcEnabled,
      icon: <Cpu className="w-4 h-4" />,
      onClick: onToggleSwcEnabled,
    },
    {
      id: 'gestures',
      label: 'Gestos',
      sub: gesturesEnabled ? '4 Direções' : 'Desativado',
      active: gesturesEnabled,
      icon: <Hand className="w-4 h-4" />,
      onClick: onToggleGesturesEnabled,
    },
  ];

  return (
    <div
      className="absolute inset-0 z-50 bg-black/75 flex flex-col justify-between select-none"
      onClick={onClose}
    >
      {/* Top Pull-Down System Options Panel */}
      <div
        className="w-full bg-[#0C0E13] border-b-2 border-[#EB0A1E] shadow-[0_24px_50px_rgba(0,0,0,0.9)] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 py-3 bg-[#11131A] border-b border-[#242834] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <ToyotaEmblem className="w-6 h-4 text-[#EB0A1E] shrink-0" />
            <GrSportBadge className="h-3.5 shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-base font-extrabold tracking-wider text-white leading-none truncate">
                OPÇÕES DO SISTEMA — ANDROID OS
              </h2>
              <p className="text-[10px] text-zinc-400 truncate mt-0.5">
                Central Tesla 9,7&quot; · Toyota Hilux SRV 2013 Prata
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[38px] min-h-[38px] bg-[#1B1E27] hover:bg-[#EB0A1E] flex items-center justify-center text-white transition-colors shrink-0"
            aria-label="Fechar menu de opções do sistema"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 max-h-[82vh] overflow-y-auto">
          {/* Quick Toggles Grid */}
          <div className="grid grid-cols-4 gap-2">
            {quickTiles.map((tile) => (
              <button
                key={tile.id}
                type="button"
                onClick={tile.onClick}
                className={`min-h-[66px] p-2 border flex flex-col items-center justify-center gap-1 text-center transition-colors ${
                  tile.active
                    ? 'bg-[#220E12] border-[#EB0A1E] text-white'
                    : 'bg-[#14171F] border-[#262A35] text-zinc-400 hover:border-zinc-500 hover:text-zinc-200'
                }`}
              >
                <span className={tile.active ? 'text-[#EB0A1E]' : 'text-zinc-400'}>
                  {tile.icon}
                </span>
                <span className="text-[11px] font-bold leading-tight truncate w-full">
                  {tile.label}
                </span>
                <span className="text-[9px] opacity-80 truncate w-full">{tile.sub}</span>
              </button>
            ))}
          </div>

          {/* Sliders: Brightness & Master Volume */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#12151C] border border-[#252934] p-3">
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-zinc-300 font-semibold flex items-center gap-1.5">
                  <Sun className="w-3.5 h-3.5 text-[#EB0A1E]" />
                  Brilho da Tela
                </span>
                <span className="font-mono-num text-white font-bold">{brightness}%</span>
              </div>
              <input
                type="range"
                min={30}
                max={100}
                step={5}
                value={brightness}
                onChange={(e) => onBrightnessChange(Number(e.target.value))}
                className="w-full accent-[#EB0A1E]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-zinc-300 font-semibold flex items-center gap-1.5">
                  <Volume2 className="w-3.5 h-3.5 text-[#EB0A1E]" />
                  Volume Geral
                </span>
                <span className="font-mono-num text-white font-bold">{volume}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={2}
                value={volume}
                onChange={(e) => onVolumeChange(Number(e.target.value))}
                className="w-full accent-[#EB0A1E]"
              />
            </div>
          </div>

          {/* System Shortcuts */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSwc();
              }}
              className="min-h-[42px] px-2.5 bg-[#151821] hover:bg-[#EB0A1E] border border-[#2A2F3B] text-[11px] font-bold text-white flex items-center justify-center gap-1.5 transition-colors"
            >
              <Cpu className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Volante SWC</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenObd2();
              }}
              className="min-h-[42px] px-2.5 bg-[#151821] hover:bg-[#EB0A1E] border border-[#2A2F3B] text-[11px] font-bold text-white flex items-center justify-center gap-1.5 transition-colors"
            >
              <Activity className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">OBD2 GR</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenHiddenConfig();
              }}
              className="min-h-[42px] px-2.5 bg-[#151821] hover:bg-[#EB0A1E] border border-[#2A2F3B] text-[11px] font-bold text-white flex items-center justify-center gap-1.5 transition-colors"
            >
              <Sliders className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Config CAN</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenReverseCam();
              }}
              className="min-h-[42px] px-2.5 bg-[#151821] hover:bg-[#232734] border border-[#2A2F3B] text-[11px] font-semibold text-zinc-200 flex items-center justify-center gap-1.5 transition-colors"
            >
              <Camera className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Câmera Ré</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onLockScreen();
              }}
              className="min-h-[42px] px-2.5 bg-[#151821] hover:bg-[#232734] border border-[#2A2F3B] text-[11px] font-semibold text-zinc-200 flex items-center justify-center gap-1.5 transition-colors"
            >
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Bloquear</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onRestartLauncher();
              }}
              className="min-h-[42px] px-2.5 bg-[#151821] hover:bg-[#232734] border border-[#2A2F3B] text-[11px] font-semibold text-zinc-200 flex items-center justify-center gap-1.5 transition-colors"
            >
              <Power className="w-3.5 h-3.5 text-[#EB0A1E] shrink-0" />
              <span className="truncate">Reiniciar</span>
            </button>
          </div>

          {/* Gesture Cheat-Sheet Reference */}
          <div className="bg-[#090A0E] border border-[#222630] px-3 py-2 grid grid-cols-2 gap-x-4 gap-y-1 text-[10px] text-zinc-400">
            <div>
              <span className="text-[#EB0A1E] font-bold">↑ Baixo → Cima:</span> Gaveta Apps OS
            </div>
            <div>
              <span className="text-[#EB0A1E] font-bold">↓ Cima → Baixo:</span> Opções do Sistema
            </div>
            <div>
              <span className="text-[#EB0A1E] font-bold">→ Esq. → Dir.:</span> Volta uma casa
            </div>
            <div>
              <span className="text-[#EB0A1E] font-bold">← Dir. → Esq.:</span> Volta uma casa
            </div>
          </div>
        </div>

        {/* Bottom Pull-Up Handle */}
        <button
          type="button"
          onClick={onClose}
          className="w-full py-2 bg-[#0F1117] hover:bg-[#171A24] border-t border-[#232733] flex items-center justify-center gap-1.5 text-[11px] font-semibold text-zinc-400 hover:text-white transition-colors"
        >
          <ChevronUp className="w-4 h-4 text-[#EB0A1E]" />
          <span>Deslize para cima ou toque para fechar</span>
        </button>
      </div>
    </div>
  );
};
