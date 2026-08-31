/**
 * Aurora Studio - AI Audio Engine
 * 
 * Continuous real-time audio analysis engine (1000ms loop, 5-sample rolling average).
 * Generates adaptive DSP recommendations and safe parameter adjustments:
 * - Bass & Treble shelf balance
 * - Compressor threshold & ratio compensation
 * - Make-up gain normalization
 * 
 * Rules enforced:
 * - Hysteresis cooldown timers on bass, treble, compressor, and global apply
 * - Never modifies 10-band EQ or one-time Loudness Normalization
 * - Safe make-up gain recommendations without forcing compression engagement
 */

import { audioEngine } from './AudioEngine';

export interface AIAnalysisSnapshot {
  timestamp: number;
  rmsLoudness: number;      // in dB (-90 to 0)
  peakLevel: number;        // in dB (-90 to 0)
  crestFactor: number;      // Peak - RMS in dB
  noiseFloor: number;       // in dB
  spectralBalance: {
    bassPower: number;      // 0 to 1
    midPower: number;       // 0 to 1
    treblePower: number;    // 0 to 1
    subBassPower: number;   // 0 to 1
    airPower: number;       // 0 to 1
  };
  dynamicState: 'heavy_compressed' | 'well_balanced' | 'wide_dynamic' | 'silent' | 'clipping_risk';
  spectralCharacter: 'bass_heavy' | 'treble_heavy' | 'mid_focused' | 'v_shaped' | 'neutral' | 'dark';
}

export interface AIRecommendation {
  id: string;
  category: 'bass' | 'treble' | 'compressor' | 'limiter' | 'makeup' | 'clarity';
  severity: 'low' | 'medium' | 'high';
  title: string;
  explanation: string;
  suggestedOffset: {
    bassGainDb?: number;
    trebleGainDb?: number;
    compressorRatio?: number;
    makeUpGainDb?: number;
  };
  canAutoApply: boolean;
  applied: boolean;
}

export interface AIEngineMetrics {
  isAnalyzing: boolean;
  autoAdaptiveEnabled: boolean;
  enhancementLevel: number; // 0 to 100%
  rollingAverageRms: number;
  rollingAveragePeak: number;
  rollingAverageCrest: number;
  rollingAverageBass: number;
  rollingAverageMid: number;
  rollingAverageTreble: number;
  lastSnapshot: AIAnalysisSnapshot | null;
  activeRecommendations: AIRecommendation[];
  cooldowns: {
    bassCooldownRemaining: number;
    trebleCooldownRemaining: number;
    compressorCooldownRemaining: number;
    globalCooldownRemaining: number;
  };
  totalAnalysesPerformed: number;
}

class AudioAnalysisEngine {
  private static instance: AudioAnalysisEngine;

  private isRunning = false;
  private autoAdaptive = true;
  private enhancementIntensity = 0.75; // 75% default intensity scaling

  // Rolling 5-sample buffer for metric stability
  private readonly ROLLING_WINDOW_SIZE = 5;
  private rmsBuffer: number[] = [];
  private peakBuffer: number[] = [];
  private crestBuffer: number[] = [];
  private bassBuffer: number[] = [];
  private midBuffer: number[] = [];
  private trebleBuffer: number[] = [];

  // Cooldown timers (in seconds)
  private readonly COOLDOWN_BASS_SEC = 4;
  private readonly COOLDOWN_TREBLE_SEC = 4;
  private readonly COOLDOWN_COMPRESSOR_SEC = 6;
  private readonly COOLDOWN_GLOBAL_SEC = 3;

  private lastBassChangeTime = 0;
  private lastTrebleChangeTime = 0;
  private lastCompressorChangeTime = 0;
  private lastGlobalApplyTime = 0;

  // Active AI offsets
  private currentBassOffset = 0;
  private currentTrebleOffset = 0;
  private currentCompressorOffset = 0;
  private currentMakeUpOffset = 0;

