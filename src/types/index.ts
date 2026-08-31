/**
 * Aurora Studio - Complete Type Definitions
 */

export type ActiveTab = 'player' | 'studio' | 'library' | 'tools' | 'settings';

export interface Song {
  id: string;
  title: string;
  artist: string;
  album: string;
  genre: string;
  duration: number; // in seconds
  cover_url?: string;
  audio_url?: string;
  audio_blob?: Blob | ArrayBuffer;
  is_favorite: boolean;
  play_count: number;
  last_played?: number; // timestamp
  folder?: string;
  file_format?: string; // 'mp3' | 'flac' | 'wav' | 'aac' | 'm4a' | 'ogg' | 'opus'
  bitrate?: number; // in kbps (e.g. 320, 1411 for lossless)
  sample_rate?: number; // in Hz (e.g. 44100, 48000, 96000)
  year?: number;
  lyrics?: string;
  has_embedded_lyrics?: boolean;
  lrc_synced_lyrics?: Array<{ time: number; text: string }>;
  loudness_rms?: number; // pre-calculated or analyzed RMS for loudness matching
}

export interface Playlist {
  id: string;
  name: string;
  description?: string;
  cover_url?: string;
  song_ids: string[];
  is_smart?: boolean;
  smart_criteria?: {
    field: 'play_count' | 'is_favorite' | 'genre' | 'artist' | 'recent';
    operator: 'equals' | 'greater_than' | 'contains';
    value: string | number | boolean;
  };
  created_date: number;
  updated_date: number;
}

export type EQFrequency = 32 | 64 | 125 | 250 | 500 | 1000 | 2000 | 4000 | 8000 | 16000;

export interface EQBandConfig {
  frequency: EQFrequency;
  gain: number; // -12 to +12 dB
  q: number;
  type: BiquadFilterType;
}

export interface EQPreset {
  id: string;
  name: string;
  category: 'genre' | 'utility' | 'custom';
  icon: string;
  description: string;
  bands: number[]; // 10 gains in dB for 32, 64, 125, 250, 500, 1k, 2k, 4k, 8k, 16k Hz
}

export interface DSPSettings {
  // 1. Input Signal Protection Layer (Safety Compressor for spike protection)
  inputProtection: {
    enabled: boolean;
    threshold: number; // -1.0 dB
    ratio: number; // 3.0
    knee: number; // 4.0 dB
    attack: number; // 0.003 s
    release: number; // 0.05 s
  };

  // 2. Loudness Matching Node
  loudnessMatch: {
    enabled: boolean;
    gainDb: number; // Auto gain offset to match -14 LUFS / Target RMS
  };

  // 3. Low Shelf Bass Boost
  bassBoost: {
    enabled: boolean;
    gainDb: number; // -12 to +12 dB
    frequency: number; // 80 Hz
  };

  // 4. 10-Band Equalizer
  eq: {
    enabled: boolean;
    bypass: boolean;
    presetId: string;
    bands: number[]; // 10 gain values (-12 to +12 dB)
  };

  // 5. High Shelf Treble Boost
  trebleBoost: {
    enabled: boolean;
    gainDb: number; // -12 to +12 dB
    frequency: number; // 8000 Hz
  };

  // 6. User Dynamic Compressor
  compressor: {
    enabled: boolean;
    threshold: number; // -60 to 0 dB
    ratio: number; // 1 to 20
    knee: number; // 0 to 40 dB
    attack: number; // 0 to 1 s
    release: number; // 0.05 to 1 s
  };

  // 7. Brick-wall Limiter (Anti-Clip Safety)
  limiter: {
    enabled: boolean;
    threshold: number; // -0.5 to 0 dB
    ratio: number; // 20:1
    attack: number; // 0.001 s
    release: number; // 0.05 s
  };

  // 8. Make-Up Gain
  makeUpGain: {
    enabled: boolean;
    gainDb: number; // 0 to +24 dB
  };

