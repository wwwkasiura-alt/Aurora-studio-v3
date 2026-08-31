/**
 * Lark Player & Spotify Notification Bar Theme Simulator & Floating Widget
 * 
 * Re-engineers Lark Player's signature notification bar styles:
 * 1. Lark Glass Morphism (Translucent glass backdrop, gradient glow, rounded transport)
 * 2. Spotify Pure Dark (Signature green, matte #121212, sleek scrubber)
 * 3. Lark Cyber Neon (Cyan/Blue futuristic neon aura)
 * 4. Lark Sunset Amber (Warm sunset glow, acoustic badge)
 * 5. Android 14 Material Dynamic (Wavy seekbar, dynamic pill buttons)
 */

import React, { useState } from 'react';
import { usePlayer } from '../../context/PlayerContext';
import { 
  Play, 
  Pause, 
  SkipBack, 
  SkipForward, 
  Heart, 
  Volume2, 
  VolumeX, 
  X, 
  Maximize2, 
  Sparkles,
  Music2,
  Disc3,
  Sliders,
  Pin,
  ExternalLink,
  Square
} from 'lucide-react';

export const NOTIFICATION_STYLES = [
  {
    id: 'lark_glass',
    name: 'Lark Glass Morphism',
    description: 'Signature translucent frosted glass with cyan-blue neon aura',
    bgClass: 'bg-slate-900/80 backdrop-blur-2xl border-cyan-500/30 shadow-[0_8px_32px_rgba(0,132,255,0.25)]',
    accentColor: '#0084FF',
    accentText: 'text-cyan-400',
    progressBg: 'bg-gradient-to-r from-blue-500 to-cyan-400',
    badge: 'LARK PRO',
    badgeColor: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
  },
  {
    id: 'spotify_dark',
    name: 'Spotify Pure Dark',
    description: 'Minimalist deep matte black with signature Spotify green accents',
    bgClass: 'bg-[#121212]/95 backdrop-blur-md border-white/10 shadow-[0_8px_30px_rgba(0,0,0,0.8)]',
    accentColor: '#1DB954',
    accentText: 'text-emerald-400',
    progressBg: 'bg-[#1DB954]',
    badge: 'SPOTIFY STYLE',
    badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  },
  {
    id: 'lark_cyber_neon',
    name: 'Lark Cyberpunk Neon',
    description: 'High-contrast violet and electric cyan neon with futuristic HUD',
    bgClass: 'bg-[#08051a]/95 backdrop-blur-xl border-purple-500/40 shadow-[0_8px_32px_rgba(139,92,246,0.35)]',
    accentColor: '#8B5CF6',
    accentText: 'text-purple-400',
    progressBg: 'bg-gradient-to-r from-purple-500 via-pink-500 to-cyan-400',
    badge: 'CYBER AUDIO',
    badgeColor: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
  },
  {
    id: 'lark_sunset',
    name: 'Lark Sunset Amber',
    description: 'Warm sunset orange with acoustic warmth and golden glow',
    bgClass: 'bg-[#140b05]/95 backdrop-blur-xl border-orange-500/30 shadow-[0_8px_32px_rgba(255,122,0,0.25)]',
    accentColor: '#FF7A00',
    accentText: 'text-orange-400',
    progressBg: 'bg-gradient-to-r from-orange-500 to-amber-400',
    badge: 'ACOUSTIC GOLD',
    badgeColor: 'bg-orange-500/20 text-orange-300 border-orange-500/40',
  },
  {
    id: 'android_material',
    name: 'Android 14 Material You',
    description: 'Dynamic Android OS notification with expressive wavy seekbar',
    bgClass: 'bg-slate-800/95 backdrop-blur-lg border-white/10 shadow-2xl',
    accentColor: '#38BDF8',
    accentText: 'text-sky-400',
    progressBg: 'bg-sky-400',
    badge: 'MATERIAL YOU',
    badgeColor: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
  },
];

interface FloatingNotificationProps {
  isPinned?: boolean;
}

