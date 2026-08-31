import React, { useRef, useEffect, useState } from 'react';
import { usePlayer } from '../../context/PlayerContext';
import { 
  Play, 
  Pause, 
  SkipBack, 
  SkipForward, 
  Repeat, 
  Repeat1,
  Lock,
  Unlock,
  Shuffle, 
  Volume2, 
  VolumeX, 
  ChevronDown, 
  Heart, 
  Sliders, 
  Zap, 
  Gauge, 
  ShieldCheck,
  Music2,
  Sparkles,
  Layers,
  Activity,
  BarChart3,
  Disc,
  AlignLeft,
  Moon,
  Headphones,
  Image as ImageIcon
} from 'lucide-react';
import { audioEngine } from '../../lib/AudioEngine';
import { StudioVisualizer, VisualizerMode } from '../dsp/StudioVisualizer';
import { LyricsViewer } from './LyricsViewer';
import { SleepTimerAndSafety } from './SleepTimerAndSafety';

export const MainPlayer: React.FC = () => {
  const {
    currentSong,
    isPlaying,
    currentTime,
    duration,
    volume,
    playbackRate,
    isPitchLocked,
    togglePitchLock,
    setPitchLock,
    repeatMode,
    isShuffled,
    isFullScreenPlayerOpen,
    setIsFullScreenPlayerOpen,
    togglePlay,
    seek,
    nextTrack,
    previousTrack,
    setVolume,
    setPlaybackRate,
    toggleRepeat,
    toggleShuffle,
    toggleFavorite,
    setActiveTab,
    dspSettings,
    setBassBoost,
    setTrebleBoost,
    setEQBypass,
    toggleDolbyAtmos,
    setDolbyAtmos,
    artworkAnalysis,
  } = usePlayer();

  const [playerVisualizerMode, setPlayerVisualizerMode] = useState<VisualizerMode>('bars');
  const [centerDisplayMode, setCenterDisplayMode] = useState<'cover' | 'visualizer' | 'lyrics'>('cover');
  const [isSleepModalOpen, setIsSleepModalOpen] = useState(false);

  if (!isFullScreenPlayerOpen || !currentSong) return null;

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  return (
    <div 
      className="fixed inset-0 z-50 bg-slate-950/90 flex flex-col justify-between overflow-y-auto transition-all duration-500"
      style={{
        backdropFilter: artworkAnalysis.glassBackdropCss,
        WebkitBackdropFilter: artworkAnalysis.glassBackdropCss,
      }}
    >
      {/* Dynamic Ambient Background Aura */}
      <div 
        className="absolute inset-0 pointer-events-none opacity-30 blur-3xl transition-all duration-700 -z-10"
        style={{
          background: `radial-gradient(circle at 50% 30%, ${artworkAnalysis.dominantHex} 0%, ${artworkAnalysis.accentHex} 50%, transparent 80%)`
        }}
      />

      {/* Top Bar with Dismiss & Actions */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 max-w-4xl mx-auto w-full">
        <button
          onClick={() => setIsFullScreenPlayerOpen(false)}
          className="p-2.5 rounded-full bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition-all"
        >
          <ChevronDown className="w-6 h-6" />
        </button>

        <div className="text-center">
          <span className="text-[11px] font-bold uppercase tracking-widest text-slate-400">NOW PLAYING</span>
          <p className="text-xs font-mono text-blue-400 font-semibold">{currentSong.genre || 'Audiophile Reference'}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsSleepModalOpen(true)}
            className="p-2.5 rounded-full bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition-all"
            title="Sleep Timer & Hearing Health"
          >
            <Moon className="w-5 h-5" />
          </button>

          <button
            onClick={() => toggleFavorite(currentSong.id)}
            className={`p-2.5 rounded-full transition-all ${
              currentSong.is_favorite ? 'text-red-500 bg-red-500/10' : 'text-slate-400 bg-white/5 hover:text-white'
            }`}
          >
            <Heart className={`w-5 h-5 ${currentSong.is_favorite ? 'fill-current' : ''}`} />
          </button>
        </div>
      </div>

      {/* View Mode Selector Tabs */}
      <div className="flex items-center justify-center gap-2 pt-3">
        <button
          onClick={() => setCenterDisplayMode('cover')}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-all ${
            centerDisplayMode === 'cover'
              ? 'bg-blue-600 text-white shadow-md'
              : 'text-slate-400 hover:text-white bg-white/5'
          }`}
        >
          <ImageIcon className="w-3.5 h-3.5" />
          Cover
        </button>

        <button
          onClick={() => setCenterDisplayMode('visualizer')}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-all ${
            centerDisplayMode === 'visualizer'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-slate-400 hover:text-white bg-white/5'
          }`}
        >
          <Activity className="w-3.5 h-3.5" />
          Visualizer
        </button>

        <button
          onClick={() => setCenterDisplayMode('lyrics')}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-all ${
            centerDisplayMode === 'lyrics'
              ? 'bg-purple-600 text-white shadow-md'
              : 'text-slate-400 hover:text-white bg-white/5'
          }`}
        >
          <AlignLeft className="w-3.5 h-3.5" />
          Lyrics
        </button>
      </div>

      {/* Center Section: Cover / Visualizer / Lyrics */}
      <div className="flex-1 flex flex-col items-center justify-center p-4 max-w-md mx-auto w-full gap-4">
        {centerDisplayMode === 'cover' && (
          <div className="flex flex-col items-center gap-4 w-full">
            <div className="relative w-64 h-64 sm:w-72 sm:h-72 rounded-3xl overflow-hidden shadow-2xl border border-white/10 group bg-slate-900 flex items-center justify-center">
              {currentSong.cover_url ? (
                <img
                  src={currentSong.cover_url}
                  alt={currentSong.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-blue-900/40 to-slate-900 text-blue-400">
                  <Music2 className="w-20 h-20 opacity-60" />
                </div>
              )}

              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/30 pointer-events-none" />

              <div className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-black/70 backdrop-blur-md border border-white/10 text-[10px] font-mono text-blue-300 font-bold">
                {currentSong.sample_rate ? `${currentSong.sample_rate / 1000}kHz / ${currentSong.bitrate || 1411}kbps` : 'FLAC / 24-BIT'}
              </div>

              <div className="absolute top-3 left-3 px-2 py-0.5 rounded-lg bg-blue-600/60 backdrop-blur-md border border-blue-400/30 text-[9px] font-mono text-white flex items-center gap-1 font-bold">
                <Sparkles className="w-3 h-3 text-amber-300" />
                AI MASTERED
              </div>
            </div>

            {/* Real-Time Visualizer Mini Bar under artwork */}
            <div className="w-full h-16 rounded-2xl overflow-hidden border border-white/10 shadow-lg">
              <StudioVisualizer height={64} showControls={false} />
            </div>
          </div>
        )}

        {centerDisplayMode === 'visualizer' && (
          <div className="w-full h-72 rounded-3xl overflow-hidden border border-white/10 shadow-2xl">
            <StudioVisualizer height={288} showControls={true} />
          </div>
        )}

        {centerDisplayMode === 'lyrics' && (
          <div className="w-full h-80 rounded-3xl overflow-hidden border border-white/10 shadow-2xl">
            <LyricsViewer compact={true} />
          </div>
        )}

        {/* Track Title & Artist */}
        <div className="w-full text-center mt-1">
          <h2 className="text-xl font-bold text-white truncate">{currentSong.title}</h2>
          <p className="text-sm text-slate-400 truncate mt-0.5">{currentSong.artist} • {currentSong.album}</p>
        </div>

        {/* Scrubber & Timers */}
        <div className="w-full flex flex-col gap-2">
          <div
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const clickX = e.clientX - rect.left;
              seek((clickX / rect.width) * duration);
            }}
            className="w-full h-2 bg-slate-800 rounded-full cursor-pointer relative group overflow-hidden"
          >
            <div
              className="h-full bg-gradient-to-r from-blue-500 to-indigo-500"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="flex justify-between text-xs font-mono text-slate-400">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* Primary Transport Controls */}
        <div className="flex items-center justify-between w-full px-4">
          <button
            onClick={toggleShuffle}
            className={`p-2 rounded-xl transition-all ${isShuffled ? 'text-blue-400 bg-blue-500/20' : 'text-slate-400 hover:text-white'}`}
          >
            <Shuffle className="w-5 h-5" />
          </button>

          <button
            onClick={previousTrack}
            className="p-3 rounded-full bg-white/5 hover:bg-white/10 text-white transition-all active:scale-95"
          >
            <SkipBack className="w-6 h-6 fill-current" />
          </button>

          <button
            onClick={togglePlay}
            className="p-5 rounded-full bg-blue-600 hover:bg-blue-500 text-white shadow-xl shadow-blue-600/40 transition-all hover:scale-105 active:scale-95"
          >
            {isPlaying ? <Pause className="w-8 h-8 fill-current" /> : <Play className="w-8 h-8 fill-current ml-1" />}
          </button>

          <button
            onClick={nextTrack}
            className="p-3 rounded-full bg-white/5 hover:bg-white/10 text-white transition-all active:scale-95"
          >
            <SkipForward className="w-6 h-6 fill-current" />
          </button>

          <button
            onClick={toggleRepeat}
            className={`p-2.5 rounded-xl transition-all relative flex items-center justify-center ${
              repeatMode === 'one'
                ? 'text-emerald-400 bg-emerald-500/20 border border-emerald-500/40'
                : repeatMode === 'all'
                ? 'text-blue-400 bg-blue-500/20 border border-blue-500/40'
                : 'text-slate-400 hover:text-white bg-white/5'
            }`}
            title={`Repeat Mode: ${repeatMode === 'off' ? 'Off' : repeatMode === 'all' ? 'Loop All Queue' : 'Loop One Song (Repeat 1)'}`}
          >
            {repeatMode === 'one' ? (
              <Repeat1 className="w-5 h-5 text-emerald-400 animate-pulse" />
            ) : (
              <Repeat className="w-5 h-5" />
            )}
          </button>
        </div>

        {/* Speed & Pitch-Lock Controls */}
        <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-4 py-2.5 rounded-xl bg-slate-900/60 border border-white/5 text-xs">
          <div className="flex items-center justify-between sm:justify-start gap-3">
            <span className="text-slate-400 font-medium">Speed Controls:</span>
            {/* Pitch Lock Toggle Button */}
            <button
              onClick={togglePitchLock}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-mono text-[11px] font-bold transition-all shadow-sm ${
                isPitchLocked
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/30'
                  : 'bg-amber-500/20 text-amber-300 border border-amber-500/40 hover:bg-amber-500/30'
              }`}
              title={
                isPitchLocked
                  ? 'Pitch Lock is ON: Speed changes maintain track pitch key (Time Stretch)'
                  : 'Pitch Lock is OFF: Speed changes alter pitch (Vinyl/Tape Pitch Shift)'
              }
            >
              {isPitchLocked ? (
                <>
                  <Lock className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Pitch Locked</span>
                </>
              ) : (
                <>
                  <Unlock className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                  <span>Pitch Unlocked (Resample)</span>
                </>
              )}
            </button>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-1.5 font-mono overflow-x-auto pb-1 sm:pb-0">
            {[0.5, 0.8, 1.0, 1.25, 1.5, 2.0].map((rate) => (
              <button
                key={rate}
                onClick={() => setPlaybackRate(rate)}
                className={`px-2 py-1 rounded-md transition-all ${
                  playbackRate === rate ? 'bg-blue-600 text-white font-bold' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {rate}x
              </button>
            ))}
          </div>
        </div>

        {/* Dolby Atmos 3D Spatial Audio Mode (Under the speed control toggle) */}
        <div className={`w-full flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 px-4 py-3 rounded-2xl transition-all ${
          dspSettings.dolbyAtmos?.enabled
            ? 'bg-gradient-to-r from-indigo-950/90 via-blue-950/70 to-purple-950/90 border border-indigo-500/50 shadow-lg shadow-indigo-950/40'
            : 'bg-slate-900/60 border border-white/5'
        }`}>
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl transition-all ${
              dspSettings.dolbyAtmos?.enabled
                ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/40 animate-pulse'
                : 'bg-white/5 text-slate-400'
            }`}>
              <Headphones className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-white tracking-wider">
                  DOLBY ATMOS
                </span>
                {dspSettings.dolbyAtmos?.enabled ? (
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-indigo-500/30 text-indigo-200 border border-indigo-400/40 animate-pulse">
                    3D SPATIAL ACTIVE
                  </span>
                ) : (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-white/5">
                    Off / Stereo
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400">
                {dspSettings.dolbyAtmos?.enabled
                  ? 'Binaural HRTF 3D surround soundstage & height air active'
                  : 'Expand stereo into 3D immersive hemispherical spatial sound'}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
            {/* Soundstage presets when active */}
            {dspSettings.dolbyAtmos?.enabled && (
              <div className="flex items-center gap-1 font-mono text-[10px]">
                {[
                  { label: 'Studio (1.4x)', width: 1.4 },
                  { label: 'Cinema (1.8x)', width: 1.8 },
                  { label: 'Wide (2.2x)', width: 2.2 },
                ].map((mode) => (
                  <button
                    key={mode.label}
                    onClick={() => setDolbyAtmos(true, { spatialWidth: mode.width })}
                    className={`px-2 py-1 rounded-lg transition-all border ${
                      Math.abs((dspSettings.dolbyAtmos?.spatialWidth ?? 1.8) - mode.width) < 0.1
                        ? 'bg-indigo-600 text-white border-indigo-400/50 font-bold'
                        : 'bg-black/30 text-slate-400 border-white/10 hover:text-slate-200'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            )}

            {/* Master Toggle */}
            <button
              onClick={toggleDolbyAtmos}
              className={`px-3.5 py-1.5 rounded-xl font-bold text-xs transition-all active:scale-95 shadow-sm ${
                dspSettings.dolbyAtmos?.enabled
                  ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-indigo-900/50 shadow-md ring-1 ring-indigo-400/50'
                  : 'bg-white/10 hover:bg-white/15 text-slate-200 border border-white/10'
              }`}
            >
              {dspSettings.dolbyAtmos?.enabled ? 'Disable Atmos' : 'Enable Dolby Atmos'}
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Quick DSP Toggles */}
      <div className="p-4 bg-slate-950/80 border-t border-white/10 max-w-4xl mx-auto w-full flex items-center justify-between flex-wrap gap-2 text-xs">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setBassBoost(!dspSettings.bassBoost.enabled, dspSettings.bassBoost.gainDb || 6)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-all ${
              dspSettings.bassBoost.enabled
                ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                : 'bg-white/5 text-slate-400'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            Bass 80Hz
          </button>

          <button
            onClick={() => setTrebleBoost(!dspSettings.trebleBoost.enabled, dspSettings.trebleBoost.gainDb || 6)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-all ${
              dspSettings.trebleBoost.enabled
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                : 'bg-white/5 text-slate-400'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            Treble 8kHz
          </button>

          <button
            onClick={() => setEQBypass(!dspSettings.eq.bypass)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-all ${
              !dspSettings.eq.bypass
                ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40'
                : 'bg-white/5 text-slate-400'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            10-Band EQ
          </button>
        </div>

        <button
          onClick={() => {
            setIsFullScreenPlayerOpen(false);
            setActiveTab('studio');
          }}
          className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold shadow-md"
        >
          <Sliders className="w-3.5 h-3.5" />
          Full DSP Studio
        </button>
      </div>

      {/* Sleep Timer & Hearing Safety Modal */}
      {isSleepModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-xl">
            <SleepTimerAndSafety onClose={() => setIsSleepModalOpen(false)} />
          </div>
        </div>
      )}
    </div>
  );
};

