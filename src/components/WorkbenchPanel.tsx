import React, { useState } from 'react';
import {
  Activity,
  Code2,
  Cpu,
  Download,
  Flame,
  FolderArchive,
  Gauge,
  Image as ImageIcon,
  Lightbulb,
  Lock,
  PackageCheck,
  Power,
  ShieldAlert,
  Sliders,
  Thermometer,
} from 'lucide-react';
import { CanBusData, GearPosition, SwcButtonId, SwcConfig } from '../types/launcher';
import {
  ANDROID_SOURCE_FILES,
  downloadCompleteAndroidZip,
  downloadFullProjectSourceZip,
  downloadSinglePngAsset,
  EXPORTABLE_PNG_ASSETS,
} from '../utils/androidProjectExporter';

interface WorkbenchPanelProps {
  canData: CanBusData;
  onUpdateCan: (patch: Partial<CanBusData>) => void;
  onTriggerBoot: (mode: 'on' | 'off') => void;
  onTriggerLock: () => void;
  onOpenHiddenConfig: () => void;
  onOpenSwcConfig: () => void;
  onOpenObd2: () => void;
  headlightsOn: boolean;
  onToggleHeadlights: () => void;
  onInjectDtc: () => void;
  swcConfig: SwcConfig;
  lastSwcSignal: string | null;
  onPressSwcButton: (buttonId: SwcButtonId, pressType: 'short' | 'long') => void;
}

const GEARS: GearPosition[] = ['P', 'R', 'N', 'D', '4', '3', '2', 'L'];

const SWC_PAD_ORDER: SwcButtonId[] = [
  'vol_up',
  'vol_down',
  'seek_next',
  'seek_prev',
  'mode',
  'disp',
  'bt_answer',
  'bt_hangup',
];