  // 9. AI Enhancement Overlay (Adjusts shelves & compressor without touching 10-band EQ)
  aiEnhancement: {
    enabled: boolean;
    bassGainOffset: number;
    trebleGainOffset: number;
    compressorRatioOffset: number;
    makeUpGainOffset: number;
    lastAnalysisTime: number;
  };

  // 10. Real-time Karaoke Mode (Vocal Removal / Mid-Channel Cancellation DSP)
  karaokeMode: {
    enabled: boolean;
    vocalReduction: number; // 0 to 1.0 (default 1.0)
    preserveBass: boolean;
  };

  // 11. Dolby Atmos Mode (3D Spatial Binaural HRTF & Soundstage Height Dispersion)
  dolbyAtmos: {
    enabled: boolean;
    spatialWidth: number; // 1.0 to 2.5
    heightGainDb: number; // 0 to 6 dB
    roomAmbience: number; // 0 to 1.0
  };
}

export interface DSPNodeMetrics {
  inputRms: number;
  inputPeak: number;
  compressorGainReduction: number; // in dB
  limiterGainReduction: number; // in dB
  outputPeak: number;
  outputRms: number;
  crestFactor: number;
  noiseFloor: number;
  spectralBalance: {
    bass: number;
    mid: number;
    treble: number;
  };
}

export interface AudioPreset {
  id: string;
  name: string;
  description?: string;
  is_default?: boolean;
  dsp_settings: DSPSettings;
}

export type PlaybackState = 'idle' | 'loading' | 'playing' | 'paused' | 'error';
export type RepeatMode = 'off' | 'all' | 'one';
export type AudioQuality = 'standard' | 'high' | 'ultra';
export type DynamicBlurMode = 'adaptive_auto' | 'deep_atmosphere' | 'subtle_frost' | 'disabled';

export interface UserSettings {
  accent_color: string;
  theme_id: string;
  font_family: string;
  audio_quality: AudioQuality;
  buffer_size: number;
  animation_speed: 'off' | 'reduced' | 'normal' | 'enhanced';
  battery_saver: boolean;
  developer_mode: boolean;
  crossfade_duration: number; // 0-12 seconds
  gapless_playback: boolean;
  replay_gain: boolean;
  active_preset_id: string;
  visualizer_mirror?: boolean;
  notification_theme?: 'lark_glass' | 'spotify_dark' | 'lark_cyber_neon' | 'lark_sunset' | 'android_material';
  show_floating_notification?: boolean;
  dynamic_blur_mode?: DynamicBlurMode;
  dynamic_blur_intensity?: number; // 0.5 to 1.5 multiplier
  app_layout_mode?: 'mobile_frame' | 'fluid_responsive';
  mobile_frame_width?: number; // 375, 390, 412, etc.
  custom_bg_enabled?: boolean;
  custom_bg_url?: string;
  bg_blur_px?: number; // 0 to 60px manual blur
  bg_overlay_opacity?: number; // 0 to 0.9 overlay dimness
  glass_transparency?: number; // 0.1 to 0.9 card opacity
  glass_mirror_reflect?: boolean; // Glassy mirror shine effect
}

export interface DynamicArtworkMetrics {
  avgLuminance: number; // 0 (pure black) to 1 (pure white)
  contrastRatio: number; // 0 (monochrome) to 1 (high contrast)
  dominantRgb: [number, number, number];
  accentRgb: [number, number, number];
  dominantHex: string;
  accentHex: string;
  isDark: boolean;
  isHighContrast: boolean;
  blurRadiusPx: number;
  saturatePercent: number;
  brightnessPercent: number;
  overlayAlpha: number;
  glassBackdropCss: string;
}

export interface ThemeOption {
  id: string;
  name: string;
  accent: string;
  glow: string;
  bg: string;
  surface: string;
  border: string;
  isCustom?: boolean;
}

export interface FontOption {
  id: string;
  name: string;
  family: string;
  previewText: string;
}
