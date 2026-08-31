import React, { useState, useEffect } from 'react';
import { usePlayer } from '../../context/PlayerContext';
import { audioEngine } from '../../lib/AudioEngine';
import { Activity, ShieldCheck, Disc3, Radio, Keyboard, Smartphone, Maximize2 } from 'lucide-react';

interface HeaderProps {
  onOpenShortcuts?: () => void;
}

const HeaderDSPMetrics: React.FC = React.memo(() => {
  const [metrics, setMetrics] = useState(() => audioEngine.getDSPMetrics());

  useEffect(() => {
    const interval = setInterval(() => {
      setMetrics(audioEngine.getDSPMetrics());
    }, 250);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="hidden sm:flex items-center gap-2.5">
      <div className="px-2.5 py-1 rounded-lg bg-slate-900/80 border border-white/10 flex items-center gap-2 text-slate-300">
        <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
        <span className="text-[11px] text-slate-400">Peak:</span>
        <span className={`font-semibold ${metrics.outputPeak > -1 ? 'text-amber-400' : 'text-emerald-400'}`}>
          {metrics.outputPeak > -90 ? `${metrics.outputPeak.toFixed(1)} dB` : '-∞'}
        </span>
      </div>

      <div className="px-2.5 py-1 rounded-lg bg-slate-900/80 border border-white/10 flex items-center gap-2 text-slate-300">
        <Activity className="w-3.5 h-3.5 text-indigo-400" />
        <span className="text-[11px] text-slate-400">RMS:</span>
        <span className="font-semibold text-slate-200">
          {metrics.outputRms > -90 ? `${metrics.outputRms.toFixed(1)} dB` : '-∞'}
        </span>
      </div>
    </div>
  );
});

export const Header: React.FC<HeaderProps> = ({ onOpenShortcuts }) => {
  const { 
    currentSong, 
    isPlaying, 
    activeTab, 
    setActiveTab, 
    artworkAnalysis,
    userSettings,
    updateSettings,
  } = usePlayer();

  const isMobileFrame = userSettings.app_layout_mode === 'mobile_frame';

  return (
    <header 
      className="sticky top-0 z-30 w-full px-4 py-3 bg-black/60 border-b border-white/10 flex items-center justify-between transition-all duration-300"
      style={{
        backdropFilter: artworkAnalysis.glassBackdropCss,
        WebkitBackdropFilter: artworkAnalysis.glassBackdropCss,
      }}
    >
      <div className="flex items-center gap-3">
        <div 
          onClick={() => setActiveTab('studio')} 
          className="flex items-center gap-2.5 cursor-pointer group"
        >
          <div className="relative flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 shadow-lg shadow-blue-600/30 group-hover:scale-105 transition-transform">
            <Disc3 className={`w-5 h-5 text-white ${isPlaying ? 'animate-spin' : ''}`} style={{ animationDuration: '4s' }} />
            {isPlaying && (
              <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-blue-500"></span>
              </span>
            )}
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-base tracking-wider bg-gradient-to-r from-white via-slate-200 to-blue-300 bg-clip-text text-transparent">
                AURORA
              </span>
              <span className="text-xs px-1.5 py-0.2 rounded font-semibold bg-blue-500/20 text-blue-400 border border-blue-500/30">
                STUDIO
              </span>
            </div>
            <p className="text-[10px] text-slate-400 font-mono tracking-tight flex items-center gap-1">
              <span>PRO DSP ENGINE</span>
              <span className="inline-block w-1 h-1 rounded-full bg-emerald-500"></span>
              <span className="text-emerald-400 font-semibold">64-BIT FLOAT</span>
            </p>
          </div>
        </div>
      </div>

      {/* Real-time Audiophile Stream Metrics & Layout Mode Switcher */}
      <div className="flex items-center gap-2 text-xs font-mono">
        <button
          onClick={() => updateSettings({ app_layout_mode: isMobileFrame ? 'fluid_responsive' : 'mobile_frame' })}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border font-sans font-bold text-xs transition-all ${
            isMobileFrame
              ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 shadow-lg shadow-amber-500/10'
              : 'bg-slate-900/80 hover:bg-slate-800 text-slate-300 border-white/10'
          }`}
          title="Toggle Smartphone Mobile Screen Fit Mode"
        >
          {isMobileFrame ? (
            <>
              <Smartphone className="w-4 h-4 text-amber-400" />
              <span>Mobile Frame</span>
            </>
          ) : (
            <>
              <Maximize2 className="w-3.5 h-3.5 text-blue-400" />
              <span className="hidden sm:inline">Desktop View</span>
            </>
          )}
        </button>

        <HeaderDSPMetrics />

        {onOpenShortcuts && (
          <button
            onClick={onOpenShortcuts}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900/80 hover:bg-slate-800 border border-white/10 text-slate-400 hover:text-white transition-all"
            title="Keyboard Shortcuts Guide (?)"
          >
            <Keyboard className="w-3.5 h-3.5 text-blue-400" />
            <span className="hidden md:inline text-[11px]">Hotkeys</span>
          </button>
        )}
      </div>
    </header>
  );
};
