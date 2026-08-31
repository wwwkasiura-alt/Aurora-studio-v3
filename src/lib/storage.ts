/**
 * Aurora Studio - Offline-First IndexedDB Storage Engine
 * Handles binary audio blobs, song metadata, playlists, audio presets, and user settings.
 */

import { Song, Playlist, AudioPreset, UserSettings } from '../types';
import { DEFAULT_DSP_SETTINGS } from './AudioEngine';

const DB_NAME = 'aurora_studio_db';
const DB_VERSION = 1;

const STORE_SONGS = 'songs';
const STORE_PLAYLISTS = 'playlists';
const STORE_PRESETS = 'presets';
const STORE_SETTINGS = 'settings';
const STORE_STATE = 'playback_state';

export const DEFAULT_USER_SETTINGS: UserSettings = {
  accent_color: '#1565FF',
  theme_id: 'aurora_deep_blue',
  font_family: 'Inter',
  audio_quality: 'ultra',
  buffer_size: 512,
  animation_speed: 'normal',
  battery_saver: false,
  developer_mode: false,
  crossfade_duration: 0,
  gapless_playback: true,
  replay_gain: true,
  active_preset_id: 'default',
  visualizer_mirror: true,
  notification_theme: 'lark_glass',
  show_floating_notification: true,
  dynamic_blur_mode: 'adaptive_auto',
  dynamic_blur_intensity: 1.0,
  app_layout_mode: 'mobile_frame',
  mobile_frame_width: 380,
  custom_bg_enabled: false,
  custom_bg_url: '',
  bg_blur_px: 24,
  bg_overlay_opacity: 0.5,
  glass_transparency: 0.6,
  glass_mirror_reflect: true,
};

class StorageEngine {
  private dbPromise: Promise<IDBDatabase> | null = null;

  private getDB(): Promise<IDBDatabase> {
    if (this.dbPromise) return this.dbPromise;

    this.dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        if (!db.objectStoreNames.contains(STORE_SONGS)) {
          const songStore = db.createObjectStore(STORE_SONGS, { keyPath: 'id' });
          songStore.createIndex('artist', 'artist', { unique: false });
          songStore.createIndex('album', 'album', { unique: false });
          songStore.createIndex('genre', 'genre', { unique: false });
          songStore.createIndex('is_favorite', 'is_favorite', { unique: false });
        }

        if (!db.objectStoreNames.contains(STORE_PLAYLISTS)) {
          db.createObjectStore(STORE_PLAYLISTS, { keyPath: 'id' });
        }

        if (!db.objectStoreNames.contains(STORE_PRESETS)) {
          db.createObjectStore(STORE_PRESETS, { keyPath: 'id' });
        }

        if (!db.objectStoreNames.contains(STORE_SETTINGS)) {
          db.createObjectStore(STORE_SETTINGS, { keyPath: 'key' });
        }

        if (!db.objectStoreNames.contains(STORE_STATE)) {
          db.createObjectStore(STORE_STATE, { keyPath: 'key' });
        }
      };

      request.onsuccess = () => {
        resolve(request.result);
      };

