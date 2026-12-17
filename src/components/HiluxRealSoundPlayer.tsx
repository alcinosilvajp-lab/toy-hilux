import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { HILUX_REAL_SOUND_YT_ID } from '../types/launcher';

export interface HiluxRealSoundHandle {
  /** Starts playback from 0:00 and optionally stops cleanly after autoStopMs. */
  playFromStart: (autoStopMs?: number) => boolean;
  /** Stops any currently playing audio immediately. */
  stop: () => void;
}

interface HiluxRealSoundPlayerProps {
  enabled: boolean;
  customAudioUrl?: string;
  onPlayingChange?: (playing: boolean) => void;
}

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  unMute: () => void;
  setVolume: (volume: number) => void;
  destroy: () => void;
}

interface YTGlobal {
  Player: new (
    element: HTMLElement | string,
    config: {
      height: string | number;
      width: string | number;
      videoId: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (e: { target: YTPlayerInstance }) => void;
        onStateChange?: (e: { data: number }) => void;
        onError?: () => void;
      };
    }
  ) => YTPlayerInstance;
  PlayerState?: {
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
  };
}

declare global {
  interface Window {
    YT?: YTGlobal;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<YTGlobal | null> | null = null;

function loadYouTubeIframeApi(): Promise<YTGlobal | null> {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise<YTGlobal | null>((resolve) => {
    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (prevReady) prevReady();
      resolve(window.YT || null);
    };

    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => resolve(null);
      document.head.appendChild(script);
    }

    // Timeout safeguard if offline
    window.setTimeout(() => {
      if (window.YT && window.YT.Player) {
        resolve(window.YT);
      } else {
        resolve(null);
      }
    }, 6000);
  });

  return ytApiPromise;
}

/**
 * Plays the EXACT real audio of YouTube video 75zE13TUXg4
 * ("Hilux pente na turbina + scap completo Mano Coimbra")
 * exclusively when transforming to Monster Mode, invisibly via YouTube IFrame API (or local MP3).
 */
export const HiluxRealSoundPlayer = forwardRef<
  HiluxRealSoundHandle,
  HiluxRealSoundPlayerProps
