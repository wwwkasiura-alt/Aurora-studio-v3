/**
 * Aurora Studio - Streamlined DSP Studio with Fixed Preset List (Lark Player & Spotify Style)
 * 
 * Simplified layout:
 * - 15 Fixed Calibrated Equalizer Presets + Bass & Treble Knobs
 * - Clean 10-Band EQ Faders
 * - 60 FPS Visualizer Stage
 * - No cluttered custom tabs / experimental submenus (JSON import/export and Battery Saver cleanly moved to Settings)
 */

import React, { useState, useEffect } from 'react';
import { usePlayer } from '../../context/PlayerContext';
import { EQ_FREQUENCIES, audioEngine } from '../../lib/AudioEngine';
import { STUDIO_EQ_PRESETS } from '../../lib/EqualizerPresets';
import { StudioVisualizer } from './StudioVisualizer';

const AIEnhancementOffsetsGrid: React.FC = () => {
  const [offsets, setOffsets] = useState(() => audioEngine.getDSPSettings().aiEnhancement);

  useEffect(() => {
    const timer = setInterval(() => {
      setOffsets(audioEngine.getDSPSettings().aiEnhancement);
    }, 300);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="grid grid-cols-4 gap-2 pt-2 border-t border-white/5">
      <div className="p-2 rounded-lg bg-black/40 flex flex-col items-center justify-center border border-white/5">
        <span className="text-[10px] text-slate-400 font-semibold mb-0.5">Bass AI</span>
        <span className="text-xs font-mono font-bold text-fuchsia-400">
          {offsets.bassGainOffset > 0 ? '+' : ''}{offsets.bassGainOffset.toFixed(1)} dB
        </span>
      </div>
      <div className="p-2 rounded-lg bg-black/40 flex flex-col items-center justify-center border border-white/5">
        <span className="text-[10px] text-slate-400 font-semibold mb-0.5">Treble AI</span>
        <span className="text-xs font-mono font-bold text-fuchsia-400">
          {offsets.trebleGainOffset > 0 ? '+' : ''}{offsets.trebleGainOffset.toFixed(1)} dB
        </span>
      </div>
      <div className="p-2 rounded-lg bg-black/40 flex flex-col items-center justify-center border border-white/5">
        <span className="text-[10px] text-slate-400 font-semibold mb-0.5">Comp Ratio</span>
        <span className="text-xs font-mono font-bold text-fuchsia-400">
          +{offsets.compressorRatioOffset.toFixed(1)}
        </span>
      </div>
      <div className="p-2 rounded-lg bg-black/40 flex flex-col items-center justify-center border border-white/5">
        <span className="text-[10px] text-slate-400 font-semibold mb-0.5">Make-Up</span>
        <span className="text-xs font-mono font-bold text-fuchsia-400">
          {offsets.makeUpGainOffset > 0 ? '+' : ''}{offsets.makeUpGainOffset.toFixed(1)} dB
        </span>
      </div>
    </div>
  );
};
import { 
  Sliders, 
  Volume2, 
  Zap, 
  RotateCcw, 
  ShieldCheck, 
  Sparkles,
  Check,
  Disc3,
  Headphones,
  Mic,
  MicOff
} from 'lucide-react';

export const DSPStudio: React.FC = () => {
  const {
    dspSettings,
    setBassBoost,
    setTrebleBoost,
    setEQBandGain,
    setEQBands,
    setEQBypass,
    resetDSPToDefault,
    setAIEnhancementEnabled,
    toggleDolbyAtmos,
    setDolbyAtmos,
    toggleKaraokeMode,
    currentTheme,
  } = usePlayer();

  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const categories = ['All', 'Electronic & Bass', 'Urban & Pop', 'Acoustic & Classical', 'Rock & Metal', 'Reference & Specialty'];

  const filteredPresets = STUDIO_EQ_PRESETS.filter((p) => {
    if (selectedCategory === 'All') return true;
    return p.category === selectedCategory;
  });

  return (
    <div className="flex flex-col gap-6 p-4 md:p-6 max-w-7xl mx-auto pb-32">
      {/* Studio Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-blue-950/40 via-indigo-950/30 to-slate-900/50 border border-white/10 backdrop-blur-xl">
        <div className="flex items-center gap-3.5">
          <div 
            className="p-3 rounded-xl border text-white shadow-lg"
            style={{ 
              backgroundColor: `${currentTheme.accent}25`, 
              borderColor: `${currentTheme.accent}50` 
            }}
          >
            <Sliders className="w-6 h-6" style={{ color: currentTheme.accent }} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white tracking-wide flex items-center gap-2">
              Sound Quality & Equalizer
              <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                Lark + Spotify Audio Engine
              </span>
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Fixed calibrated presets & studio 10-band equalizer with 64-bit lossless float processing.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {/* EQ Bypass Toggle */}
          <button
            onClick={() => setEQBypass(!dspSettings.eq.bypass)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
              !dspSettings.eq.bypass
                ? 'text-white border-transparent shadow-lg'
                : 'bg-slate-800 text-slate-400 border-white/10 hover:text-white'
            }`}
            style={
              !dspSettings.eq.bypass
                ? {
                    backgroundColor: currentTheme.accent,
                    boxShadow: `0 0 16px ${currentTheme.glow}`,
                  }
                : undefined
            }
          >
            EQ: {!dspSettings.eq.bypass ? 'ON' : 'BYPASS'}
          </button>

          <button
            onClick={resetDSPToDefault}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-800/80 hover:bg-slate-700/80 text-slate-300 border border-white/10 transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* AI Audio Engine Toggle & Status */}
      <div className="p-4 rounded-2xl bg-slate-900/60 border border-white/10 backdrop-blur-xl flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-gradient-to-br from-fuchsia-500 to-purple-600 text-white shadow-lg shadow-fuchsia-500/20">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">AI Audio Enhancement Engine</h2>
              <p className="text-[11px] text-slate-400">Real-time spectral analysis & automatic master bus adjustments.</p>
            </div>
          </div>
          <button
            onClick={() => setAIEnhancementEnabled(!dspSettings.aiEnhancement.enabled)}
            className={`w-12 h-6 rounded-full p-1 transition-colors ${
              dspSettings.aiEnhancement.enabled ? 'bg-fuchsia-600' : 'bg-slate-800'
            }`}
          >
            <div className={`w-4 h-4 rounded-full bg-white transition-transform ${
              dspSettings.aiEnhancement.enabled ? 'translate-x-6' : 'translate-x-0'
            }`} />
          </button>
        </div>

        {dspSettings.aiEnhancement.enabled && (
          <AIEnhancementOffsetsGrid />
        )}
      </div>

      {/* Embedded Real-time 60 FPS Visualizer */}
      <StudioVisualizer height={240} />

      {/* Quick Bass & Treble Knobs / Boosters */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Bass Boost */}
        <div className="p-5 rounded-2xl bg-slate-900/60 border border-white/10 backdrop-blur-xl flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div 
                className="p-2 rounded-lg"
                style={{ backgroundColor: `${currentTheme.accent}20`, color: currentTheme.accent }}
              >
                <Zap className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Super Bass Boost (80Hz)</h3>
                <span className="text-[11px] text-slate-400">Deep resonant low-end punch</span>
              </div>
            </div>
            <span className="text-sm font-mono font-bold" style={{ color: currentTheme.accent }}>
              +{dspSettings.bassBoost.gainDb.toFixed(1)} dB
            </span>
          </div>

          <input
            type="range"
            min="0"
            max="12"
            step="0.5"
            value={dspSettings.bassBoost.gainDb}
            onChange={(e) => setBassBoost(true, parseFloat(e.target.value))}
            className="w-full h-2 rounded-lg cursor-pointer"
            style={{ accentColor: currentTheme.accent }}
          />
        </div>

        {/* Treble Boost */}
        <div className="p-5 rounded-2xl bg-slate-900/60 border border-white/10 backdrop-blur-xl flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div 
                className="p-2 rounded-lg"
                style={{ backgroundColor: `${currentTheme.accent}20`, color: currentTheme.accent }}
              >
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Vocal & Treble Clarity (8kHz)</h3>
                <span className="text-[11px] text-slate-400">Crisp acoustic high-frequency presence</span>
              </div>
            </div>
            <span className="text-sm font-mono font-bold" style={{ color: currentTheme.accent }}>
              +{dspSettings.trebleBoost.gainDb.toFixed(1)} dB
            </span>
          </div>

          <input
            type="range"
            min="0"
            max="12"
            step="0.5"
            value={dspSettings.trebleBoost.gainDb}
            onChange={(e) => setTrebleBoost(true, parseFloat(e.target.value))}
            className="w-full h-2 rounded-lg cursor-pointer"
            style={{ accentColor: currentTheme.accent }}
          />
        </div>

        {/* Dolby Atmos Spatial Surround */}
        <div className="p-5 rounded-2xl bg-slate-900/60 border border-white/10 backdrop-blur-xl flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className={`p-2 rounded-lg ${dspSettings.dolbyAtmos?.enabled ? 'bg-indigo-500/20 text-indigo-300' : 'bg-white/5 text-slate-400'}`}>
                <Headphones className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Dolby Atmos Spatial 3D</h3>
                <span className="text-[11px] text-slate-400">Haas crossfeed binaural soundstage</span>
              </div>
            </div>
            <button
              onClick={toggleDolbyAtmos}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                dspSettings.dolbyAtmos?.enabled
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {dspSettings.dolbyAtmos?.enabled ? 'ON' : 'OFF'}
            </button>
          </div>

          {dspSettings.dolbyAtmos?.enabled && (
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/5">
              <span className="text-xs text-slate-400">Soundstage Width:</span>
              <div className="flex items-center gap-1 font-mono text-[10px]">
                {[1.4, 1.8, 2.2].map((w) => (
                  <button
                    key={w}
                    onClick={() => setDolbyAtmos(true, { spatialWidth: w })}
                    className={`px-2 py-1 rounded-md transition-all ${
                      Math.abs((dspSettings.dolbyAtmos?.spatialWidth ?? 1.8) - w) < 0.1
                        ? 'bg-indigo-600 text-white font-bold'
                        : 'bg-white/5 text-slate-400 hover:text-white'
                    }`}
                  >
                    {w === 1.4 ? 'Studio' : w === 1.8 ? 'Cinema' : 'Wide'}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Karaoke Vocal Removal Toggle */}
        <div className="p-5 rounded-2xl bg-slate-900/60 border border-white/10 backdrop-blur-xl flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className={`p-2 rounded-lg ${dspSettings.karaokeMode?.enabled ? 'bg-rose-500/20 text-rose-300' : 'bg-white/5 text-slate-400'}`}>
                {dspSettings.karaokeMode?.enabled ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Karaoke Vocal Cut</h3>
                <span className="text-[11px] text-slate-400">Real-time M/S center vocal cancellation</span>
              </div>
            </div>
            <button
              onClick={toggleKaraokeMode}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                dspSettings.karaokeMode?.enabled
                  ? 'bg-rose-600 text-white shadow-lg shadow-rose-600/30'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {dspSettings.karaokeMode?.enabled ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-white/5 text-xs text-slate-400">
            <span>Center Lead Vocal Removal</span>
            <span className="font-mono text-[10px] text-rose-300">
              {dspSettings.karaokeMode?.enabled ? 'Active (-18dB notch)' : 'Disabled (Full Mix)'}
            </span>
          </div>
        </div>
      </div>

      {/* 10-Band Studio Equalizer Faders (Vertical & Horizontally Scrollable) */}
      <div className="p-5 md:p-6 rounded-2xl bg-slate-900/60 border border-white/10 backdrop-blur-xl flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5" style={{ color: currentTheme.accent }} />
            <h2 className="text-base font-bold text-white">10-Band Precision Equalizer</h2>
          </div>
          <span className="text-xs font-mono text-slate-400 flex items-center gap-1.5">
            Active Preset:
            <span 
              className="font-bold uppercase px-2 py-0.5 rounded bg-white/5 border border-white/10"
              style={{ color: currentTheme.accent }}
            >
              {dspSettings.eq.presetId}
            </span>
          </span>
        </div>

        {/* Scrollable Container with All 10 Vertical Band Faders */}
        <div className="w-full overflow-x-auto pb-3 pt-2 scrollbar-thin">
          <div className="flex items-center justify-between min-w-[700px] gap-3 sm:gap-4 px-1">
            {EQ_FREQUENCIES.map((freq, index) => {
              const gain = dspSettings.eq.bands[index] || 0;
              const label = freq < 1000 ? `${freq}Hz` : `${freq / 1000}kHz`;

              return (
                <div 
                  key={freq} 
                  className="flex-1 flex flex-col items-center gap-2.5 p-3 rounded-xl bg-slate-950/70 border border-white/5 hover:border-white/15 transition-all shadow-md group"
                >
                  <span 
                    className="text-[11px] font-mono font-bold transition-colors"
                    style={{ color: gain !== 0 ? currentTheme.accent : '#94a3b8' }}
                  >
                    {gain > 0 ? `+${gain.toFixed(1)}` : gain.toFixed(1)}
                  </span>

                  <div className="h-44 flex items-center justify-center py-2 relative">
                    <input
                      type="range"
                      min="-12"
                      max="12"
                      step="0.5"
                      value={gain}
                      disabled={dspSettings.eq.bypass}
                      onChange={(e) => setEQBandGain(index, parseFloat(e.target.value))}
                      className="slider-vertical h-36 cursor-pointer"
                      style={{ accentColor: currentTheme.accent }}
                    />
                  </div>

                  <span className="text-[11px] font-mono text-slate-300 font-bold tracking-tight">
                    {label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Fixed Presets List (15 Calibrated Studio Presets - Compact & Scrollable) */}
      <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/60 border border-white/10 backdrop-blur-xl flex flex-col gap-3">
        <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4" style={{ color: currentTheme.accent }} />
            <h2 className="text-sm font-bold text-white">Fixed Equalizer Presets</h2>
          </div>
          <span className="text-[11px] font-mono text-slate-400">15 Acoustic Profiles</span>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
          {categories.map((cat) => {
            const isCatSelected = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-all ${
                  isCatSelected
                    ? 'text-white shadow-md'
                    : 'bg-slate-950/60 text-slate-400 hover:text-white border border-white/5'
                }`}
                style={
                  isCatSelected
                    ? {
                        backgroundColor: currentTheme.accent,
                        boxShadow: `0 2px 10px ${currentTheme.glow}`,
                      }
                    : undefined
                }
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Compact & Scrollable Presets Grid / Container */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 max-h-[210px] overflow-y-auto pr-1 scrollbar-thin">
          {filteredPresets.map((preset) => {
            const isSelected = dspSettings.eq.presetId === preset.id;

            return (
              <div
                key={preset.id}
                onClick={() => setEQBands(preset.bands, preset.id)}
                className={`p-3 rounded-xl border cursor-pointer flex flex-col justify-between gap-2 transition-all duration-200 ${
                  isSelected
                    ? 'shadow-lg'
                    : 'bg-slate-950/60 border-white/10 hover:border-white/25 hover:bg-slate-900/60'
                }`}
                style={
                  isSelected
                    ? {
                        backgroundColor: `${currentTheme.accent}18`,
                        borderColor: currentTheme.accent,
                        boxShadow: `0 0 14px ${currentTheme.glow}`,
                      }
                    : undefined
                }
              >
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span 
                        className="w-2 h-2 rounded-full flex-shrink-0" 
                        style={{ backgroundColor: isSelected ? currentTheme.accent : preset.color }} 
                      />
                      <span className="text-xs font-bold text-white truncate">{preset.name}</span>
                    </div>
                    {isSelected && <Check className="w-3.5 h-3.5 flex-shrink-0 text-white" style={{ color: currentTheme.accent }} />}
                  </div>

                  <p className="text-[10px] text-slate-400 line-clamp-1 leading-tight">
                    {preset.targetGenre} • {preset.description}
                  </p>
                </div>

                {/* Micro EQ Visual Curve Sparkline */}
                <div className="flex items-end gap-0.5 h-4 pt-0.5 px-1 bg-slate-900/80 rounded border border-white/5">
                  {preset.bands.map((val, idx) => {
                    const barHeight = Math.max(2, ((val + 12) / 24) * 14);
                    return (
                      <div
                        key={idx}
                        className="flex-1 rounded-t-sm transition-all"
                        style={{
                          height: `${barHeight}px`,
                          backgroundColor: isSelected ? currentTheme.accent : preset.color,
                          opacity: isSelected ? 1.0 : 0.6,
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
