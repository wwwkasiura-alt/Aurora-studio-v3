/**
 * Aurora Studio - AI Audio Master Control Panel
 * 
 * Displays:
 * 1. Live Continuous Audio Spectral Classifier (Bass-heavy, Bright, V-shaped, etc.)
 * 2. Dynamic Crest Factor & Headroom Health indicators
 * 3. Live 1-Second Rolling Average Metrics
 * 4. Auto-Adaptive DSP Enhancer (with hysteresis cooldown telemetry)
 * 5. One-Click Smart Suggestions (Bass Warmth, Air & Clarity, Transient Taming)
 */

import React, { useState, useEffect } from 'react';
import { aiAudioEngine, AIEngineMetrics } from '../../lib/AudioAnalysisEngine';
import { usePlayer } from '../../context/PlayerContext';
import { 
  Sparkles, 
  Cpu, 
  BrainCircuit, 
  Zap, 
  Activity, 
  CheckCircle2, 
  Clock, 
  SlidersHorizontal,
  ChevronRight,
  ShieldCheck,
  Flame,
  Volume2
} from 'lucide-react';

export const AIAudioPanel: React.FC = () => {
  const [metrics, setMetrics] = useState<AIEngineMetrics>(aiAudioEngine.getMetrics());
  const { isPlaying } = usePlayer();

  useEffect(() => {
    // Start AI engine loop when mounted
    aiAudioEngine.start();

    const unsubscribe = aiAudioEngine.subscribe((updated) => {
      setMetrics({ ...updated });
    });

    return () => {
      unsubscribe();
    };
  }, []);

  const snapshot = metrics.lastSnapshot;

  return (
    <div className="flex flex-col gap-6 p-6 rounded-2xl bg-gradient-to-b from-slate-900/90 via-slate-950/80 to-slate-950 border border-blue-500/20 shadow-2xl backdrop-blur-xl">
      {/* AI Master Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div className="flex items-center gap-3.5">
          <div className="relative p-3 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 shadow-xl shadow-blue-600/30 text-white">
            <BrainCircuit className="w-6 h-6 animate-pulse" />
            <span className="absolute -top-1 -right-1 flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
            </span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-white tracking-wide">AI Neural Mastering Assistant</h2>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/40">
                1000ms Rolling Loop
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Continuous multi-band spectral classification, dynamic crest tracking & automatic psychoacoustic balancing.
            </p>
          </div>
        </div>

        {/* Master Auto-Adaptive Toggle */}
        <div className="flex items-center gap-3 bg-slate-900/80 p-2 rounded-xl border border-white/10">
          <div className="flex flex-col text-right">
            <span className="text-xs font-bold text-slate-200">Auto-Adaptive DSP</span>
            <span className="text-[10px] text-slate-400 font-mono">
              {metrics.autoAdaptiveEnabled ? 'Active (5-Sample Avg)' : 'Manual Mode'}
            </span>
          </div>

          <button
            onClick={() => aiAudioEngine.setAutoAdaptive(!metrics.autoAdaptiveEnabled)}
            className={`w-12 h-6 rounded-full p-1 transition-colors ${
              metrics.autoAdaptiveEnabled ? 'bg-blue-600' : 'bg-slate-800'
            }`}
          >
            <div className={`w-4 h-4 rounded-full bg-white transition-transform ${
              metrics.autoAdaptiveEnabled ? 'translate-x-6' : 'translate-x-0'
            }`} />
          </button>
        </div>
      </div>

      {/* Real-time Spectral Classification & Dynamic State */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Metric 1: Spectral Character */}
        <div className="p-4 rounded-xl bg-slate-950/70 border border-white/10 flex flex-col gap-1.5">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Spectral Character</span>
          <span className="text-base font-bold text-blue-400 capitalize">
            {snapshot ? snapshot.spectralCharacter.replace('_', ' ') : 'Analyzing Audio...'}
          </span>
          <span className="text-[10px] text-slate-500 font-mono">
            Bass: {(metrics.rollingAverageBass * 100).toFixed(0)}% | Treble: {(metrics.rollingAverageTreble * 100).toFixed(0)}%
          </span>
        </div>

        {/* Metric 2: Dynamic Compression State */}
        <div className="p-4 rounded-xl bg-slate-950/70 border border-white/10 flex flex-col gap-1.5">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Dynamic State</span>
          <span className="text-base font-bold text-indigo-300 capitalize">
            {snapshot ? snapshot.dynamicState.replace('_', ' ') : 'Measuring...'}
          </span>
          <span className="text-[10px] text-slate-500 font-mono">
            Crest: {metrics.rollingAverageCrest > 0 ? `${metrics.rollingAverageCrest.toFixed(1)} dB` : '--'}
          </span>
        </div>

        {/* Metric 3: Headroom & Peak */}
        <div className="p-4 rounded-xl bg-slate-950/70 border border-white/10 flex flex-col gap-1.5">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Integrated RMS</span>
          <span className="text-base font-bold text-emerald-400">
            {metrics.rollingAverageRms > -90 ? `${metrics.rollingAverageRms.toFixed(1)} dB` : '-∞'}
          </span>
          <span className="text-[10px] text-slate-500 font-mono">
            True Peak: {metrics.rollingAveragePeak > -90 ? `${metrics.rollingAveragePeak.toFixed(1)} dB` : '-∞'}
          </span>
        </div>

        {/* Metric 4: AI Intensity Scaler */}
        <div className="p-4 rounded-xl bg-slate-950/70 border border-white/10 flex flex-col gap-2">
          <div className="flex justify-between items-center text-[11px]">
            <span className="font-semibold text-slate-400 uppercase">AI Boost Scaling</span>
            <span className="font-mono font-bold text-cyan-400">{metrics.enhancementLevel}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            step="5"
            value={metrics.enhancementLevel}
            onChange={(e) => aiAudioEngine.setEnhancementIntensity(parseInt(e.target.value) / 100)}
            className="w-full"
          />
        </div>
      </div>

      {/* Hysteresis Cooldown Indicators */}
      <div className="p-3.5 rounded-xl bg-slate-900/60 border border-white/5 flex items-center justify-between flex-wrap gap-2 text-xs font-mono text-slate-400">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-blue-400" />
          <span>Hysteresis Cooldowns:</span>
        </div>
        <div className="flex items-center gap-4">
          <span>Bass Shelf: <strong className="text-slate-200">{metrics.cooldowns.bassCooldownRemaining}s</strong></span>
          <span>Treble Air: <strong className="text-slate-200">{metrics.cooldowns.trebleCooldownRemaining}s</strong></span>
          <span>Compressor: <strong className="text-slate-200">{metrics.cooldowns.compressorCooldownRemaining}s</strong></span>
        </div>
      </div>

      {/* Smart Recommendations List */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-amber-400" />
            Active Psychoacoustic Recommendations
          </span>
          <span className="text-[11px] text-slate-500 font-mono">
            {metrics.activeRecommendations.length} available
          </span>
        </div>

        {metrics.activeRecommendations.length === 0 ? (
          <div className="p-6 rounded-xl bg-slate-950/40 border border-white/5 text-center text-xs text-slate-400">
            {isPlaying 
              ? 'Audio spectrum is harmonically balanced. No corrective DSP adjustments required.' 
              : 'Press play on any song in your library to start real-time AI mastering analysis.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {metrics.activeRecommendations.map((rec) => (
              <div
                key={rec.id}
                className="p-4 rounded-xl bg-slate-950/80 border border-white/10 flex flex-col justify-between gap-3 hover:border-blue-500/40 transition-all"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-blue-400" />
                      {rec.title}
                    </span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono uppercase ${
                      rec.severity === 'high' 
                        ? 'bg-red-500/20 text-red-300' 
                        : rec.severity === 'medium'
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-blue-500/20 text-blue-300'
                    }`}>
                      {rec.severity} priority
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">{rec.explanation}</p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-white/5">
                  <span className="text-[11px] font-mono text-cyan-300">
                    {rec.suggestedOffset.bassGainDb !== undefined && `Bass: +${rec.suggestedOffset.bassGainDb.toFixed(1)}dB `}
                    {rec.suggestedOffset.trebleGainDb !== undefined && `Treble: +${rec.suggestedOffset.trebleGainDb.toFixed(1)}dB `}
                    {rec.suggestedOffset.makeUpGainDb !== undefined && `Gain: +${rec.suggestedOffset.makeUpGainDb.toFixed(1)}dB`}
                  </span>

                  <button
                    onClick={() => aiAudioEngine.applyRecommendationManually(rec.id)}
                    disabled={rec.applied}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      rec.applied
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 cursor-default'
                        : 'bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-600/30'
                    }`}
                  >
                    {rec.applied ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Applied
                      </>
                    ) : (
                      <>
                        <Zap className="w-3.5 h-3.5" />
                        Apply Adjustment
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