      request.onerror = () => {
        reject(request.error);
      };
    });

    return this.dbPromise;
  }

  // ==========================================
  // SONGS CRUD & BLOB STORAGE
  // ==========================================

  public async getAllSongs(): Promise<Song[]> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_SONGS, 'readonly');
      const store = transaction.objectStore(STORE_SONGS);
      const request = store.getAll();

      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  }

  public async getSongById(id: string): Promise<Song | null> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_SONGS, 'readonly');
      const store = transaction.objectStore(STORE_SONGS);
      const request = store.get(id);

      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  }

  public async saveSong(song: Song): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_SONGS, 'readwrite');
      const store = transaction.objectStore(STORE_SONGS);
      const request = store.put(song);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  public async saveSongs(songs: Song[]): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_SONGS, 'readwrite');
      const store = transaction.objectStore(STORE_SONGS);

      songs.forEach((song) => store.put(song));

      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
  }

  public async deleteSong(id: string): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_SONGS, 'readwrite');
      const store = transaction.objectStore(STORE_SONGS);
      const request = store.delete(id);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  // ==========================================
  // PLAYLISTS
  // ==========================================

  public async getAllPlaylists(): Promise<Playlist[]> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_PLAYLISTS, 'readonly');
      const store = transaction.objectStore(STORE_PLAYLISTS);
      const request = store.getAll();

      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  }

  public async savePlaylist(playlist: Playlist): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_PLAYLISTS, 'readwrite');
      const store = transaction.objectStore(STORE_PLAYLISTS);
      const request = store.put(playlist);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  public async deletePlaylist(id: string): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_PLAYLISTS, 'readwrite');
      const store = transaction.objectStore(STORE_PLAYLISTS);
      const request = store.delete(id);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  // ==========================================
  // CUSTOM AUDIO PRESETS
  // ==========================================

  public async getAllCustomPresets(): Promise<AudioPreset[]> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_PRESETS, 'readonly');
      const store = transaction.objectStore(STORE_PRESETS);
      const request = store.getAll();

      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  }

  public async saveCustomPreset(preset: AudioPreset): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_PRESETS, 'readwrite');
      const store = transaction.objectStore(STORE_PRESETS);
      const request = store.put(preset);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  public async deleteCustomPreset(id: string): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_PRESETS, 'readwrite');
      const store = transaction.objectStore(STORE_PRESETS);
      const request = store.delete(id);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  // ==========================================
  // SETTINGS & PLAYBACK STATE
  // ==========================================

  public async getUserSettings(): Promise<UserSettings> {
    const db = await this.getDB();
    return new Promise((resolve) => {
      const transaction = db.transaction(STORE_SETTINGS, 'readonly');
      const store = transaction.objectStore(STORE_SETTINGS);
      const request = store.get('app_settings');

      request.onsuccess = () => {
        if (request.result && request.result.value) {
          resolve({ ...DEFAULT_USER_SETTINGS, ...request.result.value });
        } else {
          resolve(DEFAULT_USER_SETTINGS);
        }
      };
      request.onerror = () => resolve(DEFAULT_USER_SETTINGS);
    });
  }

  public async saveUserSettings(settings: UserSettings): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_SETTINGS, 'readwrite');
      const store = transaction.objectStore(STORE_SETTINGS);
      const request = store.put({ key: 'app_settings', value: settings });

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  public async getPlaybackState(): Promise<{ songId: string | null; currentTime: number; queueIds: string[] } | null> {
    const db = await this.getDB();
    return new Promise((resolve) => {
      const transaction = db.transaction(STORE_STATE, 'readonly');
      const store = transaction.objectStore(STORE_STATE);
      const request = store.get('last_session');

      request.onsuccess = () => {
        resolve(request.result?.value || null);
      };
      request.onerror = () => resolve(null);
    });
  }

  public async savePlaybackState(state: { songId: string | null; currentTime: number; queueIds: string[] }): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_STATE, 'readwrite');
      const store = transaction.objectStore(STORE_STATE);
      const request = store.put({ key: 'last_session', value: state });

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  // ==========================================
  // INITIALIZATION WITH AUDIOPHILE DEMO TRACKS
  // ==========================================

  public async ensureInitializedWithDemoTracks(): Promise<Song[]> {
    const existingSongs = await this.getAllSongs();
    if (existingSongs.length > 0) {
      return existingSongs;
    }

    // Generate 3 High-Fidelity Synthesized Demo Tracks for immediate playback testing
    const demoTracks = await generateAudiophileDemoTracks();
    await this.saveSongs(demoTracks);

    // Create default Favorites and Audiophile Chill playlist
    const defaultPlaylist: Playlist = {
      id: 'playlist_audiophile_essentials',
      name: 'Aurora Audiophile Essentials',
      description: 'Ultra high-definition reference tracks crafted to test EQ, Bass Boost, Compressor, and Limiter.',
      cover_url: demoTracks[0].cover_url,
      song_ids: demoTracks.map((s) => s.id),
      created_date: Date.now(),
      updated_date: Date.now(),
    };
    await this.savePlaylist(defaultPlaylist);

    return demoTracks;
  }
}