export const FloatingNotificationWidget: React.FC<FloatingNotificationProps> = () => {
  const {
    currentSong,
    isPlaying,
    currentTime,
    duration,
    togglePlay,
    stopPlayback,
    nextTrack,
    previousTrack,
    seek,
    toggleFavorite,
    userSettings,
    updateSettings,
    setIsFullScreenPlayerOpen,
  } = usePlayer();

  const [isMinimized, setIsMinimized] = useState(false);

  // If user disabled floating notification, hide it
  if (userSettings.show_floating_notification === false) {
    return null;
  }

  const selectedTheme = NOTIFICATION_STYLES.find(
    (s) => s.id === (userSettings.notification_theme || 'lark_glass')
  ) || NOTIFICATION_STYLES[0];

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  return (
    <aside
      aria-label="Floating Media Notification Bar"
      className={`fixed top-4 right-4 z-40 max-w-sm w-[92vw] sm:w-[380px] rounded-2xl border transition-all duration-300 ${
        selectedTheme.bgClass
      } p-3.5 select-none`}
    >
      {/* Top Header Bar */}
      <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-2.5">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full animate-pulse bg-emerald-400" />
          <span className="text-[10px] font-mono font-bold tracking-wider text-slate-300 uppercase">
            BACKGROUND SHADE
          </span>
          <span className={`text-[9px] font-mono px-1.5 py-0.2 rounded border font-semibold ${selectedTheme.badgeColor}`}>
            {selectedTheme.badge}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setIsFullScreenPlayerOpen(true)}
            className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            title="Open Full Player"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
          
          {/* X Marking Symbol to Stop Background Processing & Songs */}
          <button
            onClick={() => {
              stopPlayback();
              updateSettings({ show_floating_notification: false });
            }}
            className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 text-[10px] font-bold transition-all shadow-sm"
            title="Stop Background Processing, Songs & Playlists (X)"
          >
            <X className="w-3.5 h-3.5 text-rose-400 stroke-[2.5]" />
            <span>Stop</span>
          </button>
        </div>
      </div>

      {/* Main Track Info & Controls */}
      <div className="flex items-center gap-3">
        {/* Cover Art / Disc */}
        <div 
          onClick={() => setIsFullScreenPlayerOpen(true)}
          className="relative w-12 h-12 rounded-xl overflow-hidden bg-slate-950 border border-white/10 flex-shrink-0 cursor-pointer group shadow-md"
        >
          {currentSong?.cover_url ? (
            <img 
              src={currentSong.cover_url} 
              alt={currentSong.title} 
              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-blue-600 to-indigo-800 text-white">
              <Disc3 className={`w-6 h-6 ${isPlaying ? 'animate-spin' : ''}`} style={{ animationDuration: '4s' }} />
            </div>
          )}
          {isPlaying && (
            <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
              <span className="flex gap-0.5 items-end h-3">
                <span className="w-0.5 bg-white animate-bounce h-2" style={{ animationDelay: '0.1s' }} />
                <span className="w-0.5 bg-white animate-bounce h-3" style={{ animationDelay: '0.3s' }} />
                <span className="w-0.5 bg-white animate-bounce h-1.5" style={{ animationDelay: '0.2s' }} />
              </span>
            </div>
          )}
        </div>

        {/* Title, Artist, & Status */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <h4 className="text-xs font-bold text-white truncate">
              {currentSong ? currentSong.title : 'Aurora & Lark Player'}
            </h4>
          </div>
          <p className="text-[11px] text-slate-400 truncate mt-0.5">
            {currentSong ? currentSong.artist : 'Lossless Offline Media'}
          </p>
        </div>

        {/* Favorite Heart */}
        {currentSong && (
          <button
            onClick={() => toggleFavorite(currentSong.id)}
            className="p-1.5 rounded-lg hover:bg-white/10 transition-colors"
          >
            <Heart 
              className={`w-4 h-4 ${currentSong.is_favorite ? 'fill-red-500 text-red-500' : 'text-slate-400'}`} 
            />
          </button>
        )}
      </div>

      {/* Interactive Progress Bar */}
      <div className="mt-2.5 space-y-1">
        <div 
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const clickX = e.clientX - rect.left;
            const newPct = clickX / rect.width;
            seek(newPct * duration);
          }}
          className="relative w-full h-1.5 bg-white/10 rounded-full cursor-pointer overflow-hidden group"
        >
          <div 
            className={`h-full rounded-full transition-all ${selectedTheme.progressBg}`}
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
          <span>{formatTime(currentTime)}</span>
          <span className="text-[9px] text-slate-500 uppercase">
            {currentSong?.codec || 'FLAC 24-BIT'}
          </span>
          <span>{formatTime(duration)}</span>
        </div>
      </div>

      {/* Transport Controls */}
      <div className="flex items-center justify-between mt-2 pt-1">
        <div className="flex items-center gap-1">
          <button
            onClick={() => seek(Math.max(0, currentTime - 10))}
            className="px-2 py-1 rounded-lg text-[10px] font-mono text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            title="Seek -10s"
          >
            -10s
          </button>
          <button
            onClick={() => seek(Math.min(duration, currentTime + 10))}
            className="px-2 py-1 rounded-lg text-[10px] font-mono text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            title="Seek +10s"
          >
            +10s
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={previousTrack}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
          >
            <SkipBack className="w-4 h-4" />
          </button>

          <button
            onClick={togglePlay}
            className="p-2 rounded-xl text-white shadow-lg transition-transform hover:scale-105 active:scale-95 flex items-center justify-center"
            style={{ backgroundColor: selectedTheme.accentColor }}
          >
            {isPlaying ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current translate-x-0.5" />
            )}
          </button>

          <button
            onClick={nextTrack}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
          >
            <SkipForward className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
};