export const WorkbenchPanel: React.FC<WorkbenchPanelProps> = ({
  canData,
  onUpdateCan,
  onTriggerBoot,
  onTriggerLock,
  onOpenHiddenConfig,
  onOpenSwcConfig,
  onOpenObd2,
  headlightsOn,
  onToggleHeadlights,
  onInjectDtc,
  swcConfig,
  lastSwcSignal,
  onPressSwcButton,
}) => {
  const [activeTab, setActiveTab] = useState<'can' | 'export'>('can');
  const [swcPressMode, setSwcPressMode] = useState<'short' | 'long'>('short');
  const [selectedSourceIdx, setSelectedSourceIdx] = useState(0);
  const [zipLoading, setZipLoading] = useState(false);
  const [zipDone, setZipDone] = useState(false);
  const [fullCodeLoading, setFullCodeLoading] = useState(false);
  const [fullCodeDone, setFullCodeDone] = useState(false);
  const [downloadingPngId, setDownloadingPngId] = useState<string | null>(null);

  const handleDownloadZip = async () => {
    setZipLoading(true);
    setZipDone(false);
    try {
      await downloadCompleteAndroidZip();
      setZipDone(true);
      window.setTimeout(() => setZipDone(false), 3500);
    } finally {
      setZipLoading(false);
    }
  };

  const handleDownloadFullCode = async () => {
    setFullCodeLoading(true);
    setFullCodeDone(false);
    try {
      await downloadFullProjectSourceZip();
      setFullCodeDone(true);
      window.setTimeout(() => setFullCodeDone(false), 3500);
    } finally {
      setFullCodeLoading(false);
    }
  };

  const handleDownloadPng = async (assetId: string) => {
    const item = EXPORTABLE_PNG_ASSETS.find((a) => a.id === assetId);
    if (!item) return;
    setDownloadingPngId(assetId);
    try {
      await downloadSinglePngAsset(item);
    } finally {
      setDownloadingPngId(null);
    }
  };

  return (
    <aside className="bg-[#0F1115] border border-[#23262F] flex flex-col h-full max-h-[960px] overflow-hidden">
      {/* Segmented Navigation Tabs */}
      <div className="grid grid-cols-2 bg-[#0A0B0E] border-b border-[#23262F] p-1 gap-1 shrink-0">
        {(
          [
            { id: 'can', label: 'CAN & Volante', icon: <Sliders className="w-3.5 h-3.5" /> },
            { id: 'export', label: 'APK & PNGs', icon: <FolderArchive className="w-3.5 h-3.5" /> },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`min-h-[42px] px-2.5 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
              activeTab === tab.id
                ? 'bg-[#EB0A1E] text-white'
                : 'text-zinc-400 hover:text-white hover:bg-[#171A21]'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: CAN BUS & STEERING WHEEL SIMULATOR */}
      {activeTab === 'can' && (
        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          <div>
            <h2 className="font-display text-lg font-bold tracking-wide text-white">
              Simulador CAN Box + OBD2 (Hilux 3.0 D-4D)
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Teste todos os dados reais do barramento CAN, alerta acima de 105°C, marcha ré e ignição Toyota.
            </p>
          </div>

          {/* Quick Vehicle Scenarios */}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => onTriggerBoot('on')}
              className="min-h-[42px] px-3 bg-[#171A21] hover:bg-[#222630] border border-[#2B303B] text-xs font-semibold text-white flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <Power className="w-3.5 h-3.5 text-emerald-400" />
              Boot Toyota (3s)
            </button>
            <button
              onClick={() => onTriggerBoot('off')}
              className="min-h-[42px] px-3 bg-[#171A21] hover:bg-[#222630] border border-[#2B303B] text-xs font-semibold text-white flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <Power className="w-3.5 h-3.5 text-[#EB0A1E]" />
              Desligar Carro
            </button>
            <button
              onClick={onToggleHeadlights}
              className="min-h-[42px] px-3 bg-[#EB0A1E] hover:bg-[#C80819] text-xs font-bold text-white flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <Lightbulb className="w-3.5 h-3.5" />
              {headlightsOn ? 'Desligar Faróis LED' : 'Testar Faróis LED'}
            </button>
            <button
              onClick={onTriggerLock}
              className="min-h-[42px] px-3 bg-[#171A21] hover:bg-[#222630] border border-[#2B303B] text-xs font-semibold text-white flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <Lock className="w-3.5 h-3.5 text-zinc-300" />
              Tela de Bloqueio
            </button>
          </div>

          {/* Gear Selector */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-400 font-medium">Marcha CAN (P · R · N · D · 4 · 3 · 2 · L)</span>
              <span className="font-mono-num text-white font-bold">{canData.gear}</span>
            </div>
            <div className="grid grid-cols-8 gap-1">
              {GEARS.map((g) => (
                <button
                  key={g}
                  onClick={() => {
                    const nextSpeed =
                      g === 'P' || g === 'N' ? 0 : g === 'R' ? 10 : Math.max(canData.speed, 42);
                    const nextRpm =
                      g === 'P' || g === 'N' ? 820 : g === 'R' ? 1250 : Math.max(canData.rpm, 1950);
                    onUpdateCan({ gear: g, speed: nextSpeed, rpm: nextRpm });
                  }}
                  className={`min-h-[38px] font-mono-num text-xs font-bold border transition-colors ${
                    canData.gear === g
                      ? 'bg-[#EB0A1E] border-[#EB0A1E] text-white'
                      : 'bg-[#15181E] border-[#292D36] text-zinc-300 hover:border-zinc-500'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          {/* Live Sliders */}
          <div className="space-y-3.5 border-t border-[#22252E] pt-4">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-zinc-300 flex items-center gap-1.5">
                  <Gauge className="w-3.5 h-3.5 text-[#EB0A1E]" />
                  Rotação do Motor (RPM)
                </span>
                <span className="font-mono-num font-bold text-white">{canData.rpm} RPM</span>
              </div>
              <input
                type="range"
                min={750}
                max={4600}
                step={50}
                value={canData.rpm}
                onChange={(e) => onUpdateCan({ rpm: Number(e.target.value) })}
                className="w-full accent-[#EB0A1E]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-zinc-300">Velocidade (0 km/h ativa giro 360°)</span>
                <span className="font-mono-num font-bold text-white">{canData.speed} km/h</span>
              </div>
              <input
                type="range"
                min={0}
                max={180}
                step={2}
                value={canData.speed}
                onChange={(e) => {
                  const spd = Number(e.target.value);
                  onUpdateCan({
                    speed: spd,
                    gear: spd === 0 ? 'P' : canData.gear === 'P' ? 'D' : canData.gear,
                    rpm: spd === 0 ? 820 : Math.min(4400, 950 + spd * 18),
                  });
                }}
                className="w-full accent-[#EB0A1E]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-zinc-300 flex items-center gap-1.5">
                  <Thermometer className="w-3.5 h-3.5 text-[#EB0A1E]" />
                  Temperatura do Motor (&gt;105°C alerta vermelho)
                </span>
                <span
                  className={`font-mono-num font-bold ${
                    canData.engineTemp > 105 ? 'text-[#EB0A1E]' : 'text-white'
                  }`}
                >
                  {canData.engineTemp}°C
                </span>
              </div>
              <input
                type="range"
                min={65}
                max={120}
                step={1}
                value={canData.engineTemp}
                onChange={(e) => onUpdateCan({ engineTemp: Number(e.target.value) })}
                className="w-full accent-[#EB0A1E]"
              />
              <div className="flex items-center gap-2 mt-2">
                <button
                  onClick={() => onUpdateCan({ engineTemp: 112 })}
                  className="min-h-[34px] flex-1 px-2.5 bg-[#2A0E12] border border-[#EB0A1E] text-[11px] font-semibold text-white flex items-center justify-center gap-1.5"
                >
                  <Flame className="w-3.5 h-3.5 text-[#EB0A1E]" />
                  Testar Alerta 112°C
                </button>
                <button
                  onClick={() => onUpdateCan({ engineTemp: 88 })}
                  className="min-h-[34px] flex-1 px-2.5 bg-[#161920] border border-[#2B303C] text-[11px] font-semibold text-zinc-200"
                >
                  Normalizar 88°C
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-zinc-400">Diesel</span>
                  <span className="font-mono-num text-white">{canData.fuelLevel}%</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={100}
                  value={canData.fuelLevel}
                  onChange={(e) => onUpdateCan({ fuelLevel: Number(e.target.value) })}
                  className="w-full accent-[#EB0A1E]"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-zinc-400">Voltagem</span>
                  <span className="font-mono-num text-white">{canData.voltage.toFixed(1)}V</span>
                </div>
                <input
                  type="range"
                  min={11.4}
                  max={14.8}
                  step={0.1}
                  value={canData.voltage}
                  onChange={(e) => onUpdateCan({ voltage: Number(e.target.value) })}
                  className="w-full accent-[#EB0A1E]"
                />
              </div>
            </div>
          </div>

          {/* Interactive Steering Wheel Controls (SWC CAN) Live Simulator */}
          <div className="border-t border-[#22252E] pt-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <Cpu className="w-4 h-4 text-[#EB0A1E] shrink-0" />
                <span className="font-display text-sm font-bold tracking-wide text-white truncate">
                  Comandos do Volante (SWC CAN)
                </span>
              </div>
              <div className="flex items-center border border-[#2C313D] bg-[#0B0C0F] shrink-0">
                <button
                  type="button"
                  onClick={() => setSwcPressMode('short')}
                  className={`px-2 py-1 text-[10px] font-bold transition-colors ${
                    swcPressMode === 'short'
                      ? 'bg-[#EB0A1E] text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Curto
                </button>
                <button
                  type="button"
                  onClick={() => setSwcPressMode('long')}
                  className={`px-2 py-1 text-[10px] font-bold transition-colors ${
                    swcPressMode === 'long'
                      ? 'bg-[#EB0A1E] text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Longo
                </button>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              {SWC_PAD_ORDER.map((id) => {
                const btn = swcConfig.buttons[id];
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onPressSwcButton(id, swcPressMode)}
                    className="min-h-[38px] px-1.5 py-1 bg-[#151820] hover:bg-[#EB0A1E] border border-[#2A2E3A] hover:border-[#EB0A1E] text-[10.5px] font-mono-num font-bold text-zinc-100 transition-colors"
                    title={`${btn.label} (${btn.canFrameHex})`}
                  >
                    {btn.shortLabel}
                  </button>
                );
              })}
            </div>

            {lastSwcSignal && (
              <div className="bg-[#090A0D] border border-[#252933] px-2.5 py-1.5 font-mono-num text-[10.5px] text-zinc-300 truncate">
                Último frame: {lastSwcSignal}
              </div>
            )}

            <button
              type="button"
              onClick={onOpenSwcConfig}
              className="w-full min-h-[40px] px-3 bg-[#1A1013] hover:bg-[#261217] border border-[#EB0A1E]/80 text-xs font-bold text-white flex items-center justify-center gap-2 transition-colors"
            >
              <Cpu className="w-3.5 h-3.5 text-[#EB0A1E]" />
              Configurar Botões do Volante (SWC CAN)
            </button>
          </div>

          {/* OBD2 & Hidden Config Shortcuts */}
          <div className="border-t border-[#22252E] pt-4 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={onOpenObd2}
                className="min-h-[42px] px-3 bg-[#171A21] hover:bg-[#232732] border border-[#EB0A1E]/70 text-xs font-semibold text-white flex items-center justify-center gap-1.5"
              >
                <Activity className="w-3.5 h-3.5 text-[#EB0A1E]" />
                Abrir OBD2 GR
              </button>
              <button
                onClick={onInjectDtc}
                className="min-h-[42px] px-3 bg-[#171A21] hover:bg-[#232732] border border-[#2B303C] text-xs font-semibold text-zinc-200 flex items-center justify-center gap-1.5"
              >
                <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
                Simular Erro DTC
              </button>
            </div>
            <button
              onClick={onOpenHiddenConfig}
              className="w-full min-h-[40px] px-3 bg-[#13151B] hover:bg-[#1D2029] border border-[#262A34] text-xs text-zinc-300"
            >
              Abrir Menu Oculto de Fábrica (ou 5 toques no logo Toyota)
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: ANDROID APK LAUNCHER SOURCE + PNG PACK EXPORT */}
      {activeTab === 'export' && (
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div>
            <h2 className="font-display text-lg font-bold tracking-wide text-white">
              Entrega: Código Android APK + Pasta PNG
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Baixe o projeto Kotlin/Gradle pronto para gerar o APK launcher padrão + todas as imagens da Toyota Hilux SRV 2013 em PNG.
            </p>
          </div>

          <button
            onClick={handleDownloadZip}
            disabled={zipLoading}
            className="w-full min-h-[48px] px-4 bg-[#EB0A1E] hover:bg-[#C80819] text-white font-display text-base font-bold tracking-wider flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
          >
            {zipDone ? (
              <>
                <PackageCheck className="w-5 h-5" />
                PACOTE ANDROID + PNGs BAIXADO!
              </>
            ) : (
              <>
                <Download className="w-5 h-5" />
                {zipLoading ? 'EMPACOTANDO APK SOURCE + PNGs...' : 'BAIXAR PROJETO ANDROID + PASTA PNG (.ZIP)'}
              </>
            )}
          </button>

          <button
            onClick={handleDownloadFullCode}
            disabled={fullCodeLoading}
            className="w-full min-h-[46px] px-4 bg-[#171B24] hover:bg-[#232938] border border-[#343B4D] hover:border-white text-white font-display text-sm font-bold tracking-wider flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
          >
            {fullCodeDone ? (
              <>
                <PackageCheck className="w-4 h-4 text-emerald-400" />
                CÓDIGO COMPLETO DO PROJETO BAIXADO!
              </>
            ) : (
              <>
                <Code2 className="w-4 h-4 text-[#EB0A1E]" />
                {fullCodeLoading
                  ? 'GERANDO ZIP DE TODO O CÓDIGO...'
                  : 'BAIXAR TODO O CÓDIGO-FONTE + IMAGENS 360° (.ZIP)'}
              </>
            )}
          </button>

          {/* Individual PNG Asset Pack Downloads */}
          <div className="space-y-2 border-t border-[#22252E] pt-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-zinc-200">
              <ImageIcon className="w-4 h-4 text-[#EB0A1E]" />
              Pasta /assets_png/ (pronta para trocar depois)
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {EXPORTABLE_PNG_ASSETS.map((asset) => (
                <div
                  key={asset.id}
                  className="bg-[#14161C] border border-[#252933] px-2.5 py-2 flex items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={asset.sourceUrl}
                      alt={asset.label}
                      referrerPolicy="no-referrer"
                      className="w-11 h-9 object-cover bg-black border border-[#2C303A] shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white truncate">{asset.label}</div>
                      <div className="text-[10px] font-mono-num text-zinc-400 truncate">
                        {asset.filename}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDownloadPng(asset.id)}
                    disabled={downloadingPngId === asset.id}
                    className="min-h-[34px] px-2.5 bg-[#1B1E27] hover:bg-[#EB0A1E] text-[11px] font-semibold text-white whitespace-nowrap shrink-0 transition-colors"
                  >
                    {downloadingPngId === asset.id ? '...' : 'PNG'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Inspect Android Kotlin/Gradle Source Files */}
          <div className="space-y-2 border-t border-[#22252E] pt-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-zinc-200">
              <Code2 className="w-4 h-4 text-[#EB0A1E]" />
              Código-fonte Android Launcher (Kotlin · SDK 29–33)
            </div>

            <div className="flex flex-wrap gap-1">
              {ANDROID_SOURCE_FILES.map((file, idx) => (
                <button
                  key={file.path}
                  onClick={() => setSelectedSourceIdx(idx)}
                  className={`px-2 py-1 text-[11px] font-mono-num border transition-colors whitespace-nowrap ${
                    selectedSourceIdx === idx
                      ? 'bg-[#EB0A1E] border-[#EB0A1E] text-white font-semibold'
                      : 'bg-[#14171D] border-[#262A34] text-zinc-300 hover:border-zinc-500'
                  }`}
                >
                  {file.title}
                </button>
              ))}
            </div>

            <div className="bg-[#090A0D] border border-[#252933] p-2.5">
              <div className="text-[11px] text-zinc-400 mb-2">
                {ANDROID_SOURCE_FILES[selectedSourceIdx].description}
              </div>
              <pre className="text-[10.5px] font-mono-num text-zinc-200 overflow-x-auto max-h-56 leading-relaxed">
                <code>{ANDROID_SOURCE_FILES[selectedSourceIdx].content}</code>
              </pre>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
};