export const storage = new StorageEngine();

// ==========================================
// AUDIOPHILE AUDIO SYNTHESIZER FOR DEMO TRACKS
// ==========================================

/**
 * Creates high-fidelity synthesized WAV audio blobs with deep sub-bass, harmonic pads,
 * dynamic grooves, and crisp stereo transients to test the DSP graph without needing user files.
 */
async function generateAudiophileDemoTracks(): Promise<Song[]> {
  const sampleRate = 44100;
  
  const tracksSpec = [
    {
      id: 'demo_track_1',
      title: 'Celestial Horizon (Deep Sub-Bass Reference)',
      artist: 'Aurora Acoustic Labs',
      album: 'Studio Reference Series Vol. 1',
      genre: 'Ambient / Electronic',
      duration: 38,
      bpm: 90,
      rootFreq: 55, // A1 (Sub-bass rich)
      gradient: 'linear-gradient(135deg, #1565FF 0%, #7C3AED 50%, #06B6D4 100%)',
      year: 2026,
      bitrate: 1411,
      sample_rate: 44100,
      file_format: 'wav',
      loudness_rms: -13.8,
      lyrics: "[00:00.00]Aurora Studio - Studio Reference Series\n[00:04.00]Deep sub-bass resonance at 55 Hertz\n[00:10.00]Smooth 10-Band Equalizer peaking response\n[00:18.00]Dynamic compressor softly taming transients\n[00:26.00]Brick-wall limiter protecting pure harmonics\n[00:34.00]Pristine audio signal fidelity achieved.",
      lrc_synced_lyrics: [
        { time: 0, text: "Aurora Studio - Studio Reference Series" },
        { time: 4, text: "Deep sub-bass resonance at 55 Hertz" },
        { time: 10, text: "Smooth 10-Band Equalizer peaking response" },
        { time: 18, text: "Dynamic compressor softly taming transients" },
        { time: 26, text: "Brick-wall limiter protecting pure harmonics" },
        { time: 34, text: "Pristine audio signal fidelity achieved." }
      ]
    },
    {
      id: 'demo_track_2',
      title: 'Neon Cyberpunk Groove (Dynamic Compression Test)',
      artist: 'Kroma Synthwave',
      album: 'Future City Chronicles',
      genre: 'Synthwave / Dance',
      duration: 32,
      bpm: 120,
      rootFreq: 65.4, // C2 (Punchy bass & drums)
      gradient: 'linear-gradient(135deg, #EC4899 0%, #8B5CF6 50%, #3B82F6 100%)',
      year: 2026,
      bitrate: 1411,
      sample_rate: 44100,
      file_format: 'wav',
      loudness_rms: -12.4,
      lyrics: "[00:00.00]Feel the neon rhythm pulse\n[00:06.00]Punchy kick and snapping snare\n[00:12.00]Testing compressor attack and release curve\n[00:18.00]10-Band EQ V-Shape profile engaged\n[00:24.00]High-energy frequency response curve.",
      lrc_synced_lyrics: [
        { time: 0, text: "Feel the neon rhythm pulse" },
        { time: 6, text: "Punchy kick and snapping snare" },
        { time: 12, text: "Testing compressor attack and release curve" },
        { time: 18, text: "10-Band EQ V-Shape profile engaged" },
        { time: 24, text: "High-energy frequency response curve." }
      ]
    },
    {
      id: 'demo_track_3',
      title: 'Silk & Crystal Harmonics (Treble & Air Clarity)',
      artist: 'Acoustic Resonance Trio',
      album: 'Pure Transparency',
      genre: 'Acoustic / Classical',
      duration: 30,
      bpm: 72,
      rootFreq: 110, // A2 (Clear vocal/highs spectrum)
      gradient: 'linear-gradient(135deg, #10B981 0%, #06B6D4 50%, #3B82F6 100%)',
      year: 2026,
      bitrate: 1411,
      sample_rate: 44100,
      file_format: 'wav',
      loudness_rms: -15.2,
      lyrics: "[00:00.00]Crystal clear high-frequency sparkle\n[00:05.00]8kHz High-shelf treble air boost\n[00:11.00]Harmonic overtone transparency\n[00:18.00]Zero audible clipping with anti-spike limiter\n[00:24.00]Pure audio fidelity from Aurora Studio.",
      lrc_synced_lyrics: [
        { time: 0, text: "Crystal clear high-frequency sparkle" },
        { time: 5, text: "8kHz High-shelf treble air boost" },
        { time: 11, text: "Harmonic overtone transparency" },
        { time: 18, text: "Zero audible clipping with anti-spike limiter" },
        { time: 24, text: "Pure audio fidelity from Aurora Studio." }
      ]
    },
  ];

  const demoSongs: Song[] = [];

  for (const spec of tracksSpec) {
    const wavBlob = createSynthesizedWavBlob(spec.duration, spec.bpm, spec.rootFreq, sampleRate);
    const coverSvg = generateGradientSvgCover(spec.title, spec.artist, spec.gradient);

    demoSongs.push({
      id: spec.id,
      title: spec.title,
      artist: spec.artist,
      album: spec.album,
      genre: spec.genre,
      duration: spec.duration,
      cover_url: coverSvg,
      audio_blob: wavBlob,
      is_favorite: spec.id === 'demo_track_1',
      play_count: 0,
      year: spec.year,
      file_format: spec.file_format,
      bitrate: spec.bitrate,
      sample_rate: spec.sample_rate,
      loudness_rms: spec.loudness_rms,
      lyrics: spec.lyrics,
      has_embedded_lyrics: true,
      lrc_synced_lyrics: spec.lrc_synced_lyrics,
    });
  }

  return demoSongs;
}

