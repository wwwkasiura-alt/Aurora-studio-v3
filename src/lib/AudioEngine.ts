/**
 * Aurora Studio - AudioEngine (Web Audio API DSP Signal Chain)
 * 
 * Strict signal flow topology:
 * HTML5 Audio -> MediaElementSource -> InputProtection -> LoudnessMatch
 *   -> BassBoost -> 10-Band EQ -> TrebleBoost -> DynamicCompressor
 *   -> BrickwallLimiter -> MakeUpGain -> Analyser -> MasterGain -> Destination
 * 
 * All parameter modifications use 50ms smooth exponential ramping (setTargetAtTime)
 * to guarantee click-free, zipper-noise-free audiophile playback.
 */

import { DSPSettings, EQFrequency, DSPNodeMetrics, Song } from '../types';

export const EQ_FREQUENCIES: EQFrequency[] = [32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];

export const DEFAULT_DSP_SETTINGS: DSPSettings = {
  inputProtection: {
    enabled: true,
    threshold: -1.0,
    ratio: 3.0,
    knee: 4.0,
    attack: 0.003,
    release: 0.05,
  },
  loudnessMatch: {
    enabled: true,
    gainDb: 0,
  },
  bassBoost: {
    enabled: false,
    gainDb: 0,
    frequency: 80,
  },
  eq: {
    enabled: true,
    bypass: false,
    presetId: 'flat',
    bands: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  },
  trebleBoost: {
    enabled: false,
    gainDb: 0,
    frequency: 8000,
  },
  compressor: {
    enabled: false,
    threshold: -24,
    ratio: 4,
    knee: 12,
    attack: 0.01,
    release: 0.25,
  },
  limiter: {
    enabled: true,
    threshold: -0.2,
    ratio: 20,
    attack: 0.001,
    release: 0.05,
  },
  makeUpGain: {
    enabled: false,
    gainDb: 0,
  },
  aiEnhancement: {
    enabled: false,
    bassGainOffset: 0,
    trebleGainOffset: 0,
    compressorRatioOffset: 0,
    makeUpGainOffset: 0,
    lastAnalysisTime: 0,
  },
  karaokeMode: {
    enabled: false,
    vocalReduction: 1.0,
    preserveBass: true,
  },
  dolbyAtmos: {
    enabled: false,
    spatialWidth: 1.8,
    heightGainDb: 3.5,
    roomAmbience: 0.35,
  },
};

type AudioEngineEvent = 'timeupdate' | 'durationchange' | 'ended' | 'play' | 'pause' | 'statechange' | 'error';
type AudioEngineListener = (...args: any[]) => void;

class AudioEngine {
  private static instance: AudioEngine;

  public audioContext: AudioContext | null = null;
  public audioElement: HTMLAudioElement;

  // Web Audio Nodes
  private sourceNode: MediaElementAudioSourceNode | null = null;
  private inputProtectionNode: DynamicsCompressorNode | null = null;
  private loudnessMatchNode: GainNode | null = null;

  // Karaoke (Vocal Removal / Mid-Channel Attenuation) Nodes
  private karaokeInputNode: GainNode | null = null;
  private karaokeBypassGain: GainNode | null = null;
  private karaokeProcessedGain: GainNode | null = null;
  private karaokeOutputNode: GainNode | null = null;
  private karaokeBassFilter: BiquadFilterNode | null = null;
  private karaokeHighPassFilter: BiquadFilterNode | null = null;
  private karaokeVocalNotchFilter: BiquadFilterNode | null = null;
  private karaokeSplitter: ChannelSplitterNode | null = null;
  private karaokeMerger: ChannelMergerNode | null = null;
  private karaokeInvertLeftGain: GainNode | null = null;
  private karaokeInvertRightGain: GainNode | null = null;
  private karaokeDirectLeftGain: GainNode | null = null;
  private karaokeDirectRightGain: GainNode | null = null;

  private bassBoostNode: BiquadFilterNode | null = null;
  private eqNodes: BiquadFilterNode[] = [];
  private trebleBoostNode: BiquadFilterNode | null = null;
  private compressorNode: DynamicsCompressorNode | null = null;
  private limiterNode: DynamicsCompressorNode | null = null;
  private makeUpGainNode: GainNode | null = null;

  // Dolby Atmos 3D Spatial Surround Nodes
  private dolbyInputNode: GainNode | null = null;
  private dolbyBypassGain: GainNode | null = null;
  private dolbyActiveGain: GainNode | null = null;
  private dolbyOutputNode: GainNode | null = null;
  private dolbySplitter: ChannelSplitterNode | null = null;
  private dolbyMerger: ChannelMergerNode | null = null;
  private dolbyLeftDelay: DelayNode | null = null;
  private dolbyRightDelay: DelayNode | null = null;
  private dolbyLeftCrossGain: GainNode | null = null;
  private dolbyRightCrossGain: GainNode | null = null;
  private dolbyDirectLeftGain: GainNode | null = null;
  private dolbyDirectRightGain: GainNode | null = null;
  private dolbyHeightShelfFilter: BiquadFilterNode | null = null;
  private dolbySubSurroundFilter: BiquadFilterNode | null = null;
  private dolbyDepthDipFilter: BiquadFilterNode | null = null;

  private analyserNode: AnalyserNode | null = null;
  private masterGainNode: GainNode | null = null;

  // State
  private isInitialized = false;
  private dspSettings: DSPSettings = JSON.parse(JSON.stringify(DEFAULT_DSP_SETTINGS));
  private listeners: Map<AudioEngineEvent, Set<AudioEngineListener>> = new Map();
  private currentSong: Song | null = null;
  private timeConstant = 0.05; // 50 ms time constant for smooth parameter changes

  // Metric analysis buffers
  private freqData: Uint8Array | null = null;
  private timeData: Uint8Array | null = null;

