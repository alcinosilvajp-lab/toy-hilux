import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Compass,
  Download,
  ExternalLink,
  Loader2,
  Map as MapIcon,
  Music,
  Navigation,
  Play,
  Search,
  ShoppingBag,
  Star,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import {
  PLAY_STORE_CATALOG,
  PlayStoreAppItem,
  POWERAMP_COVER_URL,
} from '../types/launcher';
import { audioEngine } from '../utils/audioEngine';

interface PlayStoreModalProps {
  isOpen: boolean;
  onClose: () => void;
  installedAppIds: string[];
  onInstallApp: (app: PlayStoreAppItem) => void;
  onUninstallApp: (app: PlayStoreAppItem) => void;
  onOpenApp: (appId: string, appName: string) => void;
}

function renderAppIcon(app: PlayStoreAppItem) {
  if (app.id === 'poweramp') {
    return (
      <img
        src={POWERAMP_COVER_URL}
        alt="Poweramp"
        referrerPolicy="no-referrer"
        className="w-12 h-12 object-cover border border-[#EB0A1E] shrink-0"
      />
    );
  }

  let iconNode: React.ReactNode = <ShoppingBag className="w-6 h-6" />;
  if (app.id === 'google_maps') iconNode = <Navigation className="w-6 h-6" />;
  else if (app.id === 'waze' || app.id === 'radarbot') iconNode = <Compass className="w-6 h-6" />;
  else if (app.id === 'osmand') iconNode = <MapIcon className="w-6 h-6" />;
  else if (app.id === 'torque_pro' || app.id === 'car_scanner')
    iconNode = <Activity className="w-6 h-6" />;
  else if (app.id === 'netflix' || app.id === 'vlc_player')
    iconNode = <Video className="w-6 h-6" />;
  else if (app.category === 'Mídia') iconNode = <Music className="w-6 h-6" />;

  return (
    <div
      className="w-12 h-12 flex items-center justify-center text-white border border-white/15 shrink-0"
      style={{ backgroundColor: app.accent }}
    >
      {iconNode}
    </div>
  );
}

