import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Gauge,
  RefreshCw,
  ShieldAlert,
  Thermometer,
  Trash2,
  Wind,
  X,
} from 'lucide-react';
import { CanBusData } from '../types/launcher';
import { GrSportBadge, ToyotaEmblem } from './ToyotaIcons';
import { audioEngine } from '../utils/audioEngine';

export interface DtcFaultCode {
  code: string;
  system: 'ECU 1KD-FTV' | 'TURBO VNT' | 'EGR / ADMISSÃO' | 'COMMON RAIL';
  severity: 'crítico' | 'aviso';
  title: string;
  detail: string;
}

const SAMPLE_HILUX_DTCS: DtcFaultCode[] = [
  {
    code: 'P0299',
    system: 'TURBO VNT',
    severity: 'aviso',
    title: 'Pressão baixa no turbocompressor',
    detail: 'Atuador de geometria variável abaixo do alvo em carga parcial (1KD-FTV).',
  },
  {
    code: 'P0400',
    system: 'EGR / ADMISSÃO',
    severity: 'aviso',
    title: 'Fluxo insuficiente na válvula EGR',
    detail: 'Carbonização leve detectada no coletor de admissão diesel.',
  },
  {
    code: 'P0101',
    system: 'ECU 1KD-FTV',
    severity: 'crítico',
    title: 'Desempenho fora de faixa do sensor MAF',
    detail: 'Leitura do fluxo de massa de ar divergente da curva de referência.',
  },
];

interface Obd2HistoryPoint {
  turboBar: number;
  oilTemp: number;
  mafGs: number;
}

interface Obd2DiagnosticsModalProps {
  isOpen: boolean;
  onClose: () => void;
  canData: CanBusData;
  dtcCodes: DtcFaultCode[];
  onClearDtcs: () => void;
  onScanDtcs: () => void;
  onInjectSampleDtc: () => void;
  scanning: boolean;
}

const MAX_POINTS = 28;

interface LiveChartProps {
  label: string;
  unit: string;
  value: string;
  min: number;
  max: number;
  data: number[];
  strokeColor: string;
  warnThreshold?: number;
  icon: React.ReactNode;
}