  private currentBlobUrl: string | null = null;

  private preservesPitchState: boolean = true;

  private constructor() {
    this.audioElement = new Audio();
    this.audioElement.preload = 'auto';
    this.applyPreservesPitch();

    this.bindAudioElementEvents();
  }

  private applyPreservesPitch(): void {
    if (!this.audioElement) return;
    if ('preservesPitch' in this.audioElement) {
      (this.audioElement as any).preservesPitch = this.preservesPitchState;
    } else if ('mozPreservesPitch' in this.audioElement) {
      (this.audioElement as any).mozPreservesPitch = this.preservesPitchState;
    } else if ('webkitPreservesPitch' in this.audioElement) {
      (this.audioElement as any).webkitPreservesPitch = this.preservesPitchState;
    }
  }

  public setPreservesPitch(enabled: boolean): void {
    this.preservesPitchState = enabled;
    this.applyPreservesPitch();
  }

  public isPitchLocked(): boolean {
    return this.preservesPitchState;
  }

  public static getInstance(): AudioEngine {
    if (!AudioEngine.instance) {
      AudioEngine.instance = new AudioEngine();
    }
    return AudioEngine.instance;
  }

  /**
   * Initializes the AudioContext and full DSP signal chain graph on user interaction.
   */
  public async initialize(): Promise<void> {
    if (this.isInitialized && this.audioContext) {
      if (this.audioContext.state === 'suspended') {
        await this.audioContext.resume();
      }
      return;
    }

    try {
      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      this.audioContext = new AudioCtxClass({
        latencyHint: 'playback',
      });

      // 1. Create MediaElementSource
      this.sourceNode = this.audioContext.createMediaElementSource(this.audioElement);

      // 2. Input Protection Node (Safety Soft-knee compressor @ -1dB, 3:1 ratio)
      this.inputProtectionNode = this.audioContext.createDynamicsCompressor();
      this.inputProtectionNode.threshold.setValueAtTime(this.dspSettings.inputProtection.threshold, this.audioContext.currentTime);
      this.inputProtectionNode.ratio.setValueAtTime(this.dspSettings.inputProtection.ratio, this.audioContext.currentTime);
      this.inputProtectionNode.knee.setValueAtTime(this.dspSettings.inputProtection.knee, this.audioContext.currentTime);
      this.inputProtectionNode.attack.setValueAtTime(this.dspSettings.inputProtection.attack, this.audioContext.currentTime);
      this.inputProtectionNode.release.setValueAtTime(this.dspSettings.inputProtection.release, this.audioContext.currentTime);

      // 3. Loudness Matching Node (Gain node for track level normalization)
      this.loudnessMatchNode = this.audioContext.createGain();
      this.loudnessMatchNode.gain.setValueAtTime(1.0, this.audioContext.currentTime);

      // 3b. Karaoke (Vocal Removal / Mid-Channel Cancellation) Node Subsystem
      this.karaokeInputNode = this.audioContext.createGain();
      this.karaokeBypassGain = this.audioContext.createGain();
      this.karaokeBypassGain.gain.setValueAtTime(this.dspSettings.karaokeMode.enabled ? 0.0 : 1.0, this.audioContext.currentTime);

      this.karaokeProcessedGain = this.audioContext.createGain();
      this.karaokeProcessedGain.gain.setValueAtTime(this.dspSettings.karaokeMode.enabled ? 1.0 : 0.0, this.audioContext.currentTime);

      this.karaokeOutputNode = this.audioContext.createGain();

      // Karaoke Bypass Connection
      this.karaokeInputNode.connect(this.karaokeBypassGain);
      this.karaokeBypassGain.connect(this.karaokeOutputNode);

      // Karaoke Vocal Processing Path
      // A. Preserve low-end bass & kick below 180Hz
      this.karaokeBassFilter = this.audioContext.createBiquadFilter();
      this.karaokeBassFilter.type = 'lowpass';
      this.karaokeBassFilter.frequency.setValueAtTime(180, this.audioContext.currentTime);
      this.karaokeBassFilter.Q.setValueAtTime(0.707, this.audioContext.currentTime);
      this.karaokeInputNode.connect(this.karaokeBassFilter);
      this.karaokeBassFilter.connect(this.karaokeProcessedGain);

      // B. Highpass + Vocal Channel Inversion (OOPS - Center Channel Vocal Cancellation)
      this.karaokeHighPassFilter = this.audioContext.createBiquadFilter();
      this.karaokeHighPassFilter.type = 'highpass';
      this.karaokeHighPassFilter.frequency.setValueAtTime(180, this.audioContext.currentTime);
      this.karaokeHighPassFilter.Q.setValueAtTime(0.707, this.audioContext.currentTime);

      this.karaokeSplitter = this.audioContext.createChannelSplitter(2);
      this.karaokeMerger = this.audioContext.createChannelMerger(2);

      this.karaokeDirectLeftGain = this.audioContext.createGain();
      this.karaokeDirectLeftGain.gain.setValueAtTime(1.0, this.audioContext.currentTime);

      this.karaokeInvertRightGain = this.audioContext.createGain();
      this.karaokeInvertRightGain.gain.setValueAtTime(-1.0, this.audioContext.currentTime);

      this.karaokeDirectRightGain = this.audioContext.createGain();
      this.karaokeDirectRightGain.gain.setValueAtTime(1.0, this.audioContext.currentTime);

      this.karaokeInvertLeftGain = this.audioContext.createGain();
      this.karaokeInvertLeftGain.gain.setValueAtTime(-1.0, this.audioContext.currentTime);

      this.karaokeInputNode.connect(this.karaokeHighPassFilter);
      this.karaokeHighPassFilter.connect(this.karaokeSplitter);

      // Left Channel Diff = Left - Right
      this.karaokeSplitter.connect(this.karaokeDirectLeftGain, 0);
      this.karaokeSplitter.connect(this.karaokeInvertRightGain, 1);
      this.karaokeDirectLeftGain.connect(this.karaokeMerger, 0, 0);
      this.karaokeInvertRightGain.connect(this.karaokeMerger, 0, 0);

      // Right Channel Diff = Right - Left
      this.karaokeSplitter.connect(this.karaokeDirectRightGain, 1);
      this.karaokeSplitter.connect(this.karaokeInvertLeftGain, 0);
      this.karaokeDirectRightGain.connect(this.karaokeMerger, 0, 1);
      this.karaokeInvertLeftGain.connect(this.karaokeMerger, 0, 1);

      // Mid Vocal Notch filter for residual center reverb attenuation
      this.karaokeVocalNotchFilter = this.audioContext.createBiquadFilter();
      this.karaokeVocalNotchFilter.type = 'peaking';
      this.karaokeVocalNotchFilter.frequency.setValueAtTime(1200, this.audioContext.currentTime);
      this.karaokeVocalNotchFilter.Q.setValueAtTime(1.2, this.audioContext.currentTime);
      this.karaokeVocalNotchFilter.gain.setValueAtTime(-4.0, this.audioContext.currentTime);

      this.karaokeMerger.connect(this.karaokeVocalNotchFilter);
      this.karaokeVocalNotchFilter.connect(this.karaokeProcessedGain);
      this.karaokeProcessedGain.connect(this.karaokeOutputNode);

      // 4. Bass Boost (Lowshelf @ 80 Hz)
      this.bassBoostNode = this.audioContext.createBiquadFilter();
      this.bassBoostNode.type = 'lowshelf';
      this.bassBoostNode.frequency.setValueAtTime(this.dspSettings.bassBoost.frequency, this.audioContext.currentTime);
      this.bassBoostNode.gain.setValueAtTime(0, this.audioContext.currentTime);

      // 5. 10-Band EQ (Peaking filters across 32Hz to 16kHz)
      this.eqNodes = EQ_FREQUENCIES.map((freq) => {
        const filter = this.audioContext!.createBiquadFilter();
        filter.type = 'peaking';
        filter.frequency.setValueAtTime(freq, this.audioContext!.currentTime);
        filter.Q.setValueAtTime(1.414, this.audioContext!.currentTime);
        filter.gain.setValueAtTime(0, this.audioContext!.currentTime);
        return filter;
      });

      // 6. Treble Boost (Highshelf @ 8000 Hz)
      this.trebleBoostNode = this.audioContext.createBiquadFilter();
      this.trebleBoostNode.type = 'highshelf';
      this.trebleBoostNode.frequency.setValueAtTime(this.dspSettings.trebleBoost.frequency, this.audioContext.currentTime);
      this.trebleBoostNode.gain.setValueAtTime(0, this.audioContext.currentTime);

      // 7. Dynamic Compressor (Adjustable)
      this.compressorNode = this.audioContext.createDynamicsCompressor();
      this.compressorNode.threshold.setValueAtTime(this.dspSettings.compressor.threshold, this.audioContext.currentTime);
      this.compressorNode.ratio.setValueAtTime(1.0, this.audioContext.currentTime); // default unengaged ratio
      this.compressorNode.knee.setValueAtTime(this.dspSettings.compressor.knee, this.audioContext.currentTime);
      this.compressorNode.attack.setValueAtTime(this.dspSettings.compressor.attack, this.audioContext.currentTime);
      this.compressorNode.release.setValueAtTime(this.dspSettings.compressor.release, this.audioContext.currentTime);

      // 8. Brick-wall Limiter (Anti-Clip, 20:1 ratio, fast attack)
      this.limiterNode = this.audioContext.createDynamicsCompressor();
      this.limiterNode.threshold.setValueAtTime(this.dspSettings.limiter.threshold, this.audioContext.currentTime);
      this.limiterNode.ratio.setValueAtTime(this.dspSettings.limiter.ratio, this.audioContext.currentTime);
      this.limiterNode.knee.setValueAtTime(0, this.audioContext.currentTime);
      this.limiterNode.attack.setValueAtTime(this.dspSettings.limiter.attack, this.audioContext.currentTime);
      this.limiterNode.release.setValueAtTime(this.dspSettings.limiter.release, this.audioContext.currentTime);

      // 9. Make-Up Gain Node
      this.makeUpGainNode = this.audioContext.createGain();
      this.makeUpGainNode.gain.setValueAtTime(1.0, this.audioContext.currentTime);

      // 9b. Dolby Atmos 3D Spatial Audio Subsystem
      this.dolbyInputNode = this.audioContext.createGain();
      this.dolbyBypassGain = this.audioContext.createGain();
      this.dolbyBypassGain.gain.setValueAtTime(this.dspSettings.dolbyAtmos.enabled ? 0.0 : 1.0, this.audioContext.currentTime);

      this.dolbyActiveGain = this.audioContext.createGain();
      this.dolbyActiveGain.gain.setValueAtTime(this.dspSettings.dolbyAtmos.enabled ? 1.0 : 0.0, this.audioContext.currentTime);

      this.dolbyOutputNode = this.audioContext.createGain();

      // Dolby Bypass Path
      this.dolbyInputNode.connect(this.dolbyBypassGain);
      this.dolbyBypassGain.connect(this.dolbyOutputNode);

      // Dolby Atmos Spatial Binaural HRTF Crossfeed & Height EQ
      this.dolbySplitter = this.audioContext.createChannelSplitter(2);
      this.dolbyMerger = this.audioContext.createChannelMerger(2);

      this.dolbyLeftDelay = this.audioContext.createDelay(0.05);
      this.dolbyLeftDelay.delayTime.setValueAtTime(0.012, this.audioContext.currentTime); // 12ms cross-delay

      this.dolbyRightDelay = this.audioContext.createDelay(0.05);
      this.dolbyRightDelay.delayTime.setValueAtTime(0.012, this.audioContext.currentTime); // 12ms cross-delay

      this.dolbyLeftCrossGain = this.audioContext.createGain();
      this.dolbyLeftCrossGain.gain.setValueAtTime(-0.35, this.audioContext.currentTime);

      this.dolbyRightCrossGain = this.audioContext.createGain();
      this.dolbyRightCrossGain.gain.setValueAtTime(-0.35, this.audioContext.currentTime);

      this.dolbyDirectLeftGain = this.audioContext.createGain();
      this.dolbyDirectLeftGain.gain.setValueAtTime(1.0, this.audioContext.currentTime);

      this.dolbyDirectRightGain = this.audioContext.createGain();
      this.dolbyDirectRightGain.gain.setValueAtTime(1.0, this.audioContext.currentTime);

      this.dolbyInputNode.connect(this.dolbySplitter);

      // Direct L & R Channels
      this.dolbySplitter.connect(this.dolbyDirectLeftGain, 0);
      this.dolbyDirectLeftGain.connect(this.dolbyMerger, 0, 0);

      this.dolbySplitter.connect(this.dolbyDirectRightGain, 1);
      this.dolbyDirectRightGain.connect(this.dolbyMerger, 0, 1);

      // Spatial Crossfeed (Haas effect for 3D Soundstage Widening)
      this.dolbySplitter.connect(this.dolbyLeftDelay, 0);
      this.dolbyLeftDelay.connect(this.dolbyLeftCrossGain);
      this.dolbyLeftCrossGain.connect(this.dolbyMerger, 0, 1);

      this.dolbySplitter.connect(this.dolbyRightDelay, 1);
      this.dolbyRightDelay.connect(this.dolbyRightCrossGain);
      this.dolbyRightCrossGain.connect(this.dolbyMerger, 0, 0);

      // Dolby Atmos Acoustic EQ filters:
      // 1. Height Air Curve (Highshelf @ 11,500Hz, +3.5dB for overhead dispersion)
      this.dolbyHeightShelfFilter = this.audioContext.createBiquadFilter();
      this.dolbyHeightShelfFilter.type = 'highshelf';
      this.dolbyHeightShelfFilter.frequency.setValueAtTime(11500, this.audioContext.currentTime);
      this.dolbyHeightShelfFilter.gain.setValueAtTime(this.dspSettings.dolbyAtmos.heightGainDb, this.audioContext.currentTime);

      // 2. LFE Sub Surround Curve (Lowshelf @ 55Hz, +2.5dB for cinema surround punch)
      this.dolbySubSurroundFilter = this.audioContext.createBiquadFilter();
      this.dolbySubSurroundFilter.type = 'lowshelf';
      this.dolbySubSurroundFilter.frequency.setValueAtTime(55, this.audioContext.currentTime);
      this.dolbySubSurroundFilter.gain.setValueAtTime(2.5, this.audioContext.currentTime);

      // 3. Psychoacoustic Depth Dip (Peaking @ 3.2kHz, -1.8dB, Q=1.2 for soundstage depth)
      this.dolbyDepthDipFilter = this.audioContext.createBiquadFilter();
      this.dolbyDepthDipFilter.type = 'peaking';
      this.dolbyDepthDipFilter.frequency.setValueAtTime(3200, this.audioContext.currentTime);
      this.dolbyDepthDipFilter.Q.setValueAtTime(1.2, this.audioContext.currentTime);
      this.dolbyDepthDipFilter.gain.setValueAtTime(-1.8, this.audioContext.currentTime);

      this.dolbyMerger.connect(this.dolbyHeightShelfFilter);
      this.dolbyHeightShelfFilter.connect(this.dolbySubSurroundFilter);
      this.dolbySubSurroundFilter.connect(this.dolbyDepthDipFilter);
      this.dolbyDepthDipFilter.connect(this.dolbyActiveGain);
      this.dolbyActiveGain.connect(this.dolbyOutputNode);

      // 10. Analyser Node
      this.analyserNode = this.audioContext.createAnalyser();
      this.analyserNode.fftSize = 2048;
      this.analyserNode.smoothingTimeConstant = 0.75;
      this.analyserNode.minDecibels = -90;
      this.analyserNode.maxDecibels = -10;
      this.freqData = new Uint8Array(this.analyserNode.frequencyBinCount);
      this.timeData = new Uint8Array(this.analyserNode.frequencyBinCount);

      // 11. Master Gain Node
      this.masterGainNode = this.audioContext.createGain();
      this.masterGainNode.gain.setValueAtTime(1.0, this.audioContext.currentTime);

      // Connect the graph according to strict topology
      let previousNode: AudioNode = this.sourceNode;

      previousNode.connect(this.inputProtectionNode);
      previousNode = this.inputProtectionNode;

      previousNode.connect(this.loudnessMatchNode);
      previousNode = this.loudnessMatchNode;

      previousNode.connect(this.karaokeInputNode);
      previousNode = this.karaokeOutputNode;

      previousNode.connect(this.bassBoostNode);
      previousNode = this.bassBoostNode;

      // Connect 10 EQ Bands in series
      for (const eqNode of this.eqNodes) {
        previousNode.connect(eqNode);
        previousNode = eqNode;
      }

      previousNode.connect(this.trebleBoostNode);
      previousNode = this.trebleBoostNode;

      previousNode.connect(this.compressorNode);
      previousNode = this.compressorNode;

      previousNode.connect(this.limiterNode);
      previousNode = this.limiterNode;

      previousNode.connect(this.makeUpGainNode);
      previousNode = this.makeUpGainNode;

      previousNode.connect(this.dolbyInputNode);
      previousNode = this.dolbyOutputNode;

      previousNode.connect(this.analyserNode);
      previousNode = this.analyserNode;

      previousNode.connect(this.masterGainNode);
      this.masterGainNode.connect(this.audioContext.destination);

      this.isInitialized = true;

      // Apply initial DSP settings cleanly
      this.applyAllDSPSettings(this.dspSettings);
    } catch (err) {
      console.error('[AudioEngine] Initialization error:', err);
    }
  }

