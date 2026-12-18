import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bluetooth,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Maximize2,
  Minimize2,
  Satellite,
  Thermometer,
  X,
} from 'lucide-react';
import {
  AcState,
  CanBusData,
  DEFAULT_PREFERENCES,
  DEFAULT_SWC_CONFIG,
  DEFAULT_TRACKS,
  LauncherPreferences,
  SwcActionId,
  SwcButtonId,
  VoiceCommandResult,
} from './types/launcher';
import { audioEngine } from './utils/audioEngine';
import {
  createBrowserSpeechRecognition,
  getActiveGoogleFemaleVoiceLabel,
  initGoogleFemaleVoice,
  parseOfflineVoiceCommand,
  parsePendingChoiceResponse,
  PendingVoiceChoice,
  queryHiluxGoogleAi,
  speakOfflinePtBr,
  SpeechRecognitionLike,
  stripWakeWord,
} from './utils/voiceEngine';
import {
  downloadCompleteAndroidZip,
  downloadFullProjectSourceZip,
} from './utils/androidProjectExporter';
import { ToyotaEmblem } from './components/ToyotaIcons';
import { HiluxGoogleMapsPanel } from './components/HiluxGoogleMapsPanel';
import { EngineSequenceStage, HiluxCenterStage } from './components/HiluxCenterStage';
import { LedEffectPhase } from './components/HiluxHeadlightLedLayer';
import { BottomPowerampAcDock } from './components/BottomPowerampAcDock';
import {
  DtcFaultCode,
  Obd2DiagnosticsModal,
  SAMPLE_HILUX_DTCS,
} from './components/Obd2DiagnosticsModal';
import {
  ReverseCameraOverlay,
  ToyotaBootScreen,
  ToyotaLockScreen,
} from './components/BootAndLockScreens';
import { HiddenConfigModal } from './components/HiddenConfigModal';
import { SwcConfigModal } from './components/SwcConfigModal';
import { SystemQuickSettingsShade } from './components/SystemQuickSettingsShade';
import { OfflineMapsManagerModal } from './components/OfflineMapsManagerModal';
import { PlayStoreModal } from './components/PlayStoreModal';
import { YouTubeAutomotiveModal } from './components/YouTubeAutomotiveModal';
import { FmRadioModal } from './components/FmRadioModal';
import {
  HiluxVoiceAssistantModal,
  VoiceHistoryEntry,
} from './components/HiluxVoiceAssistantModal';
import { AndroidAppDrawer } from './components/AndroidAppDrawer';
import { FullscreenPowerampModal } from './components/FullscreenPowerampModal';
import { WorkbenchPanel } from './components/WorkbenchPanel';

const STORAGE_KEY = 'hilux_srv_2013_tesla_launcher_v3';

