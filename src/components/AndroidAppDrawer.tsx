import React, { useState } from 'react';
import {
  Activity,
  Bluetooth,
  Camera,
  Chrome,
  Compass,
  Cpu,
  FolderOpen,
  Grid,
  Headphones,
  Image as ImageIcon,
  Map,
  Music,
  Navigation,
  Phone,
  Play,
  Radio,
  Search,
  Settings,
  Sliders,
  Smartphone,
  Video,
  X,
} from 'lucide-react';
import {
  HILUX_COLORS,
  HiluxColor,
  PLAY_STORE_CATALOG,
  POWERAMP_COVER_URL,
} from '../types/launcher';
import { GrSportBadge, ToyotaEmblem } from './ToyotaIcons';

export interface SystemAppItem {
  id: string;
  name: string;
  category: 'Navegação' | 'Mídia' | 'Veículo' | 'Sistema';
  accent: string;
  icon: React.ReactNode;
  subtitle: string;
  usePowerampCover?: boolean;
}

const ANDROID_OS_APPS: SystemAppItem[] = [
  {
    id: 'play_store',
    name: 'Play Store',
    category: 'Sistema',
    accent: '#16A34A',
    icon: <Play className="w-6 h-6 fill-white ml-0.5" />,
    subtitle: 'Baixar & Instalar Apps',
  },
  {
    id: 'poweramp',
    name: 'Poweramp',
    category: 'Mídia',
    accent: '#EB0A1E',
    icon: <Music className="w-6 h-6" />,
    subtitle: 'Play Store · Padrão',
    usePowerampCover: true,
  },
  {
    id: 'obd2_gr',
    name: 'OBD2 GR Sport',
    category: 'Veículo',
    accent: '#EB0A1E',
    icon: <Activity className="w-6 h-6" />,
    subtitle: 'Turbo · Óleo · DTC',
  },
  {
    id: 'google_maps',
    name: 'Google Maps',
    category: 'Navegação',
    accent: '#16A34A',
    icon: <Navigation className="w-6 h-6" />,
    subtitle: 'Rotas · Trânsito · GPS',
  },
  {
    id: 'osmand',
    name: 'OsmAnd PB',
    category: 'Navegação',
    accent: '#D97706',
    icon: <Map className="w-6 h-6" />,
    subtitle: 'Mapa Offline NE',
  },
  {
    id: 'here_wego',
    name: 'HERE WeGo',
    category: 'Navegação',
    accent: '#0EA5E9',
    icon: <Navigation className="w-6 h-6" />,
    subtitle: 'Rotas Offline',
  },
  {
    id: 'waze',
    name: 'Waze',
    category: 'Navegação',
    accent: '#38BDF8',
    icon: <Compass className="w-6 h-6" />,
    subtitle: 'Trânsito Online',
  },
  {
    id: 'reverse_cam',
    name: 'Câmera de Ré',
    category: 'Veículo',
    accent: '#DC2626',
    icon: <Camera className="w-6 h-6" />,
    subtitle: 'AHD + Linhas CAN',
  },
  {
    id: 'radio_fm',
    name: 'Rádio FM',
    category: 'Mídia',
    accent: '#64748B',
    icon: <Radio className="w-6 h-6" />,
    subtitle: 'FM/AM RDS Nativo',
  },
  {
    id: 'bt_phone',
    name: 'Telefone BT',
    category: 'Sistema',
    accent: '#2563EB',
    icon: <Phone className="w-6 h-6" />,
    subtitle: 'Chamadas Volante',
  },
  {
    id: 'bt_audio',
    name: 'Bluetooth',
    category: 'Mídia',
    accent: '#3B82F6',
    icon: <Bluetooth className="w-6 h-6" />,
    subtitle: 'A2DP Streaming',
  },
  {
    id: 'dsp_eq',
    name: 'Equalizador DSP',
    category: 'Mídia',
    accent: '#EB0A1E',
    icon: <Headphones className="w-6 h-6" />,
    subtitle: '32 Bandas · Sub',
  },
  {
    id: 'zlink',
    name: 'CarPlay / AA',
    category: 'Sistema',
    accent: '#10B981',
    icon: <Smartphone className="w-6 h-6" />,
    subtitle: 'ZLink Espelhamento',
  },
  {
    id: 'youtube',
    name: 'YouTube',
    category: 'Mídia',
    accent: '#EF4444',
    icon: <Video className="w-6 h-6" />,
    subtitle: 'Vídeos Multimídia',
  },
  {
    id: 'files_usb',
    name: 'Arquivos USB',
    category: 'Sistema',
    accent: '#71717A',
    icon: <FolderOpen className="w-6 h-6" />,
    subtitle: 'Pendrive & /assets_png',
  },
  {
    id: 'gallery_png',
    name: 'Galeria PNG',
    category: 'Sistema',
    accent: '#A1A1AA',
    icon: <ImageIcon className="w-6 h-6" />,
    subtitle: 'Fotos Hilux SRV',
  },
  {
    id: 'chrome',
    name: 'Navegador',
    category: 'Sistema',
    accent: '#3F3F46',
    icon: <Chrome className="w-6 h-6" />,
    subtitle: 'Web Android',
  },
  {
    id: 'swc_config',
    name: 'Volante SWC',
    category: 'Veículo',
    accent: '#EB0A1E',
    icon: <Cpu className="w-6 h-6" />,
    subtitle: 'Botões CAN · KEY1/2',
  },
  {
    id: 'can_config',
    name: 'Config CAN',
    category: 'Veículo',
    accent: '#EB0A1E',
    icon: <Sliders className="w-6 h-6" />,
    subtitle: 'Menu Fábrica Hilux',
  },
  {
    id: 'android_settings',
    name: 'Ajustes OS',
    category: 'Sistema',
    accent: '#52525B',
    icon: <Settings className="w-6 h-6" />,
    subtitle: 'Android 10/11/12',
  },
];