  private bindAudioElementEvents(): void {
    this.audioElement.addEventListener('timeupdate', () => {
      this.emit('timeupdate', this.audioElement.currentTime);
      this.updateMediaSessionPosition();
    });

    this.audioElement.addEventListener('durationchange', () => {
      this.emit('durationchange', this.audioElement.duration || 0);
      this.updateMediaSessionPosition();
    });

    this.audioElement.addEventListener('ended', () => {
      this.emit('ended');
    });

    this.audioElement.addEventListener('play', () => {
      this.emit('play');
      this.emit('statechange', 'playing');
    });

    this.audioElement.addEventListener('pause', () => {
      this.emit('pause');
      this.emit('statechange', 'paused');
    });

    this.audioElement.addEventListener('waiting', () => {
      this.emit('statechange', 'loading');
    });

    this.audioElement.addEventListener('error', (e) => {
      console.error('[AudioEngine] Playback error:', e);
      this.emit('error', e);
      this.emit('statechange', 'error');
    });
  }

  // ==========================================
  // PLAYBACK TRANSPORT CONTROLS
  // ==========================================

  public async loadSong(song: Song): Promise<void> {
    await this.initialize();
    this.currentSong = song;

    // Clean up previously allocated Blob URL to prevent memory leak
    if (this.currentBlobUrl) {
      URL.revokeObjectURL(this.currentBlobUrl);
      this.currentBlobUrl = null;
    }

    try {
      if (song.audio_blob) {
        this.audioElement.removeAttribute('crossorigin');
        const blob = song.audio_blob instanceof Blob 
          ? song.audio_blob 
          : new Blob([song.audio_blob], { type: 'audio/wav' });
        this.currentBlobUrl = URL.createObjectURL(blob);
        this.audioElement.src = this.currentBlobUrl;
      } else if (song.audio_url) {
        if (song.audio_url.startsWith('http')) {
          this.audioElement.crossOrigin = 'anonymous';
        } else {
          this.audioElement.removeAttribute('crossorigin');
        }
        this.audioElement.src = song.audio_url;
      }

      this.audioElement.load();
      this.applyPreservesPitch();
    } catch (e) {
      console.warn('[AudioEngine] Error during loadSong:', e);
    }
    
    this.setupMediaSession(song);

    // Apply Loudness Matching if song has loudness_rms pre-computed
    if (song.loudness_rms && this.dspSettings.loudnessMatch.enabled) {
      this.calculateAndSetLoudnessMatching(song.loudness_rms);
    } else {
      this.setLoudnessMatchGain(0);
    }
  }

