export type HiluxColor = 'prata';

export type GearPosition = 'P' | 'R' | 'N' | 'D' | '4' | '3' | '2' | 'L';

export type AirflowMode = 'face' | 'face_feet' | 'feet' | 'defrost';

export type CanProtocol =
  | 'TOYOTA_HILUX_2005_2015_RAISE'
  | 'TOYOTA_HILUX_SIMPLESOFT_TY02'
  | 'HIWORLD_TY05_CANBOX'
  | 'OBD2_ELM327_BT';

export interface CanBusData {
  rpm: number;
  speed: number;
  gear: GearPosition;
  engineTemp: number;
  fuelLevel: number;
  voltage: number;
  odometer: number;
}

export interface CanCalibration {
  protocol: CanProtocol;
  rpmMultiplier: number;
  speedOffset: number;
  tempOffset: number;
  voltageOffset: number;
  overheatThreshold: number;
}

export type SwcButtonId =
  | 'vol_up'
  | 'vol_down'
  | 'seek_next'
  | 'seek_prev'
  | 'mode'
  | 'disp'
  | 'bt_answer'
  | 'bt_hangup';

export type SwcActionId =
  | 'VOL_UP'
  | 'VOL_DOWN'
  | 'MUTE_TOGGLE'
  | 'TRACK_NEXT'
  | 'TRACK_PREV'
  | 'PLAY_PAUSE'
  | 'OPEN_POWERAMP'
  | 'OPEN_GOOGLE_MAPS'
  | 'TOGGLE_MAP_MODE'
  | 'TOGGLE_HEADLIGHTS'
  | 'OPEN_OBD2'
  | 'OPEN_REVERSE_CAM'
  | 'TOGGLE_AC'
  | 'OPEN_APP_DRAWER'
  | 'TOGGLE_HUD'
  | 'LOCK_SCREEN'
  | 'NONE';

export type SwcSignalSource =
  | 'CAN_BOX_TOYOTA'
  | 'RESISTIVE_KEY1_KEY2'
  | 'HYBRID_CAN_KEY';

export interface SwcButtonConfig {
  id: SwcButtonId;
  label: string;
  shortLabel: string;
  side: 'left' | 'right';
  canFrameHex: string;
  resistanceOhm: string;
  androidKeyCode: number;
  shortAction: SwcActionId;
  longAction: SwcActionId;
  learned: boolean;
}

export interface SwcConfig {
  enabled: boolean;
  signalSource: SwcSignalSource;
  longPressMs: number;
  debounceMs: number;
  invertSeekKeys: boolean;
  buttons: Record<SwcButtonId, SwcButtonConfig>;
}

export interface AcState {
  power: boolean;
  temp: number;
  fanSpeed: number; // 0 to 7
  acCooling: boolean;
  autoMode: boolean;
  recirculate: boolean;
  frontDefrost: boolean;
  rearDefrost: boolean;
  airflow: AirflowMode;
}

export interface TrackItem {
  id: string;
  title: string;
  artist: string;
  album: string;
  durationSec: number;
  bpm: number;
}

export interface OfflineMapRegion {
  id: string;
  name: string;
  sizeMb: number;
  installed: boolean;
  downloading?: boolean;
  progress?: number;
}

export interface LauncherPreferences {
  color: HiluxColor;
  monsterMode: boolean;
  openInMonsterOnBoot: boolean;
  voiceWakeWordEnabled: boolean;
  voiceFeedbackEnabled: boolean;
  soundEffectsEnabled: boolean;
  canCalibration: CanCalibration;
  swcConfig: SwcConfig;
  customAssets: Partial<Record<HiluxColor | 'monster', string>>;
  customHiluxSoundUrl?: string;
  installedMaps: string[];
  preferOfflineMaps: boolean;
  installedPlayStoreApps: string[];
}

export interface PlayStoreAppItem {
  id: string;
  packageName: string;
  name: string;
  developer: string;
  category: 'Navegação' | 'Mídia' | 'Veículo' | 'Sistema';
  rating: string;
  sizeLabel: string;
  accent: string;
  subtitle: string;
  description: string;
  playStoreUrl: string;
  preinstalled?: boolean;
}

