import React from 'react';
import { Mic, MicOff, Volume2, X } from 'lucide-react';
import { VoiceCommandResult } from '../types/launcher';
import { VOICE_COMMAND_PRESETS } from '../utils/voiceEngine';

interface VoiceCommandOverlayProps {
  isOpen: boolean;
  isListening: boolean;
  interimTranscript: string;
  lastResult: VoiceCommandResult | null;
  micSupported: boolean;
  micError: string | null;
  onStartListening: () => void;
  onStopListening: () => void;
  onSimulatePhrase: (phrase: string) => void;
  onClose: () => void;
}

export const VoiceCommandOverlay: React.FC<VoiceCommandOverlayProps> = ({
  isOpen,
  isListening,
  interimTranscript,
  lastResult,
  micSupported,
  micError,
  onStartListening,
  onStopListening,
  onSimulatePhrase,
  onClose,
}) => {
  if (!isOpen) return null;

  const quickPhrases = VOICE_COMMAND_PRESETS.slice(0, 6);

  return (
    <div className="absolute inset-x-3 bottom-[164px] z-40 bg-[#0D0F14] border-2 border-[#EB0A1E] p-3.5 shadow-2xl">
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#242832]">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            onClick={isListening ? onStopListening : onStartListening}
            className={`w-10 h-10 flex items-center justify-center shrink-0 transition-colors ${
              isListening
                ? 'bg-[#EB0A1E] text-white'
                : 'bg-[#1B1E26] hover:bg-[#EB0A1E] text-white'
            }`}
            aria-label={isListening ? 'Parar escuta de voz' : 'Ativar microfone'}
          >
            {isListening ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
          </button>
          <div className="min-w-0">
            <div className="font-display text-base font-bold tracking-wider text-white leading-none">
              COMANDO DE VOZ OFFLINE — PT-BR
            </div>
            <div className="text-[11px] text-zinc-400 truncate mt-0.5">
              {isListening
                ? 'Ouvindo motorista pelo microfone (Mãos no volante)...'
                : micSupported
                ? 'Toque no microfone ou selecione um comando rápido abaixo'
                : 'Microfone nativo indisponível neste navegador · Use os comandos rápidos'}
            </div>
          </div>
        </div>

        <button
          onClick={onClose}
          className="w-9 h-9 bg-[#1A1D24] hover:bg-[#EB0A1E] flex items-center justify-center text-white shrink-0"
          aria-label="Fechar barra de voz"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Live Waveform + Transcript Box */}
      <div className="my-2.5 bg-[#13161D] border border-[#252933] px-3 py-2.5 flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          {interimTranscript ? (
            <div className="text-sm font-semibold text-white truncate">
              &ldquo;{interimTranscript}&rdquo;
            </div>
          ) : lastResult ? (
            <div>
              <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5 text-[#EB0A1E] shrink-0" />
                <span className="truncate">{lastResult.responseText}</span>
              </div>
              <div className="text-[10px] font-mono-num text-zinc-400 mt-0.5 truncate">
                Comando: &ldquo;{lastResult.transcript}&rdquo; · Confiança{' '}
                {Math.round(lastResult.confidence * 100)}%
              </div>
            </div>
          ) : (
            <div className="text-xs text-zinc-400">
              Diga: &ldquo;Ativar Hilux Monsters&rdquo;, &ldquo;Ligar ar-condicionado&rdquo;,
              &ldquo;Próxima música&rdquo; ou &ldquo;Mostrar status do motor&rdquo;
            </div>
          )}
          {micError && (
            <div className="text-[11px] text-amber-400 mt-1">
              Aviso do microfone: {micError} (use os botões de teste abaixo)
            </div>
          )}
        </div>

        {/* Lightweight Waveform */}
        <div className="flex items-center gap-1 h-7 shrink-0" aria-hidden="true">
          {[0.1, 0.25, 0.4, 0.2, 0.35].map((delay, i) => (
            <span
              key={i}
              className="w-1 bg-[#EB0A1E] origin-center"
              style={{
                height: '22px',
                animation: isListening
                  ? `voiceWave ${0.42 + i * 0.1}s ease-in-out ${delay}s infinite`
                  : 'none',
                transform: isListening ? undefined : 'scaleY(0.24)',
              }}
            />
          ))}
        </div>
      </div>

      {/* Quick Offline Voice Simulation Triggers (Hands-free / No-Mic Testing) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
        {quickPhrases.map((preset) => (
          <button
            key={preset.phrase}
            onClick={() => onSimulatePhrase(preset.phrase)}
            className="min-h-[38px] px-2.5 py-1.5 bg-[#161922] hover:bg-[#EB0A1E] border border-[#2B303C] hover:border-[#EB0A1E] text-left text-[11px] font-semibold text-zinc-100 truncate transition-colors"
            title={preset.description}
          >
            &ldquo;{preset.phrase}&rdquo;
          </button>
        ))}
      </div>
    </div>
  );
};