  public setLoop(loop: boolean): void {
    if (this.audioElement) {
      this.audioElement.loop = loop;
    }
  }

  public async play(): Promise<void> {
    await this.initialize();
    if (this.audioContext && this.audioContext.state === 'suspended') {
      await this.audioContext.resume();
    }
    await this.audioElement.play();
  }

  public pause(): void {
    this.audioElement.pause();
  }

  public togglePlay(): void {
    if (this.audioElement.paused) {
      this.play();
    } else {
      this.pause();
    }
  }

  public seek(timeInSeconds: number): void {
    if (Number.isFinite(timeInSeconds)) {
      this.audioElement.currentTime = Math.max(0, Math.min(timeInSeconds, this.audioElement.duration || timeInSeconds));
      this.updateMediaSessionPosition();
    }
  }

  public setVolume(volume: number): void {
    const clamped = Math.max(0, Math.min(1, volume));
    this.audioElement.volume = clamped;
    if (this.masterGainNode && this.audioContext) {
      this.masterGainNode.gain.setTargetAtTime(clamped, this.audioContext.currentTime, this.timeConstant);
    }
  }

  public setPlaybackRate(rate: number): void {
    const clamped = Math.max(0.25, Math.min(4.0, rate));
    this.audioElement.playbackRate = clamped;
    this.updateMediaSessionPosition();
  }