  private analysisIntervalTimer: NodeJS.Timeout | null = null;
  private lastSnapshot: AIAnalysisSnapshot | null = null;
  private recommendations: AIRecommendation[] = [];
  private analysisCounter = 0;
  private listeners: Set<(metrics: AIEngineMetrics) => void> = new Set();

  private constructor() {}

  public static getInstance(): AudioAnalysisEngine {
    if (!AudioAnalysisEngine.instance) {
      AudioAnalysisEngine.instance = new AudioAnalysisEngine();
    }
    return AudioAnalysisEngine.instance;
  }

  /**
   * Starts the 1000ms periodic audio analysis loop.
   */
  public start(): void {
    if (this.isRunning) return;
    this.isRunning = true;

    this.analysisIntervalTimer = setInterval(() => {
      this.performAnalysisCycle();
    }, 1000);
  }

  public stop(): void {
    if (this.analysisIntervalTimer) {
      clearInterval(this.analysisIntervalTimer);
      this.analysisIntervalTimer = null;
    }
    this.isRunning = false;
    this.notifyListeners();
  }

  public setAutoAdaptive(enabled: boolean): void {
    this.autoAdaptive = enabled;
    if (!enabled) {
      this.resetOffsets();
    }
    this.notifyListeners();
  }

  public setEnhancementIntensity(intensity: number): void {
    this.enhancementIntensity = Math.max(0, Math.min(1.0, intensity));
    this.notifyListeners();
  }

  public resetOffsets(): void {
    this.currentBassOffset = 0;
    this.currentTrebleOffset = 0;
    this.currentCompressorOffset = 0;
    this.currentMakeUpOffset = 0;
    audioEngine.setAIEnhancements(0, 0, 0, 0);
    this.notifyListeners();
  }

