import React, { useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  Play,
  Radio,
  RotateCcw,
  Sliders,
  X,
} from 'lucide-react';
import {
  DEFAULT_SWC_CONFIG,
  SWC_ACTION_OPTIONS,
  SwcActionId,
  SwcButtonConfig,
  SwcButtonId,
  SwcConfig,
  SwcSignalSource,
} from '../types/launcher';
import { GrSportBadge, ToyotaEmblem } from './ToyotaIcons';

interface SwcConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  swcConfig: SwcConfig;
  canProtocolLabel: string;
  lastSignalText: string | null;
  onUpdateSwc: (next: SwcConfig) => void;
  onTestButton: (buttonId: SwcButtonId, pressType: 'short' | 'long') => void;
}

const LEFT_BUTTONS: SwcButtonId[] = [
  'vol_up',
  'vol_down',
  'seek_next',
  'seek_prev',
  'mode',
];

const RIGHT_BUTTONS: SwcButtonId[] = ['disp', 'bt_answer', 'bt_hangup'];

const ALL_BUTTON_IDS: SwcButtonId[] = [...LEFT_BUTTONS, ...RIGHT_BUTTONS];

const SIGNAL_SOURCES: { id: SwcSignalSource; label: string; hint: string }[] = [
  {
    id: 'HYBRID_CAN_KEY',
    label: 'Híbrido CAN Box + KEY1/KEY2 (Recomendado)',
    hint: 'Lê frames 0x1D0 do CAN Box e sinais resistivos diretos do chicote Toyota 20 pinos.',
  },
  {
    id: 'CAN_BOX_TOYOTA',
    label: 'CAN Box Digital (Raise / SimpleSoft / Hiworld)',
    hint: 'Decodifica todos os botões via barramento CAN serial da multimídia Tesla.',
  },
  {
    id: 'RESISTIVE_KEY1_KEY2',
    label: 'Resistivo Direto (Fios KEY1 / KEY2 + GND)',
    hint: 'Leitura direta de resistência (0 Ω a 3,1 kΩ) no chicote original Hilux SRV 2013.',
  },
];

function getActionLabel(actionId: SwcActionId): string {
  return SWC_ACTION_OPTIONS.find((a) => a.id === actionId)?.label || actionId;
}