function loadPreferences(): LauncherPreferences {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<LauncherPreferences>;
    return {
      ...DEFAULT_PREFERENCES,
      ...parsed,
      color: 'prata',
      monsterMode: false,
      openInMonsterOnBoot: false,
      voiceWakeWordEnabled: true,
      canCalibration: {
        ...DEFAULT_PREFERENCES.canCalibration,
        ...(parsed.canCalibration || {}),
      },
      swcConfig: {
        ...DEFAULT_SWC_CONFIG,
        ...(parsed.swcConfig || {}),
        buttons: {
          ...DEFAULT_SWC_CONFIG.buttons,
          ...(parsed.swcConfig?.buttons || {}),
        },
      },
      customAssets: parsed.customAssets || {},
      installedMaps:
        Array.isArray(parsed.installedMaps) && parsed.installedMaps.length > 0
          ? parsed.installedMaps
          : DEFAULT_PREFERENCES.installedMaps,
      installedPlayStoreApps:
        Array.isArray(parsed.installedPlayStoreApps) &&
        parsed.installedPlayStoreApps.length > 0
          ? parsed.installedPlayStoreApps
          : DEFAULT_PREFERENCES.installedPlayStoreApps,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export default function App() {
  const [prefs, setPrefs] = useState<LauncherPreferences>(() => loadPreferences());
  const [fullscreenUnit, setFullscreenUnit] = useState(false);

  // Boot & Lock states
  const [bootState, setBootState] = useState<'on' | 'off' | null>('on');
  const [isLocked, setIsLocked] = useState(false);

  // Hilux dynamic LED headlight, 360° Orbit, Hazard Alert & Startup/Turbo states
  const [headlightsOn, setHeadlightsOn] = useState(false);
  const [ledPhase, setLedPhase] = useState<LedEffectPhase>('idle');
  const [ledTriggerKey, setLedTriggerKey] = useState(0);
  const [hudExpanded, setHudExpanded] = useState(false);
  const [orbit360Auto, setOrbit360Auto] = useState(true);
  const [hazardLightsOn, setHazardLightsOn] = useState(false);
  const [hazardBlinkOn, setHazardBlinkOn] = useState(false);
  const [engineSequenceStage, setEngineSequenceStage] = useState<EngineSequenceStage>('idle');
  const [turboBoostBar, setTurboBoostBar] = useState(0);
  const ledTimerRef = useRef<number | null>(null);
  const revAnimFrameRef = useRef<number | null>(null);
  const baseRpmRef = useRef<number>(820);

  // CAN Bus raw data (calibrated via prefs.canCalibration)
  const [rawCan, setRawCan] = useState<CanBusData>({
    rpm: 820,
    speed: 0,
    gear: 'P',
    engineTemp: 88,
    fuelLevel: 76,
    voltage: 14.1,
    odometer: 148320,
  });

  // Poweramp state
  const [trackIndex, setTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [elapsedSec, setElapsedSec] = useState(42);
  const [volume, setVolume] = useState(68);

  // CAN Box Air Conditioning state
  const [acState, setAcState] = useState<AcState>({
    power: true,
    temp: 21,
    fanSpeed: 3,
    acCooling: true,
    autoMode: false,
    recirculate: true,
    frontDefrost: false,
    rearDefrost: false,
    airflow: 'face',
  });

  // Modals & Overlays
  const [showObd2, setShowObd2] = useState(false);
  const [showHiddenConfig, setShowHiddenConfig] = useState(false);
  const [showSwcConfig, setShowSwcConfig] = useState(false);
  const [showSystemMenu, setShowSystemMenu] = useState(false);
  const [showOfflineMapsManager, setShowOfflineMapsManager] = useState(false);
  const [showPlayStore, setShowPlayStore] = useState(false);
  const [showYouTube, setShowYouTube] = useState(false);
  const [youtubeInitialQuery, setYoutubeInitialQuery] = useState('');
  const [showFmRadio, setShowFmRadio] = useState(false);
  const [fmFrequency, setFmFrequency] = useState(98.3);
  const [showVoiceAssistant, setShowVoiceAssistant] = useState(false);
  const [showReverseCam, setShowReverseCam] = useState(false);
  const [showAppDrawer, setShowAppDrawer] = useState(false);
  const [showMusicPlayer, setShowMusicPlayer] = useState(false);

  // Hybrid Voice Assistant "Hilux" state (strict "Ei Hilux" wake-word + Google Female pt-BR voice + Gemini AI)
  const [isVoiceListening, setIsVoiceListening] = useState(false);
  const [isWakeArmed, setIsWakeArmed] = useState(false);
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [pendingVoiceChoice, setPendingVoiceChoice] = useState<PendingVoiceChoice>(null);
  const [activeVoiceLabel, setActiveVoiceLabel] = useState<string>(() =>
    getActiveGoogleFemaleVoiceLabel()
  );
  const [interimTranscript, setInterimTranscript] = useState('');
  const [voiceHistory, setVoiceHistory] = useState<VoiceHistoryEntry[]>([]);
  const [lastLocationLabel, setLastLocationLabel] = useState<string | null>(null);
  const speechRecRef = useRef<SpeechRecognitionLike | null>(null);
  const keepListeningRef = useRef(false);
  const wakeArmedUntilRef = useRef(0);
  const wakeArmTimerRef = useRef<number | null>(null);
  const restartListenTimerRef = useRef<number | null>(null);
  const pendingVoiceChoiceRef = useRef<PendingVoiceChoice>(null);
  const aiChatHistoryRef = useRef<Array<{ role: 'user' | 'assistant'; text: string }>>([]);
  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(
      (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown })
        .SpeechRecognition ||
        (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown })
          .webkitSpeechRecognition
    );
  const [mapMode, setMapMode] = useState<'google' | 'offline'>(() =>
    prefs.preferOfflineMaps || (typeof navigator !== 'undefined' && !navigator.onLine)
      ? 'offline'
      : 'google'
  );
  const [mapExpanded, setMapExpanded] = useState(false);
  const [mapHighlighted, setMapHighlighted] = useState(false);
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [lastSwcSignal, setLastSwcSignal] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const prevVolumeRef = useRef(68);

  // System Quick Settings state (Top-to-Bottom gesture)
  const [brightness, setBrightness] = useState(100);
  const [wifiEnabled, setWifiEnabled] = useState(true);
  const [bluetoothEnabled, setBluetoothEnabled] = useState(true);
  const [gpsEnabled, setGpsEnabled] = useState(true);
  const [nightDimMode, setNightDimMode] = useState(false);
  const [gesturesEnabled, setGesturesEnabled] = useState(true);

  // 4-Way Gesture Tracking state & refs
  const headUnitRef = useRef<HTMLDivElement | null>(null);
  const gestureStartRef = useRef<{
    x: number;
    y: number;
    relX: number;
    relY: number;
    width: number;
    height: number;
    edgeZone: 'top' | 'bottom' | 'left' | 'right' | 'center';
    startedInMap: boolean;
    startedInScrollable: boolean;
    startedAt: number;
  } | null>(null);
  const [activeGesturePreview, setActiveGesturePreview] = useState<{
    dir: 'up' | 'down' | 'left' | 'right';
    progress: number;
  } | null>(null);

  // OBD2 DTC Codes state
  const [dtcCodes, setDtcCodes] = useState<DtcFaultCode[]>([SAMPLE_HILUX_DTCS[0]]);
  const [scanningDtc, setScanningDtc] = useState(false);

  // Hidden 5-tap logo counter
  const logoTapCountRef = useRef(0);
  const logoTapTimerRef = useRef<number | null>(null);
  const prevOverheatRef = useRef(false);

  // Live clock
  const [now, setNow] = useState(() => new Date());

  // Persist preferences to localStorage
  useEffect(() => {
    audioEngine.setEnabled(prefs.soundEffectsEnabled);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota errors if user uploads huge custom PNG
    }
  }, [prefs]);

  const triggerLedSequence = useCallback(
    (phase: Exclude<LedEffectPhase, 'idle'>, durationMs: number) => {
      if (ledTimerRef.current) {
        window.clearTimeout(ledTimerRef.current);
      }
      setLedPhase(phase);
      setLedTriggerKey((k) => k + 1);
      ledTimerRef.current = window.setTimeout(() => {
        setLedPhase('idle');
        ledTimerRef.current = null;
      }, durationMs);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (ledTimerRef.current) window.clearTimeout(ledTimerRef.current);
      if (revAnimFrameRef.current) window.cancelAnimationFrame(revAnimFrameRef.current);
    };
  }, []);

  // Synchronized Hazard Alert Flasher (Pisca-Alerta Hilux SRV 2013: visual + Toyota relay click)
  useEffect(() => {
    if (!hazardLightsOn) {
      setHazardBlinkOn(false);
      return;
    }

    let beat = true;
    setHazardBlinkOn(true);
    audioEngine.playHazardRelayTick(true);

    const timer = window.setInterval(() => {
      beat = !beat;
      setHazardBlinkOn(beat);
      audioEngine.playHazardRelayTick(beat);
    }, 420);

    return () => {
      window.clearInterval(timer);
      setHazardBlinkOn(false);
    };
  }, [hazardLightsOn]);

  // Case A Demo Key Quota Exceeded Global Listener + Auto-Offline Network Detection
  useEffect(() => {
    const onQuotaExceeded = () => setQuotaExceeded(true);
    const onNetworkOffline = () => {
      setMapMode('offline');
      setToastMsg('Sem sinal de internet · Navegação alternada para Mapa Offline');
    };
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    window.addEventListener('offline', onNetworkOffline);
    return () => {
      window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
      window.removeEventListener('offline', onNetworkOffline);
    };
  }, []);

  // Initial Toyota Boot sequence -> triggers dynamic LED ignition sweep right as the Hilux appears
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setBootState(null);
      triggerLedSequence('ignition', 2500);
    }, 2600);
    return () => window.clearTimeout(timer);
    // Run once on initial boot
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Clock & Poweramp timer
  useEffect(() => {
    const clockTimer = window.setInterval(() => setNow(new Date()), 15000);
    return () => window.clearInterval(clockTimer);
  }, []);

  useEffect(() => {
    if (!isPlaying) return;
    const track = DEFAULT_TRACKS[trackIndex];
    const playTimer = window.setInterval(() => {
      setElapsedSec((s) => {
        if (s + 1 >= track.durationSec) {
          setTrackIndex((idx) => (idx + 1) % DEFAULT_TRACKS.length);
          return 0;
        }
        return s + 1;
      });
    }, 1000);
    return () => window.clearInterval(playTimer);
  }, [isPlaying, trackIndex]);

  // Calibrated CAN telemetry values
  const calibratedCan: CanBusData = {
    ...rawCan,
    rpm: Math.max(0, Math.round(rawCan.rpm * prefs.canCalibration.rpmMultiplier)),
    speed: Math.max(0, Math.round(rawCan.speed + prefs.canCalibration.speedOffset)),
    engineTemp: Math.round(rawCan.engineTemp + prefs.canCalibration.tempOffset),
    voltage: Number((rawCan.voltage + prefs.canCalibration.voltageOffset).toFixed(1)),
  };

  // Trigger audio warning beep once when crossing overheat threshold (> 105°C)
  useEffect(() => {
    const isHot = calibratedCan.engineTemp > prefs.canCalibration.overheatThreshold;
    if (isHot && !prevOverheatRef.current) {
      audioEngine.playOverheatWarning();
    }
    prevOverheatRef.current = isHot;
  }, [calibratedCan.engineTemp, prefs.canCalibration.overheatThreshold]);

  // Open reverse camera automatically if CAN gear is shifted to R
  useEffect(() => {
    if (rawCan.gear === 'R') {
      setShowReverseCam(true);
    } else if (showReverseCam) {
      setShowReverseCam(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rawCan.gear]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((cur) => (cur === msg ? null : cur));
    }, 2800);
  }, []);

  const updatePrefs = useCallback((patch: Partial<LauncherPreferences>) => {
    setPrefs((prev) => ({ ...prev, ...patch }));
  }, []);

  const triggerBoot = useCallback(
    (mode: 'on' | 'off') => {
      audioEngine.playTouchBeep(mode === 'on');
      setShowObd2(false);
      setShowHiddenConfig(false);
      setShowSwcConfig(false);
      setShowSystemMenu(false);
      setShowOfflineMapsManager(false);
      setShowPlayStore(false);
      setShowYouTube(false);
      setShowFmRadio(false);
      setShowVoiceAssistant(false);
      setShowReverseCam(false);
      setShowAppDrawer(false);
      setShowMusicPlayer(false);
      setMapExpanded(false);
      setIsLocked(false);
      setBootState(mode);
      window.setTimeout(() => {
        setBootState(null);
        if (mode === 'off') {
          setIsLocked(true);
        } else {
          triggerLedSequence('ignition', 2500);
        }
      }, 3000);
    },
    [triggerLedSequence]
  );

  // Silent single-tap on Hilux SRV 2013 -> Toggles dynamic LED headlights + expands CAN HUD
  const handleTapHilux = useCallback(() => {
    setHeadlightsOn((prev) => {
      const next = !prev;
      showToast(next ? 'Faróis LED 6500K da Hilux ligados' : 'Faróis LED desligados');
      return next;
    });
    setLedTriggerKey((k) => k + 1);
    setHudExpanded(true);
  }, [showToast]);

  const handleToggleHazardLights = useCallback(() => {
    setHazardLightsOn((prev) => {
      const next = !prev;
      if (!next) {
        audioEngine.playTouchBeep();
        showToast('Sistema de alerta (pisca-alerta) desligado');
      } else {
        showToast('Sistema de alerta (pisca-alerta) ligado');
      }
      return next;
    });
  }, [showToast]);

  // Double-tap on Hilux SRV 2013 -> Activates Hazard Alert + Startup + Acceleration + VNT Turbo
  const handleDoubleTapHilux = useCallback(() => {
    setHazardLightsOn(true);
    setHudExpanded(true);
    triggerLedSequence('ignition', 2600);
    audioEngine.playHiluxStartupAndTurboSequence();
    showToast('Pisca-alerta ligado · Partida 3.0 D-4D, aceleração e turbina VNT!');

    if (revAnimFrameRef.current) {
      window.cancelAnimationFrame(revAnimFrameRef.current);
      revAnimFrameRef.current = null;
    }

    if (engineSequenceStage === 'idle') {
      baseRpmRef.current = rawCan.rpm > 500 ? rawCan.rpm : 820;
    }

    const startTime = performance.now();
    const totalDurationMs = 5450;
    const baseRpm = baseRpmRef.current;

    const step = (nowMs: number) => {
      const elapsed = nowMs - startTime;
      const t = elapsed / 1000;

      if (elapsed >= totalDurationMs) {
        revAnimFrameRef.current = null;
        setEngineSequenceStage('idle');
        setTurboBoostBar(0);
        setRawCan((prev) => ({ ...prev, rpm: baseRpm }));
        return;
      }

      let targetRpm = baseRpm;
      let targetBoost = 0;
      let stage: EngineSequenceStage = 'idle';

      if (t < 1.08) {
        // Stage 1: Heavy 4-cyl diesel starter cranking pulses (220 - 340 RPM)
        stage = 'cranking';
        const crankPulse = Math.sin(t * 25) * 55;
        targetRpm = Math.round(270 + crankPulse);
        targetBoost = 0;
      } else if (t < 1.85) {
        // Stage 2: 1KD-FTV diesel ignition catch burst -> settles to idle
        stage = 'cranking';
        const p = (t - 1.08) / 0.77;
        targetRpm =
          p < 0.35
            ? Math.round(320 + (p / 0.35) * 1060)
            : Math.round(1380 - ((p - 0.35) / 0.65) * (1380 - baseRpm));
        targetBoost = p < 0.4 ? 0.18 : 0.05;
      } else if (t < 2.22) {
        // Brief diesel idle rumble before throttle punch
        stage = 'revving';
        targetRpm = baseRpm;
        targetBoost = 0.06;
      } else if (t < 3.94) {
        // Stage 3: Aggressive acceleration + VNT Turbo spool up (820 -> 3950 RPM, 1.68 BAR)
        stage = 'revving';
        const p = (t - 2.22) / 1.72;
        const eased = Math.pow(p, 0.85);
        targetRpm = Math.round(baseRpm + eased * (3950 - baseRpm));
        targetBoost = Number((0.08 + Math.pow(p, 1.15) * 1.6).toFixed(2));
      } else {
        // Stage 4: Throttle-lift turbo flutter & spin-down back to idle
        stage = 'turbo';
        const p = (t - 3.94) / 1.51;
        const eased = 1 - Math.pow(1 - p, 2);
        targetRpm = Math.round(3950 - eased * (3950 - baseRpm));
        targetBoost = Number(Math.max(0, 1.68 * (1 - Math.pow(p, 0.7))).toFixed(2));
      }

      setEngineSequenceStage(stage);
      setTurboBoostBar(targetBoost);
      setRawCan((prev) => (prev.rpm === targetRpm ? prev : { ...prev, rpm: targetRpm }));
      revAnimFrameRef.current = window.requestAnimationFrame(step);
    };

    revAnimFrameRef.current = window.requestAnimationFrame(step);
  }, [engineSequenceStage, rawCan.rpm, showToast, triggerLedSequence]);

  // Execute Steering Wheel Control (SWC CAN Bus) mapped action
  const executeSwcAction = useCallback(
    (action: SwcActionId, btnLabel: string, canFrameHex: string, pressType: 'short' | 'long') => {
      const pressTag = pressType === 'long' ? 'Longo' : 'Curto';
      const prefix = `Volante ${btnLabel} (${pressTag} · ${canFrameHex})`;

      switch (action) {
        case 'VOL_UP':
          setVolume((v) => {
            const next = Math.min(100, v + 6);
            showToast(`${prefix} -> Volume ${next}%`);
            return next;
          });
          break;
        case 'VOL_DOWN':
          setVolume((v) => {
            const next = Math.max(0, v - 6);
            showToast(`${prefix} -> Volume ${next}%`);
            return next;
          });
          break;
        case 'MUTE_TOGGLE':
          setVolume((v) => {
            if (v > 0) {
              prevVolumeRef.current = v;
              showToast(`${prefix} -> Mudo ativado`);
              return 0;
            }
            const restored = prevVolumeRef.current || 68;
            showToast(`${prefix} -> Som restaurado (${restored}%)`);
            return restored;
          });
          break;
        case 'TRACK_NEXT':
          setTrackIndex((i) => (i + 1) % DEFAULT_TRACKS.length);
          setElapsedSec(0);
          setIsPlaying(true);
          showToast(`${prefix} -> Próxima faixa (Poweramp)`);
          break;
        case 'TRACK_PREV':
          setTrackIndex((i) => (i - 1 + DEFAULT_TRACKS.length) % DEFAULT_TRACKS.length);
          setElapsedSec(0);
          setIsPlaying(true);
          showToast(`${prefix} -> Faixa anterior (Poweramp)`);
          break;
        case 'PLAY_PAUSE':
          setIsPlaying((p) => {
            const next = !p;
            showToast(`${prefix} -> ${next ? 'Reproduzindo' : 'Pausado'}`);
            return next;
          });
          break;
        case 'OPEN_POWERAMP':
          setShowSwcConfig(false);
          setShowMusicPlayer(true);
          showToast(`${prefix} -> Poweramp Tela Cheia`);
          break;
        case 'OPEN_GOOGLE_MAPS':
          setShowSwcConfig(false);
          setMapMode('google');
          setMapExpanded(true);
          showToast(`${prefix} -> Google Maps Tela Cheia`);
          break;
        case 'TOGGLE_MAP_MODE':
          setMapMode((m) => {
            const next = m === 'google' ? 'offline' : 'google';
            showToast(`${prefix} -> ${next === 'google' ? 'Google Maps Online' : 'Mapa Offline PB'}`);
            return next;
          });
          break;
        case 'TOGGLE_HEADLIGHTS':
          handleTapHilux();
          break;
        case 'OPEN_OBD2':
          setShowSwcConfig(false);
          setShowObd2(true);
          showToast(`${prefix} -> Diagnóstico OBD2 GR`);
          break;
        case 'OPEN_REVERSE_CAM':
          setShowSwcConfig(false);
          setShowReverseCam(true);
          showToast(`${prefix} -> Câmera de Ré AHD`);
          break;
        case 'TOGGLE_AC':
          setAcState((prev) => {
            const next = !prev.power;
            showToast(`${prefix} -> Ar-Condicionado ${next ? 'Ligado' : 'Desligado'}`);
            return { ...prev, power: next };
          });
          break;
        case 'TOGGLE_HUD':
          setHudExpanded((h) => {
            const next = !h;
            showToast(`${prefix} -> HUD CAN ${next ? 'Expandido' : 'Compacto'}`);
            return next;
          });
          break;
        case 'OPEN_APP_DRAWER':
          setShowSwcConfig(false);
          setShowAppDrawer(true);
          showToast(`${prefix} -> Gaveta Apps OS`);
          break;
        case 'LOCK_SCREEN':
          setShowSwcConfig(false);
          setIsLocked(true);
          break;
        case 'NONE':
          showToast(`${prefix} -> Sem ação configurada`);
          break;
      }
    },
    [handleTapHilux, showToast]
  );

  const handleSwcButtonPress = useCallback(
    (buttonId: SwcButtonId, pressType: 'short' | 'long') => {
      if (!prefs.swcConfig.enabled) {
        showToast('Comandos do Volante (SWC) desativados no painel');
        return;
      }
      let effectiveId: SwcButtonId = buttonId;
      if (prefs.swcConfig.invertSeekKeys) {
        if (buttonId === 'seek_next') effectiveId = 'seek_prev';
        else if (buttonId === 'seek_prev') effectiveId = 'seek_next';
      }

      const btn = prefs.swcConfig.buttons[effectiveId];
      const action = pressType === 'long' ? btn.longAction : btn.shortAction;
      audioEngine.playTouchBeep(pressType === 'long');
      setLastSwcSignal(
        `${btn.canFrameHex} · ${btn.shortLabel} (${pressType === 'long' ? 'Longo' : 'Curto'})`
      );
      executeSwcAction(action, btn.shortLabel, btn.canFrameHex, pressType);
    },
    [executeSwcAction, prefs.swcConfig, showToast]
  );

  // Navigate Back ("Volta uma casa") — Left-to-Right OR Right-to-Left gesture
  const handleNavigateBack = useCallback(
    (sourceLabel?: string) => {
      audioEngine.playTouchBeep();

      if (showSystemMenu) {
        setShowSystemMenu(false);
        return;
      }
      if (showVoiceAssistant) {
        setShowVoiceAssistant(false);
        return;
      }
      if (showYouTube) {
        setShowYouTube(false);
        return;
      }
      if (showFmRadio) {
        setShowFmRadio(false);
        return;
      }
      if (showOfflineMapsManager) {
        setShowOfflineMapsManager(false);
        return;
      }
      if (showPlayStore) {
        setShowPlayStore(false);
        return;
      }
      if (showReverseCam) {
        setShowReverseCam(false);
        if (rawCan.gear === 'R') {
          setRawCan((c) => ({ ...c, gear: 'P', speed: 0, rpm: 820 }));
        }
        return;
      }
      if (showSwcConfig) {
        setShowSwcConfig(false);
        return;
      }
      if (showHiddenConfig) {
        setShowHiddenConfig(false);
        return;
      }
      if (showObd2) {
        setShowObd2(false);
        return;
      }
      if (showMusicPlayer) {
        setShowMusicPlayer(false);
        return;
      }
      if (showAppDrawer) {
        setShowAppDrawer(false);
        return;
      }
      if (mapExpanded) {
        setMapExpanded(false);
        return;
      }
      if (hudExpanded) {
        setHudExpanded(false);
        return;
      }

      if (sourceLabel) {
        showToast(`${sourceLabel} · Tela inicial Hilux SRV 2013`);
      }
    },
    [
      hudExpanded,
      mapExpanded,
      rawCan.gear,
      showAppDrawer,
      showFmRadio,
      showHiddenConfig,
      showMusicPlayer,
      showObd2,
      showOfflineMapsManager,
      showPlayStore,
      showReverseCam,
      showSwcConfig,
      showSystemMenu,
      showToast,
      showVoiceAssistant,
      showYouTube,
    ]
  );

  // 4-Way Automotive Gesture Engine (Touch + Mouse Pointer inside the 9.7" Tesla Bezel)
  const handleHeadUnitPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!gesturesEnabled || bootState || isLocked) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;

      const target = e.target as HTMLElement | null;
      if (
        target &&
        target.closest('input, select, textarea, [data-no-gesture="true"]')
      ) {
        return;
      }

      const container = headUnitRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const relX = e.clientX - rect.left;
      const relY = e.clientY - rect.top;

      let edgeZone: 'top' | 'bottom' | 'left' | 'right' | 'center' = 'center';
      if (relY <= 52) edgeZone = 'top';
      else if (relY >= rect.height - 56) edgeZone = 'bottom';
      else if (relX <= 42) edgeZone = 'left';
      else if (relX >= rect.width - 42) edgeZone = 'right';

      const startedInMap = Boolean(target?.closest('.gm-style'));
      const startedInScrollable = Boolean(target?.closest('.overflow-y-auto'));
      // Allow Google Maps panning inside the map interior, but keep edge gestures active on all 4 bezels
      if (startedInMap && edgeZone === 'center') {
        return;
      }

      gestureStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        relX,
        relY,
        width: rect.width,
        height: rect.height,
        edgeZone,
        startedInMap,
        startedInScrollable,
        startedAt: Date.now(),
      };
    },
    [bootState, gesturesEnabled, isLocked]
  );

  const handleHeadUnitPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const start = gestureStartRef.current;
      if (!start) return;

      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      const absX = Math.abs(dx);
      const absY = Math.abs(dy);

      if (absX < 18 && absY < 18) {
        setActiveGesturePreview(null);
        return;
      }

      const isHorizontal = absX > absY * 1.2;
      const isVertical = absY > absX * 1.2;

      if (isHorizontal) {
        const threshold = start.edgeZone === 'left' || start.edgeZone === 'right' ? 46 : 78;
        if (dx > 0 && (start.edgeZone === 'left' || !start.startedInMap)) {
          setActiveGesturePreview({ dir: 'right', progress: Math.min(1, absX / threshold) });
          return;
        }
        if (dx < 0 && (start.edgeZone === 'right' || !start.startedInMap)) {
          setActiveGesturePreview({ dir: 'left', progress: Math.min(1, absX / threshold) });
          return;
        }
      } else if (isVertical) {
        const threshold = start.edgeZone === 'top' || start.edgeZone === 'bottom' ? 50 : 72;
        if (
          dy < 0 &&
          (start.edgeZone === 'bottom' || (!start.startedInMap && !start.startedInScrollable))
        ) {
          setActiveGesturePreview({ dir: 'up', progress: Math.min(1, absY / threshold) });
          return;
        }
        if (
          dy > 0 &&
          (start.edgeZone === 'top' || (!start.startedInMap && !start.startedInScrollable))
        ) {
          setActiveGesturePreview({ dir: 'down', progress: Math.min(1, absY / threshold) });
          return;
        }
      }

      setActiveGesturePreview(null);
    },
    []
  );

  const handleHeadUnitPointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const start = gestureStartRef.current;
      gestureStartRef.current = null;
      setActiveGesturePreview(null);
      if (!start) return;

      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      const absX = Math.abs(dx);
      const absY = Math.abs(dy);
      const elapsed = Date.now() - start.startedAt;

      // Ignore very slow drags (> 1.4s)
      if (elapsed > 1400) return;

      const isHorizontal = absX > absY * 1.25;
      const isVertical = absY > absX * 1.25;

      // Left-to-Right OR Right-to-Left -> Volta uma casa (Back)
      if (isHorizontal) {
        const minH = start.edgeZone === 'left' || start.edgeZone === 'right' ? 46 : 78;
        if (dx >= minH && (start.edgeZone === 'left' || !start.startedInMap)) {
          handleNavigateBack('Gesto ←→ Voltar');
          return;
        }
        if (dx <= -minH && (start.edgeZone === 'right' || !start.startedInMap)) {
          handleNavigateBack('Gesto →← Voltar');
          return;
        }
      }

      // Bottom-to-Top -> Gaveta de Apps do Sistema Operacional (or closes Top System Menu)
      if (isVertical) {
        const minV = start.edgeZone === 'top' || start.edgeZone === 'bottom' ? 50 : 72;

        if (
          dy <= -minV &&
          (start.edgeZone === 'bottom' || (!start.startedInMap && !start.startedInScrollable))
        ) {
          audioEngine.playTouchBeep();
          if (showSystemMenu) {
            setShowSystemMenu(false);
          } else {
            setShowAppDrawer(true);
          }
          return;
        }

        // Top-to-Bottom -> Menu de Opções do Sistema (or closes App Drawer)
        if (
          dy >= minV &&
          (start.edgeZone === 'top' || (!start.startedInMap && !start.startedInScrollable))
        ) {
          audioEngine.playTouchBeep();
          if (showAppDrawer) {
            setShowAppDrawer(false);
          } else {
            setShowSystemMenu(true);
          }
          return;
        }
      }
    },
    [handleNavigateBack, showAppDrawer, showSystemMenu]
  );

  // OBD2 DTC Handlers
  const handleScanDtcs = useCallback(() => {
    audioEngine.playTouchBeep(true);
    setScanningDtc(true);
    window.setTimeout(() => {
      setScanningDtc(false);
      showToast(
        dtcCodes.length > 0
          ? `Leitura concluída: ${dtcCodes.length} código(s) DTC encontrados`
          : 'Leitura ECU 1KD-FTV concluída: sem falhas ativas'
      );
    }, 950);
  }, [dtcCodes.length, showToast]);

  const handleClearDtcs = useCallback(() => {
    audioEngine.playTouchBeep(true);
    setDtcCodes([]);
    showToast('Códigos DTC apagados · Luz de injeção (MIL) desligada');
  }, [showToast]);

  const handleInjectSampleDtc = useCallback(() => {
    audioEngine.playOverheatWarning();
    setDtcCodes(SAMPLE_HILUX_DTCS.slice(0, 2));
    showToast('2 falhas DTC simuladas na ECU (P0299 e P0400)');
  }, [showToast]);

  // 5-Tap Toyota Logo opens Hidden Factory Config
  const handleLogoTap = () => {
    logoTapCountRef.current += 1;
    if (logoTapTimerRef.current) window.clearTimeout(logoTapTimerRef.current);

    if (logoTapCountRef.current >= 5) {
      logoTapCountRef.current = 0;
      audioEngine.playTouchBeep(true);
      setShowHiddenConfig(true);
      return;
    }

    if (logoTapCountRef.current >= 3) {
      showToast(
        `Menu oculto Toyota: faltam ${5 - logoTapCountRef.current} toque(s) no emblema`
      );
    }

    logoTapTimerRef.current = window.setTimeout(() => {
      logoTapCountRef.current = 0;
    }, 2400);
  };

  // Launch app selected inside the Android OS App Drawer or Play Store
  const handleLaunchAndroidApp = useCallback(
    (appId: string, appName: string) => {
      audioEngine.playTouchBeep(true);
      setShowAppDrawer(false);
      setShowPlayStore(false);

      switch (appId) {
        case 'play_store':
          setShowPlayStore(true);
          break;
        case 'youtube':
          setYoutubeInitialQuery('');
          setShowYouTube(true);
          break;
        case 'radio_fm':
          setShowFmRadio(true);
          break;
        case 'obd2_gr':
        case 'torque_pro':
        case 'car_scanner':
          setShowObd2(true);
          break;
        case 'reverse_cam':
          setShowReverseCam(true);
          break;
        case 'swc_config':
          setShowSwcConfig(true);
          break;
        case 'can_config':
          setShowHiddenConfig(true);
          break;
        case 'google_maps':
          setMapMode('google');
          setMapExpanded(true);
          break;
        case 'osmand':
        case 'here_wego':
          setMapExpanded(false);
          setMapMode('offline');
          setMapHighlighted(true);
          showToast(`Mapa offline focado: ${appName}`);
          window.setTimeout(() => setMapHighlighted(false), 2600);
          break;
        case 'poweramp':
          setIsPlaying(true);
          setShowMusicPlayer(true);
          break;
        default:
          showToast(`Abrindo app Android: ${appName}`);
          break;
      }
    },
    [showToast]
  );

  const clearWakeArm = useCallback(() => {
    wakeArmedUntilRef.current = 0;
    setIsWakeArmed(false);
    if (wakeArmTimerRef.current) {
      window.clearTimeout(wakeArmTimerRef.current);
      wakeArmTimerRef.current = null;
    }
  }, []);

  const armWakeFollowUp = useCallback((windowMs = 7500) => {
    wakeArmedUntilRef.current = Date.now() + windowMs;
    setIsWakeArmed(true);
    if (wakeArmTimerRef.current) {
      window.clearTimeout(wakeArmTimerRef.current);
    }
    wakeArmTimerRef.current = window.setTimeout(() => {
      wakeArmedUntilRef.current = 0;
      setIsWakeArmed(false);
      pendingVoiceChoiceRef.current = null;
      setPendingVoiceChoice(null);
      wakeArmTimerRef.current = null;
    }, windowMs);
  }, []);

  // Hybrid Voice Assistant "Hilux" — Local CAN/OS Root Control + Google AI & Dictionary
  const executeHiluxVoiceCommand = useCallback(
    (transcript: string): VoiceCommandResult => {
      let parsed: VoiceCommandResult;

      // Check if user is answering an active follow-up prompt (e.g. "YouTube, rádio ou pendrive?")
      if (pendingVoiceChoiceRef.current) {
        const resolved = parsePendingChoiceResponse(pendingVoiceChoiceRef.current, transcript);
        pendingVoiceChoiceRef.current = null;
        setPendingVoiceChoice(null);
        parsed = resolved ?? parseOfflineVoiceCommand(transcript);
      } else {
        parsed = parseOfflineVoiceCommand(transcript);
      }

      let finalResponse = parsed.responseText;

      const closeOverlaysForApp = () => {
        setShowVoiceAssistant(false);
        setShowAppDrawer(false);
        setShowSystemMenu(false);
      };

      switch (parsed.intent) {
        case 'ASK_MUSIC_SOURCE':
          pendingVoiceChoiceRef.current = 'music_source';
          setPendingVoiceChoice('music_source');
          armWakeFollowUp(12000);
          break;
        case 'OPEN_USB_PENDRIVE':
          closeOverlaysForApp();
          setIsPlaying(true);
          setShowMusicPlayer(true);
          break;
        case 'OPEN_YOUTUBE':
          closeOverlaysForApp();
          setYoutubeInitialQuery(typeof parsed.param === 'string' ? parsed.param : '');
          setShowYouTube(true);
          break;
        case 'OPEN_FM_RADIO':
          closeOverlaysForApp();
          setShowFmRadio(true);
          break;
        case 'FM_TUNE': {
          const nextFreq = typeof parsed.param === 'number' ? parsed.param : 98.3;
          setFmFrequency(nextFreq);
          closeOverlaysForApp();
          setShowFmRadio(true);
          break;
        }
        case 'AC_ON':
          setAcState((prev) => ({ ...prev, power: true, acCooling: true }));
          break;
        case 'AC_OFF':
          setAcState((prev) => ({ ...prev, power: false }));
          break;
        case 'AC_SET_TEMP': {
          const t = typeof parsed.param === 'number' ? parsed.param : 20;
          setAcState((prev) => ({ ...prev, power: true, autoMode: false, temp: t }));
          break;
        }
        case 'AC_TEMP_UP':
          setAcState((prev) => {
            const nextTemp = Math.min(30, prev.temp + 2);
            finalResponse = `${nextTemp} graus.`;
            return { ...prev, power: true, autoMode: false, temp: nextTemp };
          });
          break;
        case 'AC_TEMP_DOWN':
          setAcState((prev) => {
            const nextTemp = Math.max(16, prev.temp - 2);
            finalResponse = `${nextTemp} graus.`;
            return { ...prev, power: true, autoMode: false, temp: nextTemp };
          });
          break;
        case 'AC_COOL_DOWN':
          setAcState((prev) => {
            const nextTemp = Math.max(16, Math.min(prev.temp - 2, 19));
            finalResponse = `Ar em ${nextTemp} graus.`;
            return { ...prev, power: true, acCooling: true, autoMode: false, temp: nextTemp };
          });
          break;
        case 'AC_WARM_UP':
          setAcState((prev) => {
            const nextTemp = Math.min(30, Math.max(prev.temp + 2, 24));
            finalResponse = `Ar em ${nextTemp} graus.`;
            return { ...prev, power: true, autoMode: false, temp: nextTemp };
          });
          break;
        case 'AC_MAX_COOL':
          setAcState((prev) => ({
            ...prev,
            power: true,
            acCooling: true,
            autoMode: false,
            temp: 16,
            fanSpeed: 7,
          }));
          break;
        case 'AC_FAN_SPEED': {
          const lvl = typeof parsed.param === 'number' ? parsed.param : 5;
          setAcState((prev) => ({ ...prev, power: true, fanSpeed: Math.min(7, Math.max(1, lvl)) }));
          break;
        }
        case 'AC_AUTO':
          setAcState((prev) => ({ ...prev, power: true, autoMode: true, acCooling: true }));
          break;
        case 'AC_RECIRCULATE':
          setAcState((prev) => ({ ...prev, power: true, recirculate: !prev.recirculate }));
          break;
        case 'AC_DEFROST':
          setAcState((prev) => ({
            ...prev,
            power: true,
            frontDefrost: true,
            airflow: 'defrost',
          }));
          break;
        case 'GET_TIME': {
          const d = new Date();
          const h = d.getHours();
          const m = d.getMinutes();
          finalResponse = m === 0 ? `São ${h} horas.` : `São ${h} horas e ${m} minutos.`;
          break;
        }
        case 'GET_DATE': {
          const dateLabel = new Date().toLocaleDateString('pt-BR', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
          });
          finalResponse = `Hoje é ${dateLabel}.`;
          break;
        }
        case 'GET_LOCATION': {
          setGpsEnabled(true);
          if (typeof navigator !== 'undefined' && navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
              (pos) => {
                const lat = pos.coords.latitude.toFixed(4);
                const lng = pos.coords.longitude.toFixed(4);
                const locMsg = `GPS: ${lat}, ${lng}`;
                setLastLocationLabel(locMsg);
                showToast(`Hilux: ${locMsg}`);
                speakOfflinePtBr(
                  `Latitude ${lat}, longitude ${lng}.`,
                  prefs.voiceFeedbackEnabled
                );
              },
              () => {
                const fallbackMsg = 'João Pessoa, PB · BR-230 (-7.1195, -34.8450)';
                setLastLocationLabel(fallbackMsg);
                showToast(`Hilux: ${fallbackMsg}`);
                speakOfflinePtBr(
                  'João Pessoa, Paraíba, BR 230.',
                  prefs.voiceFeedbackEnabled
                );
              },
              { timeout: 4500 }
            );
          } else {
            const fallbackMsg = 'João Pessoa, PB · BR-230 (-7.1195, -34.8450)';
            setLastLocationLabel(fallbackMsg);
            finalResponse = 'João Pessoa, Paraíba, BR 230.';
          }
          break;
        }
        case 'OPEN_GOOGLE_MAPS':
          closeOverlaysForApp();
          setMapMode('google');
          setMapExpanded(true);
          break;
        case 'OPEN_OFFLINE_MAP':
          closeOverlaysForApp();
          setMapMode('offline');
          updatePrefs({ preferOfflineMaps: true });
          setMapExpanded(true);
          break;
        case 'OPEN_OFFLINE_MANAGER':
          closeOverlaysForApp();
          setShowOfflineMapsManager(true);
          break;
        case 'MUSIC_NEXT':
          setTrackIndex((i) => (i + 1) % DEFAULT_TRACKS.length);
          setElapsedSec(0);
          setIsPlaying(true);
          break;
        case 'MUSIC_PREV':
          setTrackIndex((i) => (i - 1 + DEFAULT_TRACKS.length) % DEFAULT_TRACKS.length);
          setElapsedSec(0);
          setIsPlaying(true);
          break;
        case 'MUSIC_PLAY':
          setIsPlaying(true);
          break;
        case 'MUSIC_PAUSE':
          setIsPlaying(false);
          break;
        case 'OPEN_POWERAMP':
          closeOverlaysForApp();
          setIsPlaying(true);
          setShowMusicPlayer(true);
          break;
        case 'VOLUME_UP':
          setVolume((v) => Math.min(100, v + 12));
          break;
        case 'VOLUME_DOWN':
          setVolume((v) => Math.max(0, v - 12));
          break;
        case 'VOLUME_SET':
          if (typeof parsed.param === 'number') setVolume(parsed.param);
          break;
        case 'VOLUME_MUTE':
          setVolume((v) => {
            if (v > 0) {
              prevVolumeRef.current = v;
              return 0;
            }
            return prevVolumeRef.current || 68;
          });
          break;
        case 'SHOW_ENGINE_STATUS':
          setHudExpanded(true);
          if (parsed.param === 'fuel') {
            finalResponse = `Combustível em ${calibratedCan.fuelLevel} por cento.`;
          } else if (parsed.param === 'battery') {
            finalResponse = `Bateria em ${calibratedCan.voltage.toFixed(1)} volts.`;
          } else if (parsed.param === 'temp') {
            finalResponse = `Motor em ${calibratedCan.engineTemp} graus.`;
          } else if (parsed.param === 'speed') {
            finalResponse = `${calibratedCan.speed} quilômetros por hora.`;
          } else if (parsed.param === 'rpm') {
            finalResponse = `${calibratedCan.rpm} RPM.`;
          } else {
            finalResponse = `${calibratedCan.rpm} RPM, ${calibratedCan.engineTemp} graus, diesel ${calibratedCan.fuelLevel} por cento.`;
          }
          break;
        case 'OPEN_OBD2':
          closeOverlaysForApp();
          setShowObd2(true);
          break;
        case 'SCAN_OBD2':
          closeOverlaysForApp();
          setShowObd2(true);
          handleScanDtcs();
          break;
        case 'CLEAR_OBD2':
          handleClearDtcs();
          break;
        case 'HEADLIGHTS_ON':
          setHeadlightsOn(true);
          setLedTriggerKey((k) => k + 1);
          break;
        case 'HEADLIGHTS_OFF':
          setHeadlightsOn(false);
          setLedTriggerKey((k) => k + 1);
          break;
        case 'TOGGLE_HEADLIGHTS':
          handleTapHilux();
          break;
        case 'HAZARD_ON':
          setHazardLightsOn(true);
          break;
        case 'HAZARD_OFF':
          setHazardLightsOn(false);
          break;
        case 'ENGINE_START_TURBO':
          closeOverlaysForApp();
          handleDoubleTapHilux();
          break;
        case 'TOGGLE_360_CAMERA':
          setOrbit360Auto((prev) => !prev);
          break;
        case 'OPEN_REVERSE_CAM':
          closeOverlaysForApp();
          setShowReverseCam(true);
          break;
        case 'OPEN_PLAY_STORE':
          closeOverlaysForApp();
          setShowPlayStore(true);
          break;
        case 'OPEN_APP_DRAWER':
          closeOverlaysForApp();
          setShowAppDrawer(true);
          break;
        case 'OPEN_SWC_CONFIG':
          closeOverlaysForApp();
          setShowSwcConfig(true);
          break;
        case 'OPEN_CONFIG':
          closeOverlaysForApp();
          setShowHiddenConfig(true);
          break;
        case 'OPEN_SYSTEM_MENU':
          closeOverlaysForApp();
          setShowSystemMenu(true);
          break;
        case 'NIGHT_MODE_TOGGLE':
          setNightDimMode((n) => !n);
          break;
        case 'SCREEN_BRIGHT_MAX':
          setNightDimMode(false);
          setBrightness(100);
          break;
        case 'SET_BRIGHTNESS':
          if (typeof parsed.param === 'number') setBrightness(parsed.param);
          break;
        case 'LOCK_SCREEN':
          closeOverlaysForApp();
          setIsLocked(true);
          break;
        case 'NAVIGATE_BACK':
          handleNavigateBack('Assistente Hilux');
          break;
        case 'GREETING_REPLY':
          break;
        case 'ASK_GOOGLE_AI': {
          const entryId = `${Date.now()}-${Math.random()}`;
          const entryTime = new Date().toLocaleTimeString('pt-BR', {
            hour: '2-digit',
            minute: '2-digit',
          });
          const cleanedQuery = typeof parsed.param === 'string' && parsed.param ? parsed.param : transcript;

          setVoiceHistory((prev) => [
            {
              id: entryId,
              transcript,
              matchedPhrase: 'IA & Dicionário Google',
              responseText: 'Consultando Google...',
              timeStr: entryTime,
              success: true,
              pending: true,
            },
            ...prev.slice(0, 9),
          ]);

          if (typeof navigator !== 'undefined' && !navigator.onLine) {
            const offlineMsg = 'Estou sem internet agora para consultar o Google.';
            setVoiceHistory((prev) =>
              prev.map((item) =>
                item.id === entryId
                  ? { ...item, responseText: offlineMsg, pending: false, success: false }
                  : item
              )
            );
            showToast(`Hilux: ${offlineMsg}`);
            speakOfflinePtBr(offlineMsg, prefs.voiceFeedbackEnabled);
            return { ...parsed, responseText: offlineMsg };
          }

          setIsAiThinking(true);
          void queryHiluxGoogleAi({
            query: cleanedQuery,
            history: aiChatHistoryRef.current,
            vehicleContext: {
              rpm: calibratedCan.rpm,
              speed: calibratedCan.speed,
              engineTemp: calibratedCan.engineTemp,
              fuelLevel: calibratedCan.fuelLevel,
              voltage: calibratedCan.voltage,
              gear: calibratedCan.gear,
              acPower: acState.power,
              acTemp: acState.temp,
              headlightsOn,
              fmFrequency,
              locationLabel: lastLocationLabel,
            },
          })
            .then((aiRes) => {
              aiChatHistoryRef.current = [
                ...aiChatHistoryRef.current.slice(-4),
                { role: 'user', text: cleanedQuery },
                { role: 'assistant', text: aiRes.reply },
              ];
              setVoiceHistory((prev) =>
                prev.map((item) =>
                  item.id === entryId
                    ? {
                        ...item,
                        responseText: aiRes.reply,
                        sources: aiRes.sources,
                        pending: false,
                        success: true,
                      }
                    : item
                )
              );
              showToast(`Hilux: ${aiRes.reply}`);
              speakOfflinePtBr(aiRes.reply, prefs.voiceFeedbackEnabled);
              // Keep a brief conversational follow-up window if user wants to reply naturally
              if (keepListeningRef.current) {
                armWakeFollowUp(9000);
              }
            })
            .catch((err: unknown) => {
              const errMsg =
                err instanceof Error && err.message
                  ? err.message
                  : 'Não consegui consultar o Google agora.';
              setVoiceHistory((prev) =>
                prev.map((item) =>
                  item.id === entryId
                    ? { ...item, responseText: errMsg, pending: false, success: false }
                    : item
                )
              );
              showToast(`Hilux: ${errMsg}`);
              speakOfflinePtBr('Não consegui consultar o Google agora.', prefs.voiceFeedbackEnabled);
            })
            .finally(() => {
              setIsAiThinking(false);
            });

          return { ...parsed, responseText: 'Consultando Google...' };
        }
        case 'UNKNOWN':
          break;
      }

      const resultWithFinal: VoiceCommandResult = {
        ...parsed,
        responseText: finalResponse,
      };

      const entryTime = new Date().toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
      });
      setVoiceHistory((prev) => [
        {
          id: `${Date.now()}-${Math.random()}`,
          transcript,
          matchedPhrase: parsed.matchedPhrase,
          responseText: finalResponse,
          timeStr: entryTime,
          success: parsed.intent !== 'UNKNOWN',
        },
        ...prev.slice(0, 9),
      ]);

      showToast(`Hilux: ${finalResponse}`);
      if (parsed.intent !== 'GET_LOCATION') {
        speakOfflinePtBr(finalResponse, prefs.voiceFeedbackEnabled);
      }

      return resultWithFinal;
    },
    [
      acState.power,
      acState.temp,
      armWakeFollowUp,
      calibratedCan.engineTemp,
      calibratedCan.fuelLevel,
      calibratedCan.gear,
      calibratedCan.rpm,
      calibratedCan.speed,
      calibratedCan.voltage,
      fmFrequency,
      handleClearDtcs,
      handleDoubleTapHilux,
      handleNavigateBack,
      handleScanDtcs,
      handleTapHilux,
      headlightsOn,
      lastLocationLabel,
      prefs.voiceFeedbackEnabled,
      showToast,
      updatePrefs,
    ]
  );

  // Pre-warm Google natural female pt-BR voice on mount
  useEffect(() => {
    return initGoogleFemaleVoice((label) => {
      setActiveVoiceLabel(label);
    });
  }, []);

  const stopVoiceListening = useCallback(() => {
    keepListeningRef.current = false;
    clearWakeArm();
    if (restartListenTimerRef.current) {
      window.clearTimeout(restartListenTimerRef.current);
      restartListenTimerRef.current = null;
    }
    if (speechRecRef.current) {
      try {
        speechRecRef.current.onend = null;
        speechRecRef.current.onerror = null;
        speechRecRef.current.stop();
      } catch {
        // Ignore stop errors
      }
      speechRecRef.current = null;
    }
    setIsVoiceListening(false);
    setInterimTranscript('');
  }, [clearWakeArm]);

  /**
   * Starts strict "Ei Hilux" voice listener.
   * ONLY activates when the driver speaks "Ei Hilux" (or within 7.5s after saying "Ei Hilux" alone).
   */
  const startVoiceListening = useCallback(
    (_continuousWakeMode = true) => {
      const rec = createBrowserSpeechRecognition();
      if (!rec) {
        showToast('Microfone indisponível neste navegador · Use os comandos no painel Hilux');
        setShowVoiceAssistant(true);
        return;
      }

      stopVoiceListening();
      keepListeningRef.current = true;
      rec.continuous = true;
      rec.interimResults = true;

      rec.onstart = () => {
        setIsVoiceListening(true);
      };

      rec.onresult = (event) => {
        // Avoid hearing her own Google TTS output
        if (
          typeof window !== 'undefined' &&
          'speechSynthesis' in window &&
          window.speechSynthesis.speaking
        ) {
          return;
        }

        let interim = '';
        let finalText = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const alt = event.results[i][0];
          if (event.results[i].isFinal) {
            finalText += alt.transcript;
          } else {
            interim += alt.transcript;
          }
        }

        if (interim) {
          setInterimTranscript(interim);
        }

        const spoken = finalText.trim();
        if (!spoken) return;

        setInterimTranscript('');
        const wake = stripWakeWord(spoken);
        const withinArmedWindow = Date.now() <= wakeArmedUntilRef.current;

        // STRICT GATE: ignore everything unless "Ei Hilux" was spoken (or immediately following "Ei Hilux")
        if (!wake.hadWakeWord && !withinArmedWindow) {
          return;
        }

        // Driver said ONLY "Ei Hilux" -> reply "Estou aqui." and open 7.5s command window
        if (wake.hadWakeWord && !wake.cleaned) {
          armWakeFollowUp();
          audioEngine.playTouchBeep(true);
          showToast('Hilux: Estou aqui.');
          speakOfflinePtBr('Estou aqui.', prefs.voiceFeedbackEnabled);
          return;
        }

        // Execute direct command and immediately require "Ei Hilux" again for next command
        clearWakeArm();
        executeHiluxVoiceCommand(spoken);
      };

      rec.onerror = (event) => {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          keepListeningRef.current = false;
          setIsVoiceListening(false);
          setInterimTranscript('');
          showToast('Permissão do microfone bloqueada');
        }
      };

      rec.onend = () => {
        setInterimTranscript('');
        if (keepListeningRef.current) {
          restartListenTimerRef.current = window.setTimeout(() => {
            if (!keepListeningRef.current) return;
            try {
              rec.start();
            } catch {
              setIsVoiceListening(false);
              keepListeningRef.current = false;
            }
          }, 240);
        } else {
          setIsVoiceListening(false);
        }
      };

      speechRecRef.current = rec;
      try {
        audioEngine.playTouchBeep(true);
        rec.start();
      } catch {
        keepListeningRef.current = false;
        setIsVoiceListening(false);
      }
    },
    [
      armWakeFollowUp,
      clearWakeArm,
      executeHiluxVoiceCommand,
      prefs.voiceFeedbackEnabled,
      showToast,
      stopVoiceListening,
    ]
  );

  // Stop speech recognition cleanly on unmount
  useEffect(() => {
    return () => {
      keepListeningRef.current = false;
      if (wakeArmTimerRef.current) window.clearTimeout(wakeArmTimerRef.current);
      if (restartListenTimerRef.current) window.clearTimeout(restartListenTimerRef.current);
      if (speechRecRef.current) {
        try {
          speechRecRef.current.onend = null;
          speechRecRef.current.abort();
        } catch {
          // Ignore
        }
      }
    };
  }, []);

  const timeStr = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const dateStr = now.toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
  });

  const activeTrack = DEFAULT_TRACKS[trackIndex];

  return (
    <div className="min-h-screen bg-[#07080A] text-[#F4F5F7] flex flex-col">
      {/* Google Maps Platform Demo Key Quota Banner */}
      {quotaExceeded && (
        <div
          role="alert"
          className="sticky top-0 z-[70] w-full bg-[#241013] border-b border-[#EB0A1E] px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-zinc-100"
        >
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 text-[#EB0A1E] shrink-0" />
            <p className="leading-snug">
              A cota temporária da chave de demonstração do Google Maps foi atingida.{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-white hover:text-[#FF7885]"
              >
                Saiba como configurar sua própria chave de API
              </a>
              .
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setMapExpanded(false);
                setMapMode('offline');
              }}
              className="px-2.5 py-1 bg-[#EB0A1E] hover:bg-[#C90819] text-[11px] font-bold text-white"
            >
              Usar Mapa Offline PB
            </button>
            <button
              type="button"
              onClick={() => setQuotaExceeded(false)}
              className="p-1 text-zinc-300 hover:text-white"
              aria-label="Fechar aviso de cota"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Desktop Studio Header (hidden in fullscreen 768x1024 mode) */}
      {!fullscreenUnit && (
        <header className="w-full border-b border-[#1E2129] bg-[#0A0B0E] px-6 py-3.5 flex items-center justify-between gap-8">
          <a
            href="#headunit"
            className="font-display text-xl font-extrabold tracking-wider text-white whitespace-nowrap shrink-0 flex items-center gap-2.5"
          >
            <ToyotaEmblem className="w-8 h-5 text-[#EB0A1E]" />
            <span>TOYOTA HILUX SRV 2013</span>
          </a>

          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-zinc-400">
            <button
              onClick={() => setShowAppDrawer(true)}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Apps OS
            </button>
            <button
              onClick={() => setShowPlayStore(true)}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Play Store
            </button>
            <button
              onClick={() => setShowObd2(true)}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Diagnóstico OBD2
            </button>
            <button
              onClick={() => setShowSwcConfig(true)}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Volante SWC
            </button>
            <button
              onClick={() => setShowHiddenConfig(true)}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Calibração CAN
            </button>
            <button
              onClick={() => void downloadCompleteAndroidZip()}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Baixar APK + PNG
            </button>
            <button
              onClick={() => void downloadFullProjectSourceZip()}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 text-emerald-400"
            >
              Baixar Código Completo
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              onClick={() => setFullscreenUnit(true)}
              className="min-h-[40px] px-4 py-2 bg-[#EB0A1E] hover:bg-[#C90819] text-xs font-bold text-white flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              Tela Cheia 9,7&quot;
            </button>
          </div>
        </header>
      )}

      {/* Main Content Area: Full 1440px Automotive Workbench OR Native Fullscreen 768x1024 Head-Unit */}
      <main
        id="headunit"
        className={`flex-1 w-full ${
          fullscreenUnit
            ? 'flex items-center justify-center p-0 sm:p-3 bg-black'
            : 'max-w-[1440px] mx-auto px-4 lg:px-6 py-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start'
        }`}
      >
        {/* LEFT / CENTER ANCHOR: 9.7" TESLA VERTICAL HEAD UNIT (768x1024 — 3:4 aspect) */}
        <div
          className={
            fullscreenUnit
              ? 'relative w-full max-w-[768px] h-screen sm:h-[960px] flex flex-col'
              : 'lg:col-span-7 xl:col-span-7 flex flex-col items-center'
          }
        >
          {/* Floating Exit Fullscreen Button when in Fullscreen 9.7" Mode */}
          {fullscreenUnit && (
            <button
              onClick={() => setFullscreenUnit(false)}
              className="fixed top-3 right-3 z-[60] min-h-[40px] px-3 bg-[#14171E] border border-[#EB0A1E] text-xs font-bold text-white flex items-center gap-1.5"
            >
              <Minimize2 className="w-3.5 h-3.5" />
              Sair Tela Cheia
            </button>
          )}

          {/* Physical 9.7" Tesla Bezel Frame (4-Way Edge & Swipe Gestures enabled) */}
          <div
            ref={headUnitRef}
            onPointerDown={handleHeadUnitPointerDown}
            onPointerMove={handleHeadUnitPointerMove}
            onPointerUp={handleHeadUnitPointerUp}
            onPointerCancel={() => {
              gestureStartRef.current = null;
              setActiveGesturePreview(null);
            }}
            className={`relative w-full max-w-[740px] bg-[#0A0A0B] border-2 ${
              calibratedCan.engineTemp > prefs.canCalibration.overheatThreshold
                ? 'border-[#EB0A1E]'
                : 'border-[#272A33]'
            } flex flex-col overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.75)] touch-pan-y`}
            style={{
              height: fullscreenUnit ? '100%' : 'min(960px, calc(100vh - 104px))',
              minHeight: '760px',
            }}
          >
            {/* 1. TOYOTA HEAD-UNIT TOP STATUS BAR (5 taps on logo opens Hidden Config · Swipe down opens System Options) */}
            <div className="relative h-11 px-3.5 bg-[#090A0D] border-b border-[#1F222A] flex items-center justify-between gap-2 shrink-0 select-none">
              <button
                onClick={handleLogoTap}
                className="flex items-center gap-2 min-h-[38px] pr-2 text-left group"
                title="Dê 5 toques rápidos no logo Toyota para abrir o menu oculto de calibração CAN"
              >
                <ToyotaEmblem className="w-7 h-5 text-white group-hover:text-[#EB0A1E] transition-colors shrink-0" />
                <span className="font-display text-sm font-bold tracking-wider text-zinc-200 whitespace-nowrap">
                  TOYOTA · HILUX SRV
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  audioEngine.playTouchBeep();
                  setShowSystemMenu(true);
                }}
                title="Deslize de cima para baixo ou toque para abrir Opções do Sistema"
                className="flex flex-col items-center justify-center px-3 py-0.5 hover:bg-[#151821] transition-colors"
              >
                <span className="font-mono-num text-sm font-bold text-white tracking-wider leading-none">
                  {timeStr}
                </span>
                <span className="w-8 h-[2px] bg-zinc-500 mt-1" />
              </button>

              <div className="flex items-center gap-2 text-zinc-400">
                {hazardLightsOn && (
                  <button
                    type="button"
                    onClick={handleToggleHazardLights}
                    title="Toque para desligar o pisca-alerta"
                    className={`px-1.5 py-0.5 border text-[10px] font-bold flex items-center gap-1 transition-colors ${
                      hazardBlinkOn
                        ? 'bg-[#EB0A1E] border-amber-400 text-white'
                        : 'bg-[#251013] border-[#EB0A1E]/60 text-amber-300'
                    }`}
                  >
                    <AlertTriangle className="w-3 h-3" />
                    <span>ALERTA</span>
                  </button>
                )}
                <span className="hidden sm:flex items-center gap-1 text-[11px] font-mono-num text-zinc-300">
                  <Thermometer className="w-3.5 h-3.5 text-[#EB0A1E]" />
                  29°C PB
                </span>
                <Satellite
                  className={`w-3.5 h-3.5 ${gpsEnabled ? 'text-zinc-300' : 'text-zinc-600'}`}
                  aria-label="GPS ativo"
                />
                <Bluetooth
                  className={`w-3.5 h-3.5 ${bluetoothEnabled ? 'text-zinc-300' : 'text-zinc-600'}`}
                  aria-label="OBD2 / Bluetooth ativo"
                />
              </div>
            </div>

            {/* 2. TOP SECTION: GOOGLE MAPS PLATFORM (ONLINE) + FULL OFFLINE MODE */}
            <HiluxGoogleMapsPanel
              speed={calibratedCan.speed}
              installedMaps={prefs.installedMaps}
              highlighted={mapHighlighted}
              expanded={mapExpanded}
              onToggleExpand={() => {
                audioEngine.playTouchBeep();
                setMapExpanded((prev) => !prev);
              }}
              onOpenOfflineManager={() => {
                audioEngine.playTouchBeep();
                setShowOfflineMapsManager(true);
              }}
              mode={mapMode}
              onChangeMode={(nextMode) => {
                audioEngine.playTouchBeep();
                setMapMode(nextMode);
                updatePrefs({ preferOfflineMaps: nextMode === 'offline' });
              }}
              onToggleInstallMap={(regionId) => {
                setPrefs((prev) => {
                  const exists = prev.installedMaps.includes(regionId);
                  return {
                    ...prev,
                    installedMaps: exists
                      ? prev.installedMaps.filter((id) => id !== regionId)
                      : [...prev.installedMaps, regionId],
                  };
                });
              }}
            />

            {/* 3. CENTER SECTION: INTERACTIVE HILUX SRV 2013 PRATA + DYNAMIC LED HEADLIGHTS + HAZARD + CAN HUD */}
            <HiluxCenterStage
              color={prefs.color}
              headlightsOn={headlightsOn}
              ledPhase={ledPhase}
              ledTriggerKey={ledTriggerKey}
              hudExpanded={hudExpanded}
              onTapHilux={handleTapHilux}
              onDoubleTapHilux={handleDoubleTapHilux}
              hazardLightsOn={hazardLightsOn}
              hazardBlinkOn={hazardBlinkOn}
              onToggleHazardLights={handleToggleHazardLights}
              engineSequenceStage={engineSequenceStage}
              turboBoostBar={turboBoostBar}
              orbit360Auto={orbit360Auto}
              onToggleOrbit360={() => {
                audioEngine.playTouchBeep();
                setOrbit360Auto((prev) => !prev);
              }}
              canData={calibratedCan}
              overheatThreshold={prefs.canCalibration.overheatThreshold}
              customAssets={prefs.customAssets}
              onOpenObd2={() => setShowObd2(true)}
              dtcCount={dtcCodes.length}
            />

            {/* 4. BOTTOM DOCK: POWERAMP + CAN A/C + YOUTUBE + RÁDIO FM + APPS OS + ASSISTENTE HILUX */}
            <BottomPowerampAcDock
              track={activeTrack}
              isPlaying={isPlaying}
              elapsedSec={elapsedSec}
              volume={volume}
              onTogglePlay={() => {
                audioEngine.playTouchBeep();
                setIsPlaying((p) => !p);
              }}
              onPrevTrack={() => {
                audioEngine.playTouchBeep();
                setTrackIndex((i) => (i - 1 + DEFAULT_TRACKS.length) % DEFAULT_TRACKS.length);
                setElapsedSec(0);
              }}
              onNextTrack={() => {
                audioEngine.playTouchBeep();
                setTrackIndex((i) => (i + 1) % DEFAULT_TRACKS.length);
                setElapsedSec(0);
              }}
              onVolumeChange={(v) => setVolume(v)}
              acState={acState}
              onUpdateAc={(patch) => {
                audioEngine.playTouchBeep();
                setAcState((prev) => ({ ...prev, ...patch }));
              }}
              onOpenYouTube={() => {
                audioEngine.playTouchBeep(true);
                setYoutubeInitialQuery('');
                setShowYouTube(true);
              }}
              onOpenFmRadio={() => {
                audioEngine.playTouchBeep();
                setShowFmRadio(true);
              }}
              fmFrequency={fmFrequency}
              onOpenAppDrawer={() => {
                audioEngine.playTouchBeep();
                setShowAppDrawer(true);
              }}
              onOpenFullscreenPlayer={() => {
                audioEngine.playTouchBeep(true);
                setShowMusicPlayer(true);
              }}
              onOpenVoiceAssistant={() => {
                setShowVoiceAssistant(true);
                if (speechSupported && !isVoiceListening) {
                  startVoiceListening(true);
                } else {
                  audioEngine.playTouchBeep(true);
                }
              }}
              isVoiceListening={isVoiceListening}
              isWakeArmed={isWakeArmed}
            />

            {/* Native Android Gesture Home/Drawer Pill Bar at Bottom Edge */}
            <div className="h-4 bg-[#07080B] border-t border-[#1A1D24] flex items-center justify-center shrink-0 select-none">
              <button
                type="button"
                onClick={() => {
                  audioEngine.playTouchBeep();
                  setShowAppDrawer(true);
                }}
                title="Deslize de baixo para cima para abrir a Gaveta de Apps OS"
                className="w-28 h-3 flex items-center justify-center group"
                aria-label="Deslize para cima para abrir a Gaveta de Apps"
              >
                <span className="w-20 h-[3px] bg-zinc-500 group-hover:bg-[#EB0A1E] transition-colors" />
              </button>
            </div>

            {/* Live 4-Way Gesture Edge Feedback Indicators */}
            {activeGesturePreview && (
              <div className="pointer-events-none absolute inset-0 z-[65]">
                {activeGesturePreview.dir === 'right' && (
                  <div
                    className="absolute left-0 top-1/2 -translate-y-1/2 bg-[#EB0A1E] text-white px-2.5 py-4 flex items-center gap-1 shadow-2xl transition-transform"
                    style={{
                      transform: `translateY(-50%) translateX(${Math.round(activeGesturePreview.progress * 12)}px)`,
                      opacity: 0.45 + activeGesturePreview.progress * 0.55,
                    }}
                  >
                    <ChevronLeft className="w-5 h-5" />
                    <span className="text-[10px] font-bold uppercase tracking-wider">Voltar</span>
                  </div>
                )}

                {activeGesturePreview.dir === 'left' && (
                  <div
                    className="absolute right-0 top-1/2 -translate-y-1/2 bg-[#EB0A1E] text-white px-2.5 py-4 flex items-center gap-1 shadow-2xl transition-transform"
                    style={{
                      transform: `translateY(-50%) translateX(-${Math.round(activeGesturePreview.progress * 12)}px)`,
                      opacity: 0.45 + activeGesturePreview.progress * 0.55,
                    }}
                  >
                    <span className="text-[10px] font-bold uppercase tracking-wider">Voltar</span>
                    <ChevronRight className="w-5 h-5" />
                  </div>
                )}

                {activeGesturePreview.dir === 'up' && (
                  <div
                    className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-[#0D0F14]/95 border border-[#EB0A1E] px-4 py-1.5 text-white flex items-center gap-1.5 shadow-2xl"
                    style={{ opacity: 0.45 + activeGesturePreview.progress * 0.55 }}
                  >
                    <ChevronUp className="w-4 h-4 text-[#EB0A1E]" />
                    <span className="text-[11px] font-bold tracking-wide">
                      {showSystemMenu ? 'Fechar Opções' : 'Gaveta de Apps OS'}
                    </span>
                  </div>
                )}

                {activeGesturePreview.dir === 'down' && (
                  <div
                    className="absolute top-3 left-1/2 -translate-x-1/2 bg-[#0D0F14]/95 border border-[#EB0A1E] px-4 py-1.5 text-white flex items-center gap-1.5 shadow-2xl"
                    style={{ opacity: 0.45 + activeGesturePreview.progress * 0.55 }}
                  >
                    <ChevronDown className="w-4 h-4 text-[#EB0A1E]" />
                    <span className="text-[11px] font-bold tracking-wide">
                      {showAppDrawer ? 'Fechar Gaveta' : 'Opções do Sistema'}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Toast feedback banner inside head unit */}
            {toastMsg && (
              <div className="pointer-events-none absolute top-14 inset-x-4 z-40 flex justify-center">
                <div className="bg-[#0D0F14] border border-[#EB0A1E] px-3.5 py-2 text-xs font-semibold text-white shadow-xl text-center">
                  {toastMsg}
                </div>
              </div>
            )}

            {/* Android OS App Drawer over Live Hilux SRV 2013 Background */}
            <AndroidAppDrawer
              isOpen={showAppDrawer}
              onClose={() => setShowAppDrawer(false)}
              hiluxColor={prefs.color}
              customAssets={prefs.customAssets}
              installedPlayStoreApps={prefs.installedPlayStoreApps}
              onLaunchApp={handleLaunchAndroidApp}
            />

            {/* Google Play Store Modal */}
            <PlayStoreModal
              isOpen={showPlayStore}
              onClose={() => setShowPlayStore(false)}
              installedAppIds={prefs.installedPlayStoreApps}
              onInstallApp={(app) => {
                setPrefs((prev) => ({
                  ...prev,
                  installedPlayStoreApps: prev.installedPlayStoreApps.includes(app.id)
                    ? prev.installedPlayStoreApps
                    : [...prev.installedPlayStoreApps, app.id],
                }));
                showToast(`${app.name} instalado e adicionado em Apps OS!`);
              }}
              onUninstallApp={(app) => {
                setPrefs((prev) => ({
                  ...prev,
                  installedPlayStoreApps: prev.installedPlayStoreApps.filter(
                    (id) => id !== app.id
                  ),
                }));
                showToast(`${app.name} desinstalado da central`);
              }}
              onOpenApp={handleLaunchAndroidApp}
            />

            {/* YouTube Automotive Player Modal */}
            <YouTubeAutomotiveModal
              isOpen={showYouTube}
              onClose={() => setShowYouTube(false)}
              initialQuery={youtubeInitialQuery}
            />

            {/* FM Radio Automotive Tuner Modal */}
            <FmRadioModal
              isOpen={showFmRadio}
              onClose={() => setShowFmRadio(false)}
              frequency={fmFrequency}
              onChangeFrequency={(f) => setFmFrequency(f)}
              volume={volume}
            />

            {/* 100% Offline Voice Assistant "Hilux" Modal */}
            <HiluxVoiceAssistantModal
              isOpen={showVoiceAssistant}
              onClose={() => {
                stopVoiceListening();
                setShowVoiceAssistant(false);
              }}
              isListening={isVoiceListening}
              interimTranscript={interimTranscript}
              speechSupported={speechSupported}
              wakeWordEnabled={prefs.voiceWakeWordEnabled}
              isWakeArmed={isWakeArmed}
              isAiThinking={isAiThinking}
              pendingChoice={pendingVoiceChoice}
              activeVoiceLabel={activeVoiceLabel}
              voiceReplyEnabled={prefs.voiceFeedbackEnabled}
              onToggleListening={() => {
                if (isVoiceListening) {
                  stopVoiceListening();
                } else {
                  startVoiceListening(true);
                }
              }}
              onToggleWakeWord={() => {
                if (isVoiceListening) {
                  stopVoiceListening();
                  showToast('Escuta "Ei Hilux" pausada');
                } else {
                  updatePrefs({ voiceWakeWordEnabled: true });
                  startVoiceListening(true);
                  showToast('Aguardando "Ei Hilux"');
                }
              }}
              onToggleVoiceReply={() => {
                updatePrefs({ voiceFeedbackEnabled: !prefs.voiceFeedbackEnabled });
              }}
              onTestVoice={() => {
                speakOfflinePtBr('Estou aqui.', true);
              }}
              onExecuteTranscript={executeHiluxVoiceCommand}
              history={voiceHistory}
              lastLocationLabel={lastLocationLabel}
            />

            {/* Fullscreen Poweramp Play Store Music Player */}
            <FullscreenPowerampModal
              isOpen={showMusicPlayer}
              onClose={() => {
                audioEngine.playTouchBeep();
                setShowMusicPlayer(false);
              }}
              tracks={DEFAULT_TRACKS}
              trackIndex={trackIndex}
              isPlaying={isPlaying}
              elapsedSec={elapsedSec}
              volume={volume}
              onSelectTrack={(idx) => {
                audioEngine.playTouchBeep();
                setTrackIndex(idx);
                setElapsedSec(0);
                setIsPlaying(true);
              }}
              onTogglePlay={() => {
                audioEngine.playTouchBeep();
                setIsPlaying((p) => !p);
              }}
              onPrevTrack={() => {
                audioEngine.playTouchBeep();
                setTrackIndex((i) => (i - 1 + DEFAULT_TRACKS.length) % DEFAULT_TRACKS.length);
                setElapsedSec(0);
              }}
              onNextTrack={() => {
                audioEngine.playTouchBeep();
                setTrackIndex((i) => (i + 1) % DEFAULT_TRACKS.length);
                setElapsedSec(0);
              }}
              onSeek={(sec) => setElapsedSec(sec)}
              onVolumeChange={(v) => setVolume(v)}
            />

            {/* Advanced OBD2 GR Sport Diagnostics Modal */}
            <Obd2DiagnosticsModal
              isOpen={showObd2}
              onClose={() => setShowObd2(false)}
              canData={calibratedCan}
              dtcCodes={dtcCodes}
              onClearDtcs={handleClearDtcs}
              onScanDtcs={handleScanDtcs}
              onInjectSampleDtc={handleInjectSampleDtc}
              scanning={scanningDtc}
            />

            {/* Hidden Factory Config Modal */}
            <HiddenConfigModal
              isOpen={showHiddenConfig}
              onClose={() => setShowHiddenConfig(false)}
              prefs={prefs}
              onUpdatePrefs={updatePrefs}
              onResetPrefs={() => {
                setPrefs(DEFAULT_PREFERENCES);
                showToast('Configurações de fábrica Toyota restauradas');
              }}
              onUploadCustomPng={(target, dataUrl) => {
                setPrefs((prev) => ({
                  ...prev,
                  customAssets: { ...prev.customAssets, [target]: dataUrl },
                }));
                showToast('Imagem PNG personalizada aplicada na Hilux Prata');
              }}
              onOpenSwc={() => {
                audioEngine.playTouchBeep();
                setShowHiddenConfig(false);
                setShowSwcConfig(true);
              }}
            />

            {/* Steering Wheel Controls (SWC) CAN Bus Config Modal */}
            <SwcConfigModal
              isOpen={showSwcConfig}
              onClose={() => setShowSwcConfig(false)}
              swcConfig={prefs.swcConfig}
              canProtocolLabel={prefs.canCalibration.protocol}
              lastSignalText={lastSwcSignal}
              onUpdateSwc={(nextSwc) => updatePrefs({ swcConfig: nextSwc })}
              onTestButton={handleSwcButtonPress}
            />

            {/* Full Offline Maps Download Manager Modal */}
            <OfflineMapsManagerModal
              isOpen={showOfflineMapsManager}
              onClose={() => setShowOfflineMapsManager(false)}
              installedMaps={prefs.installedMaps}
              preferOfflineMaps={prefs.preferOfflineMaps}
              onToggleInstallMap={(regionId) => {
                setPrefs((prev) => {
                  const exists = prev.installedMaps.includes(regionId);
                  return {
                    ...prev,
                    installedMaps: exists
                      ? prev.installedMaps.filter((id) => id !== regionId)
                      : [...prev.installedMaps, regionId],
                  };
                });
              }}
              onInstallAllMaps={(allIds) => {
                updatePrefs({ installedMaps: allIds, preferOfflineMaps: true });
                setMapMode('offline');
                showToast('Todos os mapas baixados · Modo 100% Offline pronto para uso!');
              }}
              onClearAllMaps={() => {
                updatePrefs({ installedMaps: [] });
                showToast('Cache de mapas offline limpo');
              }}
              onTogglePreferOffline={(preferOffline) => {
                updatePrefs({ preferOfflineMaps: preferOffline });
                setMapMode(preferOffline ? 'offline' : 'google');
              }}
              onSwitchToOfflineNow={() => {
                setMapMode('offline');
                setMapExpanded(true);
              }}
            />

            {/* System Quick Settings Shade (Pulled down via Top-to-Bottom gesture) */}
            <SystemQuickSettingsShade
              isOpen={showSystemMenu}
              onClose={() => setShowSystemMenu(false)}
              brightness={brightness}
              onBrightnessChange={setBrightness}
              volume={volume}
              onVolumeChange={setVolume}
              wifiEnabled={wifiEnabled}
              onToggleWifi={() => {
                audioEngine.playTouchBeep();
                setWifiEnabled((w) => !w);
              }}
              bluetoothEnabled={bluetoothEnabled}
              onToggleBluetooth={() => {
                audioEngine.playTouchBeep();
                setBluetoothEnabled((b) => !b);
              }}
              gpsEnabled={gpsEnabled}
              onToggleGps={() => {
                audioEngine.playTouchBeep();
                setGpsEnabled((g) => !g);
              }}
              nightDimMode={nightDimMode}
              onToggleNightDim={() => {
                audioEngine.playTouchBeep();
                setNightDimMode((n) => !n);
              }}
              headlightsOn={headlightsOn}
              onToggleHeadlights={handleTapHilux}
              soundEffectsEnabled={prefs.soundEffectsEnabled}
              onToggleSoundEffects={() =>
                updatePrefs({ soundEffectsEnabled: !prefs.soundEffectsEnabled })
              }
              swcEnabled={prefs.swcConfig.enabled}
              onToggleSwcEnabled={() => {
                audioEngine.playTouchBeep();
                updatePrefs({
                  swcConfig: {
                    ...prefs.swcConfig,
                    enabled: !prefs.swcConfig.enabled,
                  },
                });
              }}
              gesturesEnabled={gesturesEnabled}
              onToggleGesturesEnabled={() => {
                audioEngine.playTouchBeep();
                setGesturesEnabled((g) => !g);
              }}
              onOpenSwc={() => setShowSwcConfig(true)}
              onOpenObd2={() => setShowObd2(true)}
              onOpenHiddenConfig={() => setShowHiddenConfig(true)}
              onOpenReverseCam={() => setShowReverseCam(true)}
              onLockScreen={() => setIsLocked(true)}
              onRestartLauncher={() => triggerBoot('on')}
            />

            {/* Screen Brightness & Night Mode Dimmer Scrim */}
            {(brightness < 100 || nightDimMode) && (
              <div
                className="pointer-events-none absolute inset-0 z-[68] bg-black transition-opacity duration-200"
                style={{
                  opacity: Math.min(
                    0.72,
                    ((100 - brightness) / 100) * 0.72 + (nightDimMode ? 0.22 : 0)
                  ),
                }}
                aria-hidden="true"
              />
            )}

            {/* Reverse Camera Overlay */}
            {showReverseCam && (
              <ReverseCameraOverlay
                onClose={() => {
                  setShowReverseCam(false);
                  if (rawCan.gear === 'R') {
                    setRawCan((c) => ({ ...c, gear: 'P', speed: 0, rpm: 820 }));
                  }
                }}
              />
            )}

            {/* Toyota Lock Screen */}
            {isLocked && !bootState && (
              <ToyotaLockScreen
                timeStr={timeStr}
                dateStr={dateStr}
                voltage={calibratedCan.voltage}
                onUnlock={() => {
                  audioEngine.playTouchBeep(true);
                  setIsLocked(false);
                  triggerLedSequence('ignition', 2500);
                }}
              />
            )}

            {/* Toyota 3-Second Boot Screen */}
            {bootState && <ToyotaBootScreen mode={bootState} />}
          </div>
        </div>

        {/* RIGHT COMPANION WORKBENCH (CAN Bus Simulator & APK/PNG Export) */}
        {!fullscreenUnit && (
          <div className="lg:col-span-5 xl:col-span-5 w-full">
            <WorkbenchPanel
              canData={rawCan}
              onUpdateCan={(patch) => setRawCan((prev) => ({ ...prev, ...patch }))}
              onTriggerBoot={triggerBoot}
              onTriggerLock={() => setIsLocked(true)}
              onOpenHiddenConfig={() => setShowHiddenConfig(true)}
              onOpenSwcConfig={() => {
                audioEngine.playTouchBeep();
                setShowSwcConfig(true);
              }}
              onOpenObd2={() => setShowObd2(true)}
              headlightsOn={headlightsOn}
              onToggleHeadlights={handleTapHilux}
              onInjectDtc={handleInjectSampleDtc}
              swcConfig={prefs.swcConfig}
              lastSwcSignal={lastSwcSignal}
              onPressSwcButton={handleSwcButtonPress}
            />
          </div>
        )}
      </main>
    </div>
  );
}
