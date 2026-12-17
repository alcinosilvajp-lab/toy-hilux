import React, { useEffect, useState } from 'react';
import {
  Check,
  Compass,
  Download,
  HardDrive,
  Maximize2,
  Minimize2,
  Minus,
  Navigation,
  Plus,
  X,
} from 'lucide-react';
import { OFFLINE_MAP_PACKS, OfflineMapRegion } from '../types/launcher';
import { audioEngine } from '../utils/audioEngine';

interface ParaibaOfflineMapProps {
  speed: number;
  installedMaps: string[];
  onToggleInstallMap: (regionId: string) => void;
  highlighted?: boolean;
  expanded?: boolean;
  onToggleExpand?: () => void;
  onOpenOfflineManager?: () => void;
}

const REGIONS: Omit<OfflineMapRegion, 'installed'>[] = [
  { id: 'paraiba', name: 'Paraíba (João Pessoa · Campina Grande · BR-230)', sizeMb: 48 },
  { id: 'pernambuco', name: 'Pernambuco (Recife · BR-101 · Caruaru)', sizeMb: 82 },
  { id: 'rn', name: 'Rio Grande do Norte (Natal · Mossoró)', sizeMb: 54 },
  { id: 'nordeste_pack', name: 'Nordeste Completo (9 Estados Offline)', sizeMb: 410 },
];