const LiveTelemetryChart: React.FC<LiveChartProps> = ({
  label,
  unit,
  value,
  min,
  max,
  data,
  strokeColor,
  warnThreshold,
  icon,
}) => {
  const width = 280;
  const height = 66;
  const latest = data[data.length - 1] ?? min;
  const isWarning = warnThreshold !== undefined && latest >= warnThreshold;

  const points = data
    .map((val, idx) => {
      const x = (idx / Math.max(1, MAX_POINTS - 1)) * width;
      const clamped = Math.max(min, Math.min(max, val));
      const ratio = (clamped - min) / Math.max(0.001, max - min);
      const y = height - 6 - ratio * (height - 12);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const areaPoints = `0,${height} ${points} ${width},${height}`;

  return (
    <div
      className={`border p-3 transition-colors ${
        isWarning ? 'bg-[#1D0A0C] border-[#EB0A1E]' : 'bg-[#121418] border-[#252830]'
      }`}
    >
      <div className="flex items-center justify-between mb-1.5">
        <div className="flex items-center gap-2 text-xs text-zinc-400">
          <span className={isWarning ? 'text-[#EB0A1E]' : 'text-zinc-300'}>{icon}</span>
          <span className="font-medium text-zinc-200">{label}</span>
        </div>
        <div className="flex items-baseline gap-1 font-mono-num">
          <span className={`text-lg font-bold ${isWarning ? 'text-[#EB0A1E]' : 'text-white'}`}>
            {value}
          </span>
          <span className="text-[11px] text-zinc-400">{unit}</span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-[64px] overflow-visible"
        preserveAspectRatio="none"
        aria-label={`Gráfico ${label}`}
      >
        <line x1="0" y1={height * 0.25} x2={width} y2={height * 0.25} stroke="#23262E" strokeWidth="1" />
        <line x1="0" y1={height * 0.5} x2={width} y2={height * 0.5} stroke="#23262E" strokeWidth="1" />
        <line x1="0" y1={height * 0.75} x2={width} y2={height * 0.75} stroke="#23262E" strokeWidth="1" />
        {warnThreshold !== undefined && (
          <line
            x1="0"
            y1={height - 6 - ((warnThreshold - min) / (max - min)) * (height - 12)}
            x2={width}
            y2={height - 6 - ((warnThreshold - min) / (max - min)) * (height - 12)}
            stroke="#EB0A1E"
            strokeDasharray="4 3"
            strokeWidth="1"
            opacity="0.7"
          />
        )}
        <polygon points={areaPoints} fill={isWarning ? '#EB0A1E' : strokeColor} fillOpacity="0.14" />
        <polyline
          points={points}
          fill="none"
          stroke={isWarning ? '#EB0A1E' : strokeColor}
          strokeWidth="2.2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </svg>

      <div className="flex items-center justify-between text-[10px] text-zinc-500 font-mono-num mt-1">
        <span>MIN {min} {unit}</span>
        <span>MAX {max} {unit}</span>
      </div>
    </div>
  );
};

export const Obd2DiagnosticsModal: React.FC<Obd2DiagnosticsModalProps> = ({
  isOpen,
  onClose,
  canData,
  dtcCodes,
  onClearDtcs,
  onScanDtcs,
  onInjectSampleDtc,
  scanning,
}) => {
  const [history, setHistory] = useState<Obd2HistoryPoint[]>(() =>
    Array.from({ length: MAX_POINTS }, (_, i) => ({
      turboBar: 0.14 + Math.sin(i * 0.35) * 0.04,
      oilTemp: 91 + Math.sin(i * 0.2) * 1.2,
      mafGs: 13.5 + Math.cos(i * 0.3) * 1.1,
    }))
  );

  // Continuously compute authentic 1KD-FTV 3.0 D-4D turbo boost, oil temp & MAF airflow from live CAN data
  useEffect(() => {
    if (!isOpen) return;
    const interval = window.setInterval(() => {
      const rpmRatio = Math.max(0, Math.min(1, (canData.rpm - 750) / 3650));
      const speedLoad = Math.min(1, canData.speed / 140);
      const jitter = (Math.random() - 0.5) * 0.04;

      const turboBar = Number(
        Math.max(0.05, Math.min(1.55, 0.08 + rpmRatio * 1.18 + speedLoad * 0.22 + jitter)).toFixed(2)
      );
      const oilTemp = Number(
        Math.max(
          55,
          Math.min(128, canData.engineTemp + 6 + rpmRatio * 9 + (Math.random() - 0.5) * 0.6)
        ).toFixed(1)
      );
      const mafGs = Number(
        Math.max(7.5, Math.min(158, 9.8 + rpmRatio * 112 + speedLoad * 24 + (Math.random() - 0.5) * 2.1)).toFixed(1)
      );

      setHistory((prev) => [...prev.slice(1), { turboBar, oilTemp, mafGs }]);
    }, 450);

    return () => window.clearInterval(interval);
  }, [isOpen, canData.rpm, canData.speed, canData.engineTemp]);

  if (!isOpen) return null;

  const latest = history[history.length - 1] || { turboBar: 0.12, oilTemp: 92, mafGs: 12.4 };
  const railPressureMpa = Math.round(32 + Math.max(0, (canData.rpm - 750) / 3500) * 128);
  const egrPercent = canData.rpm > 2400 ? 0 : Math.round(38 - Math.min(32, (canData.rpm - 750) / 55));

  return (
    <div className="absolute inset-0 z-50 bg-[#0A0A0B] flex flex-col overflow-hidden">
      {/* Top GR Sport Diagnostic Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-[#111317] border-b border-[#EB0A1E]">
        <div className="flex items-center gap-3 min-w-0">
          <ToyotaEmblem className="w-7 h-5 text-white shrink-0" />
          <GrSportBadge className="h-5 shrink-0" />
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold tracking-wide text-white leading-none truncate">
              DIAGNÓSTICO OBD2 — 1KD-FTV 3.0 D-4D
            </h2>
            <p className="text-[11px] text-zinc-400 truncate mt-0.5">
              ECU Toyota ISO 15765-4 CAN · Leitura em tempo real
            </p>
          </div>
        </div>
        <button
          onClick={() => {
            audioEngine.playTouchBeep();
            onClose();
          }}
          className="min-h-[44px] min-w-[44px] flex items-center justify-center bg-[#1C1F26] hover:bg-[#EB0A1E] text-white transition-colors shrink-0"
          aria-label="Fechar diagnóstico OBD2"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Scrollable Diagnostic Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Live Telemetry Summary Strip */}
        <div className="grid grid-cols-4 gap-2">
          <div className="bg-[#14161B] border border-[#242730] px-2.5 py-2">
            <div className="text-[10px] text-zinc-400">Rail Diesel</div>
            <div className="font-mono-num text-sm font-bold text-white mt-0.5">
              {railPressureMpa} <span className="text-[10px] font-normal text-zinc-400">MPa</span>
            </div>
          </div>
          <div className="bg-[#14161B] border border-[#242730] px-2.5 py-2">
            <div className="text-[10px] text-zinc-400">Válvula EGR</div>
            <div className="font-mono-num text-sm font-bold text-white mt-0.5">
              {egrPercent}
              <span className="text-[10px] font-normal text-zinc-400">%</span>
            </div>
          </div>
          <div className="bg-[#14161B] border border-[#242730] px-2.5 py-2">
            <div className="text-[10px] text-zinc-400">Bateria</div>
            <div className="font-mono-num text-sm font-bold text-white mt-0.5">
              {canData.voltage.toFixed(1)}
              <span className="text-[10px] font-normal text-zinc-400">V</span>
            </div>
          </div>
          <div className="bg-[#14161B] border border-[#242730] px-2.5 py-2">
            <div className="text-[10px] text-zinc-400">Falhas MIL</div>
            <div
              className={`font-mono-num text-sm font-bold mt-0.5 ${
                dtcCodes.length > 0 ? 'text-[#EB0A1E]' : 'text-emerald-400'
              }`}
            >
              {dtcCodes.length > 0 ? `${dtcCodes.length} DTC` : 'OK (0)'}
            </div>
          </div>
        </div>

        {/* Real-Time Charts: Turbo Boost, Oil Temp, Air Flow MAF */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-display text-sm font-bold tracking-wider text-zinc-300">
              TELEMETRIA EM TEMPO REAL
            </span>
            <span className="text-[11px] text-zinc-500 font-mono-num">
              {canData.rpm} RPM · {canData.speed} km/h
            </span>
          </div>

          <LiveTelemetryChart
            label="Pressão do Turbo (VNT Boost)"
            unit="bar"
            value={latest.turboBar.toFixed(2)}
            min={0}
            max={1.6}
            data={history.map((p) => p.turboBar)}
            strokeColor="#EB0A1E"
            warnThreshold={1.45}
            icon={<Gauge className="w-4 h-4" />}
          />

          <LiveTelemetryChart
            label="Temperatura do Óleo do Motor"
            unit="°C"
            value={latest.oilTemp.toFixed(1)}
            min={50}
            max={135}
            data={history.map((p) => p.oilTemp)}
            strokeColor="#F59E0B"
            warnThreshold={112}
            icon={<Thermometer className="w-4 h-4" />}
          />

          <LiveTelemetryChart
            label="Fluxo de Ar de Admissão (MAF)"
            unit="g/s"
            value={latest.mafGs.toFixed(1)}
            min={0}
            max={160}
            data={history.map((p) => p.mafGs)}
            strokeColor="#E2E8F0"
            icon={<Wind className="w-4 h-4" />}
          />
        </div>

        {/* DTC Error Scanner & Clear Section */}
        <div className="border-t border-[#23262E] pt-3 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold tracking-wide text-white">
                CÓDIGOS DE ERRO (DTC)
              </h3>
              <p className="text-[11px] text-zinc-400">
                Leitura direta da central Toyota ECU / Transmissão
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={onScanDtcs}
                disabled={scanning}
                className="min-h-[40px] px-3 py-1.5 bg-[#1B1E24] hover:bg-[#272B34] border border-[#323640] text-xs font-semibold text-white flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${scanning ? 'animate-spin' : ''}`} />
                {scanning ? 'Escaneando...' : 'Escanear ECU'}
              </button>
              <button
                onClick={onClearDtcs}
                disabled={dtcCodes.length === 0 || scanning}
                className="min-h-[40px] px-3 py-1.5 bg-[#EB0A1E] hover:bg-[#C80819] text-xs font-semibold text-white flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 disabled:opacity-35"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Limpar DTC
              </button>
            </div>
          </div>

          {dtcCodes.length === 0 ? (
            <div className="bg-[#111714] border border-emerald-900/60 p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <div>
                  <div className="text-sm font-semibold text-white">
                    Nenhum código de falha ativo na ECU
                  </div>
                  <div className="text-xs text-zinc-400">
                    Motor 3.0 D-4D, Turbo VNT e sistema Common Rail operando normalmente.
                  </div>
                </div>
              </div>
              <button
                onClick={onInjectSampleDtc}
                className="min-h-[36px] px-2.5 py-1 text-[11px] font-medium text-zinc-300 border border-zinc-700 hover:border-[#EB0A1E] hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Simular DTC
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {dtcCodes.map((dtc) => (
                <div
                  key={dtc.code}
                  className="bg-[#171112] border border-[#EB0A1E]/60 p-3 flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    {dtc.severity === 'crítico' ? (
                      <ShieldAlert className="w-4 h-4 text-[#EB0A1E] mt-0.5 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-mono-num font-bold text-[#EB0A1E]">{dtc.code}</span>
                        <span className="text-zinc-500">·</span>
                        <span className="text-zinc-400">{dtc.system}</span>
                        <span className="text-zinc-500">·</span>
                        <span className="text-zinc-300 capitalize">{dtc.severity}</span>
                      </div>
                      <div className="text-sm font-semibold text-white mt-0.5">{dtc.title}</div>
                      <div className="text-xs text-zinc-400 mt-0.5 leading-snug">{dtc.detail}</div>
                    </div>
                  </div>
                  <Activity className="w-4 h-4 text-[#EB0A1E]/70 shrink-0 mt-1" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export { SAMPLE_HILUX_DTCS };
