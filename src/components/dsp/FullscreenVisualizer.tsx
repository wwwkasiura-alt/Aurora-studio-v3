/**
 * Aurora Studio - Full-Screen Visualizer Experience
 * 
 * 7. Full-screen mode:
 * - Requests native Fullscreen API on overlay container.
 * - Renders the same Visualizer component with barCount={96} (no second analyser, no graph change).
 * - Ambient radial violet/blue gradients sit behind it.
 * - Chrome (track info, transport play/pause, time, close) auto-hides after 2.6s of pointer inactivity.
 * - Escape key or leaving native fullscreen closes the overlay cleanly.
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { usePlayer } from '../../context/PlayerContext';
import { Visualizer } from './Visualizer';
import { 
  Play, 
  Pause, 
  SkipBack, 
  SkipForward, 
  X, 
  Maximize2, 
  Minimize2, 
  Volume2, 
  VolumeX,
  Sparkles,
  Disc3,
  Sliders
} from 'lucide-react';

interface FullscreenVisualizerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const FullscreenVisualizer: React.FC<FullscreenVisualizerProps> = ({
  isOpen,
  onClose,
}) => {
  const {
    currentSong,
    isPlaying,
    currentTime,
    duration,
    togglePlay,
    nextTrack,
    previousTrack,
    volume,
    setVolume,
    userSettings,
    updateSettings,
    dspSettings,
  } = usePlayer();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [showChrome, setShowChrome] = useState<boolean>(true);
  const hideTimeoutRef = useRef<number | null>(null);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState<boolean>(false);

  // Request Native Fullscreen on mount / open
  useEffect(() => {
    if (!isOpen) return;

    const el = containerRef.current;
    if (el) {
      if (el.requestFullscreen) {
        el.requestFullscreen().catch(() => {
          // Fallback if browser policy blocks programmatic fullscreen without gesture
        });
      } else if ((el as any).webkitRequestFullscreen) {
        (el as any).webkitRequestFullscreen();
      }
    }

    const handleFullscreenChange = () => {
      const isFs = !!(
        document.fullscreenElement ||
        (document as any).webkitFullscreenElement
      );
      setIsNativeFullscreen(isFs);
      if (!isFs && isOpen) {
        onClose();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === ' ') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'ArrowRight') {
        nextTrack();
      } else if (e.key === 'ArrowLeft') {
        previousTrack();
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      window.removeEventListener('keydown', handleKeyDown);

      // Exit fullscreen if still active
      if (
        document.fullscreenElement ||
        (document as any).webkitFullscreenElement
      ) {
        if (document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        } else if ((document as any).webkitExitFullscreen) {
          (document as any).webkitExitFullscreen();
        }
      }
    };
  }, [isOpen, onClose, togglePlay, nextTrack, previousTrack]);

  // Pointer inactivity auto-hide timer (2.6 seconds)
  const resetInactivityTimer = useCallback(() => {
    setShowChrome(true);

    if (hideTimeoutRef.current) {
      window.clearTimeout(hideTimeoutRef.current);
    }

    hideTimeoutRef.current = window.setTimeout(() => {
      setShowChrome(false);
    }, 2600);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    resetInactivityTimer();

    const handlePointerMove = () => resetInactivityTimer();
    const handlePointerDown = () => resetInactivityTimer();

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerdown', handlePointerDown);

    return () => {
      if (hideTimeoutRef.current) {
        window.clearTimeout(hideTimeoutRef.current);
      }
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [isOpen, resetInactivityTimer]);

  const handleClose = () => {
    if (
      document.fullscreenElement ||
      (document as any).webkitFullscreenElement
    ) {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    }
    onClose();
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  if (!isOpen) return null;

  return (
    <div
      ref={containerRef}
      className={`fixed inset-0 z-[100] bg-[#03050c] text-white flex flex-col justify-between select-none cursor-${
        showChrome ? 'default' : 'none'
      }`}
    >
      {/* 7. Ambient Radial Violet/Blue Gradients background */}
      <div 
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `
            radial-gradient(circle at 50% 50%, rgba(139, 92, 246, 0.18) 0%, rgba(37, 99, 235, 0.12) 35%, rgba(3, 5, 12, 0.95) 85%),
            radial-gradient(circle at 20% 80%, rgba(59, 130, 246, 0.1) 0%, transparent 50%),
            radial-gradient(circle at 80% 20%, rgba(168, 85, 247, 0.1) 0%, transparent 50%)
          `,
        }}
      />

      {/* Subtle Audiophile Grid Overlay */}
      <div 
        className="absolute inset-0 pointer-events-none opacity-20"
        style={{
          backgroundImage: `
            linear-gradient(to right, rgba(255, 255, 255, 0.04) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(255, 255, 255, 0.04) 1px, transparent 1px)
          `,
          backgroundSize: '40px 40px',
        }}
      />

      {/* Top Chrome: Header & Controls (Auto-hides after 2.6s) */}
      <div
        className={`relative z-10 flex items-center justify-between p-6 transition-all duration-500 ${
          showChrome ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4 pointer-events-none'
        }`}
      >
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-white/10 backdrop-blur-md border border-white/10">
            <Disc3 className={`w-5 h-5 text-blue-400 ${isPlaying ? 'animate-spin' : ''}`} style={{ animationDuration: '4s' }} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold text-blue-400 tracking-wider uppercase">
                Aurora Precision Stage
              </span>
              <span className="px-1.5 py-0.5 rounded bg-blue-500/20 border border-blue-500/30 text-[10px] font-mono text-blue-300">
                96 BARS • 60 FPS
              </span>
            </div>
            <p className="text-sm font-semibold text-slate-200">
              {currentSong ? `${currentSong.title} — ${currentSong.artist}` : 'No track loaded'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Mirror Toggle */}
          <button
            onClick={() => updateSettings({ visualizer_mirror: !userSettings.visualizer_mirror })}
            className={`px-3 py-1.5 rounded-xl text-xs font-mono font-semibold border transition-all ${
              userSettings.visualizer_mirror !== false
                ? 'bg-blue-600/30 border-blue-500/50 text-blue-300'
                : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
            }`}
            title="Toggle Symmetric Center-Outward Mirroring"
          >
            {userSettings.visualizer_mirror !== false ? 'Mirror: ON' : 'Mirror: OFF'}
          </button>

          {/* Close / Exit Fullscreen */}
          <button
            onClick={handleClose}
            className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 text-slate-300 hover:text-white backdrop-blur-md transition-all shadow-lg"
            title="Exit Fullscreen (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Center Visualizer: barCount={96} */}
      <div className="relative z-0 flex-1 flex items-center justify-center px-6 md:px-16 py-4 w-full h-full max-w-7xl mx-auto">
        <Visualizer
          barCount={96}
          mirror={userSettings.visualizer_mirror ?? true}
          className="w-full h-full max-h-[75vh]"
        />
      </div>

      {/* Bottom Chrome: Playback Info & Transport (Auto-hides after 2.6s) */}
      <div
        className={`relative z-10 flex flex-col items-center justify-center p-6 transition-all duration-500 ${
          showChrome ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
      >
        <div className="max-w-xl w-full bg-slate-950/80 backdrop-blur-xl border border-white/10 rounded-2xl p-4 shadow-2xl flex flex-col gap-3">
          {/* Progress & Time */}
          <div className="flex items-center justify-between text-xs font-mono text-slate-400 px-1">
            <span>{formatTime(currentTime)}</span>
            <span className="text-[11px] text-blue-400 font-semibold truncate max-w-[200px] text-center">
              {currentSong?.album || 'Aurora Audiophile Engine'}
            </span>
            <span>{formatTime(duration)}</span>
          </div>

          {/* Transport Controls */}
          <div className="flex items-center justify-center gap-6">
            <button
              onClick={previousTrack}
              className="p-2 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition-all"
              title="Previous Track"
            >
              <SkipBack className="w-5 h-5" />
            </button>

            <button
              onClick={togglePlay}
              className="p-3.5 rounded-full bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/40 transition-all hover:scale-105 active:scale-95"
              title={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current translate-x-0.5" />}
            </button>

            <button
              onClick={nextTrack}
              className="p-2 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition-all"
              title="Next Track"
            >
              <SkipForward className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