interface AndroidAppDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  hiluxColor: HiluxColor;
  customAssets: Partial<Record<HiluxColor, string>>;
  installedPlayStoreApps: string[];
  onLaunchApp: (appId: string, appName: string) => void;
}

export const AndroidAppDrawer: React.FC<AndroidAppDrawerProps> = ({
  isOpen,
  onClose,
  hiluxColor,
  customAssets,
  installedPlayStoreApps,
  onLaunchApp,
}) => {
  const [category, setCategory] = useState<'Todos' | SystemAppItem['category']>('Todos');
  const [query, setQuery] = useState('');

  if (!isOpen) return null;

  const activeColorMeta = HILUX_COLORS.find((c) => c.id === hiluxColor) || HILUX_COLORS[0];
  const bgHiluxSrc = customAssets[hiluxColor] || activeColorMeta.imageUrl;

  const baseIds = new Set(ANDROID_OS_APPS.map((a) => a.id));
  const extraPlayStoreApps: SystemAppItem[] = PLAY_STORE_CATALOG.filter(
    (item) => installedPlayStoreApps.includes(item.id) && !baseIds.has(item.id)
  ).map((item) => ({
    id: item.id,
    name: item.name.split(':')[0].split('(')[0].trim(),
    category: item.category,
    accent: item.accent,
    icon:
      item.category === 'Veículo' ? (
        <Activity className="w-6 h-6" />
      ) : item.category === 'Navegação' ? (
        <Compass className="w-6 h-6" />
      ) : item.id === 'netflix' || item.id === 'vlc_player' ? (
        <Video className="w-6 h-6" />
      ) : (
        <Music className="w-6 h-6" />
      ),
    subtitle: item.subtitle,
  }));

  const allDrawerApps = [...ANDROID_OS_APPS, ...extraPlayStoreApps];

  const filteredApps = allDrawerApps.filter((app) => {
    const matchCat = category === 'Todos' || app.category === category;
    const matchQuery =
      !query.trim() ||
      app.name.toLowerCase().includes(query.toLowerCase()) ||
      app.subtitle.toLowerCase().includes(query.toLowerCase());
    return matchCat && matchQuery;
  });

  return (
    <div className="absolute inset-0 z-50 bg-[#08080A] flex flex-col overflow-hidden select-none">
      {/* LIVE HILUX SRV 2013 BACKGROUND LAYER */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <img
          src={bgHiluxSrc}
          alt=""
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-contain object-center opacity-45 scale-110"
        />
        {/* Clean dark contrast scrim (zero heavy blur, preserves full Hilux visibility behind icons!) */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(9,10,13,0.82) 0%, rgba(10,11,14,0.48) 50%, rgba(9,10,13,0.88) 100%)',
          }}
        />
        {/* Thin Toyota Red Racing Border Lines */}
        <div className="absolute inset-x-0 top-0 h-[2px] bg-[#EB0A1E]" />
      </div>

      {/* Top Drawer Header */}
      <div className="relative z-10 px-4 py-3 border-b border-[#252832] flex items-center justify-between gap-3 bg-[#0A0B0F]/85">
        <div className="flex items-center gap-2.5 min-w-0">
          <ToyotaEmblem className="w-7 h-5 text-[#EB0A1E] shrink-0" />
          <GrSportBadge className="h-4 shrink-0" />
          <div className="min-w-0">
            <h2 className="font-display text-lg font-extrabold tracking-wider text-white leading-none truncate">
              GAVETA DE APPS — ANDROID OS
            </h2>
            <p className="text-[11px] text-zinc-400 truncate mt-0.5">
              Sistema original da multimídia · Fundo Hilux SRV {activeColorMeta.shortLabel}
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="min-w-[44px] min-h-[44px] bg-[#1A1D24] hover:bg-[#EB0A1E] flex items-center justify-center text-white transition-colors shrink-0"
          aria-label="Fechar gaveta de apps"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Search + Category Filter Tabs */}
      <div className="relative z-10 px-4 pt-3 pb-2 space-y-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar aplicativo instalado na multimídia..."
            className="w-full min-h-[42px] bg-[#0E1015]/90 border border-[#2C303B] focus:border-[#EB0A1E] focus:outline-none pl-9 pr-3 text-xs text-white placeholder:text-zinc-500"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {(['Todos', 'Veículo', 'Navegação', 'Mídia', 'Sistema'] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`min-h-[36px] px-3 text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                category === cat
                  ? 'bg-[#EB0A1E] border-[#EB0A1E] text-white'
                  : 'bg-[#111319]/90 border-[#292D38] text-zinc-300 hover:border-zinc-400'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Android Apps Grid floating cleanly over the Hilux Background */}
      <div className="relative z-10 flex-1 overflow-y-auto px-4 py-2">
        <div className="grid grid-cols-4 gap-2.5">
          {filteredApps.map((app) => (
            <button
              key={app.id}
              onClick={() => onLaunchApp(app.id, app.name)}
              className="group min-h-[96px] p-2.5 bg-[#0D0F14]/78 hover:bg-[#171215]/92 border border-[#2A2E38]/90 hover:border-[#EB0A1E] flex flex-col items-center justify-center gap-2 text-center transition-all active:scale-[0.97]"
            >
              {app.usePowerampCover ? (
                <div className="relative w-12 h-12 border border-[#EB0A1E] overflow-hidden shrink-0">
                  <img
                    src={POWERAMP_COVER_URL}
                    alt="Poweramp Toyota"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute bottom-0 right-0 bg-black/80 px-1 py-0.5">
                    <ToyotaEmblem className="w-3 h-2 text-[#EB0A1E]" />
                  </div>
                </div>
              ) : (
                <div
                  className="w-12 h-12 flex items-center justify-center text-white border border-white/15 shrink-0 transition-transform group-hover:scale-105"
                  style={{ backgroundColor: app.accent }}
                >
                  {app.icon}
                </div>
              )}

              <div className="w-full min-w-0">
                <div className="text-xs font-bold text-white truncate">{app.name}</div>
                <div className="text-[10px] text-zinc-400 truncate mt-0.5">{app.subtitle}</div>
              </div>
            </button>
          ))}
        </div>

        {filteredApps.length === 0 && (
          <div className="py-12 text-center text-sm text-zinc-300">
            Nenhum aplicativo encontrado para &ldquo;{query}&rdquo;.
          </div>
        )}
      </div>

      {/* Bottom Drawer Footer Bar */}
      <div className="relative z-10 px-4 py-2.5 bg-[#0A0B0E]/90 border-t border-[#232630] flex items-center justify-between text-xs text-zinc-400">
        <div className="flex items-center gap-2">
          <Grid className="w-4 h-4 text-[#EB0A1E]" />
          <span>{allDrawerApps.length} apps · Android 10/11/12</span>
        </div>
        <button
          onClick={onClose}
          className="min-h-[38px] px-4 bg-[#EB0A1E] hover:bg-[#C90819] text-white font-bold text-xs whitespace-nowrap"
        >
          Voltar para Hilux
        </button>
      </div>
    </div>
  );
};