export const SwcConfigModal: React.FC<SwcConfigModalProps> = ({
  isOpen,
  onClose,
  swcConfig,
  canProtocolLabel,
  lastSignalText,
  onUpdateSwc,
  onTestButton,
}) => {
  const [selectedId, setSelectedId] = useState<SwcButtonId>('vol_up');
  const [learningId, setLearningId] = useState<SwcButtonId | null>(null);
  const [learnConfirmedId, setLearnConfirmedId] = useState<SwcButtonId | null>(null);

  if (!isOpen) return null;

  const selectedBtn: SwcButtonConfig = swcConfig.buttons[selectedId];

  const updateButton = (id: SwcButtonId, patch: Partial<SwcButtonConfig>) => {
    onUpdateSwc({
      ...swcConfig,
      buttons: {
        ...swcConfig.buttons,
        [id]: {
          ...swcConfig.buttons[id],
          ...patch,
        },
      },
    });
  };

  const handleWheelButtonClick = (id: SwcButtonId) => {
    if (learningId) {
      // Capture simulated CAN / resistive signal for the button being learned
      const captured = swcConfig.buttons[id];
      updateButton(learningId, {
        canFrameHex: captured.canFrameHex,
        resistanceOhm: captured.resistanceOhm,
        androidKeyCode: captured.androidKeyCode,
        learned: true,
      });
      setLearnConfirmedId(learningId);
      setSelectedId(learningId);
      setLearningId(null);
      window.setTimeout(() => {
        setLearnConfirmedId((cur) => (cur === learningId ? null : cur));
      }, 2200);
      return;
    }

    setSelectedId(id);
  };

  const handleResetAll = () => {
    setLearningId(null);
    onUpdateSwc(DEFAULT_SWC_CONFIG);
  };

  return (
    <div className="absolute inset-0 z-50 bg-[#0A0A0B] flex flex-col overflow-hidden select-none">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-[#121418] border-b border-[#EB0A1E] shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <ToyotaEmblem className="w-7 h-5 text-white shrink-0" />
          <GrSportBadge className="h-4 shrink-0" />
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold tracking-wide text-white leading-none truncate">
              COMANDOS DO VOLANTE (SWC · CAN BUS)
            </h2>
            <p className="text-[11px] text-zinc-400 truncate mt-0.5">
              Hilux SRV 2013 · {canProtocolLabel}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="min-w-[44px] min-h-[44px] bg-[#1C1F26] hover:bg-[#EB0A1E] flex items-center justify-center text-white shrink-0 transition-colors"
          aria-label="Fechar painel SWC"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Enable Toggle & Live CAN Readout Bar */}
        <div className="bg-[#12151C] border border-[#262A35] p-3 flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={swcConfig.enabled}
              onChange={(e) =>
                onUpdateSwc({ ...swcConfig, enabled: e.target.checked })
              }
              className="w-4 h-4 accent-[#EB0A1E]"
            />
            <div>
              <div className="text-xs font-bold text-white">
                Comandos do Volante (SWC) Ativos
              </div>
              <div className="text-[10px] text-zinc-400">
                Recebe toque curto e toque longo via CAN Box / KEY1-KEY2
              </div>
            </div>
          </label>

          <div className="bg-[#090A0D] border border-[#252933] px-2.5 py-1.5 font-mono-num text-[11px] text-zinc-200 flex items-center gap-2">
            <Cpu className="w-3.5 h-3.5 text-[#EB0A1E] shrink-0" />
            <span className="truncate max-w-[230px]">
              {lastSignalText || `CAN ${selectedBtn.canFrameHex} · ${selectedBtn.resistanceOhm}`}
            </span>
          </div>
        </div>

        {/* Learning Mode Banner */}
        {learningId && (
          <div className="bg-[#250D12] border border-[#EB0A1E] px-3.5 py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Radio className="w-4 h-4 text-[#EB0A1E] animate-pulse shrink-0" />
              <div className="text-xs text-white leading-snug">
                <span className="font-bold">Modo Aprendizagem CAN ativo</span> para{' '}
                <span className="text-[#FF7885] font-bold">
                  {swcConfig.buttons[learningId].label}
                </span>
                . Pressione o botão desejado no diagrama do volante abaixo para gravar o sinal.
              </div>
            </div>
            <button
              type="button"
              onClick={() => setLearningId(null)}
              className="px-2.5 py-1 bg-[#181B22] border border-[#3A3F4D] text-[11px] font-semibold text-zinc-200 shrink-0"
            >
              Cancelar
            </button>
          </div>
        )}

        {/* INTERACTIVE HILUX SRV 2013 STEERING WHEEL DIAGRAM */}
        <div className="bg-[#111319] border border-[#252934] p-3.5">
          <div className="flex items-center justify-between mb-2.5">
            <span className="font-display text-xs font-bold tracking-wider text-zinc-300 uppercase">
              Volante Toyota Hilux SRV 2013 — Selecione um botão
            </span>
            <span className="text-[10px] font-mono-num text-zinc-400">
              Toque para editar · Curto &amp; Longo
            </span>
          </div>

          <div className="grid grid-cols-12 gap-2 items-center">
            {/* LEFT POD: Audio & Mode */}
            <div className="col-span-4 space-y-1.5">
              <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider text-center">
                Lado Esquerdo · Áudio
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {(['vol_up', 'seek_next', 'vol_down', 'seek_prev'] as SwcButtonId[]).map(
                  (id) => {
                    const b = swcConfig.buttons[id];
                    const isSelected = selectedId === id;
                    const isLearningTarget = learningId === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => handleWheelButtonClick(id)}
                        className={`min-h-[42px] px-1.5 py-1 border text-center transition-all ${
                          isLearningTarget
                            ? 'bg-[#360E15] border-[#EB0A1E] text-white animate-pulse'
                            : isSelected
                              ? 'bg-[#EB0A1E] border-[#EB0A1E] text-white shadow-[0_0_12px_rgba(235,10,30,0.45)]'
                              : 'bg-[#171A22] border-[#2C313E] text-zinc-200 hover:border-zinc-400'
                        }`}
                      >
                        <div className="font-mono-num text-[11px] font-extrabold leading-tight">
                          {b.shortLabel}
                        </div>
                        <div className="text-[9px] opacity-80 truncate">
                          {b.resistanceOhm.split('·')[0].trim()}
                        </div>
                      </button>
                    );
                  }
                )}
              </div>
              {/* MODE full-width bar below */}
              {(() => {
                const b = swcConfig.buttons.mode;
                const isSelected = selectedId === 'mode';
                const isLearningTarget = learningId === 'mode';
                return (
                  <button
                    type="button"
                    onClick={() => handleWheelButtonClick('mode')}
                    className={`w-full min-h-[36px] px-2 border text-center transition-all ${
                      isLearningTarget
                        ? 'bg-[#360E15] border-[#EB0A1E] text-white animate-pulse'
                        : isSelected
                          ? 'bg-[#EB0A1E] border-[#EB0A1E] text-white shadow-[0_0_12px_rgba(235,10,30,0.45)]'
                          : 'bg-[#171A22] border-[#2C313E] text-zinc-200 hover:border-zinc-400'
                    }`}
                  >
                    <span className="font-mono-num text-[11px] font-extrabold">
                      {b.shortLabel}
                    </span>
                  </button>
                );
              })()}
            </div>

            {/* CENTER HUB: Hilux Airbag Emblem + Selected CAN Telemetry */}
            <div className="col-span-4 flex flex-col items-center justify-center py-2">
              <div className="relative w-28 h-28 rounded-full border-[5px] border-[#232732] bg-[#0B0C10] shadow-[inset_0_0_18px_rgba(0,0,0,0.9)] flex flex-col items-center justify-center p-2 text-center">
                <div className="absolute inset-1.5 rounded-full border border-[#EB0A1E]/40 pointer-events-none" />
                <ToyotaEmblem className="w-10 h-7 text-zinc-100 mb-1" />
                <div className="font-mono-num text-[10px] font-bold text-[#EB0A1E] leading-tight">
                  {selectedBtn.shortLabel}
                </div>
                <div className="font-mono-num text-[9px] text-zinc-400 leading-tight mt-0.5">
                  {selectedBtn.canFrameHex}
                </div>
              </div>
              {learnConfirmedId === selectedId && (
                <div className="mt-1.5 flex items-center gap-1 text-[10px] font-semibold text-emerald-400">
                  <CheckCircle2 className="w-3 h-3" />
                  Sinal CAN gravado!
                </div>
              )}
            </div>

            {/* RIGHT POD: DISP & Bluetooth Calls */}
            <div className="col-span-4 space-y-1.5">
              <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider text-center">
                Lado Direito · DISP / Tel
              </div>
              {RIGHT_BUTTONS.map((id) => {
                const b = swcConfig.buttons[id];
                const isSelected = selectedId === id;
                const isLearningTarget = learningId === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleWheelButtonClick(id)}
                    className={`w-full min-h-[38px] px-2 py-1 border flex items-center justify-between transition-all ${
                      isLearningTarget
                        ? 'bg-[#360E15] border-[#EB0A1E] text-white animate-pulse'
                        : isSelected
                          ? 'bg-[#EB0A1E] border-[#EB0A1E] text-white shadow-[0_0_12px_rgba(235,10,30,0.45)]'
                          : 'bg-[#171A22] border-[#2C313E] text-zinc-200 hover:border-zinc-400'
                    }`}
                  >
                    <span className="font-mono-num text-[11px] font-extrabold">
                      {b.shortLabel}
                    </span>
                    <span className="text-[9px] opacity-80">
                      {b.resistanceOhm.split('·')[0].trim()}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* SELECTED BUTTON CONFIGURATION PANEL */}
        <div className="bg-[#13151C] border border-[#EB0A1E]/75 p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#242834] pb-2.5">
            <div>
              <div className="font-display text-base font-bold text-white leading-none">
                Botão Selecionado: {selectedBtn.label}
              </div>
              <div className="font-mono-num text-[11px] text-zinc-400 mt-1">
                Frame CAN: {selectedBtn.canFrameHex} · {selectedBtn.resistanceOhm} · KeyCode Android #{selectedBtn.androidKeyCode}
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                setLearningId((cur) => (cur === selectedBtn.id ? null : selectedBtn.id))
              }
              className={`min-h-[36px] px-3 text-xs font-bold flex items-center gap-1.5 border transition-colors ${
                learningId === selectedBtn.id
                  ? 'bg-[#EB0A1E] border-[#EB0A1E] text-white'
                  : 'bg-[#1B1F28] border-[#343947] hover:border-[#EB0A1E] text-white'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              {learningId === selectedBtn.id ? 'Aguardando Sinal...' : 'Aprender Sinal CAN'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Short Press Action */}
            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold text-zinc-300">
                Ação — Toque Curto (&lt;{swcConfig.longPressMs}ms)
              </label>
              <select
                value={selectedBtn.shortAction}
                onChange={(e) =>
                  updateButton(selectedBtn.id, {
                    shortAction: e.target.value as SwcActionId,
                  })
                }
                className="w-full min-h-[40px] bg-[#0B0C10] border border-[#2F3441] focus:border-[#EB0A1E] focus:outline-none px-2.5 text-xs text-white"
              >
                {SWC_ACTION_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    [{opt.category}] {opt.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => onTestButton(selectedBtn.id, 'short')}
                className="w-full min-h-[34px] bg-[#1A1D26] hover:bg-[#EB0A1E] border border-[#2E3340] text-[11px] font-semibold text-white flex items-center justify-center gap-1.5 transition-colors"
              >
                <Play className="w-3 h-3" />
                Testar Toque Curto
              </button>
            </div>

            {/* Long Press Action */}
            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold text-zinc-300">
                Ação — Toque Longo (&ge;{swcConfig.longPressMs}ms)
              </label>
              <select
                value={selectedBtn.longAction}
                onChange={(e) =>
                  updateButton(selectedBtn.id, {
                    longAction: e.target.value as SwcActionId,
                  })
                }
                className="w-full min-h-[40px] bg-[#0B0C10] border border-[#2F3441] focus:border-[#EB0A1E] focus:outline-none px-2.5 text-xs text-white"
              >
                {SWC_ACTION_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    [{opt.category}] {opt.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => onTestButton(selectedBtn.id, 'long')}
                className="w-full min-h-[34px] bg-[#1A1D26] hover:bg-[#EB0A1E] border border-[#2E3340] text-[11px] font-semibold text-white flex items-center justify-center gap-1.5 transition-colors"
              >
                <Play className="w-3 h-3" />
                Testar Toque Longo
              </button>
            </div>
          </div>
        </div>

        {/* ALL 8 BUTTONS MAPPING SUMMARY */}
        <div className="space-y-2">
          <div className="font-display text-xs font-bold tracking-wider text-zinc-400 uppercase">
            Mapa Completo dos 8 Botões do Volante
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {ALL_BUTTON_IDS.map((id) => {
              const b = swcConfig.buttons[id];
              const active = selectedId === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSelectedId(id)}
                  className={`p-2 border text-left transition-colors ${
                    active
                      ? 'bg-[#210E12] border-[#EB0A1E]'
                      : 'bg-[#12141A] border-[#252933] hover:border-zinc-500'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono-num text-[11px] font-bold text-white">
                      {b.shortLabel}
                    </span>
                    <span className="font-mono-num text-[9px] text-zinc-400">
                      {b.canFrameHex}
                    </span>
                  </div>
                  <div className="text-[10px] text-zinc-300 truncate mt-1">
                    Curto: <span className="text-white">{getActionLabel(b.shortAction)}</span>
                  </div>
                  <div className="text-[10px] text-zinc-400 truncate">
                    Longo: {getActionLabel(b.longAction)}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* CAN BUS & TIMING CALIBRATION */}
        <div className="bg-[#12141B] border border-[#252933] p-3.5 space-y-3">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[#EB0A1E]" />
            <h3 className="font-display text-xs font-bold tracking-wider text-zinc-200 uppercase">
              Parâmetros do Barramento CAN / Chicote KEY1-KEY2
            </h3>
          </div>

          <div>
            <label className="block text-[11px] text-zinc-400 mb-1">
              Modo de Leitura de Sinal do Volante
            </label>
            <select
              value={swcConfig.signalSource}
              onChange={(e) =>
                onUpdateSwc({
                  ...swcConfig,
                  signalSource: e.target.value as SwcSignalSource,
                })
              }
              className="w-full min-h-[38px] bg-[#0B0C10] border border-[#2E323D] px-2.5 text-xs text-white"
            >
              {SIGNAL_SOURCES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
            <p className="text-[10px] text-zinc-400 mt-1">
              {SIGNAL_SOURCES.find((s) => s.id === swcConfig.signalSource)?.hint}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="text-zinc-400">Tempo Toque Longo</span>
                <span className="font-mono-num text-white font-bold">
                  {swcConfig.longPressMs} ms
                </span>
              </div>
              <input
                type="range"
                min={450}
                max={1200}
                step={50}
                value={swcConfig.longPressMs}
                onChange={(e) =>
                  onUpdateSwc({
                    ...swcConfig,
                    longPressMs: Number(e.target.value),
                  })
                }
                className="w-full accent-[#EB0A1E]"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="text-zinc-400">Filtro Debounce CAN</span>
                <span className="font-mono-num text-white font-bold">
                  {swcConfig.debounceMs} ms
                </span>
              </div>
              <input
                type="range"
                min={30}
                max={200}
                step={10}
                value={swcConfig.debounceMs}
                onChange={(e) =>
                  onUpdateSwc({
                    ...swcConfig,
                    debounceMs: Number(e.target.value),
                  })
                }
                className="w-full accent-[#EB0A1E]"
              />
            </div>
          </div>

          <label className="flex items-center justify-between gap-2 pt-1 cursor-pointer">
            <span className="text-xs text-zinc-300">
              Inverter sentido de SEEK ▲ / SEEK ▼ (chicote Raise/SimpleSoft)
            </span>
            <input
              type="checkbox"
              checked={swcConfig.invertSeekKeys}
              onChange={(e) =>
                onUpdateSwc({ ...swcConfig, invertSeekKeys: e.target.checked })
              }
              className="w-4 h-4 accent-[#EB0A1E]"
            />
          </label>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-2 border-t border-[#22252E]">
          <button
            type="button"
            onClick={handleResetAll}
            className="min-h-[42px] px-3.5 bg-[#181B22] hover:bg-[#252933] border border-[#2E323D] text-xs font-semibold text-zinc-200 flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restaurar Padrão Hilux 2013
          </button>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-5 bg-[#EB0A1E] hover:bg-[#C90819] text-xs font-bold text-white"
          >
            Salvar e Voltar
          </button>
        </div>
      </div>
    </div>
  );
};