  /**
   * Main 1-second analysis execution loop with rolling window & hysteresis.
   */
  private performAnalysisCycle(): void {
    if (!audioEngine.isPlaying()) {
      return;
    }

    const freqData = audioEngine.getFrequencyData();
    const timeData = audioEngine.getTimeDomainData();

    if (!freqData || freqData.length === 0 || !timeData || timeData.length === 0) {
      return;
    }

    this.analysisCounter++;

    // 1. Calculate Instantaneous Sample Metrics
    let sumSquares = 0;
    let maxAbs = 0;
    for (let i = 0; i < timeData.length; i++) {
      const norm = (timeData[i] - 128) / 128;
      sumSquares += norm * norm;
      const absVal = Math.abs(norm);
      if (absVal > maxAbs) maxAbs = absVal;
    }

    const rawRms = Math.sqrt(sumSquares / timeData.length);
    const instantRms = rawRms > 0.0001 ? 20 * Math.log10(rawRms) : -90;
    const instantPeak = maxAbs > 0.0001 ? 20 * Math.log10(maxAbs) : -90;
    const instantCrest = Math.max(0, instantPeak - instantRms);

    // Frequency power bands
    const binCount = freqData.length;
    const subBassBins = Math.floor(binCount * 0.05); // ~0-200Hz
    const bassBins = Math.floor(binCount * 0.15);    // ~200-800Hz
    const midBins = Math.floor(binCount * 0.55);     // ~800-6kHz
    const airBins = Math.floor(binCount * 0.85);     // ~12kHz+

    const calcBandPower = (start: number, end: number) => {
      let sum = 0;
      for (let i = start; i < end; i++) sum += freqData[i];
      return end > start ? (sum / (end - start)) / 255 : 0;
    };

    const subBassPower = calcBandPower(0, subBassBins);
    const bassPower = calcBandPower(0, bassBins);
    const midPower = calcBandPower(bassBins, midBins);
    const treblePower = calcBandPower(midBins, binCount);
    const airPower = calcBandPower(airBins, binCount);

    // 2. Update Rolling 5-Sample Averaging Buffers
    this.updateRollingBuffer(this.rmsBuffer, instantRms);
    this.updateRollingBuffer(this.peakBuffer, instantPeak);
    this.updateRollingBuffer(this.crestBuffer, instantCrest);
    this.updateRollingBuffer(this.bassBuffer, bassPower);
    this.updateRollingBuffer(this.midBuffer, midPower);
    this.updateRollingBuffer(this.trebleBuffer, treblePower);

    const avgRms = this.getBufferAverage(this.rmsBuffer);
    const avgPeak = this.getBufferAverage(this.peakBuffer);
    const avgCrest = this.getBufferAverage(this.crestBuffer);
    const avgBass = this.getBufferAverage(this.bassBuffer);
    const avgMid = this.getBufferAverage(this.midBuffer);
    const avgTreble = this.getBufferAverage(this.trebleBuffer);

    // 3. Classify Dynamic State & Spectral Character
    let dynamicState: AIAnalysisSnapshot['dynamicState'] = 'well_balanced';
    if (avgRms < -45) dynamicState = 'silent';
    else if (avgPeak > -0.5) dynamicState = 'clipping_risk';
    else if (avgCrest < 5) dynamicState = 'heavy_compressed';
    else if (avgCrest > 14) dynamicState = 'wide_dynamic';

    let spectralCharacter: AIAnalysisSnapshot['spectralCharacter'] = 'neutral';
    if (avgBass > 0.55 && avgBass > avgTreble * 1.5) spectralCharacter = 'bass_heavy';
    else if (avgTreble > 0.55 && avgTreble > avgBass * 1.5) spectralCharacter = 'treble_heavy';
    else if (avgBass > 0.45 && avgTreble > 0.45 && avgMid < 0.3) spectralCharacter = 'v_shaped';
    else if (avgMid > avgBass * 1.3 && avgMid > avgTreble * 1.3) spectralCharacter = 'mid_focused';
    else if (avgTreble < 0.2 && avgBass > 0.35) spectralCharacter = 'dark';

    const snapshot: AIAnalysisSnapshot = {
      timestamp: Date.now(),
      rmsLoudness: avgRms,
      peakLevel: avgPeak,
      crestFactor: avgCrest,
      noiseFloor: avgRms < -50 ? avgRms : -65,
      spectralBalance: {
        bassPower: avgBass,
        midPower: avgMid,
        treblePower: avgTreble,
        subBassPower,
        airPower,
      },
      dynamicState,
      spectralCharacter,
    };

    this.lastSnapshot = snapshot;

    // 4. Generate Adaptive Recommendations
    this.generateRecommendations(snapshot);

    // 5. If Auto-Adaptive Mode is on, Apply with Hysteresis & Cooldowns
    if (this.autoAdaptive && dynamicState !== 'silent') {
      this.applyAdaptiveModulations(snapshot);
    }

    this.notifyListeners();
  }