export const ParaibaOfflineMap: React.FC<ParaibaOfflineMapProps> = ({
  speed,
  installedMaps,
  onToggleInstallMap,
  highlighted = false,
  expanded = false,
  onToggleExpand,
  onOpenOfflineManager,
}) => {
  const [provider, setProvider] = useState<'OsmAnd' | 'HERE WeGo'>('OsmAnd');
  const [zoom, setZoom] = useState<number>(1.0);
  const [showManager, setShowManager] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadPct, setDownloadPct] = useState(0);
  const [routeProgress, setRouteProgress] = useState(0.32);

  const hasFullBrazil = installedMaps.includes('brasil_completo');

  // Move GPS marker along BR-230 when vehicle speed > 0
  useEffect(() => {
    if (speed <= 0) return;
    const timer = window.setInterval(() => {
      setRouteProgress((p) => {
        const next = p + speed * 0.00018;
        return next > 0.88 ? 0.14 : next;
      });
    }, 180);
    return () => window.clearInterval(timer);
  }, [speed]);

  const startDownload = (regionId: string) => {
    if (installedMaps.includes(regionId)) {
      onToggleInstallMap(regionId);
      audioEngine.playTouchBeep();
      return;
    }
    if (downloadingId) return;
    audioEngine.playTouchBeep(true);
    setDownloadingId(regionId);
    setDownloadPct(8);

    const stepTimer = window.setInterval(() => {
      setDownloadPct((prev) => {
        if (prev >= 100) {
          window.clearInterval(stepTimer);
          setDownloadingId(null);
          onToggleInstallMap(regionId);
          return 0;
        }
        return Math.min(100, prev + 23);
      });
    }, 260);
  };

  // Position along BR-230 curve (João Pessoa -> Campina Grande)
  const carX = 620 - routeProgress * 440;
  const carY = 128 + Math.sin(routeProgress * Math.PI) * 16 - routeProgress * 18;

  const distRemainingKm = Math.max(4, Math.round((1 - routeProgress) * 126));

  return (
    <section
      className={
        expanded
          ? 'relative w-full h-full flex-1 bg-[#0D0F13] overflow-hidden'
          : `relative h-[236px] shrink-0 bg-[#0D0F13] overflow-hidden border-b transition-colors ${
              highlighted ? 'border-[#EB0A1E]' : 'border-[#23262E]'
            }`
      }
      aria-label="Mapa Offline Paraíba e Brasil"
    >
      {/* Crisp Vector Offline Map of Paraíba / Nordeste */}
      <svg
        viewBox="0 0 768 230"
        className="w-full h-full object-cover transition-transform duration-200"
        style={{ transform: `scale(${zoom})` }}
        preserveAspectRatio="xMidYMid slice"
      >
        <rect width="768" height="230" fill="#0D1016" />

        {/* Atlantic Ocean Coastline (East of Paraíba) */}
        <path
          d="M 655 0 Q 672 58, 662 118 T 646 230 L 768 230 L 768 0 Z"
          fill="#0B1926"
        />
        <path
          d="M 655 0 Q 672 58, 662 118 T 646 230"
          fill="none"
          stroke="#1D3A52"
          strokeWidth="2"
        />

        {/* Subtle topographic / city grid lines */}
        <g stroke="#181D26" strokeWidth="1">
          <line x1="0" y1="55" x2="660" y2="55" />
          <line x1="0" y1="115" x2="660" y2="115" />
          <line x1="0" y1="175" x2="650" y2="175" />
          <line x1="150" y1="0" x2="150" y2="230" />
          <line x1="310" y1="0" x2="310" y2="230" />
          <line x1="470" y1="0" x2="470" y2="230" />
          <line x1="610" y1="0" x2="610" y2="230" />
        </g>

        {/* Secondary state highways (PB-008, PB-073, PB-041) */}
        <path
          d="M 622 126 Q 635 170, 622 225"
          fill="none"
          stroke="#262C38"
          strokeWidth="3.5"
        />
        <path
          d="M 380 122 L 420 42 L 498 18"
          fill="none"
          stroke="#242934"
          strokeWidth="2.8"
        />
        <path
          d="M 218 114 L 122 184 L 40 205"
          fill="none"
          stroke="#242934"
          strokeWidth="2.8"
        />

        {/* BR-101 Coastal Highway (Natal -> João Pessoa -> Recife) */}
        <path
          d="M 592 0 Q 608 62, 600 124 T 582 230"
          fill="none"
          stroke="#3A4252"
          strokeWidth="5"
        />

        {/* BR-230 Active Route (Cabedelo -> João Pessoa -> Campina Grande -> Patos) */}
        <path
          d="M 652 74 Q 636 104, 616 126 Q 480 144, 340 126 T 176 112 L 48 92"
          fill="none"
          stroke="#464E5E"
          strokeWidth="6.5"
          strokeLinecap="round"
        />
        {/* Highlighted Toyota Red Navigation Route Segment */}
        <path
          d="M 616 126 Q 480 144, 340 126 T 176 112"
          fill="none"
          stroke="#EB0A1E"
          strokeWidth="3.8"
          strokeLinecap="round"
        />

        {/* Highway Shields */}
        <g fontFamily="JetBrains Mono, monospace" fontSize="9.5" fontWeight="700">
          <rect x="442" y="122" width="44" height="16" rx="2" fill="#14171E" stroke="#EB0A1E" strokeWidth="1" />
          <text x="464" y="133" fill="#F4F5F7" textAnchor="middle">BR-230</text>

          <rect x="572" y="34" width="44" height="16" rx="2" fill="#14171E" stroke="#3D4555" strokeWidth="1" />
          <text x="594" y="45" fill="#CBD5E1" textAnchor="middle">BR-101</text>
        </g>

        {/* Paraíba / Nordeste City Nodes */}
        {[
          { x: 616, y: 126, label: 'João Pessoa', primary: true },
          { x: 650, y: 76, label: 'Cabedelo', primary: false },
          { x: 564, y: 132, label: 'Santa Rita', primary: false },
          { x: 176, y: 112, label: 'Campina Grande', primary: true },
          { x: 584, y: 214, label: 'dir. Recife (PE)', primary: false },
          { x: 594, y: 18, label: 'dir. Natal (RN)', primary: false },
        ].map((city) => (
          <g key={city.label}>
            <circle
              cx={city.x}
              cy={city.y}
              r={city.primary ? 4.5 : 3}
              fill={city.primary ? '#F4F5F7' : '#64748B'}
              stroke="#0A0A0B"
              strokeWidth="1.5"
            />
            <text
              x={city.x + (city.x > 600 ? -8 : 8)}
              y={city.y + (city.primary ? -9 : 4)}
              fill={city.primary ? '#F4F5F7' : '#94A3B8'}
              fontSize={city.primary ? '11.5' : '10'}
              fontWeight={city.primary ? '700' : '500'}
              fontFamily="Plus Jakarta Sans, sans-serif"
              textAnchor={city.x > 600 ? 'end' : 'start'}
            >
              {city.label}
            </text>
          </g>
        ))}

        {/* Live GPS Toyota Hilux Arrow on BR-230 */}
        <g transform={`translate(${carX}, ${carY})`}>
          <circle r="13" fill="#EB0A1E" fillOpacity="0.22" />
          <polygon
            points="-10,0 7,-6 3,0 7,6"
            fill="#EB0A1E"
            stroke="#FFFFFF"
            strokeWidth="1.4"
          />
        </g>

        {/* Ocean label */}
        <text
          x="714"
          y="156"
          fill="#264A68"
          fontSize="10"
          fontFamily="Barlow Condensed, sans-serif"
          letterSpacing="1.6"
          textAnchor="middle"
        >
          ATLÂNTICO
        </text>
      </svg>

      {/* Top-Left Navigation Turn Card (Solid dark graphite, zero blur) */}
      <div className="absolute top-2.5 left-3 bg-[#101216]/95 border border-[#282C35] px-3 py-2 flex items-center gap-2.5 max-w-[330px]">
        <div className="w-8 h-8 bg-[#EB0A1E] flex items-center justify-center text-white shrink-0">
          <Navigation className="w-4 h-4 -rotate-90" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-bold text-white truncate">
            <span>BR-230 · Sentido Campina Grande</span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-zinc-400 font-mono-num">
            <span>{distRemainingKm} km</span>
            <span aria-hidden="true">·</span>
            <span>{provider} Offline</span>
            <span aria-hidden="true">·</span>
            <span className="text-zinc-300">PB</span>
          </div>
        </div>
      </div>

      {/* Top-Right Controls: Provider toggle + Full Offline Download Manager + Expand */}
      <div className="absolute top-2.5 right-3 flex items-center gap-1.5">
        <button
          onClick={() => {
            audioEngine.playTouchBeep();
            setProvider((p) => (p === 'OsmAnd' ? 'HERE WeGo' : 'OsmAnd'));
          }}
          className="min-h-[36px] px-2.5 bg-[#111318] border border-[#2A2E38] hover:border-[#EB0A1E] text-[11px] font-semibold text-zinc-200 whitespace-nowrap shrink-0 transition-colors"
        >
          {provider}
        </button>
        <button
          onClick={() => {
            audioEngine.playTouchBeep();
            if (onOpenOfflineManager) {
              onOpenOfflineManager();
            } else {
              setShowManager(true);
            }
          }}
          className="min-h-[36px] px-2.5 bg-[#111318] border border-[#EB0A1E]/80 hover:bg-[#1E1013] text-[11px] font-bold text-white flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
        >
          <HardDrive className="w-3.5 h-3.5 text-[#EB0A1E]" />
          {hasFullBrazil
            ? `Brasil Off (${installedMaps.length}/${OFFLINE_MAP_PACKS.length})`
            : `Baixar Mapas (${installedMaps.length}/${OFFLINE_MAP_PACKS.length})`}
        </button>
        {onToggleExpand && (
          <button
            type="button"
            onClick={onToggleExpand}
            title={expanded ? 'Voltar ao painel dividido' : 'Expandir mapa offline em tela cheia'}
            className="min-w-[36px] min-h-[36px] px-2 bg-[#EB0A1E] hover:bg-[#C90819] text-white flex items-center justify-center shrink-0 transition-colors"
          >
            {expanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        )}
      </div>

      {/* Bottom-Right Map Zoom & Recenter */}
      <div className="absolute bottom-2.5 right-3 flex items-center gap-1">
        <button
          onClick={() => setZoom((z) => Math.max(0.85, Number((z - 0.15).toFixed(2))))}
          className="w-9 h-9 bg-[#111318] border border-[#2A2E38] hover:border-[#EB0A1E] flex items-center justify-center text-white"
          aria-label="Diminuir zoom do mapa"
        >
          <Minus className="w-4 h-4" />
        </button>
        <button
          onClick={() => setZoom(1.0)}
          className="w-9 h-9 bg-[#111318] border border-[#2A2E38] hover:border-[#EB0A1E] flex items-center justify-center text-white"
          aria-label="Centralizar mapa na Paraíba"
        >
          <Compass className="w-4 h-4 text-[#EB0A1E]" />
        </button>
        <button
          onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.15).toFixed(2))))}
          className="w-9 h-9 bg-[#111318] border border-[#2A2E38] hover:border-[#EB0A1E] flex items-center justify-center text-white"
          aria-label="Aumentar zoom do mapa"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {/* Bottom-Left Offline GPS Readout */}
      <div className="absolute bottom-2.5 left-3 bg-[#101216]/90 border border-[#252830] px-2.5 py-1 text-[10px] font-mono-num text-zinc-300">
        {hasFullBrazil
          ? 'GPS 100% OFFLINE · BRASIL COMPLETO SALVO'
          : "GPS 7°06'S 34°51'W · MODO OFFLINE ATIVO"}
      </div>

      {/* Inline Offline Map Download Manager Overlay */}
      {showManager && (
        <div className="absolute inset-0 z-30 bg-[#0B0C0F] p-3 flex flex-col">
          <div className="flex items-center justify-between pb-2 border-b border-[#23262E]">
            <div className="flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-[#EB0A1E]" />
              <span className="font-display text-sm font-bold tracking-wider text-white">
                MAPAS OFFLINE — PARAÍBA &amp; NORDESTE ({provider})
              </span>
            </div>
            <button
              onClick={() => setShowManager(false)}
              className="w-8 h-8 bg-[#1A1D24] hover:bg-[#EB0A1E] flex items-center justify-center text-white"
              aria-label="Fechar gerenciador de mapas"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto mt-2 space-y-1.5">
            {REGIONS.map((region) => {
              const isInstalled = installedMaps.includes(region.id);
              const isDownloading = downloadingId === region.id;
              return (
                <div
                  key={region.id}
                  className="bg-[#14161B] border border-[#252830] px-3 py-2 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white truncate">{region.name}</div>
                    <div className="text-[11px] text-zinc-400 font-mono-num">
                      {region.sizeMb} MB · Vetorial Offline
                    </div>
                  </div>
                  <button
                    onClick={() => startDownload(region.id)}
                    disabled={Boolean(downloadingId && !isDownloading)}
                    className={`min-h-[34px] px-3 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                      isInstalled
                        ? 'bg-[#17241C] border border-emerald-700/60 text-emerald-300 hover:bg-[#221417] hover:text-zinc-200'
                        : 'bg-[#EB0A1E] hover:bg-[#C70819] text-white'
                    }`}
                  >
                    {isDownloading ? (
                      <span className="font-mono-num">{downloadPct}%</span>
                    ) : isInstalled ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Instalado
                      </>
                    ) : (
                      <>
                        <Download className="w-3.5 h-3.5" />
                        Baixar
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