export type VoiceCommandIntent =
  | 'OPEN_YOUTUBE'
  | 'OPEN_FM_RADIO'
  | 'FM_TUNE'
  | 'AC_ON'
  | 'AC_OFF'
  | 'AC_TEMP_UP'
  | 'AC_TEMP_DOWN'
  | 'AC_SET_TEMP'
  | 'AC_FAN_SPEED'
  | 'AC_AUTO'
  | 'AC_RECIRCULATE'
  | 'AC_DEFROST'
  | 'GET_LOCATION'
  | 'OPEN_GOOGLE_MAPS'
  | 'OPEN_OFFLINE_MAP'
  | 'OPEN_OFFLINE_MANAGER'
  | 'ASK_MUSIC_SOURCE'
  | 'OPEN_USB_PENDRIVE'
  | 'MUSIC_NEXT'
  | 'MUSIC_PREV'
  | 'MUSIC_PLAY'
  | 'MUSIC_PAUSE'
  | 'OPEN_POWERAMP'
  | 'VOLUME_UP'
  | 'VOLUME_DOWN'
  | 'VOLUME_SET'
  | 'VOLUME_MUTE'
  | 'AC_COOL_DOWN'
  | 'AC_WARM_UP'
  | 'AC_MAX_COOL'
  | 'GET_TIME'
  | 'GET_DATE'
  | 'SCREEN_BRIGHT_MAX'
  | 'GREETING_REPLY'
  | 'SHOW_ENGINE_STATUS'
  | 'OPEN_OBD2'
  | 'SCAN_OBD2'
  | 'CLEAR_OBD2'
  | 'HEADLIGHTS_ON'
  | 'HEADLIGHTS_OFF'
  | 'TOGGLE_HEADLIGHTS'
  | 'HAZARD_ON'
  | 'HAZARD_OFF'
  | 'ENGINE_START_TURBO'
  | 'TOGGLE_360_CAMERA'
  | 'OPEN_REVERSE_CAM'
  | 'OPEN_PLAY_STORE'
  | 'OPEN_APP_DRAWER'
  | 'OPEN_SWC_CONFIG'
  | 'OPEN_CONFIG'
  | 'OPEN_SYSTEM_MENU'
  | 'NIGHT_MODE_TOGGLE'
  | 'SET_BRIGHTNESS'
  | 'LOCK_SCREEN'
  | 'NAVIGATE_BACK'
  | 'ASK_GOOGLE_AI'
  | 'UNKNOWN';

export interface VoiceSourceLink {
  url: string;
  title?: string;
}

export interface VoiceCommandResult {
  intent: VoiceCommandIntent;
  transcript: string;
  confidence: number;
  param?: string | number;
  responseText: string;
  matchedPhrase: string;
  sources?: VoiceSourceLink[];
}

export interface Hilux360Frame {
  deg: number;
  label: string;
  imageUrl: string;
  flipX?: boolean;
}

export interface FmRadioStation {
  freq: number;
  name: string;
  genre: string;
  city: string;
  rdsText: string;
}

export interface YouTubeVideoItem {
  id: string;
  title: string;
  channel: string;
  duration: string;
  category: 'Hilux' | 'Música' | 'Viagem' | 'Off-Road';
}

export interface HiluxColorMeta {
  id: HiluxColor;
  label: string;
  shortLabel: string;
  swatchHex: string;
  imageUrl: string;
  pngFilename: string;
}

export const HILUX_COLORS: HiluxColorMeta[] = [
  {
    id: 'prata',
    label: 'Prata Metálico',
    shortLabel: 'Prata',
    swatchHex: '#C2C7CE',
    imageUrl: '/src/assets/images/hilux_srv_2013_prata_1797457149438.jpg',
    pngFilename: 'hilux_srv_2013_prata.png',
  },
];