/**
 * Builds a valid PCM WAV binary blob synthesizing pleasant chords, bass pulses, and drums.
 */
function createSynthesizedWavBlob(durationSeconds: number, bpm: number, rootFreq: number, sampleRate: number): Blob {
  const numChannels = 2;
  const numSamples = Math.floor(sampleRate * durationSeconds);
  const leftBuffer = new Float32Array(numSamples);
  const rightBuffer = new Float32Array(numSamples);

  const beatDuration = 60 / bpm;
  const samplesPerBeat = Math.floor(sampleRate * beatDuration);

  // Synthesize pleasant musical audio
  for (let i = 0; i < numSamples; i++) {
    const time = i / sampleRate;
    const beatIndex = Math.floor(i / samplesPerBeat);
    const beatPhase = (i % samplesPerBeat) / samplesPerBeat;

    // 1. Warm Sub Bass (fundamental + 2nd harmonic) with 4-chord progression
    const chordProgression = [1.0, 1.25, 1.333, 1.5];
    const currentChordMultiplier = chordProgression[Math.floor(beatIndex / 4) % chordProgression.length];
    const bassFreq = rootFreq * currentChordMultiplier;
    const bassEnv = Math.exp(-beatPhase * 2.5);
    const bass = (Math.sin(2 * Math.PI * bassFreq * time) * 0.4 + Math.sin(2 * Math.PI * bassFreq * 2 * time) * 0.15) * (0.3 + 0.7 * bassEnv);

    // 2. Harmonic Pad / Arpeggio Chords
    const chordNote1 = bassFreq * 3;
    const chordNote2 = bassFreq * 4;
    const chordNote3 = bassFreq * 5;
    const pad = (
      Math.sin(2 * Math.PI * chordNote1 * time) * 0.12 +
      Math.sin(2 * Math.PI * chordNote2 * time + 0.5) * 0.1 +
      Math.sin(2 * Math.PI * chordNote3 * time + 1.0) * 0.08
    );

    // 3. Kick / Beat transient every beat
    let kick = 0;
    if (beatPhase < 0.2) {
      const kickPitch = Math.max(45, 140 * Math.exp(-beatPhase * 40));
      kick = Math.sin(2 * Math.PI * kickPitch * (beatPhase * beatDuration)) * Math.exp(-beatPhase * 25) * 0.65;
    }

    // 4. Snare / Hi-Hat on even beats and 8th notes
    let hihat = 0;
    const sixteenthPhase = (i % Math.floor(samplesPerBeat / 4)) / Math.floor(samplesPerBeat / 4);
    if (sixteenthPhase < 0.15) {
      const noise = (Math.random() * 2 - 1);
      hihat = noise * Math.exp(-sixteenthPhase * 40) * 0.09;
    }

    // Stereo Panning modulation
    const panL = 0.5 + 0.2 * Math.sin(time * 1.5);
    const panR = 1.0 - panL;

    // Fade in / Fade out at start and end
    let masterEnv = 1.0;
    if (time < 0.8) masterEnv = time / 0.8;
    if (time > durationSeconds - 1.2) masterEnv = Math.max(0, (durationSeconds - time) / 1.2);

    const mixL = (bass * 0.6 + pad * panL + kick * 0.7 + hihat * 0.8) * masterEnv;
    const mixR = (bass * 0.6 + pad * panR + kick * 0.7 + hihat * 0.6) * masterEnv;

    leftBuffer[i] = Math.max(-1, Math.min(1, mixL));
    rightBuffer[i] = Math.max(-1, Math.min(1, mixR));
  }

  // Encode to 16-bit PCM WAV container
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const dataSize = numSamples * blockAlign;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  // RIFF Chunk Descriptor
  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeString(view, 8, 'WAVE');

  // fmt sub-chunk
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // Subchunk1Size (16 for PCM)
  view.setUint16(20, 1, true); // AudioFormat (1 for PCM)
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true); // BitsPerSample

  // data sub-chunk
  writeString(view, 36, 'data');
  view.setUint32(40, dataSize, true);

  // Interleave L and R 16-bit PCM samples
  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const sampleL = Math.max(-1, Math.min(1, leftBuffer[i]));
    const sampleR = Math.max(-1, Math.min(1, rightBuffer[i]));

    const intL = sampleL < 0 ? sampleL * 0x8000 : sampleL * 0x7fff;
    const intR = sampleR < 0 ? sampleR * 0x8000 : sampleR * 0x7fff;

    view.setInt16(offset, intL, true);
    view.setInt16(offset + 2, intR, true);
    offset += 4;
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