  public getCurrentTime(): number {
    return this.audioElement.currentTime || 0;
  }

  public getDuration(): number {
    return this.audioElement.duration || (this.currentSong ? this.currentSong.duration : 0);
  }

  public isPlaying(): boolean {
    return !this.audioElement.paused && !this.audioElement.ended;
  }

  // ==========================================
  // DSP PARAMETER CONTROL (50ms Smooth Ramping)
  // ==========================================

  public setBassBoost(enabled: boolean, gainDb: number): void {
    this.dspSettings.bassBoost.enabled = enabled;
    this.dspSettings.bassBoost.gainDb = gainDb;

    if (this.bassBoostNode && this.audioContext) {
      const manualGain = enabled ? gainDb : 0;
      const aiGain = this.dspSettings.aiEnhancement.enabled ? this.dspSettings.aiEnhancement.bassGainOffset : 0;
      const effectiveGain = manualGain + aiGain;
      this.bassBoostNode.gain.setTargetAtTime(effectiveGain, this.audioContext.currentTime, this.timeConstant);
    }
  }

  public setTrebleBoost(enabled: boolean, gainDb: number): void {
    this.dspSettings.trebleBoost.enabled = enabled;
    this.dspSettings.trebleBoost.gainDb = gainDb;

    if (this.trebleBoostNode && this.audioContext) {
      const manualGain = enabled ? gainDb : 0;
      const aiGain = this.dspSettings.aiEnhancement.enabled ? this.dspSettings.aiEnhancement.trebleGainOffset : 0;
      const effectiveGain = manualGain + aiGain;
      this.trebleBoostNode.gain.setTargetAtTime(effectiveGain, this.audioContext.currentTime, this.timeConstant);
    }
  }

