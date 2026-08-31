import React from 'react';
import { usePlayer } from '../../context/PlayerContext';
import { Play, Pause, SkipForward, Volume2, Sliders, Maximize2, Music, Repeat, Repeat1 } from 'lucide-react';

export const MiniPlayer: React.FC = () => {
  const {
    currentSong,
    isPlaying,
    currentTime,
    duration,
    repeatMode,
    toggleRepeat,
    togglePlay,
    nextTrack,
    seek,
    setIsFullScreenPlayerOpen,
    setActiveTab,
    artworkAnalysis,
  } = usePlayer();

  if (!currentSong) return null;

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  return (
    <div 
      className="fixed bottom-16 sm:bottom-0 left-0 right-0 z-40 bg-slate-950/85 border-t border-white/10 shadow-2xl transition-all duration-300"
      style={{
        backdropFilter: artworkAnalysis.glassBackdropCss,
        WebkitBackdropFilter: artworkAnalysis.glassBackdropCss,
      }}
    >
      {/* Top micro progress bar */}
      <div 
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const clickX = e.clientX - rect.left;
          const ratio = clickX / rect.width;
          seek(ratio * duration);
        }}
        className="w-full h-1 bg-slate-800/80 cursor-pointer group relative"
      >
        <div 
          className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 transition-all duration-100"
          style={{ width: `${progress}%` }}
        />
        <div 
          className="absolute top-1/2 -translate-y-1/2 -ml-1.5 w-3 h-3 bg-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-md pointer-events-none"
          style={{ left: `${progress}%` }}
        />
      </div>

      <div className="max-w-7xl mx-auto px-4 py-2.5 flex items-center justify-between gap-3">
        {/* Track info & Cover Artwork */}
        <div 
          onClick={() => setIsFullScreenPlayerOpen(true)}
          className="flex items-center gap-3 cursor-pointer min-w-0 flex-1 group"
        >
          <div className="relative w-11 h-11 rounded-xl overflow-hidden flex-shrink-0 border border-white/10 bg-slate-900 shadow-md group-hover:scale-105 transition-transform flex items-center justify-center">
            {currentSong.cover_url ? (
              <img 
                src={currentSong.cover_url} 
                alt={currentSong.title}
                className="w-full h-full object-cover" 
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-blue-950/40 text-blue-400">
                <Music className="w-5 h-5" />
              </div>
            )}
          </div>

          <div className="min-w-0 flex flex-col">
            <div className="flex items-center gap-2">
              <span className="text-xs sm:text-sm font-bold text-white truncate group-hover:text-blue-400 transition-colors">
                {currentSong.title}
              </span>
              <span className="hidden sm:inline-block text-[9px] px-1.5 py-0.2 rounded bg-blue-500/20 text-blue-400 font-mono border border-blue-500/30">
                {currentSong.file_format?.toUpperCase() || 'WAV'}
              </span>
              {repeatMode === 'one' && (
                <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/40 animate-pulse">
                  <Repeat1 className="w-3 h-3" />
                  Loop 1 Song
                </span>
              )}
            </div>
            <span className="text-[11px] text-slate-400 truncate">
              {currentSong.artist} • {currentSong.album}
            </span>
          </div>
        </div>

        {/* Time Progress display */}
        <div className="hidden md:flex items-center gap-1.5 text-xs font-mono text-slate-400">
          <span>{formatTime(currentTime)}</span>
          <span>/</span>
          <span>{formatTime(duration)}</span>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={toggleRepeat}
            title={`Repeat Mode: ${repeatMode === 'off' ? 'Off' : repeatMode === 'all' ? 'Loop All Queue' : 'Loop One Song (Repeat 1 Active)'}`}
            className={`p-2 rounded-xl transition-all relative ${
              repeatMode === 'one'
                ? 'text-emerald-400 bg-emerald-500/20 border border-emerald-500/40'
                : repeatMode === 'all'
                ? 'text-blue-400 bg-blue-500/20 border border-blue-500/40'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            {repeatMode === 'one' ? <Repeat1 className="w-4 h-4 text-emerald-400 animate-pulse" /> : <Repeat className="w-4 h-4" />}
          </button>

          <button
            onClick={() => setActiveTab('studio')}
            title="Open DSP Studio"
            className="p-2 rounded-xl text-slate-400 hover:text-blue-400 hover:bg-white/5 transition-all"
          >
            <Sliders className="w-4 h-4" />
          </button>

          <button
            onClick={togglePlay}
            aria-label={isPlaying ? "Pause" : "Play"}
            className="p-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/30 transition-all hover:scale-105 active:scale-95"
          >
            {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
          </button>

          <button
            onClick={nextTrack}
            aria-label="Next track"
            className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/5 transition-all"
          >
            <SkipForward className="w-4 h-4" />
          </button>

          <button
            onClick={() => setIsFullScreenPlayerOpen(true)}
            title="Maximize Player"
            className="hidden sm:flex p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition-all"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
