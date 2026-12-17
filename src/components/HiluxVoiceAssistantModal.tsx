import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ExternalLink,
  HardDrive,
  Loader2,
  MapPin,
  Mic,
  MicOff,
  Play,
  Radio,
  Send,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { VoiceCommandResult, VoiceSourceLink } from '../types/launcher';
import {
  PendingVoiceChoice,
  VOICE_COMMAND_PRESETS,
  VoiceCommandPreset,
} from '../utils/voiceEngine';

export interface VoiceHistoryEntry {
  id: string;
  transcript: string;
  matchedPhrase: string;
  responseText: string;
  timeStr: string;
  success: boolean;
  pending?: boolean;
  sources?: VoiceSourceLink[];
}

interface HiluxVoiceAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  isListening: boolean;
  isWakeArmed: boolean;
  isAiThinking: boolean;
  pendingChoice: PendingVoiceChoice;
  activeVoiceLabel: string;
  interimTranscript: string;
  speechSupported: boolean;
  wakeWordEnabled: boolean;
  voiceReplyEnabled: boolean;
  onToggleListening: () => void;
  onToggleWakeWord: () => void;
  onToggleVoiceReply: () => void;
  onTestVoice: () => void;
  onExecuteTranscript: (transcript: string) => VoiceCommandResult;
  history: VoiceHistoryEntry[];
  lastLocationLabel: string | null;
}

const CATEGORIES: ('Todos' | VoiceCommandPreset['category'])[] = [
  'Todos',
  'IA & Dicionário',
  'YouTube & Rádio',
  'Clima A/C',
  'GPS & Mapas',
  'Veículo & Motor',
  'Sistema',
];