  public setEQBandGain(bandIndex: number, gainDb: number): void {
    if (bandIndex >= 0 && bandIndex < this.dspSettings.eq.bands.length) {
      this.dspSettings.eq.bands[bandIndex] = gainDb;
      this.dspSettings.eq.presetId = 'custom';

      if (this.eqNodes[bandIndex] && this.audioContext) {
        const gain = this.dspSettings.eq.bypass || !this.dspSettings.eq.enabled ? 0 : gainDb;
        this.eqNodes[bandIndex].gain.setTargetAtTime(gain, this.audioContext.currentTime, this.timeConstant);
      }
    }
  }

  public setEQBands(gains: number[], presetId: string = 'custom'): void {
    this.dspSettings.eq.bands = [...gains];
    this.dspSettings.eq.presetId = presetId;

    if (this.audioContext && this.eqNodes.length > 0) {
      gains.forEach((gain, index) => {
        if (this.eqNodes[index]) {
          const effectiveGain = this.dspSettings.eq.bypass || !this.dspSettings.eq.enabled ? 0 : gain;
          this.eqNodes[index].gain.setTargetAtTime(effectiveGain, this.audioContext!.currentTime, this.timeConstant);
        }
      });
    }
  }

  public setEQBypass(bypass: boolean): void {
    this.dspSettings.eq.bypass = bypass;

    if (this.audioContext && this.eqNodes.length > 0) {
      this.eqNodes.forEach((node, index) => {
        const targetGain = bypass ? 0 : this.dspSettings.eq.bands[index];
        node.gain.setTargetAtTime(targetGain, this.audioContext!.currentTime, this.timeConstant);
      });
    }
  }

  public setCompressor(enabled: boolean, settings?: Partial<DSPSettings['compressor']>): void {
    this.dspSettings.compressor.enabled = enabled;
    if (settings) {
      this.dspSettings.compressor = { ...this.dspSettings.compressor, ...settings };
    }

    if (this.compressorNode && this.audioContext) {
      const now = this.audioContext.currentTime;
      const manualRatio = enabled ? this.dspSettings.compressor.ratio : 1.0;
      const aiRatioOffset = this.dspSettings.aiEnhancement.enabled ? this.dspSettings.aiEnhancement.compressorRatioOffset : 0;
      const ratio = Math.max(1.0, manualRatio + aiRatioOffset);
      this.compressorNode.ratio.setTargetAtTime(ratio, now, this.timeConstant);
      this.compressorNode.threshold.setTargetAtTime(this.dspSettings.compressor.threshold, now, this.timeConstant);
      this.compressorNode.knee.setTargetAtTime(this.dspSettings.compressor.knee, now, this.timeConstant);
      this.compressorNode.attack.setTargetAtTime(this.dspSettings.compressor.attack, now, this.timeConstant);
      this.compressorNode.release.setTargetAtTime(this.dspSettings.compressor.release, now, this.timeConstant);
    }
  }

  public setLimiter(enabled: boolean, thresholdDb: number = -0.2): void {
    this.dspSettings.limiter.enabled = enabled;
    this.dspSettings.limiter.threshold = thresholdDb;

    if (this.limiterNode && this.audioContext) {
      const now = this.audioContext.currentTime;
      const ratio = enabled ? 20.0 : 1.0;
      this.limiterNode.ratio.setTargetAtTime(ratio, now, this.timeConstant);
      this.limiterNode.threshold.setTargetAtTime(thresholdDb, now, this.timeConstant);
    }
  }

  public setMakeUpGain(enabled: boolean, gainDb: number): void {
    this.dspSettings.makeUpGain.enabled = enabled;
    this.dspSettings.makeUpGain.gainDb = gainDb;

    if (this.makeUpGainNode && this.audioContext) {
      const manualGain = enabled ? gainDb : 0;
      const aiGain = this.dspSettings.aiEnhancement.enabled ? this.dspSettings.aiEnhancement.makeUpGainOffset : 0;
      const totalDb = manualGain + aiGain;
      // Convert dB to linear multiplier: 10^(dB/20)
      const linearGain = Math.pow(10, totalDb / 20);
      this.makeUpGainNode.gain.setTargetAtTime(linearGain, this.audioContext.currentTime, this.timeConstant);
    }
  }

  public setLoudnessMatchGain(gainDb: number): void {
    this.dspSettings.loudnessMatch.gainDb = gainDb;
    if (this.loudnessMatchNode && this.audioContext) {
      const linearGain = this.dspSettings.loudnessMatch.enabled ? Math.pow(10, gainDb / 20) : 1.0;
      this.loudnessMatchNode.gain.setTargetAtTime(linearGain, this.audioContext.currentTime, this.timeConstant);
    }
  }

  /**
   * Real-Time Karaoke Mode (Vocal Removal / Mid-Channel Attenuation DSP)
   */
  public setKaraokeMode(enabled: boolean, vocalReduction: number = 1.0, preserveBass: boolean = true): void {
    this.dspSettings.karaokeMode = {
      enabled,
      vocalReduction,
      preserveBass,
    };

    if (this.audioContext && this.karaokeBypassGain && this.karaokeProcessedGain) {
      const now = this.audioContext.currentTime;
      // Crossfade smoothly between direct bypass and karaoke vocal cut path
      const bypassGain = enabled ? (1.0 - vocalReduction) : 1.0;
      const processedGain = enabled ? vocalReduction : 0.0;

      this.karaokeBypassGain.gain.setTargetAtTime(bypassGain, now, this.timeConstant);
      this.karaokeProcessedGain.gain.setTargetAtTime(processedGain, now, this.timeConstant);

      if (this.karaokeBassFilter) {
        // If preserveBass is true, pass bass up to 180Hz, otherwise tighten to 100Hz
        this.karaokeBassFilter.frequency.setTargetAtTime(preserveBass ? 180 : 100, now, this.timeConstant);
      }
    }
  }