>(({ enabled, customAudioUrl, onPlayingChange }, ref) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<YTPlayerInstance | null>(null);
  const ytReadyRef = useRef(false);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const isPlayingRef = useRef(false);
  const autoStopTimerRef = useRef<number | null>(null);
  const [fallbackActive, setFallbackActive] = useState(false);
  const [fallbackKey, setFallbackKey] = useState(0);

  const notifyPlaying = (val: boolean) => {
    isPlayingRef.current = val;
    onPlayingChange?.(val);
  };

  const stopPlaybackInternal = () => {
    if (autoStopTimerRef.current) {
      window.clearTimeout(autoStopTimerRef.current);
      autoStopTimerRef.current = null;
    }
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.currentTime = 0;
    }
    if (ytPlayerRef.current && ytReadyRef.current) {
      try {
        ytPlayerRef.current.pauseVideo();
        ytPlayerRef.current.seekTo(0, true);
      } catch {
        // Ignore
      }
    }
    setFallbackActive(false);
    notifyPlaying(false);
  };

  // Preload official YouTube IFrame Player offscreen so Monster transformation starts instantly
  useEffect(() => {
    let cancelled = false;
    void loadYouTubeIframeApi().then((YT) => {
      if (cancelled || !YT || !YT.Player || !containerRef.current) return;
      try {
        ytPlayerRef.current = new YT.Player(containerRef.current, {
          height: 135,
          width: 240,
          videoId: HILUX_REAL_SOUND_YT_ID,
          playerVars: {
            autoplay: 0,
            controls: 0,
            disablekb: 1,
            fs: 0,
            iv_load_policy: 3,
            modestbranding: 1,
            playsinline: 1,
            rel: 0,
            origin: window.location.origin,
          },
          events: {
            onReady: (ev) => {
              ytReadyRef.current = true;
              try {
                ev.target.setVolume(100);
              } catch {
                // Ignore
              }
            },
            onStateChange: (ev) => {
              // 0 = ENDED, 1 = PLAYING, 2 = PAUSED
              if (ev.data === 0 || ev.data === 2) {
                notifyPlaying(false);
              } else if (ev.data === 1) {
                notifyPlaying(true);
              }
            },
            onError: () => {
              notifyPlaying(false);
            },
          },
        });
      } catch {
        ytReadyRef.current = false;
      }
    });

    return () => {
      cancelled = true;
      ytReadyRef.current = false;
      if (autoStopTimerRef.current) {
        window.clearTimeout(autoStopTimerRef.current);
      }
      try {
        ytPlayerRef.current?.destroy();
      } catch {
        // Ignore cleanup errors
      }
      ytPlayerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Stop immediately if user disables sound effects
  useEffect(() => {
    if (!enabled && isPlayingRef.current) {
      stopPlaybackInternal();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled]);

  useImperativeHandle(
    ref,
    () => ({
      stop: () => {
        stopPlaybackInternal();
      },

      playFromStart: (autoStopMs?: number) => {
        if (!enabled) return false;
        if (autoStopTimerRef.current) {
          window.clearTimeout(autoStopTimerRef.current);
          autoStopTimerRef.current = null;
        }

        const scheduleStop = () => {
          if (autoStopMs && autoStopMs > 0) {
            autoStopTimerRef.current = window.setTimeout(() => {
              stopPlaybackInternal();
            }, autoStopMs);
          }
        };

        // Priority 1: User-uploaded offline MP3/WAV file of Mano Coimbra Hilux
        if (customAudioUrl && audioElRef.current) {
          audioElRef.current.currentTime = 0;
          audioElRef.current.volume = 1.0;
          void audioElRef.current.play().catch(() => {
            notifyPlaying(false);
          });
          notifyPlaying(true);
          scheduleStop();
          return true;
        }

        // Priority 2: Preloaded Official YouTube IFrame Player API (instant unmuted play of 75zE13TUXg4)
        if (ytPlayerRef.current && ytReadyRef.current) {
          try {
            ytPlayerRef.current.unMute();
            ytPlayerRef.current.setVolume(100);
            ytPlayerRef.current.seekTo(0, true);
            ytPlayerRef.current.playVideo();
            notifyPlaying(true);
            scheduleStop();
            return true;
          } catch {
            // Fall through to direct embed iframe fallback
          }
        }

        // Priority 3: Direct Autoplay YouTube Embed IFrame Fallback
        setFallbackKey((k) => k + 1);
        setFallbackActive(true);
        notifyPlaying(true);
        scheduleStop();
        return true;
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [enabled, customAudioUrl]
  );

  return (
    <div
      className="pointer-events-none fixed opacity-0 overflow-hidden"
      style={{ left: '-9999px', bottom: 0, width: '240px', height: '135px' }}
      aria-hidden="true"
    >
      {/* Preloaded YouTube IFrame API target */}
      <div ref={containerRef} />

      {/* Direct YouTube Embed Fallback if tapped before YT API finishes bootstrapping */}
      {fallbackActive && (
        <iframe
          key={fallbackKey}
          width="240"
          height="135"
          src={`https://www.youtube.com/embed/${HILUX_REAL_SOUND_YT_ID}?autoplay=1&mute=0&start=0&playsinline=1&controls=0&rel=0&enablejsapi=1`}
          title="Hilux pente na turbina + scap completo Mano Coimbra"
          allow="autoplay; encrypted-media"
        />
      )}

      {/* Optional Offline Local MP3/WAV Player */}
      {customAudioUrl && (
        <audio
          ref={audioElRef}
          src={customAudioUrl}
          preload="auto"
          onEnded={() => notifyPlaying(false)}
        />
      )}
    </div>
  );
});

HiluxRealSoundPlayer.displayName = 'HiluxRealSoundPlayer';