// 8-Angle 360° Studio Camera Orbit of the exact Silver Metallic 2013 Toyota Hilux SRV 3.0 D-4D
export const HILUX_360_FRAMES: Hilux360Frame[] = [
  {
    deg: 0,
    label: 'Frente',
    imageUrl: '/src/assets/images/hilux_360_front_1797538897121.jpg',
  },
  {
    deg: 45,
    label: 'Dianteira Dir.',
    imageUrl: '/src/assets/images/hilux_360_front_right_1797538897191.jpg',
  },
  {
    deg: 90,
    label: 'Lateral Dir.',
    imageUrl: '/src/assets/images/hilux_360_right_side_1797538898467.jpg',
    flipX: true,
  },
  {
    deg: 135,
    label: 'Traseira Dir.',
    imageUrl: '/src/assets/images/hilux_360_rear_right_1797538897542.jpg',
  },
  {
    deg: 180,
    label: 'Traseira',
    imageUrl: '/src/assets/images/hilux_360_rear_1797538897551.jpg',
  },
  {
    deg: 225,
    label: 'Traseira Esq.',
    imageUrl: '/src/assets/images/hilux_360_rear_left_1797538897226.jpg',
    flipX: true,
  },
  {
    deg: 270,
    label: 'Lateral Esq.',
    imageUrl: '/src/assets/images/hilux_360_right_side_1797538898467.jpg',
  },
  {
    deg: 315,
    label: 'Dianteira Esq.',
    imageUrl: '/src/assets/images/hilux_srv_2013_prata_1797457149438.jpg',
  },
];

export const FM_RADIO_STATIONS: FmRadioStation[] = [
  {
    freq: 89.3,
    name: '89.3 FM Tambaú',
    genre: 'Pop & Clássicos',
    city: 'João Pessoa · PB',
    rdsText: 'TAMBAU FM 89.3 · AO VIVO NA ESTRADA',
  },
  {
    freq: 93.7,
    name: '93.7 Cabo Branco FM',
    genre: 'MPB & Adulto',
    city: 'João Pessoa · PB',
    rdsText: 'CABO BRANCO FM · A RADIO DA PARAIBA',
  },
  {
    freq: 98.3,
    name: '98.3 Correio Sat FM',
    genre: 'Notícias & Forró',
    city: 'João Pessoa · PB',
    rdsText: 'CORREIO 98 FM · TRANSITO BR-230 AO VIVO',
  },
  {
    freq: 100.5,
    name: '100.5 Jovem Pan FM',
    genre: 'Hits & Eletrônica',
    city: 'Nordeste HD',
    rdsText: 'JOVEM PAN 100.5 · STEREO RDS',
  },
  {
    freq: 103.3,
    name: '103.3 Mix FM',
    genre: 'Pop & Rock',
    city: 'João Pessoa · PB',
    rdsText: 'MIX FM 103.3 · O MELHOR MIX DO BRASIL',
  },
  {
    freq: 107.7,
    name: '107.7 Campina FM',
    genre: 'Sertanejo & Forró',
    city: 'Campina Grande · PB',
    rdsText: 'CAMPINA FM 107.7 · SERRA DA BORBOREMA',
  },
];

export const YOUTUBE_AUTOMOTIVE_VIDEOS: YouTubeVideoItem[] = [
  {
    id: '75zE13TUXg4',
    title: 'Toyota Hilux 3.0 D-4D Pente na Turbina & Escapamento Direto',
    channel: 'Hilux Club Brasil',
    duration: '03:42',
    category: 'Hilux',
  },
  {
    id: 'jfKfPfyJRdk',
    title: 'Lofi & Chill Drive Radio — Música 24h para Dirigir na Estrada',
    channel: 'Drive Beats HD',
    duration: 'AO VIVO',
    category: 'Música',
  },
  {
    id: '4xDzrJKXOOY',
    title: 'Synthwave & Night Highway Mix — Estrada Noturna 4K',
    channel: 'Night Cruise Radio',
    duration: 'AO VIVO',
    category: 'Música',
  },
  {
    id: 'aqz-KE-bpKQ',
    title: 'Expedição 4x4 Litoral e Sertão da Paraíba em Ultra HD',
    channel: 'Off-Road Nordeste',
    duration: '09:56',
    category: 'Off-Road',
  },
];

export const MONSTER_TRUCK_ASSET_URL =
  '/src/assets/images/hilux_real_monster_car_1797460646899.jpg';
export const MONSTER_NIGHT_ACTION_URL =
  '/src/assets/images/vfx_frame5_morph_car_1797460673012.jpg';
export const MONSTER_TITAN_BG_URL =
  '/src/assets/images/vfx_frame4_titan_1797460649788.jpg';