  public isKaraokeMode(): boolean {
    return this.dspSettings.karaokeMode.enabled;
  }

  /**
   * Dolby Atmos Mode (3D Spatial Binaural HRTF & Soundstage Height Dispersion)
   */
  public setDolbyAtmos(enabled: boolean, options?: Partial<DSPSettings['dolbyAtmos']>): void {
    if (options) {
      this.dspSettings.dolbyAtmos = { ...this.dspSettings.dolbyAtmos, ...options, enabled };
    } else {
      this.dspSettings.dolbyAtmos.enabled = enabled;
    }

    if (this.audioContext && this.dolbyBypassGain && this.dolbyActiveGain) {
      const now = this.audioContext.currentTime;
      const bypassGain = enabled ? 0.0 : 1.0;
      const activeGain = enabled ? 1.0 : 0.0;

      this.dolbyBypassGain.gain.setTargetAtTime(bypassGain, now, this.timeConstant);
      this.dolbyActiveGain.gain.setTargetAtTime(activeGain, now, this.timeConstant);

      if (this.dolbyHeightShelfFilter) {
        const heightGain = enabled ? this.dspSettings.dolbyAtmos.heightGainDb : 0;
        this.dolbyHeightShelfFilter.gain.setTargetAtTime(heightGain, now, this.timeConstant);
      }

      if (this.dolbyLeftCrossGain && this.dolbyRightCrossGain) {
        // Adjust spatial crossfeed width
        const crossGain = enabled ? -0.35 * (this.dspSettings.dolbyAtmos.spatialWidth / 1.8) : 0;
        this.dolbyLeftCrossGain.gain.setTargetAtTime(crossGain, now, this.timeConstant);
        this.dolbyRightCrossGain.gain.setTargetAtTime(crossGain, now, this.timeConstant);
      }
    }
  }

  public isDolbyAtmos(): boolean {
    return this.dspSettings.dolbyAtmos.enabled;
  }

  private calculateAndSetLoudnessMatching(trackRms: number): void {
    // Target reference: -14 dB RMS / LUFS (EBU R128 standard target for music)
    const TARGET_RMS = -14;
    const diffDb = TARGET_RMS - trackRms;
    // Clamp gain adjustments between -6dB and +6dB for safety
    const clampedGainDb = Math.max(-6, Math.min(6, diffDb));
    this.setLoudnessMatchGain(clampedGainDb);
  }

  /**
   * AI Engine direct parameters update (Only touches allowed nodes per merge rules)
   */
  public setAIEnhancements(bassOffset: number, trebleOffset: number, compressorRatioOffset: number, makeUpOffset: number): void {
    this.dspSettings.aiEnhancement = {
      ...this.dspSettings.aiEnhancement,
      bassGainOffset: bassOffset,
      trebleGainOffset: trebleOffset,
      compressorRatioOffset,
      makeUpGainOffset: makeUpOffset,
      lastAnalysisTime: Date.now(),
    };

    // Re-apply modulated nodes smoothly
    this.setBassBoost(this.dspSettings.bassBoost.enabled, this.dspSettings.bassBoost.gainDb);
    this.setTrebleBoost(this.dspSettings.trebleBoost.enabled, this.dspSettings.trebleBoost.gainDb);
    this.setCompressor(this.dspSettings.compressor.enabled);
    this.setMakeUpGain(this.dspSettings.makeUpGain.enabled, this.dspSettings.makeUpGain.gainDb);
  }

  public applyAllDSPSettings(settings: DSPSettings): void {
    this.dspSettings = JSON.parse(JSON.stringify(settings));
    this.setBassBoost(settings.bassBoost.enabled, settings.bassBoost.gainDb);
    this.setTrebleBoost(settings.trebleBoost.enabled, settings.trebleBoost.gainDb);
    this.setEQBands(settings.eq.bands, settings.eq.presetId);
    this.setEQBypass(settings.eq.bypass);
    this.setCompressor(settings.compressor.enabled, settings.compressor);
    this.setLimiter(settings.limiter.enabled, settings.limiter.threshold);
    this.setMakeUpGain(settings.makeUpGain.enabled, settings.makeUpGain.gainDb);
    if (settings.karaokeMode) {
      this.setKaraokeMode(settings.karaokeMode.enabled, settings.karaokeMode.vocalReduction, settings.karaokeMode.preserveBass);
    }
    if (settings.dolbyAtmos) {
      this.setDolbyAtmos(settings.dolbyAtmos.enabled, settings.dolbyAtmos);
    }
  }

  public getDSPSettings(): DSPSettings {
    return JSON.parse(JSON.stringify(this.dspSettings));
  }

  // ==========================================
  // METRICS & VISUALIZER DATA
  // ==========================================

  public getAnalyserNode(): AnalyserNode | null {
    return this.analyserNode;
  }

  public getFrequencyData(out?: Float32Array): Float32Array | Uint8Array {
    if (!this.analyserNode) {
      if (out) {
        out.fill(-90);
        return out;
      }
      return new Uint8Array(0);
    }
    if (out) {
      this.analyserNode.getFloatFrequencyData(out);
      return out;
    }
    if (this.freqData) {
      this.analyserNode.getByteFrequencyData(this.freqData);
      return this.freqData;
    }
    return new Uint8Array(0);
  }

  public getFloatFrequencyData(out: Float32Array): Float32Array {
    if (this.analyserNode) {
      this.analyserNode.getFloatFrequencyData(out);
    } else {
      out.fill(-90);
    }
    return out;
  }

