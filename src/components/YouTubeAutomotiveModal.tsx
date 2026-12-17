import React, { useEffect, useMemo, useState } from 'react';
import { ExternalLink, Play, Search, Tv, X } from 'lucide-react';
import { YOUTUBE_AUTOMOTIVE_VIDEOS, YouTubeVideoItem } from '../types/launcher';
import { audioEngine } from '../utils/audioEngine';

interface YouTubeAutomotiveModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialQuery?: string;
}

function extractYouTubeId(input: string): string | null {
  const trimmed = input.trim();
  const match =
    trimmed.match(/(?:v=|youtu\.be\/|youtube\.com\/shorts\/|youtube\.com\/embed\/)([A-Za-z0-9_-]{11})/) ||
    (/^[A-Za-z0-9_-]{11}$/.test(trimmed) ? [trimmed, trimmed] : null);
  return match ? match[1] : null;
}

export const YouTubeAutomotiveModal: React.FC<YouTubeAutomotiveModalProps> = ({
  isOpen,
  onClose,
  initialQuery = '',
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [activeVideo, setActiveVideo] = useState<YouTubeVideoItem>(YOUTUBE_AUTOMOTIVE_VIDEOS[0]);
  const [customVideoId, setCustomVideoId] = useState<string | null>(null);
  const [category, setCategory] = useState<'Todos' | YouTubeVideoItem['category']>('Todos');

  useEffect(() => {
    if (isOpen && initialQuery) {
      setQuery(initialQuery);
      const id = extractYouTubeId(initialQuery);
      if (id) {
        setCustomVideoId(id);
      }
    }
  }, [initialQuery, isOpen]);

  const filteredVideos = useMemo(() => {
    const q = query.trim().toLowerCase();
    return YOUTUBE_AUTOMOTIVE_VIDEOS.filter((v) => {
      const catOk = category === 'Todos' || v.category === category;
      const qOk =
        !q ||
        v.title.toLowerCase().includes(q) ||
        v.channel.toLowerCase().includes(q) ||
        v.category.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [category, query]);

  if (!isOpen) return null;

  const playingId = customVideoId || activeVideo.id;
  const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    query.trim() || 'Toyota Hilux SRV 3.0 D4D'
  )}`;

  const handleSubmitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    audioEngine.playTouchBeep();
    const extracted = extractYouTubeId(query);
    if (extracted) {
      setCustomVideoId(extracted);
    } else if (filteredVideos.length > 0) {
      setCustomVideoId(null);
      setActiveVideo(filteredVideos[0]);
    }
  };

  return (
    <div
      className="absolute inset-0 z-50 bg-[#08090C] flex flex-col overflow-hidden"
      role="dialog"
      aria-label="YouTube Automotivo"
    >
      {/* Header */}
      <div className="px-4 py-3 bg-[#0D0F14] border-b border-[#222630] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 bg-[#FF0000] text-white flex items-center justify-center shrink-0">
            <Play className="w-4 h-4 fill-white ml-0.5" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-lg font-extrabold tracking-wide text-white leading-none">
              YOUTUBE · HILUX MEDIA
            </h2>
            <p className="text-[11px] text-zinc-400 truncate mt-0.5">
              Vídeos, clipes e rádio ao vivo na tela 9,7&quot;
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="min-w-[42px] min-h-[42px] bg-[#171A22] hover:bg-[#EB0A1E] border border-[#2B2F3A] text-white flex items-center justify-center transition-colors"
          aria-label="Fechar YouTube"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Search Bar */}
      <form
        onSubmit={handleSubmitSearch}
        className="px-4 py-2.5 bg-[#0B0C10] border-b border-[#1E222B] flex items-center gap-2 shrink-0"
        data-no-gesture="true"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Pesquisar no YouTube ou colar link do vídeo..."
            className="w-full bg-[#14171F] border border-[#2A2E39] focus:border-[#FF0000] outline-none pl-9 pr-3 py-2 text-xs text-white placeholder:text-zinc-500"
          />
        </div>
        <a
          href={searchUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[36px] px-3 bg-[#FF0000] hover:bg-[#D90000] text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <span>Abrir YouTube</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </form>

      {/* Main Video Player */}
      <div className="w-full aspect-video bg-black border-b border-[#222630] shrink-0 relative">
        <iframe
          key={playingId}
          src={`https://www.youtube.com/embed/${playingId}?autoplay=0&rel=0&modestbranding=1`}
          title={activeVideo.title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="w-full h-full border-0"
        />
      </div>

      {/* Active Video Meta + Category Tabs */}
      <div className="px-4 py-2.5 bg-[#0F1117] border-b border-[#20242E] shrink-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs font-bold text-white truncate">
              {customVideoId ? `Vídeo personalizado (${customVideoId})` : activeVideo.title}
            </div>
            <div className="text-[11px] text-zinc-400 mt-0.5 flex items-center gap-2">
              <Tv className="w-3 h-3 text-[#FF0000]" />
              <span>{customVideoId ? 'YouTube Player' : activeVideo.channel}</span>
            </div>
          </div>
          <a
            href={`https://www.youtube.com/watch?v=${playingId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="px-2.5 py-1 bg-[#181B24] border border-[#2C313E] hover:border-[#FF0000] text-[10px] font-bold text-zinc-200 flex items-center gap-1 shrink-0"
          >
            <span>Watch</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        <div className="flex items-center gap-1.5 mt-2.5 overflow-x-auto">
          {(['Todos', 'Hilux', 'Música', 'Off-Road'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                audioEngine.playTouchBeep();
                setCategory(cat);
              }}
              className={`px-2.5 py-1 text-[11px] font-bold border transition-colors whitespace-nowrap ${
                category === cat
                  ? 'bg-[#FF0000] border-[#FF0000] text-white'
                  : 'bg-[#161922] border-[#292D38] text-zinc-300 hover:border-zinc-500'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Playlist / Queue */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {filteredVideos.map((vid) => {
          const isCurrent = !customVideoId && activeVideo.id === vid.id;
          return (
            <button
              key={vid.id}
              type="button"
              onClick={() => {
                audioEngine.playTouchBeep(true);
                setCustomVideoId(null);
                setActiveVideo(vid);
              }}
              className={`w-full p-2.5 border text-left flex items-center justify-between gap-3 transition-colors ${
                isCurrent
                  ? 'bg-[#1F0E10] border-[#FF0000] text-white'
                  : 'bg-[#12151C] border-[#232732] hover:border-zinc-500 text-zinc-200'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-10 h-10 flex items-center justify-center shrink-0 ${
                    isCurrent ? 'bg-[#FF0000] text-white' : 'bg-[#1A1E28] text-zinc-300'
                  }`}
                >
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate">{vid.title}</div>
                  <div className="text-[11px] text-zinc-400 truncate mt-0.5">
                    {vid.channel} · {vid.category}
                  </div>
                </div>
              </div>
              <span className="font-mono-num text-[10px] px-1.5 py-0.5 bg-black/50 text-zinc-300 shrink-0">
                {vid.duration}
              </span>
            </button>
          );
        })}

        {filteredVideos.length === 0 && (
          <div className="p-4 border border-[#242834] bg-[#11141B] text-center">
            <p className="text-xs text-zinc-300">
              Nenhum vídeo local correspondente a &quot;{query}&quot;.
            </p>
            <a
              href={searchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FF0000] text-white text-xs font-bold"
            >
              <span>Buscar &quot;{query}&quot; no YouTube oficial</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        )}
      </div>
    </div>
  );
};