function writeString(view: DataView, offset: number, string: string): void {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}

export function generateGradientSvgCover(title: string, artist: string, gradientCss: string): string {
  const initials = title
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="500" height="500" viewBox="0 0 500 500">
    <defs>
      <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#1565FF" />
        <stop offset="50%" stop-color="#7C3AED" />
        <stop offset="100%" stop-color="#06B6D4" />
      </linearGradient>
      <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="30" result="blur" />
        <feComposite in="SourceGraphic" in2="blur" operator="over" />
      </filter>
    </defs>
    <rect width="500" height="500" fill="#070A14" />
    <circle cx="250" cy="250" r="190" fill="url(#grad)" opacity="0.85" filter="url(#glow)" />
    <circle cx="250" cy="250" r="160" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="2" stroke-dasharray="8 6" />
    <circle cx="250" cy="250" r="60" fill="#05070E" stroke="rgba(255,255,255,0.4)" stroke-width="4" />
    <circle cx="250" cy="250" r="18" fill="#1565FF" />
    <text x="250" y="380" font-family="'Inter', sans-serif" font-size="20" font-weight="700" fill="#FFFFFF" text-anchor="middle" letter-spacing="3">${initials || 'AS'}</text>
    <text x="250" y="415" font-family="'Inter', sans-serif" font-size="13" font-weight="500" fill="rgba(255,255,255,0.6)" text-anchor="middle" letter-spacing="1">AURORA AUDIO</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