export const HiluxVoiceAssistantModal: React.FC<HiluxVoiceAssistantModalProps> = ({
  isOpen,
  onClose,
  isListening,
  isWakeArmed,
  isAiThinking,
  pendingChoice,
  activeVoiceLabel,
  interimTranscript,
  speechSupported,
  voiceReplyEnabled,
  onToggleListening,
  onToggleWakeWord,
  onToggleVoiceReply,
  onTestVoice,
  onExecuteTranscript,
  history,
  lastLocationLabel,
}) => {
  const [typedCommand, setTypedCommand] = useState('');
  const [activeCategory, setActiveCategory] = useState<'Todos' | VoiceCommandPreset['category']>('Todos');

  useEffect(() => {
    if (!isOpen) return;
    setTypedCommand('');
  }, [isOpen]);

  if (!isOpen) return null;

  const latestHistory = history[0] ?? null;

  const filteredPresets = VOICE_COMMAND_PRESETS.filter(
    (p) => activeCategory === 'Todos' || p.category === activeCategory
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = typedCommand.trim();
    if (!cleaned) return;
    onExecuteTranscript(cleaned);
    setTypedCommand('');
  };

  const handleRunPreset = (phrase: string) => {
    onExecuteTranscript(phrase);
  };

  return (
    <div
      className="absolute inset-0 z-50 bg-[#08090C] flex flex-col overflow-hidden"
      role="dialog"
      aria-label="Assistente de Voz IA Hilux"
    >
      {/* Top Header */}
      <div className="px-4 py-3 bg-[#0D0F14] border-b border-[#222630] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-9 h-9 flex items-center justify-center shrink-0 transition-colors ${
              isListening ? 'bg-[#EB0A1E] text-white' : 'bg-[#1B1214] border border-[#EB0A1E] text-[#EB0A1E]'
            }`}
          >
            <Mic className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-lg font-extrabold tracking-wide text-white leading-none flex items-center gap-2">
              <span>ASSISTENTE HILUX IA</span>
              <span className="text-[10px] font-mono-num px-1.5 py-0.5 bg-emerald-500/15 border border-emerald-500/40 text-emerald-400">
                SÓ COM &quot;EI HILUX&quot;
              </span>
            </h2>
            <p className="text-[11px] text-zinc-400 truncate mt-0.5">
              IA Google + Dicionário pt-BR · Controle total offline do carro
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="min-w-[42px] min-h-[42px] bg-[#171A22] hover:bg-[#EB0A1E] border border-[#2B2F3A] text-white flex items-center justify-center transition-colors"
          aria-label="Fechar Assistente Hilux"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
        {/* Central Listening Orb + Live Transcript */}
        <div className="bg-[#0F1218] border border-[#252A36] p-4 flex flex-col items-center text-center">
          <button
            type="button"
            onClick={onToggleListening}
            className={`w-20 h-20 rounded-full border-2 flex items-center justify-center transition-all active:scale-95 ${
              isAiThinking
                ? 'bg-[#1A2540] border-sky-400 text-sky-300 shadow-[0_0_28px_rgba(56,189,248,0.45)]'
                : isWakeArmed
                ? 'bg-emerald-600 border-white text-white shadow-[0_0_32px_rgba(16,185,129,0.65)]'
                : isListening
                ? 'bg-[#EB0A1E] border-white text-white shadow-[0_0_32px_rgba(235,10,30,0.65)]'
                : 'bg-[#171113] border-[#EB0A1E] hover:bg-[#EB0A1E] text-white'
            }`}
            aria-label={isListening ? 'Pausar escuta Ei Hilux' : 'Ativar escuta Ei Hilux'}
          >
            {isAiThinking ? (
              <Loader2 className="w-9 h-9 animate-spin" />
            ) : isListening ? (
              <Mic className="w-9 h-9" />
            ) : (
              <Mic className="w-8 h-8" />
            )}
          </button>

          {/* Animated Voice Bars when listening */}
          <div className="flex items-end justify-center gap-1 h-5 mt-3" aria-hidden="true">
            {[0.3, 0.7, 1, 0.55, 0.9, 0.4, 0.8].map((d, i) => (
              <span
                key={i}
                className={`w-1 origin-bottom transition-colors ${
                  isAiThinking
                    ? 'bg-sky-400'
                    : isWakeArmed
                    ? 'bg-emerald-400'
                    : isListening
                    ? 'bg-[#EB0A1E]'
                    : 'bg-zinc-700'
                }`}
                style={{
                  height: '18px',
                  animation:
                    isListening || isAiThinking
                      ? `voiceWave ${0.42 + i * 0.08}s ease-in-out ${d * 0.15}s infinite`
                      : 'none',
                  transform: isListening || isAiThinking ? undefined : 'scaleY(0.22)',
                }}
              />
            ))}
          </div>

          <div className="mt-2 font-display text-base font-bold text-white tracking-wide">
            {isAiThinking
              ? 'CONSULTANDO GOOGLE IA E DICIONÁRIO...'
              : pendingChoice === 'music_source'
              ? 'YOUTUBE, RÁDIO OU PENDRIVE?'
              : isWakeArmed
              ? 'ESTOU AQUI'
              : isListening
              ? 'AGUARDANDO VOCÊ DIZER "EI HILUX"'
              : speechSupported
              ? 'TOQUE NO MICROFONE E DIGA "EI HILUX"'
              : 'MICROFONE INDISPONÍVEL · DIGITE OU TOQUE NOS COMANDOS'}
          </div>

          <p className="text-xs text-zinc-300 mt-1 min-h-[18px] max-w-md">
            {interimTranscript
              ? `"${interimTranscript}"`
              : latestHistory
              ? latestHistory.responseText
              : 'Converse, tire dúvidas no Dicionário do Google ou diga "Ei Hilux, quero escutar música"'}
          </p>

          {/* Interactive Music Source Follow-Up Buttons when Hilux asks "YouTube, rádio ou pendrive?" */}
          {pendingChoice === 'music_source' && (
            <div className="w-full mt-3 p-2.5 bg-[#121D18] border border-emerald-500/50 space-y-2">
              <div className="text-[11px] font-bold text-emerald-300 uppercase tracking-wider">
                Responda por voz ou toque na opção desejada:
              </div>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handleRunPreset('YouTube')}
                  className="min-h-[42px] px-2 bg-[#1A1214] hover:bg-[#FF0000] border border-[#FF0000]/60 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>YouTube</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRunPreset('Rádio FM')}
                  className="min-h-[42px] px-2 bg-[#151821] hover:bg-[#EB0A1E] border border-[#EB0A1E]/60 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Radio className="w-3.5 h-3.5" />
                  <span>Rádio FM</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRunPreset('Pendrive')}
                  className="min-h-[42px] px-2 bg-[#122019] hover:bg-emerald-600 border border-emerald-500/70 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <HardDrive className="w-3.5 h-3.5" />
                  <span>Pendrive</span>
                </button>
              </div>
            </div>
          )}

          {/* Active Google Natural Female Voice Strip */}
          <div className="w-full mt-3 px-3 py-2 bg-[#131720] border border-[#252A36] flex items-center justify-between gap-2 text-left">
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                Voz Feminina Natural (Google pt-BR)
              </div>
              <div className="text-xs font-semibold text-white truncate">{activeVoiceLabel}</div>
            </div>
            <button
              type="button"
              onClick={onTestVoice}
              className="px-2.5 py-1.5 bg-[#1B1F2A] hover:bg-[#EB0A1E] border border-[#2E3444] text-[11px] font-bold text-white whitespace-nowrap shrink-0 transition-colors"
            >
              Testar voz
            </button>
          </div>

          {/* Quick Settings Toggles */}
          <div className="w-full grid grid-cols-2 gap-2 mt-2.5">
            <button
              type="button"
              onClick={onToggleWakeWord}
              className={`min-h-[38px] px-2.5 py-1.5 border text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors ${
                isListening
                  ? 'bg-[#210E11] border-[#EB0A1E] text-white'
                  : 'bg-[#14171F] border-[#292E3A] text-zinc-400'
              }`}
            >
              {isListening ? <Mic className="w-3.5 h-3.5 text-[#EB0A1E]" /> : <MicOff className="w-3.5 h-3.5" />}
              <span>Escuta &quot;Ei Hilux&quot;: {isListening ? 'ATIVA' : 'OFF'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleVoiceReply}
              className={`min-h-[38px] px-2.5 py-1.5 border text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors ${
                voiceReplyEnabled
                  ? 'bg-[#121D18] border-emerald-500/60 text-emerald-300'
                  : 'bg-[#14171F] border-[#292E3A] text-zinc-400'
              }`}
            >
              {voiceReplyEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span>Voz Google: {voiceReplyEnabled ? 'ON' : 'MUDO'}</span>
            </button>
          </div>
        </div>

        {/* Full Vehicle Root + Google AI & Dictionary Strip */}
        <div className="bg-[#0E1412] border border-emerald-500/35 p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>IA NO CARRO + DICIONÁRIO GOOGLE + CAN BUS</span>
            </div>
            <span className="font-mono-num text-[10px] text-sky-300 flex items-center gap-1 shrink-0">
              <Sparkles className="w-3 h-3" />
              GEMINI + GOOGLE
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5 mt-2">
            {[
              'Dicionário do Google',
              'Conversa & Dúvidas IA',
              'YouTube / Rádio / Pendrive',
              'Ar-Condicionado CAN',
              'Localização GPS',
              'Motor & Faróis',
            ].map((perm) => (
              <span
                key={perm}
                className="text-[10px] font-medium px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/30 text-emerald-200 flex items-center gap-1"
              >
                <CheckCircle2 className="w-2.5 h-2.5 text-emerald-400" />
                {perm}
              </span>
            ))}
          </div>
          {lastLocationLabel && (
            <div className="mt-2 pt-2 border-t border-emerald-500/20 text-[11px] font-mono-num text-emerald-200 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="truncate">{lastLocationLabel}</span>
            </div>
          )}
        </div>

        {/* Conversational / Command Input (Dictionary, AI doubts, or vehicle commands) */}
        <form onSubmit={handleSubmit} className="flex items-center gap-2" data-no-gesture="true">
          <input
            type="text"
            value={typedCommand}
            onChange={(e) => setTypedCommand(e.target.value)}
            placeholder='Pergunte algo, consulte o dicionário ou peça um comando (ex: "quero escutar música")...'
            className="flex-1 bg-[#13161E] border border-[#2A2E3A] focus:border-[#EB0A1E] outline-none px-3 py-2.5 text-xs text-white placeholder:text-zinc-500"
          />
          <button
            type="submit"
            disabled={isAiThinking}
            className="min-h-[38px] px-3.5 bg-[#EB0A1E] hover:bg-[#C90819] disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Enviar</span>
          </button>
        </form>

        {/* Recent Conversation & Executed Commands Log */}
        {history.length > 0 && (
          <div className="bg-[#0D1016] border border-[#20242E] p-3 space-y-2.5">
            <div className="flex items-center justify-between text-[10px] font-bold tracking-wider uppercase text-zinc-400">
              <span>CONVERSA E COMANDOS RECENTES</span>
              <span className="flex items-center gap-1 text-sky-400">
                <BookOpen className="w-3 h-3" />
                Google + CAN
              </span>
            </div>
            {history.slice(0, 5).map((item) => (
              <div
                key={item.id}
                className="text-xs border-l-2 border-[#EB0A1E] pl-2.5 py-0.5 flex flex-col gap-0.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-white truncate">&quot;{item.transcript}&quot;</span>
                  <span className="font-mono-num text-[10px] text-zinc-500 shrink-0">{item.timeStr}</span>
                </div>
                <span className={`text-[11px] leading-snug ${item.pending ? 'text-sky-300' : 'text-zinc-300'}`}>
                  {item.responseText}
                </span>
                {item.sources && item.sources.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {item.sources.map((src) => (
                      <a
                        key={src.url}
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[10px] text-sky-300 hover:text-white bg-sky-500/10 border border-sky-500/30 px-1.5 py-0.5 max-w-[200px] truncate"
                      >
                        <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                        <span className="truncate">{src.title || 'Fonte Google'}</span>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Quick Command & AI Dictionary Presets */}
        <div>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`px-2.5 py-1 text-[11px] font-bold border whitespace-nowrap transition-colors ${
                  activeCategory === cat
                    ? 'bg-[#EB0A1E] border-[#EB0A1E] text-white'
                    : 'bg-[#141720] border-[#282D39] text-zinc-300 hover:border-zinc-500'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2 mt-2">
            {filteredPresets.map((preset) => (
              <button
                key={preset.phrase}
                type="button"
                onClick={() => handleRunPreset(preset.phrase)}
                className="p-2.5 bg-[#12151C] hover:bg-[#1B1315] border border-[#242834] hover:border-[#EB0A1E] text-left transition-colors"
              >
                <div className="text-xs font-bold text-white leading-snug">
                  &quot;{preset.phrase}&quot;
                </div>
                <div className="text-[10px] text-zinc-400 mt-0.5 line-clamp-2">
                  {preset.description}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