export const PlayStoreModal: React.FC<PlayStoreModalProps> = ({
  isOpen,
  onClose,
  installedAppIds,
  onInstallApp,
  onUninstallApp,
  onOpenApp,
}) => {
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<'Todos' | 'Instalados' | 'Navegação' | 'Mídia' | 'Veículo'>('Todos');
  const [installingId, setInstallingId] = useState<string | null>(null);
  const [installPct, setInstallPct] = useState(0);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, []);

  if (!isOpen) return null;

  const trimmed = query.trim();

  const filteredApps = PLAY_STORE_CATALOG.filter((app) => {
    const isInstalled = installedAppIds.includes(app.id);
    const matchTab =
      tab === 'Todos'
        ? true
        : tab === 'Instalados'
          ? isInstalled
          : app.category === tab;
    const matchQuery =
      !trimmed ||
      app.name.toLowerCase().includes(trimmed.toLowerCase()) ||
      app.developer.toLowerCase().includes(trimmed.toLowerCase()) ||
      app.subtitle.toLowerCase().includes(trimmed.toLowerCase()) ||
      app.packageName.toLowerCase().includes(trimmed.toLowerCase());
    return matchTab && matchQuery;
  });

  const handleStartInstall = (app: PlayStoreAppItem) => {
    if (installingId) return;
    audioEngine.playTouchBeep(true);
    setInstallingId(app.id);
    setInstallPct(12);

    timerRef.current = window.setInterval(() => {
      setInstallPct((prev) => {
        if (prev >= 100) {
          if (timerRef.current) window.clearInterval(timerRef.current);
          timerRef.current = null;
          setInstallingId(null);
          onInstallApp(app);
          return 0;
        }
        return Math.min(100, prev + 22);
      });
    }, 220);
  };

  return (
    <div className="absolute inset-0 z-50 bg-[#0A0B0E] flex flex-col overflow-hidden select-none">
      {/* Play Store Header */}
      <div className="px-4 py-3 bg-[#111319] border-b border-[#242834] flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 bg-[#16A34A] border border-emerald-400/40 flex items-center justify-center text-white shrink-0">
            <Play className="w-5 h-5 fill-white ml-0.5" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-lg font-extrabold tracking-wide text-white leading-none truncate">
              GOOGLE PLAY STORE
            </h2>
            <p className="text-[11px] text-zinc-400 truncate mt-0.5">
              Central Android Hilux SRV 2013 · {installedAppIds.length} apps instalados
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <a
            href="https://play.google.com/store/apps"
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[38px] px-2.5 bg-[#161A23] hover:bg-[#1E2430] border border-[#2D3342] text-[11px] font-semibold text-zinc-200 flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden sm:inline">Site Oficial</span>
          </a>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[42px] min-h-[42px] bg-[#1C1F26] hover:bg-[#EB0A1E] flex items-center justify-center text-white transition-colors"
            aria-label="Fechar Play Store"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Search + Category Tabs */}
      <div className="px-4 pt-3 pb-2 space-y-2.5 border-b border-[#1E212B] bg-[#0D0F14] shrink-0">
        <div className="relative flex items-center">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Pesquisar apps na Play Store (Spotify, Poweramp, Torque...)"
            className="w-full min-h-[42px] bg-[#141720] border border-[#2D3240] focus:border-emerald-500 focus:outline-none pl-9 pr-9 text-xs text-white placeholder:text-zinc-500"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-2.5 p-1 text-zinc-400 hover:text-white"
              aria-label="Limpar busca"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {(['Todos', 'Instalados', 'Navegação', 'Mídia', 'Veículo'] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => {
                audioEngine.playTouchBeep();
                setTab(item);
              }}
              className={`min-h-[34px] px-3 text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                tab === item
                  ? 'bg-[#16A34A] border-[#16A34A] text-white'
                  : 'bg-[#13161E] border-[#282D3A] text-zinc-300 hover:border-zinc-500'
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable App Store List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
        {filteredApps.map((app) => {
          const isInstalled = installedAppIds.includes(app.id);
          const isInstalling = installingId === app.id;

          return (
            <div
              key={app.id}
              className="bg-[#12151C] border border-[#252A36] hover:border-[#373E50] p-3 flex flex-col gap-2.5 transition-colors"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  {renderAppIcon(app)}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h3 className="text-sm font-bold text-white leading-tight truncate">
                        {app.name}
                      </h3>
                      {app.id === 'poweramp' && (
                        <span className="px-1.5 py-0.5 bg-[#2A0E12] border border-[#EB0A1E] text-[9px] font-bold text-white uppercase">
                          Player Padrão
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-zinc-400 mt-0.5 flex-wrap">
                      <span>{app.developer}</span>
                      <span>·</span>
                      <span className="flex items-center gap-0.5 text-amber-400 font-mono-num">
                        <Star className="w-3 h-3 fill-amber-400" />
                        {app.rating}
                      </span>
                      <span>·</span>
                      <span className="font-mono-num">{app.sizeLabel}</span>
                    </div>
                    <p className="text-[11px] text-zinc-400 mt-1 leading-snug line-clamp-2">
                      {app.description}
                    </p>
                  </div>
                </div>

                {/* Right Action Column */}
                <div className="flex flex-col items-end gap-1.5 shrink-0">
                  {isInstalling ? (
                    <div className="min-w-[96px] bg-[#0B0D12] border border-emerald-500/70 px-2.5 py-1.5 text-center">
                      <div className="flex items-center justify-center gap-1 text-[11px] font-mono-num font-bold text-emerald-400">
                        <Loader2 className="w-3 h-3 animate-spin" />
                        {installPct}%
                      </div>
                      <div className="h-1 bg-[#1D222E] mt-1 overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 transition-all duration-150"
                          style={{ width: `${installPct}%` }}
                        />
                      </div>
                    </div>
                  ) : isInstalled ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          audioEngine.playTouchBeep(true);
                          onOpenApp(app.id, app.name);
                        }}
                        className="min-h-[36px] px-3.5 bg-[#16A34A] hover:bg-[#15803D] text-xs font-bold text-white transition-colors"
                      >
                        Abrir
                      </button>
                      {!app.preinstalled && (
                        <button
                          type="button"
                          onClick={() => {
                            audioEngine.playTouchBeep();
                            onUninstallApp(app);
                          }}
                          title="Desinstalar da central"
                          className="min-w-[36px] min-h-[36px] bg-[#1B1F28] hover:bg-[#EB0A1E] border border-[#2F3545] text-zinc-300 hover:text-white flex items-center justify-center transition-colors"
                          aria-label={`Desinstalar ${app.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleStartInstall(app)}
                      disabled={Boolean(installingId)}
                      className="min-h-[36px] px-3.5 bg-[#16A34A] hover:bg-[#15803D] disabled:opacity-50 text-xs font-bold text-white flex items-center gap-1.5 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Instalar
                    </button>
                  )}

                  <a
                    href={app.playStoreUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[10px] text-zinc-400 hover:text-emerald-400 flex items-center gap-1"
                  >
                    <span>Play Store</span>
                    <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[#1D212C] text-[10px] font-mono-num text-zinc-500">
                <span className="truncate">{app.packageName}</span>
                {isInstalled && (
                  <span className="text-emerald-400 font-semibold flex items-center gap-1 shrink-0">
                    <CheckCircle2 className="w-3 h-3" />
                    Instalado na Gaveta Apps OS
                  </span>
                )}
              </div>
            </div>
          );
        })}

        {/* Direct Live Google Play Store Search for any external Android app */}
        {trimmed && (
          <a
            href={`https://play.google.com/store/search?q=${encodeURIComponent(trimmed)}&c=apps`}
            target="_blank"
            rel="noopener noreferrer"
            className="block bg-[#111E17] hover:bg-[#16291F] border border-emerald-600/70 p-3.5 transition-colors"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-bold text-white truncate">
                  Pesquisar &ldquo;{trimmed}&rdquo; na Google Play Store Oficial
                </div>
                <div className="text-[11px] text-emerald-300/90 mt-0.5">
                  Abre a busca oficial da Google Play para instalar qualquer aplicativo Android
                </div>
              </div>
              <ExternalLink className="w-4 h-4 text-emerald-400 shrink-0" />
            </div>
          </a>
        )}
      </div>
    </div>
  );
};