export const MONSTER_ASSET_URL =
  '/src/assets/images/vfx_frame4_titan_1797460649788.jpg';
export const POWERAMP_COVER_URL =
  '/src/assets/images/poweramp_toyota_cover_1797457153306.jpg';

export const POWERAMP_PACKAGE_ID = 'com.maxmpz.audioplayer';
export const POWERAMP_PLAY_STORE_URL =
  'https://play.google.com/store/apps/details?id=com.maxmpz.audioplayer&pcampaignid=web_share';
export const POWERAMP_MARKET_URI =
  'market://details?id=com.maxmpz.audioplayer&pcampaignid=web_share';

export const HILUX_REAL_SOUND_YT_ID = '75zE13TUXg4';
export const HILUX_REAL_SOUND_YT_URL =
  'https://youtu.be/75zE13TUXg4?si=gL7ivsOWHjIJ2cJm';

export const MONSTER_VIDEO_YT_ID = 'E9XRg5OVko8';
export const MONSTER_VIDEO_YT_URL =
  'https://youtube.com/shorts/E9XRg5OVko8?si=bA8je4-6wJYwdCKr';

export const VFX_CINEMA_FRAMES = {
  launch: '/src/assets/images/vfx_frame1_launch_1797460648534.jpg',
  split: '/src/assets/images/vfx_frame2_split_1797460648363.jpg',
  slam: '/src/assets/images/vfx_frame3_slam_1797460650908.jpg',
  titan: '/src/assets/images/vfx_frame4_titan_1797460649788.jpg',
  morphCar: '/src/assets/images/vfx_frame5_morph_car_1797460673012.jpg',
  realCar: '/src/assets/images/hilux_real_monster_car_1797460646899.jpg',
} as const;

export const DEFAULT_TRACKS: TrackItem[] = [
  {
    id: 't1',
    title: 'BR-230 Turbo Diesel Drive',
    artist: 'Toyota GR Sound System',
    album: 'Hilux SRV 3.0 D-4D Sessions',
    durationSec: 234,
    bpm: 118,
  },
  {
    id: 't2',
    title: 'João Pessoa Sunset Cruise',
    artist: 'Nordeste Acoustic Mix',
    album: 'Litoral Paraibano HD',
    durationSec: 208,
    bpm: 102,
  },
  {
    id: 't3',
    title: '4x4 Serra da Borborema',
    artist: 'Off-Road Classics',
    album: 'Campina Grande Route',
    durationSec: 256,
    bpm: 124,
  },
  {
    id: 't4',
    title: 'Gazoo Racing Night Run',
    artist: 'Apex Motorsport Audio',
    album: 'Toyota Red Edition',
    durationSec: 195,
    bpm: 132,
  },
];

export const SWC_ACTION_OPTIONS: { id: SwcActionId; label: string; category: string }[] = [
  { id: 'VOL_UP', label: 'Aumentar Volume (+)', category: 'Áudio' },
  { id: 'VOL_DOWN', label: 'Diminuir Volume (-)', category: 'Áudio' },
  { id: 'MUTE_TOGGLE', label: 'Mudo / Restaurar Som', category: 'Áudio' },
  { id: 'TRACK_NEXT', label: 'Próxima Música (Poweramp)', category: 'Mídia' },
  { id: 'TRACK_PREV', label: 'Música Anterior (Poweramp)', category: 'Mídia' },
  { id: 'PLAY_PAUSE', label: 'Play / Pausar Música', category: 'Mídia' },
  { id: 'OPEN_POWERAMP', label: 'Abrir Poweramp Tela Cheia', category: 'Mídia' },
  { id: 'OPEN_GOOGLE_MAPS', label: 'Abrir Google Maps Tela Cheia', category: 'Navegação' },
  { id: 'TOGGLE_MAP_MODE', label: 'Alternar Google Maps / Offline PB', category: 'Navegação' },
  { id: 'TOGGLE_HEADLIGHTS', label: 'Ligar / Desligar Faróis LED Hilux', category: 'Veículo' },
  { id: 'OPEN_OBD2', label: 'Abrir Diagnóstico OBD2 GR Sport', category: 'Veículo' },
  { id: 'OPEN_REVERSE_CAM', label: 'Abrir Câmera de Ré AHD', category: 'Veículo' },
  { id: 'TOGGLE_AC', label: 'Ligar / Desligar Ar-Condicionado', category: 'Veículo' },
  { id: 'TOGGLE_HUD', label: 'Expandir / Recolher HUD CAN', category: 'Sistema' },
  { id: 'OPEN_APP_DRAWER', label: 'Abrir Gaveta Apps OS', category: 'Sistema' },
  { id: 'LOCK_SCREEN', label: 'Bloquear Tela Toyota', category: 'Sistema' },
  { id: 'NONE', label: 'Desativado (Sem Ação)', category: 'Sistema' },
];

