import React from 'react';
import { Cpu, RotateCcw, Sliders, Upload, Volume2, X } from 'lucide-react';
import {
  CanProtocol,
  HiluxColor,
  LauncherPreferences,
} from '../types/launcher';
import { GrSportBadge, ToyotaEmblem } from './ToyotaIcons';

interface HiddenConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  prefs: LauncherPreferences;
  onUpdatePrefs: (patch: Partial<LauncherPreferences>) => void;
  onResetPrefs: () => void;
  onUploadCustomPng: (target: HiluxColor, dataUrl: string) => void;
  onOpenSwc: () => void;
}

const CAN_PROTOCOLS: { id: CanProtocol; label: string }[] = [
  { id: 'TOYOTA_HILUX_2005_2015_RAISE', label: 'Raise CAN Box — Toyota Hilux 2005–2015 (SRV)' },
  { id: 'TOYOTA_HILUX_SIMPLESOFT_TY02', label: 'SimpleSoft TY-02 — Hilux / SW4 3.0 D-4D' },
  { id: 'HIWORLD_TY05_CANBOX', label: 'Hiworld TY-05 — CAN + Ar Digital' },
  { id: 'OBD2_ELM327_BT', label: 'OBD2 ELM327 Bluetooth Direto (ISO 15765-4)' },
];