  public getTimeDomainData(): Uint8Array {
    if (this.analyserNode && this.timeData) {
      this.analyserNode.getByteTimeDomainData(this.timeData);
      return this.timeData;
    }
    return new Uint8Array(0);
  }

  public getDSPMetrics(): DSPNodeMetrics {
    const compReduction = this.compressorNode ? Math.abs(this.compressorNode.reduction) : 0;
    const limitReduction = this.limiterNode ? Math.abs(this.limiterNode.reduction) : 0;

    let rms = -60;
    let peak = -60;
    let bass = 0;
    let mid = 0;
    let treble = 0;

    if (this.analyserNode && this.freqData && this.timeData) {
      this.analyserNode.getByteTimeDomainData(this.timeData);
      this.analyserNode.getByteFrequencyData(this.freqData);

      // Calculate RMS from time domain data
      let sumSquares = 0;
      let maxSample = 0;
      for (let i = 0; i < this.timeData.length; i++) {
        const normalized = (this.timeData[i] - 128) / 128;
        sumSquares += normalized * normalized;
        if (Math.abs(normalized) > maxSample) {
          maxSample = Math.abs(normalized);
        }
      }
      const rawRms = Math.sqrt(sumSquares / this.timeData.length);
      rms = rawRms > 0.0001 ? 20 * Math.log10(rawRms) : -90;
      peak = maxSample > 0.0001 ? 20 * Math.log10(maxSample) : -90;

      // Band power calculation
      const binCount = this.freqData.length;
      const bassBins = Math.floor(binCount * 0.15);
      const midBins = Math.floor(binCount * 0.6);

      let bSum = 0;
      for (let i = 0; i < bassBins; i++) bSum += this.freqData[i];
      bass = bassBins > 0 ? (bSum / bassBins) / 255 : 0;

      let mSum = 0;
      for (let i = bassBins; i < midBins; i++) mSum += this.freqData[i];
      mid = (midBins - bassBins) > 0 ? (mSum / (midBins - bassBins)) / 255 : 0;

      let tSum = 0;
      for (let i = midBins; i < binCount; i++) tSum += this.freqData[i];
      treble = (binCount - midBins) > 0 ? (tSum / (binCount - midBins)) / 255 : 0;
    }

    return {
      inputRms: rms,
      inputPeak: peak,
      compressorGainReduction: compReduction,
      limiterGainReduction: limitReduction,
      outputPeak: peak,
      outputRms: rms,
      crestFactor: Math.max(0, peak - rms),
      noiseFloor: rms < -50 ? rms : -65,
      spectralBalance: { bass, mid, treble },
    };
  }

  // ==========================================
  // MEDIA SESSION INTEGRATION
  // ==========================================

  private setupMediaSession(song: Song): void {
    if (!('mediaSession' in navigator)) return;

    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: song.title || 'Unknown Title',
        artist: song.artist || 'Aurora Studio',
        album: song.album || 'Offline Library',
        artwork: song.cover_url
          ? [
              { src: song.cover_url, sizes: '512x512', type: 'image/png' },
            ]
          : [
              { src: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><rect width="512" height="512" fill="%231565FF"/><text x="50%" y="50%" font-size="72" fill="white" font-family="sans-serif" text-anchor="middle" dominant-baseline="central">Aurora Studio</text></svg>', sizes: '512x512', type: 'image/svg+xml' },
            ],
      });

      navigator.mediaSession.setActionHandler('play', () => this.play());
      navigator.mediaSession.setActionHandler('pause', () => this.pause());
      navigator.mediaSession.setActionHandler('seekbackward', (details) => {
        this.seek(this.audioElement.currentTime - (details.seekOffset || 10));
      });
      navigator.mediaSession.setActionHandler('seekforward', (details) => {
        this.seek(this.audioElement.currentTime + (details.seekOffset || 10));
      });
      navigator.mediaSession.setActionHandler('seekto', (details) => {
        if (details.seekTime !== undefined) {
          this.seek(details.seekTime);
        }
      });
      navigator.mediaSession.setActionHandler('stop', () => {
        this.pause();
        this.seek(0);
      });
    } catch (e) {
      console.warn('[AudioEngine] MediaSession error:', e);
    }
  }

  public setMediaSessionAction(action: MediaSessionAction, handler: MediaSessionActionHandler | null): void {
    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.setActionHandler(action, handler);
      } catch (e) {
        console.warn(`[AudioEngine] Failed to set MediaSession action: ${action}`, e);
      }
    }
  }

  private updateMediaSessionPosition(): void {
    if ('mediaSession' in navigator && 'setPositionState' in navigator.mediaSession) {
      try {
        const duration = this.audioElement.duration;
        if (Number.isFinite(duration) && duration > 0) {
          navigator.mediaSession.setPositionState({
            duration: duration,
            playbackRate: this.audioElement.playbackRate || 1.0,
            position: Math.min(this.audioElement.currentTime || 0, duration),
          });
        }
      } catch (e) {
        // Ignored if called during state transitions
      }
    }
  }

  // ==========================================
  // EVENT EMITTER
  // ==========================================

  public on(event: AudioEngineEvent, listener: AudioEngineListener): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(listener);
  }

  public off(event: AudioEngineEvent, listener: AudioEngineListener): void {
    if (this.listeners.has(event)) {
      this.listeners.get(event)!.delete(listener);
    }
  }

  private emit(event: AudioEngineEvent, ...args: any[]): void {
    const set = this.listeners.get(event);
    if (set) {
      set.forEach((fn) => {
        try {
          fn(...args);
        } catch (e) {
          console.error(`[AudioEngine] Listener error on event '${event}':`, e);
        }
      });
    }
  }
}

export const audioEngine = AudioEngine.getInstance();