export const DEFAULT_SWC_CONFIG: SwcConfig = {
  enabled: true,
  signalSource: 'HYBRID_CAN_KEY',
  longPressMs: 650,
  debounceMs: 80,
  invertSeekKeys: false,
  buttons: {
    vol_up: {
      id: 'vol_up',
      label: 'Volume +',
      shortLabel: 'VOL +',
      side: 'left',
      canFrameHex: '0x1D0 [01 00]',
      resistanceOhm: '330 Ω · KEY1',
      androidKeyCode: 24,
      shortAction: 'VOL_UP',
      longAction: 'VOL_UP',
      learned: true,
    },
    vol_down: {
      id: 'vol_down',
      label: 'Volume −',
      shortLabel: 'VOL −',
      side: 'left',
      canFrameHex: '0x1D0 [02 00]',
      resistanceOhm: '1,0 kΩ · KEY1',
      androidKeyCode: 25,
      shortAction: 'VOL_DOWN',
      longAction: 'MUTE_TOGGLE',
      learned: true,
    },
    seek_next: {
      id: 'seek_next',
      label: 'Seek ▲ / Próxima',
      shortLabel: 'SEEK ▲',
      side: 'left',
      canFrameHex: '0x1D0 [03 00]',
      resistanceOhm: '0 Ω · KEY1',
      androidKeyCode: 87,
      shortAction: 'TRACK_NEXT',
      longAction: 'OPEN_POWERAMP',
      learned: true,
    },
    seek_prev: {
      id: 'seek_prev',
      label: 'Seek ▼ / Anterior',
      shortLabel: 'SEEK ▼',
      side: 'left',
      canFrameHex: '0x1D0 [04 00]',
      resistanceOhm: '100 Ω · KEY1',
      androidKeyCode: 88,
      shortAction: 'TRACK_PREV',
      longAction: 'PLAY_PAUSE',
      learned: true,
    },
    mode: {
      id: 'mode',
      label: 'MODE (Fonte)',
      shortLabel: 'MODE',
      side: 'left',
      canFrameHex: '0x1D0 [05 00]',
      resistanceOhm: '0 Ω · KEY2',
      androidKeyCode: 187,
      shortAction: 'OPEN_POWERAMP',
      longAction: 'MUTE_TOGGLE',
      learned: true,
    },
    disp: {
      id: 'disp',
      label: 'DISP (Computador)',
      shortLabel: 'DISP',
      side: 'right',
      canFrameHex: '0x1D0 [08 00]',
      resistanceOhm: '330 Ω · KEY2',
      androidKeyCode: 165,
      shortAction: 'TOGGLE_HUD',
      longAction: 'OPEN_OBD2',
      learned: true,
    },
    bt_answer: {
      id: 'bt_answer',
      label: 'Atender Chamada',
      shortLabel: 'ATENDER',
      side: 'right',
      canFrameHex: '0x1D0 [09 00]',
      resistanceOhm: '1,0 kΩ · KEY2',
      androidKeyCode: 5,
      shortAction: 'OPEN_GOOGLE_MAPS',
      longAction: 'TOGGLE_MAP_MODE',
      learned: true,
    },
    bt_hangup: {
      id: 'bt_hangup',
      label: 'Desligar / Voltar',
      shortLabel: 'DESLIGAR',
      side: 'right',
      canFrameHex: '0x1D0 [0A 00]',
      resistanceOhm: '3,1 kΩ · KEY2',
      androidKeyCode: 6,
      shortAction: 'TOGGLE_HEADLIGHTS',
      longAction: 'OPEN_REVERSE_CAM',
      learned: true,
    },
  },
};