  private generateRecommendations(snapshot: AIAnalysisSnapshot): void {
    const recs: AIRecommendation[] = [];
    const now = Date.now();

    // 1. Spectral Bass Enhancement / Correction
    if (snapshot.spectralCharacter === 'dark' || snapshot.spectralBalance.bassPower < 0.25) {
      recs.push({
        id: 'rec_bass_warmth',
        category: 'bass',
        severity: 'medium',
        title: 'Enhance Sub-Bass Warmth',
        explanation: 'The track demonstrates lean low-frequency content. A +2.5 dB boost at 80Hz will add analog foundation.',
        suggestedOffset: { bassGainDb: 2.5 * this.enhancementIntensity },
        canAutoApply: true,
        applied: this.autoAdaptive && this.currentBassOffset > 0,
      });
    } else if (snapshot.spectralCharacter === 'bass_heavy' && snapshot.spectralBalance.bassPower > 0.7) {
      recs.push({
        id: 'rec_bass_tame',
        category: 'bass',
        severity: 'low',
        title: 'Tame Boomy Sub-Bass',
        explanation: 'Heavy bass density detected. A gentle -1.5 dB attenuation cleans up low-end mud.',
        suggestedOffset: { bassGainDb: -1.5 * this.enhancementIntensity },
        canAutoApply: true,
        applied: this.autoAdaptive && this.currentBassOffset < 0,
      });
    }

    // 2. Treble & Air Openness
    if (snapshot.spectralBalance.treblePower < 0.22) {
      recs.push({
        id: 'rec_treble_air',
        category: 'treble',
        severity: 'medium',
        title: 'Open Up High-End Air & Sparkle',
        explanation: 'Muffled or dull upper harmonics detected. Applying +2.0 dB at 8kHz enhances clarity and stereo openness.',
        suggestedOffset: { trebleGainDb: 2.0 * this.enhancementIntensity },
        canAutoApply: true,
        applied: this.autoAdaptive && this.currentTrebleOffset > 0,
      });
    }

    // 3. Dynamic Range & Compression
    if (snapshot.dynamicState === 'wide_dynamic') {
      recs.push({
        id: 'rec_compressor_tame',
        category: 'compressor',
        severity: 'low',
        title: 'Smooth Dynamic Transients',
        explanation: 'Large dynamic spikes detected (Crest Factor > 14dB). Gentle compression ratio increase stabilizes loudness.',
        suggestedOffset: { compressorRatio: 2.5 },
        canAutoApply: true,
        applied: this.autoAdaptive && this.currentCompressorOffset > 0,
      });
    }

    // 4. Make-Up Gain Compensation
    if (snapshot.rmsLoudness < -22 && snapshot.peakLevel < -6) {
      recs.push({
        id: 'rec_makeup_boost',
        category: 'makeup',
        severity: 'medium',
        title: 'Loudness Headroom Recovery',
        explanation: 'Audio has +4dB available headroom without risk of clipping. Safe make-up gain recommended.',
        suggestedOffset: { makeUpGainDb: 3.0 * this.enhancementIntensity },
        canAutoApply: true,
        applied: this.autoAdaptive && this.currentMakeUpOffset > 0,
      });
    }

    this.recommendations = recs;
  }

  /**
   * Evaluates hysteresis timers and writes smoothly to audio graph nodes.
   */
  private applyAdaptiveModulations(snapshot: AIAnalysisSnapshot): void {
    const now = Date.now() / 1000;

    // Check global apply cooldown
    if (now - this.lastGlobalApplyTime < this.COOLDOWN_GLOBAL_SEC) {
      return;
    }

    let modified = false;

    // 1. Adaptive Bass Modulation with Hysteresis
    if (now - this.lastBassChangeTime >= this.COOLDOWN_BASS_SEC) {
      let targetBassOffset = 0;
      if (snapshot.spectralBalance.bassPower < 0.25) {
        targetBassOffset = 2.5 * this.enhancementIntensity;
      } else if (snapshot.spectralCharacter === 'bass_heavy' && snapshot.spectralBalance.bassPower > 0.7) {
        targetBassOffset = -1.5 * this.enhancementIntensity;
      }

      if (Math.abs(targetBassOffset - this.currentBassOffset) > 0.4) {
        this.currentBassOffset = targetBassOffset;
        this.lastBassChangeTime = now;
        modified = true;
      }
    }

    // 2. Adaptive Treble Modulation with Hysteresis
    if (now - this.lastTrebleChangeTime >= this.COOLDOWN_TREBLE_SEC) {
      let targetTrebleOffset = 0;
      if (snapshot.spectralBalance.treblePower < 0.22) {
        targetTrebleOffset = 2.0 * this.enhancementIntensity;
      }

      if (Math.abs(targetTrebleOffset - this.currentTrebleOffset) > 0.4) {
        this.currentTrebleOffset = targetTrebleOffset;
        this.lastTrebleChangeTime = now;
        modified = true;
      }
    }

    // 3. Make-Up Gain Compensation (never forces compressor on)
    if (snapshot.rmsLoudness < -22 && snapshot.peakLevel < -6) {
      const targetMakeUp = Math.min(4.0, ((-18 - snapshot.rmsLoudness) * 0.5) * this.enhancementIntensity);
      if (Math.abs(targetMakeUp - this.currentMakeUpOffset) > 0.5) {
        this.currentMakeUpOffset = targetMakeUp;
        modified = true;
      }
    } else if (this.currentMakeUpOffset > 0) {
      this.currentMakeUpOffset = 0;
      modified = true;
    }

    if (modified) {
      this.lastGlobalApplyTime = now;
      audioEngine.setAIEnhancements(
        this.currentBassOffset,
        this.currentTrebleOffset,
        this.currentCompressorOffset,
        this.currentMakeUpOffset
      );
    }
  }