export const HiddenConfigModal: React.FC<HiddenConfigModalProps> = ({
  isOpen,
  onClose,
  prefs,
  onUpdatePrefs,
  onResetPrefs,
  onUploadCustomPng,
  onOpenSwc,
}) => {
  if (!isOpen) return null;

  const handleFileChange = (
    target: HiluxColor,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUploadCustomPng(target, reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="absolute inset-0 z-50 bg-[#0A0A0B] flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-[#121418] border-b border-[#EB0A1E]">
        <div className="flex items-center gap-3 min-w-0">
          <ToyotaEmblem className="w-7 h-5 text-white shrink-0" />
          <GrSportBadge className="h-4 shrink-0" />
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold tracking-wide text-white leading-none truncate">
              MENU OCULTO DE FÁBRICA — HILUX SRV 2013
            </h2>
            <p className="text-[11px] text-zinc-400 truncate mt-0.5">
              Hilux SRV 2013 Prata · Calibração CAN Box · Volante SWC · PNG
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="min-w-[44px] min-h-[44px] bg-[#1C1F26] hover:bg-[#EB0A1E] flex items-center justify-center text-white shrink-0"
          aria-label="Fechar configurações ocultas"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {/* 1. Steering Wheel CAN Bus Shortcut + Vehicle Profile */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-sm font-bold tracking-wider text-zinc-300">
              1. VEÍCULO E COMANDOS DO VOLANTE (SWC)
            </h3>
            <span className="px-2 py-0.5 bg-[#171A22] border border-[#2C313D] text-[10px] font-mono-num text-zinc-300">
              PRATA METÁLICO
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenSwc}
            className="w-full min-h-[48px] px-3.5 py-2.5 bg-[#1A1013] hover:bg-[#281217] border border-[#EB0A1E] flex items-center justify-between gap-3 text-left transition-colors"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Cpu className="w-5 h-5 text-[#EB0A1E] shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-bold text-white">
                  Configurar Botões do Volante (SWC · CAN Bus)
                </div>
                <div className="text-[11px] text-zinc-400 truncate">
                  Mapear VOL+, VOL−, SEEK, MODE, DISP e Telefone (Toque Curto &amp; Longo)
                </div>
              </div>
            </div>
            <span className="px-2.5 py-1 bg-[#EB0A1E] text-[11px] font-bold text-white shrink-0">
              Abrir SWC
            </span>
          </button>
        </div>

        {/* 2. System Feedback Beeps */}
        <div className="space-y-2.5 border-t border-[#22252E] pt-4">
          <div className="flex items-center gap-2">
            <Volume2 className="w-4 h-4 text-[#EB0A1E]" />
            <h3 className="font-display text-sm font-bold tracking-wider text-zinc-300">
              2. ALERTAS E BIPES DO SISTEMA
            </h3>
          </div>
          <label className="bg-[#13151B] border border-[#262933] p-3 flex items-center justify-between gap-3 cursor-pointer">
            <div>
              <div className="text-xs font-semibold text-white">
                Bipes de Toque e Alerta de Temperatura (&gt;105°C)
              </div>
              <div className="text-[11px] text-zinc-400">
                Feedback sonoro nos botões da multimídia e aviso de superaquecimento CAN
              </div>
            </div>
            <input
              type="checkbox"
              checked={prefs.soundEffectsEnabled}
              onChange={(e) => onUpdatePrefs({ soundEffectsEnabled: e.target.checked })}
              className="w-5 h-5 accent-[#EB0A1E]"
            />
          </label>
        </div>

        {/* 3. CAN Box & OBD2 Calibration */}
        <div className="space-y-3 border-t border-[#22252E] pt-4">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[#EB0A1E]" />
            <h3 className="font-display text-sm font-bold tracking-wider text-zinc-300">
              3. CALIBRAÇÃO CAN BOX + OBD2
            </h3>
          </div>

          <div className="bg-[#13151B] border border-[#262933] p-3 space-y-3">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                Protocolo CAN Box da Multimídia
              </label>
              <select
                value={prefs.canCalibration.protocol}
                onChange={(e) =>
                  onUpdatePrefs({
                    canCalibration: {
                      ...prefs.canCalibration,
                      protocol: e.target.value as CanProtocol,
                    },
                  })
                }
                className="w-full min-h-[40px] bg-[#0B0C0F] border border-[#2E323D] px-3 text-xs text-white"
              >
                {CAN_PROTOCOLS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-zinc-400">Multiplicador RPM</span>
                  <span className="font-mono-num text-white">
                    {prefs.canCalibration.rpmMultiplier.toFixed(2)}x
                  </span>
                </div>
                <input
                  type="range"
                  min={0.8}
                  max={1.2}
                  step={0.01}
                  value={prefs.canCalibration.rpmMultiplier}
                  onChange={(e) =>
                    onUpdatePrefs({
                      canCalibration: {
                        ...prefs.canCalibration,
                        rpmMultiplier: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full accent-[#EB0A1E]"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-zinc-400">Offset Velocidade</span>
                  <span className="font-mono-num text-white">
                    {prefs.canCalibration.speedOffset >= 0 ? '+' : ''}
                    {prefs.canCalibration.speedOffset} km/h
                  </span>
                </div>
                <input
                  type="range"
                  min={-10}
                  max={10}
                  step={1}
                  value={prefs.canCalibration.speedOffset}
                  onChange={(e) =>
                    onUpdatePrefs({
                      canCalibration: {
                        ...prefs.canCalibration,
                        speedOffset: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full accent-[#EB0A1E]"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-zinc-400">Offset Temp. Motor</span>
                  <span className="font-mono-num text-white">
                    {prefs.canCalibration.tempOffset >= 0 ? '+' : ''}
                    {prefs.canCalibration.tempOffset}°C
                  </span>
                </div>
                <input
                  type="range"
                  min={-8}
                  max={8}
                  step={1}
                  value={prefs.canCalibration.tempOffset}
                  onChange={(e) =>
                    onUpdatePrefs({
                      canCalibration: {
                        ...prefs.canCalibration,
                        tempOffset: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full accent-[#EB0A1E]"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-zinc-400">Alerta Superaquecimento</span>
                  <span className="font-mono-num text-[#EB0A1E] font-bold">
                    &gt;{prefs.canCalibration.overheatThreshold}°C
                  </span>
                </div>
                <input
                  type="range"
                  min={95}
                  max={115}
                  step={1}
                  value={prefs.canCalibration.overheatThreshold}
                  onChange={(e) =>
                    onUpdatePrefs({
                      canCalibration: {
                        ...prefs.canCalibration,
                        overheatThreshold: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full accent-[#EB0A1E]"
                />
              </div>
            </div>
          </div>
        </div>

        {/* 4. Custom PNG Swapper */}
        <div className="space-y-2.5 border-t border-[#22252E] pt-4">
          <div className="flex items-center gap-2">
            <Upload className="w-4 h-4 text-[#EB0A1E]" />
            <h3 className="font-display text-sm font-bold tracking-wider text-zinc-300">
              4. TROCAR IMAGEM PNG DA HILUX SRV 2013
            </h3>
          </div>
          <p className="text-xs text-zinc-400">
            Envie seu próprio arquivo PNG da Hilux SRV 2013 para testar direto no launcher.
          </p>
          <label className="min-h-[42px] px-3 py-2 bg-[#13151B] border border-[#262933] hover:border-[#EB0A1E] flex items-center justify-center gap-2 text-xs font-semibold text-white cursor-pointer">
            <Upload className="w-3.5 h-3.5 text-[#EB0A1E]" />
            Trocar PNG Hilux Prata
            <input
              type="file"
              accept="image/png,image/webp,image/jpeg"
              onChange={(e) => handleFileChange('prata', e)}
              className="hidden"
            />
          </label>
        </div>

        {/* Reset & Close */}
        <div className="flex items-center justify-between pt-2 border-t border-[#22252E]">
          <button
            onClick={onResetPrefs}
            className="min-h-[42px] px-4 bg-[#181B22] hover:bg-[#252933] border border-[#2E323D] text-xs font-semibold text-zinc-200 flex items-center gap-2"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restaurar Padrão Toyota
          </button>
          <button
            onClick={onClose}
            className="min-h-[42px] px-6 bg-[#EB0A1E] hover:bg-[#C90819] text-xs font-bold text-white"
          >
            Salvar e Voltar
          </button>
        </div>
      </div>
    </div>
  );
};