export const OFFLINE_MAP_PACKS: Omit<OfflineMapRegion, 'installed'>[] = [
  { id: 'paraiba', name: 'Paraíba (João Pessoa · Campina Grande · BR-230)', sizeMb: 48 },
  { id: 'pernambuco', name: 'Pernambuco (Recife · BR-101 · Caruaru)', sizeMb: 82 },
  { id: 'rn', name: 'Rio Grande do Norte (Natal · Mossoró)', sizeMb: 54 },
  { id: 'ceara', name: 'Ceará (Fortaleza · Sobral · Juazeiro)', sizeMb: 96 },
  { id: 'nordeste_pack', name: 'Nordeste Completo (Todos os 9 Estados)', sizeMb: 410 },
  { id: 'brasil_completo', name: 'Brasil Completo (26 Estados + DF · Todas BRs)', sizeMb: 1480 },
  { id: 'rotas_offline_gps', name: 'Motor de Rotas & POIs 100% Offline (GPS)', sizeMb: 64 },
];

export const PLAY_STORE_CATALOG: PlayStoreAppItem[] = [
  {
    id: 'poweramp',
    packageName: POWERAMP_PACKAGE_ID,
    name: 'Poweramp Music Player',
    developer: 'Max MP',
    category: 'Mídia',
    rating: '4,6',
    sizeLabel: '18 MB',
    accent: '#EB0A1E',
    subtitle: 'Play Store · Padrão',
    description: 'Reprodutor de música padrão da Hilux com áudio Hi-Res 32 bits e equalizador paramétrico.',
    playStoreUrl: POWERAMP_PLAY_STORE_URL,
    preinstalled: true,
  },
  {
    id: 'google_maps',
    packageName: 'com.google.android.apps.maps',
    name: 'Google Maps',
    developer: 'Google LLC',
    category: 'Navegação',
    rating: '4,5',
    sizeLabel: '92 MB',
    accent: '#16A34A',
    subtitle: 'Rotas · Trânsito · GPS',
    description: 'Navegação GPS com trânsito em tempo real, rotas e busca de locais.',
    playStoreUrl: 'https://play.google.com/store/apps/details?id=com.google.android.apps.maps',
    preinstalled: true,
  },
  {
    id: 'waze',
    packageName: 'com.waze',
    name: 'Waze Navegação e Trânsito',
    developer: 'Waze',
    category: 'Navegação',
    rating: '4,6',
    sizeLabel: '88 MB',
    accent: '#38BDF8',
    subtitle: 'Alertas & Radares',
    description: 'Alertas em tempo real de trânsito, polícia, radares e buracos na pista.',
    playStoreUrl: 'https://play.google.com/store/apps/details?id=com.waze',
    preinstalled: true,
  },
  {
    id: 'osmand',
    packageName: 'net.osmand',
    name: 'OsmAnd — Mapas e GPS Offline',
    developer: 'OsmAnd',
    category: 'Navegação',
    rating: '4,5',
    sizeLabel: '64 MB',
    accent: '#D97706',
    subtitle: 'Mapa Offline NE',
    description: 'Mapas vetoriais 100% offline ideais para estradas da Paraíba e Nordeste sem sinal.',
    playStoreUrl: 'https://play.google.com/store/apps/details?id=net.osmand',
    preinstalled: true,
  },
  {
    id: 'spotify',
    packageName: 'com.spotify.music',
    name: 'Spotify: Música e Podcasts',
    developer: 'Spotify AB',
    category: 'Mídia',
    rating: '4,4',
    sizeLabel: '42 MB',
    accent: '#1DB954',
    subtitle: 'Streaming · Playlists',
    description: 'Ouça playlists, podcasts e músicas baixadas offline na central multimídia.',
    playStoreUrl: 'https://play.google.com/store/apps/details?id=com.spotify.music',
  },
  {
    id: 'youtube_music',
    packageName: 'com.google.android.apps.youtube.music',
    name: 'YouTube Music',
    developer: 'Google LLC',
    category: 'Mídia',
    rating: '4,5',
    sizeLabel: '36 MB',
    accent: '#FF0000',
    subtitle: 'Clipes & Áudio',
    description: 'Músicas oficiais, álbuns completos e mixes personalizados no painel.',
    playStoreUrl: 'https://play.google.com/store/apps/details?id=com.google.android.apps.youtube.music',
  },
  {
    id: 'torque_pro',
    packageName: 'org.prowl.torque',
    name: 'Torque Pro (OBD 2 & Car)',
    developer: 'Ian Hawkins',
    category: 'Veículo',
    rating: '4,6',
    sizeLabel: '14 MB',
    accent: '#EA580C',
    subtitle: 'Scanner ECU ELM327',
    description: 'Leitura avançada de PIDs Toyota 1KD-FTV, pressão de turbo e códigos de erro OBD2.',
    playStoreUrl: 'https://play.google.com/store/apps/details?id=org.prowl.torque',
  },
  {
    id: 'car_scanner',
    packageName: 'com.ovz.carscanner',
    name: 'Car Scanner ELM OBD2',
    developer: '0vZ',
    category: 'Veículo',
    rating: '4,7',
    sizeLabel: '28 MB',
    accent: '#2563EB',
    subtitle: 'Diagnóstico Toyota',
    description: 'Diagnóstico completo via adaptador Bluetooth ELM327 com painéis personalizáveis.',
    playStoreUrl: 'https://play.google.com/store/apps/details?id=com.ovz.carscanner',
  },
  {
    id: 'radarbot',
    packageName: 'com.vialsoft.radarbot_free',
    name: 'Radarbot: Detector de Radares',
    developer: 'Iteration Mobile',
    category: 'Navegação',
    rating: '4,6',
    sizeLabel: '51 MB',
    accent: '#E11D48',
    subtitle: 'Radares Fixos & Móveis',
    description: 'Avisos sonoros de radares fixos e limite de velocidade mesmo com GPS offline.',
    playStoreUrl: 'https://play.google.com/store/apps/details?id=com.vialsoft.radarbot_free',
  },
  {
    id: 'deezer',
    packageName: 'deezer.android.app',
    name: 'Deezer: Música e Podcasts',
    developer: 'Deezer Music',
    category: 'Mídia',
    rating: '4,5',
    sizeLabel: '39 MB',
    accent: '#A855F7',
    subtitle: 'Áudio HiFi FLAC',
    description: 'Catálogo completo de músicas com suporte a áudio sem perdas e modo offline.',
    playStoreUrl: 'https://play.google.com/store/apps/details?id=deezer.android.app',
  },
  {
    id: 'netflix',
    packageName: 'com.netflix.mediaclient',
    name: 'Netflix',
    developer: 'Netflix, Inc.',
    category: 'Mídia',
    rating: '4,4',
    sizeLabel: '34 MB',
    accent: '#B91C1C',
    subtitle: 'Séries & Filmes',
    description: 'Assista séries e filmes na tela vertical 9,7" enquanto o veículo estiver estacionado.',
    playStoreUrl: 'https://play.google.com/store/apps/details?id=com.netflix.mediaclient',
  },
  {
    id: 'vlc_player',
    packageName: 'org.videolan.vlc',
    name: 'VLC for Android',
    developer: 'Videolabs',
    category: 'Mídia',
    rating: '4,5',
    sizeLabel: '32 MB',
    accent: '#F97316',
    subtitle: 'Vídeos USB & MKV',
    description: 'Reproduz qualquer vídeo MP4, MKV ou AVI direto do pendrive USB na central.',
    playStoreUrl: 'https://play.google.com/store/apps/details?id=org.videolan.vlc',
  },
];

export const DEFAULT_PREFERENCES: LauncherPreferences = {
  color: 'prata',
  monsterMode: false,
  openInMonsterOnBoot: false,
  voiceWakeWordEnabled: true,
  voiceFeedbackEnabled: true,
  soundEffectsEnabled: true,
  canCalibration: {
    protocol: 'TOYOTA_HILUX_2005_2015_RAISE',
    rpmMultiplier: 1.0,
    speedOffset: 0,
    tempOffset: 0,
    voltageOffset: 0,
    overheatThreshold: 105,
  },
  swcConfig: DEFAULT_SWC_CONFIG,
  customAssets: {},
  installedMaps: ['paraiba'],
  preferOfflineMaps: false,
  installedPlayStoreApps: ['poweramp', 'google_maps', 'waze', 'osmand'],
};
