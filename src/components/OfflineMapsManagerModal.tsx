import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Download,
  Globe,
  HardDrive,
  Loader2,
  Map as MapIcon,
  Trash2,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { OFFLINE_MAP_PACKS } from '../types/launcher';
import { audioEngine } from '../utils/audioEngine';
import { GrSportBadge, ToyotaEmblem } from './ToyotaIcons';

interface OfflineMapsManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  installedMaps: string[];
  preferOfflineMaps: boolean;
  onToggleInstallMap: (regionId: string) => void;
  onInstallAllMaps: (allIds: string[]) => void;
  onClearAllMaps: () => void;
  onTogglePreferOffline: (preferOffline: boolean) => void;
  onSwitchToOfflineNow: () => void;
}

export const OfflineMapsManagerModal: React.FC<OfflineMapsManagerModalProps> = ({
  isOpen,
  onClose,
  installedMaps,
  preferOfflineMaps,
  onToggleInstallMap,
  onInstallAllMaps,
  onClearAllMaps,
  onTogglePreferOffline,
  onSwitchToOfflineNow,
}) => {
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadPct, setDownloadPct] = useState(0);
  const [downloadingAll, setDownloadingAll] = useState(false);
  const [downloadAllPct, setDownloadAllPct] = useState(0);
  const [downloadAllLabel, setDownloadAllLabel] = useState('');
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, []);

  if (!isOpen) return null;

  const allPackIds = OFFLINE_MAP_PACKS.map((p) => p.id);
  const missingPacks = OFFLINE_MAP_PACKS.filter((p) => !installedMaps.includes(p.id));
  const allInstalled = missingPacks.length === 0;

  const installedSizeMb = OFFLINE_MAP_PACKS.filter((p) =>
    installedMaps.includes(p.id)
  ).reduce((acc, p) => acc + p.sizeMb, 0);

  const totalCatalogMb = OFFLINE_MAP_PACKS.reduce((acc, p) => acc + p.sizeMb, 0);

  const handleDownloadSingle = (regionId: string) => {
    if (downloadingAll || downloadingId) return;
    if (installedMaps.includes(regionId)) {
      audioEngine.playTouchBeep();
      onToggleInstallMap(regionId);
      return;
    }

    audioEngine.playTouchBeep(true);
    setDownloadingId(regionId);
    setDownloadPct(10);

    timerRef.current = window.setInterval(() => {
      setDownloadPct((prev) => {
        if (prev >= 100) {
          if (timerRef.current) window.clearInterval(timerRef.current);
          timerRef.current = null;
          setDownloadingId(null);
          onToggleInstallMap(regionId);
          return 0;
        }
        return Math.min(100, prev + 25);
      });
    }, 220);
  };

  const handleDownloadAll = () => {
    if (downloadingAll || downloadingId || allInstalled) return;
    audioEngine.playTouchBeep(true);
    setDownloadingAll(true);
    setDownloadAllPct(4);

    let step = 0;
    const totalSteps = Math.max(8, missingPacks.length * 3);

    timerRef.current = window.setInterval(() => {
      step += 1;
      const pct = Math.min(100, Math.round((step / totalSteps) * 100));
      const packIdx = Math.min(
        missingPacks.length - 1,
        Math.floor((step / totalSteps) * missingPacks.length)
      );
      setDownloadAllLabel(missingPacks[packIdx]?.name || 'Finalizando pacote offline...');
      setDownloadAllPct(pct);

      if (step >= totalSteps) {
        if (timerRef.current) window.clearInterval(timerRef.current);
        timerRef.current = null;
        setDownloadingAll(false);
        setDownloadAllPct(0);
        setDownloadAllLabel('');
        onInstallAllMaps(allPackIds);
        onTogglePreferOffline(true);
      }
    }, 240);
  };

  return (
    <div className="absolute inset-0 z-50 bg-[#0A0A0B] flex flex-col overflow-hidden select-none">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-[#121418] border-b border-[#EB0A1E] shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <ToyotaEmblem className="w-7 h-5 text-white shrink-0" />
          <GrSportBadge className="h-4 shrink-0" />
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold tracking-wide text-white leading-none truncate">
              BAIXAR MAPAS PARA USO 100% OFFLINE
            </h2>
            <p className="text-[11px] text-zinc-400 truncate mt-0.5">
              Navegação GPS sem internet · Pacotes Vetoriais Brasil / Nordeste
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="min-w-[44px] min-h-[44px] bg-[#1C1F26] hover:bg-[#EB0A1E] flex items-center justify-center text-white shrink-0 transition-colors"
          aria-label="Fechar gerenciador de mapas offline"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Primary CTA: Download ALL Maps + Storage Summary */}
        <div className="bg-[#13151C] border border-[#EB0A1E]/80 p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <HardDrive className="w-4 h-4 text-[#EB0A1E] shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-bold text-white">
                  Armazenamento Offline na Multimídia
                </div>
                <div className="text-[11px] font-mono-num text-zinc-400">
                  {installedMaps.length} de {OFFLINE_MAP_PACKS.length} pacotes ·{' '}
                  {installedSizeMb >= 1000
                    ? `${(installedSizeMb / 1024).toFixed(2)} GB`
                    : `${installedSizeMb} MB`}{' '}
                  salvos ({(totalCatalogMb / 1024).toFixed(2)} GB completo)
                </div>
              </div>
            </div>
            {allInstalled && (
              <span className="px-2 py-1 bg-[#14291D] border border-emerald-600/70 text-[10px] font-bold text-emerald-300 flex items-center gap-1 shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" />
                TUDO BAIXADO
              </span>
            )}
          </div>

          {/* Storage progress bar */}
          <div className="h-2 bg-[#090A0E] border border-[#242834] overflow-hidden">
            <div
              className="h-full bg-[#EB0A1E] transition-all duration-300"
              style={{
                width: `${Math.min(100, Math.round((installedSizeMb / totalCatalogMb) * 100))}%`,
              }}
            />
          </div>

          {downloadingAll ? (
            <div className="space-y-1.5 bg-[#0C0E13] border border-[#EB0A1E] p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-white font-semibold flex items-center gap-2 truncate">
                  <Loader2 className="w-3.5 h-3.5 text-[#EB0A1E] animate-spin shrink-0" />
                  Baixando: {downloadAllLabel}
                </span>
                <span className="font-mono-num font-bold text-[#EB0A1E] shrink-0">
                  {downloadAllPct}%
                </span>
              </div>
              <div className="h-1.5 bg-[#1B1F28] overflow-hidden">
                <div
                  className="h-full bg-[#EB0A1E] transition-all duration-200"
                  style={{ width: `${downloadAllPct}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleDownloadAll}
                disabled={allInstalled || Boolean(downloadingId)}
                className="min-h-[44px] px-3.5 bg-[#EB0A1E] hover:bg-[#C80819] disabled:bg-[#192820] disabled:text-emerald-300 text-xs font-bold text-white flex items-center justify-center gap-2 transition-colors"
              >
                {allInstalled ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    Todos os Mapas Baixados (Offline OK)
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    Baixar Todo o Mapa (Brasil + NE)
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  audioEngine.playTouchBeep(true);
                  onTogglePreferOffline(true);
                  onSwitchToOfflineNow();
                  onClose();
                }}
                className="min-h-[44px] px-3.5 bg-[#181B24] hover:bg-[#232734] border border-[#343948] text-xs font-bold text-white flex items-center justify-center gap-2 transition-colors"
              >
                <WifiOff className="w-4 h-4 text-[#EB0A1E]" />
                Abrir Navegação Offline Agora
              </button>
            </div>
          )}
        </div>

        {/* Offline-First Mode Toggle */}
        <label className="bg-[#12151C] border border-[#252934] p-3.5 flex items-center justify-between gap-3 cursor-pointer">
          <div className="flex items-center gap-2.5 min-w-0">
            {preferOfflineMaps ? (
              <WifiOff className="w-4 h-4 text-[#EB0A1E] shrink-0" />
            ) : (
              <Wifi className="w-4 h-4 text-emerald-400 shrink-0" />
            )}
            <div className="min-w-0">
              <div className="text-xs font-bold text-white">
                Deixar Sempre em Modo Offline (Sem Internet)
              </div>
              <div className="text-[11px] text-zinc-400">
                Inicia direto no Mapa Offline salvo na memória interna (e alterna automaticamente quando perder sinal 4G/Wi-Fi).
              </div>
            </div>
          </div>
          <input
            type="checkbox"
            checked={preferOfflineMaps}
            onChange={(e) => {
              audioEngine.playTouchBeep();
              onTogglePreferOffline(e.target.checked);
            }}
            className="w-5 h-5 accent-[#EB0A1E] shrink-0"
          />
        </label>

        {/* Individual Regional Packs */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-display text-xs font-bold tracking-wider text-zinc-400 uppercase flex items-center gap-1.5">
              <MapIcon className="w-3.5 h-3.5 text-[#EB0A1E]" />
              Pacotes de Mapas Offline Disponíveis
            </span>
            {installedMaps.length > 0 && !downloadingAll && (
              <button
                type="button"
                onClick={() => {
                  audioEngine.playTouchBeep();
                  onClearAllMaps();
                }}
                className="text-[11px] text-zinc-400 hover:text-[#EB0A1E] flex items-center gap-1"
              >
                <Trash2 className="w-3 h-3" />
                Limpar Cache
              </button>
            )}
          </div>

          <div className="space-y-1.5">
            {OFFLINE_MAP_PACKS.map((pack) => {
              const isInstalled = installedMaps.includes(pack.id);
              const isDownloading = downloadingId === pack.id;
              return (
                <div
                  key={pack.id}
                  className="bg-[#12141A] border border-[#252933] px-3 py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white truncate">
                      {pack.name}
                    </div>
                    <div className="text-[11px] font-mono-num text-zinc-400 mt-0.5">
                      {pack.sizeMb >= 1000
                        ? `${(pack.sizeMb / 1024).toFixed(2)} GB`
                        : `${pack.sizeMb} MB`}{' '}
                      · Vetorial Offline (OsmAnd / HERE / GPS Local)
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDownloadSingle(pack.id)}
                    disabled={downloadingAll || Boolean(downloadingId && !isDownloading)}
                    className={`min-h-[36px] px-3 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                      isInstalled
                        ? 'bg-[#14261C] border border-emerald-700/60 text-emerald-300 hover:bg-[#271216] hover:border-[#EB0A1E] hover:text-zinc-200'
                        : 'bg-[#EB0A1E] hover:bg-[#C80819] text-white'
                    }`}
                  >
                    {isDownloading ? (
                      <span className="font-mono-num">{downloadPct}%</span>
                    ) : isInstalled ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Baixado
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

        {/* Compliance & Android Offline Info Box */}
        <div className="bg-[#0D0F14] border border-[#242834] p-3 flex items-start gap-2.5 text-[11px] text-zinc-400">
          <Globe className="w-4 h-4 text-[#EB0A1E] shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong className="text-zinc-200">Como funciona sem internet na multimídia:</strong>{' '}
            Os pacotes vetoriais baixados aqui ficam disponíveis no <strong>Modo Offline</strong>{' '}
            integrado (sem depender de 4G/Wi-Fi). Para áreas offline dentro do app nativo{' '}
            <em>Google Maps</em> no Android, use também a opção &ldquo;Mapas off-line&rdquo; do
            próprio app Google Maps instalado na central.
          </p>
        </div>
      </div>
    </div>
  );
};
