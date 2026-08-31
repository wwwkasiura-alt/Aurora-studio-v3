/**
 * Aurora Studio - Studio Visualizer Component
 * 
 * Embeds the high-performance dual-canvas Visualizer with:
 * - Log-spaced binning (exponential edges from bin 2 to 0.85*total)
 * - Transients ballistics (fast attack 0.6, slow decay 0.15)
 * - Mirror center-outward / classic bottom-up layout
 * - GPU compositor bloom (dual canvas with CSS blur 14px @ 70% opacity, 0 shadowBlur)
 * - Integrated 96-bar Fullscreen mode with 2.6s auto-hiding chrome
 */

import React, { useState } from 'react';
import { usePlayer } from '../../context/PlayerContext';
import { Visualizer } from './Visualizer';
import { FullscreenVisualizer } from './FullscreenVisualizer';
import { 
  BarChart3, 
  Maximize2, 
  Sparkles,
  Layers,
  Activity
} from 'lucide-react';

export type VisualizerMode = 'bars' | 'waveform' | 'radial' | 'particles';

interface VisualizerProps {
  height?: number | string;
  isInteractive?: boolean;
  accentColor?: string;
  showControls?: boolean;
  barCount?: number;
  mirror?: boolean;
}

export const StudioVisualizer: React.FC<VisualizerProps> = ({
  height = 320,
  accentColor,
  showControls = true,
  barCount = 64,
  mirror,
}) => {
  const { userSettings, updateSettings, currentTheme } = usePlayer();
  const [isFullscreenOpen, setIsFullscreenOpen] = useState(false);

  const isMirrored = mirror !== undefined ? mirror : (userSettings.visualizer_mirror ?? true);

  return (
    <div
      className="relative w-full rounded-2xl overflow-hidden bg-slate-950/80 border border-white/10 shadow-2xl flex flex-col justify-between group"
      style={{ height: typeof height === 'number' ? `${height}px` : height }}
    >
      {/* Background radial ambiance */}
      <div 
        className="absolute inset-0 pointer-events-none opacity-40"
        style={{
          background: `radial-gradient(ellipse at center, ${currentTheme.glow} 0%, transparent 70%)`
        }}
      />

      {/* Subtle Audiophile Grid */}
      <div 
        className="absolute inset-0 pointer-events-none opacity-15"
        style={{
          backgroundImage: `
            linear-gradient(to right, rgba(255, 255, 255, 0.05) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(255, 255, 255, 0.05) 1px, transparent 1px)
          `,
          backgroundSize: '24px 24px',
        }}
      />

      {/* Main High-Performance Dual-Canvas Visualizer */}
      <div className="relative w-full h-full flex-1 p-3">
        <Visualizer
          barCount={barCount}
          mirror={isMirrored}
          accentColor={accentColor}
          className="w-full h-full"
        />
      </div>

      {/* Floating Interactive Controls HUD */}
      {showControls && (
        <div className="absolute top-3 right-3 flex items-center gap-2 z-10 opacity-80 group-hover:opacity-100 transition-opacity">
          {/* Mirror Layout Toggle */}
          <button
            onClick={() => updateSettings({ visualizer_mirror: !isMirrored })}
            className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold uppercase transition-all backdrop-blur-md border ${
              isMirrored
                ? 'bg-blue-600/40 border-blue-400/40 text-blue-200'
                : 'bg-black/50 border-white/10 text-slate-400 hover:text-white'
            }`}
            title="Toggle Center-Outward Mirroring"
          >
            {isMirrored ? 'Mirror' : 'Classic'}
          </button>

          {/* Fullscreen Trigger */}
          <button
            onClick={() => setIsFullscreenOpen(true)}
            title="Enter Native Fullscreen Stage (96 Bars)"
            className="p-1.5 rounded-lg bg-black/60 hover:bg-black/90 backdrop-blur-md border border-white/10 text-slate-300 hover:text-white transition-all hover:scale-105"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Native 96-Bar Fullscreen Visualizer Modal */}
      {isFullscreenOpen && (
        <FullscreenVisualizer
          isOpen={isFullscreenOpen}
          onClose={() => setIsFullscreenOpen(false)}
        />
      )}
    </div>
  );
};