  public applyRecommendationManually(recId: string): void {
    const rec = this.recommendations.find((r) => r.id === recId);
    if (!rec) return;

    if (rec.suggestedOffset.bassGainDb !== undefined) {
      this.currentBassOffset = rec.suggestedOffset.bassGainDb;
    }
    if (rec.suggestedOffset.trebleGainDb !== undefined) {
      this.currentTrebleOffset = rec.suggestedOffset.trebleGainDb;
    }
    if (rec.suggestedOffset.compressorRatio !== undefined) {
      this.currentCompressorOffset = rec.suggestedOffset.compressorRatio;
    }
    if (rec.suggestedOffset.makeUpGainDb !== undefined) {
      this.currentMakeUpOffset = rec.suggestedOffset.makeUpGainDb;
    }

    audioEngine.setAIEnhancements(
      this.currentBassOffset,
      this.currentTrebleOffset,
      this.currentCompressorOffset,
      this.currentMakeUpOffset
    );

    rec.applied = true;
    this.notifyListeners();
  }

  public getMetrics(): AIEngineMetrics {
    const now = Date.now() / 1000;
    return {
      isAnalyzing: this.isRunning,
      autoAdaptiveEnabled: this.autoAdaptive,
      enhancementLevel: Math.round(this.enhancementIntensity * 100),
      rollingAverageRms: this.getBufferAverage(this.rmsBuffer),
      rollingAveragePeak: this.getBufferAverage(this.peakBuffer),
      rollingAverageCrest: this.getBufferAverage(this.crestBuffer),
      rollingAverageBass: this.getBufferAverage(this.bassBuffer),
      rollingAverageMid: this.getBufferAverage(this.midBuffer),
      rollingAverageTreble: this.getBufferAverage(this.trebleBuffer),
      lastSnapshot: this.lastSnapshot,
      activeRecommendations: [...this.recommendations],
      cooldowns: {
        bassCooldownRemaining: Math.max(0, Math.ceil(this.COOLDOWN_BASS_SEC - (now - this.lastBassChangeTime))),
        trebleCooldownRemaining: Math.max(0, Math.ceil(this.COOLDOWN_TREBLE_SEC - (now - this.lastTrebleChangeTime))),
        compressorCooldownRemaining: Math.max(0, Math.ceil(this.COOLDOWN_COMPRESSOR_SEC - (now - this.lastCompressorChangeTime))),
        globalCooldownRemaining: Math.max(0, Math.ceil(this.COOLDOWN_GLOBAL_SEC - (now - this.lastGlobalApplyTime))),
      },
      totalAnalysesPerformed: this.analysisCounter,
    };
  }

  public subscribe(listener: (metrics: AIEngineMetrics) => void): () => void {
    this.listeners.add(listener);
    listener(this.getMetrics());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notifyListeners(): void {
    const metrics = this.getMetrics();
    this.listeners.forEach((l) => l(metrics));
  }

  private updateRollingBuffer(buffer: number[], newValue: number): void {
    buffer.push(newValue);
    if (buffer.length > this.ROLLING_WINDOW_SIZE) {
      buffer.shift();
    }
  }

  private getBufferAverage(buffer: number[]): number {
    if (buffer.length === 0) return 0;
    const sum = buffer.reduce((acc, v) => acc + v, 0);
    return sum / buffer.length;
  }
}

export const aiAudioEngine = AudioAnalysisEngine.getInstance();
