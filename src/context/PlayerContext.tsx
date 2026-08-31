import React, { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react';
import { Song, Playlist, DSPSettings, DSPNodeMetrics, PlaybackState, RepeatMode, UserSettings, ThemeOption, FontOption, ActiveTab, DynamicArtworkMetrics } from '../types';
import { audioEngine, DEFAULT_DSP_SETTINGS } from '../lib/AudioEngine';
import { storage, DEFAULT_USER_SETTINGS, generateGradientSvgCover } from '../lib/storage';
import { dynamicBlurEngine } from '../lib/DynamicBlurEngine';

export const FONT_OPTIONS: FontOption[] = [
  { id: 'Inter', name: 'Inter (Audiophile Default)', family: "'Inter', sans-serif", previewText: 'Pure Transparency' },
  { id: 'Space Grotesk', name: 'Space Grotesk (Cybernetic)', family: "'Space Grotesk', sans-serif", previewText: 'Precision Synth' },
  { id: 'Sora', name: 'Sora (Modern Tech)', family: "'Sora', sans-serif", previewText: 'Acoustic Clarity' },
  { id: 'Outfit', name: 'Outfit (Geometric Clean)', family: "'Outfit', sans-serif", previewText: 'Signal Integrity' },
  { id: 'Poppins', name: 'Poppins (Soft Rounded)', family: "'Poppins', sans-serif", previewText: 'Studio Balance' },
  { id: 'Fraunces', name: 'Fraunces (Warm Editorial)', family: "'Fraunces', serif", previewText: 'Analog Warmth' },
  { id: 'DM Serif Display', name: 'DM Serif (Luxury Vintage)', family: "'DM Serif Display', serif", previewText: 'Harmonic Depth' },
  { id: 'Kalam', name: 'Kalam (Artisanal Script)', family: "'Kalam', cursive", previewText: 'Organic Acoustics' },
  { id: 'Caveat', name: 'Caveat (Handcrafted)', family: "'Caveat', cursive", previewText: 'Direct Expression' },
];

export const THEME_PRESETS: ThemeOption[] = [
  {
    id: 'spotify_dark',
    name: 'Spotify Green (Signature)',
    accent: '#1DB954',
    glow: 'rgba(29, 185, 84, 0.45)',
    bg: '#121212',
    surface: 'rgba(24, 24, 24, 0.85)',
    border: 'rgba(255, 255, 255, 0.08)',
  },
  {
    id: 'lark_player_electric',
    name: 'Lark Player Blue (Signature)',
    accent: '#0084FF',
    glow: 'rgba(0, 132, 255, 0.45)',
    bg: '#0B111E',
    surface: 'rgba(17, 26, 44, 0.85)',
    border: 'rgba(255, 255, 255, 0.09)',
  },
  {
    id: 'lark_sunset_orange',
    name: 'Lark Sunset Amber',
    accent: '#FF7A00',
    glow: 'rgba(255, 122, 0, 0.45)',
    bg: '#120B06',
    surface: 'rgba(30, 19, 12, 0.85)',
    border: 'rgba(255, 255, 255, 0.08)',
  },
  {
    id: 'lark_neon_cyan',
    name: 'Lark Neon Cyan',
    accent: '#00E5FF',
    glow: 'rgba(0, 229, 255, 0.45)',
    bg: '#041014',
    surface: 'rgba(10, 28, 35, 0.85)',
    border: 'rgba(255, 255, 255, 0.08)',
  },
  {
    id: 'aurora_deep_blue',
    name: 'Aurora Electric Blue',
    accent: '#1565FF',
    glow: 'rgba(21, 101, 255, 0.45)',
    bg: '#04060d',
    surface: 'rgba(11, 17, 33, 0.75)',
    border: 'rgba(255, 255, 255, 0.08)',
  },
  {
    id: 'aurora_violet_neon',
    name: 'Cyber Violet Neon',
    accent: '#8B5CF6',
    glow: 'rgba(139, 92, 246, 0.45)',
    bg: '#080512',
    surface: 'rgba(22, 13, 38, 0.75)',
    border: 'rgba(255, 255, 255, 0.08)',
  },
  {
    id: 'aurora_crimson_pulse',
    name: 'Crimson Pulse',
    accent: '#EF4444',
    glow: 'rgba(239, 68, 68, 0.45)',
    bg: '#0d0404',
    surface: 'rgba(31, 10, 10, 0.75)',
    border: 'rgba(255, 255, 255, 0.08)',
  },
  {
    id: 'spotify_amoled_black',
    name: 'Spotify Pure AMOLED',
    accent: '#1ED760',
    glow: 'rgba(30, 215, 96, 0.45)',
    bg: '#000000',
    surface: 'rgba(18, 18, 18, 0.95)',
    border: 'rgba(255, 255, 255, 0.1)',
  },
  {
    id: 'aurora_monochrome_pro',
    name: 'Titanium Pure',
    accent: '#E2E8F0',
    glow: 'rgba(226, 232, 240, 0.35)',
    bg: '#070708',
    surface: 'rgba(24, 24, 27, 0.75)',
    border: 'rgba(255, 255, 255, 0.1)',
  },
];

interface PlayerContextType {
  // Library & Content
  songs: Song[];
  playlists: Playlist[];
  currentSong: Song | null;
  queue: Song[];
  history: Song[];
  
  // Playback States
  playbackState: PlaybackState;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  playbackRate: number;
  repeatMode: RepeatMode;
  isShuffled: boolean;
  
  // Navigation & UI
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  isFullScreenPlayerOpen: boolean;
  setIsFullScreenPlayerOpen: (open: boolean) => void;
  
  // DSP Engine State & Actions
  dspSettings: DSPSettings;
  dspMetrics: DSPNodeMetrics;
  setBassBoost: (enabled: boolean, gainDb: number) => void;
  setTrebleBoost: (enabled: boolean, gainDb: number) => void;
  setEQBandGain: (bandIndex: number, gainDb: number) => void;
  setEQBands: (bands: number[], presetId?: string) => void;
  setEQBypass: (bypass: boolean) => void;
  setCompressor: (enabled: boolean, settings?: Partial<DSPSettings['compressor']>) => void;
  setLimiter: (enabled: boolean, thresholdDb?: number) => void;
  setMakeUpGain: (enabled: boolean, gainDb: number) => void;
  setAIEnhancementEnabled: (enabled: boolean) => void;
  setLoudnessMatch: (enabled: boolean) => void;
  setKaraokeMode: (enabled: boolean, vocalReduction?: number, preserveBass?: boolean) => void;
  toggleKaraokeMode: () => void;
  setDolbyAtmos: (enabled: boolean, options?: Partial<DSPSettings['dolbyAtmos']>) => void;
  toggleDolbyAtmos: () => void;
  resetDSPToDefault: () => void;
  
  // Transport Actions
  isPitchLocked: boolean;
  togglePitchLock: () => void;
  setPitchLock: (locked: boolean) => void;
  playSong: (song: Song, newQueue?: Song[]) => Promise<void>;
  playNext: (song: Song) => void;
  addToQueue: (song: Song) => void;
  togglePlay: () => void;
  stopPlayback: () => void;
  seek: (seconds: number) => void;
  nextTrack: () => void;
  previousTrack: () => void;
  setVolume: (vol: number) => void;
  setPlaybackRate: (rate: number) => void;
  setRepeatMode: (mode: RepeatMode) => void;
  setSingleSongLoop: (enabled: boolean) => void;
  toggleRepeat: () => void;
  toggleShuffle: () => void;
  
  // Library Operations
  importFiles: (files: FileList | File[]) => Promise<void>;
  addSong: (song: Song) => Promise<void>;
  refreshLibrary: () => Promise<void>;
  toggleFavorite: (songId: string) => Promise<void>;
  deleteSong: (songId: string) => Promise<void>;
  deleteSongs: (songIds: string[]) => Promise<void>;
  createPlaylist: (name: string, description?: string, songIds?: string[]) => Promise<Playlist>;
  deletePlaylist: (playlistId: string) => Promise<void>;
  addSongToPlaylist: (playlistId: string, songId: string) => Promise<void>;
  removeSongFromPlaylist: (playlistId: string, songId: string) => Promise<void>;
  
  // Settings & Theming
  userSettings: UserSettings;
  updateSettings: (newSettings: Partial<UserSettings>) => Promise<void>;
  currentTheme: ThemeOption;
  setTheme: (themeId: string) => void;
  setFontFamily: (fontId: string) => void;
  artworkAnalysis: DynamicArtworkMetrics;
}

const PlayerContext = createContext<PlayerContextType | null>(null);

export const PlayerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Core Library State
  const [songs, setSongs] = useState<Song[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [currentSong, setCurrentSong] = useState<Song | null>(null);
  const [queue, setQueue] = useState<Song[]>([]);
  const [history, setHistory] = useState<Song[]>([]);

  // Playback Control State
  const [playbackState, setPlaybackState] = useState<PlaybackState>('idle');
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(0.85);
  const [playbackRate, setPlaybackRateState] = useState(1.0);
  const [isPitchLocked, setIsPitchLockedState] = useState<boolean>(true);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('all');
  const [isShuffled, setIsShuffled] = useState(false);

  // Navigation UI State
  const [activeTab, setActiveTab] = useState<ActiveTab>('library');
  const [isFullScreenPlayerOpen, setIsFullScreenPlayerOpen] = useState(false);

  // DSP Real-time State
  const [dspSettings, setDspSettings] = useState<DSPSettings>(DEFAULT_DSP_SETTINGS);
  const [dspMetrics, setDspMetrics] = useState<DSPNodeMetrics>({
    inputRms: -90,
    inputPeak: -90,
    compressorGainReduction: 0,
    limiterGainReduction: 0,
    outputPeak: -90,
    outputRms: -90,
    crestFactor: 0,
    noiseFloor: -70,
    spectralBalance: { bass: 0, mid: 0, treble: 0 },
  });

  // Settings, Theme & Dynamic Artwork Blur
  const [userSettings, setUserSettings] = useState<UserSettings>(DEFAULT_USER_SETTINGS);
  const [currentTheme, setCurrentTheme] = useState<ThemeOption>(THEME_PRESETS[0]);
  const [artworkAnalysis, setArtworkAnalysis] = useState<DynamicArtworkMetrics>({
    avgLuminance: 0.18,
    contrastRatio: 0.22,
    dominantRgb: [21, 101, 255],
    accentRgb: [124, 58, 237],
    dominantHex: '#1565FF',
    accentHex: '#7C3AED',
    isDark: true,
    isHighContrast: false,
    blurRadiusPx: 32,
    saturatePercent: 150,
    brightnessPercent: 100,
    overlayAlpha: 0.3,
    glassBackdropCss: 'blur(32px) saturate(150%) brightness(100%)',
  });

  // Periodic metric polling ref
  const metricAnimationFrameRef = useRef<number | null>(null);
  const resumeSaveIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize DB and load Library on boot
  useEffect(() => {
    const initApp = async () => {
      try {
        const loadedSettings = await storage.getUserSettings();
        setUserSettings(loadedSettings);

        // Apply saved theme
        const matchedTheme = THEME_PRESETS.find((t) => t.id === loadedSettings.theme_id) || THEME_PRESETS[0];
        applyThemeVariables(matchedTheme);
        setCurrentTheme(matchedTheme);

        // Apply saved font
        applyFontVariable(loadedSettings.font_family);

        // Load songs and playlists (or synthesize demo reference tracks on first launch)
        const allSongs = await storage.ensureInitializedWithDemoTracks();
        setSongs(allSongs);
        setQueue(allSongs);

        const allPlaylists = await storage.getAllPlaylists();
        setPlaylists(allPlaylists);

        // Prepare initial song
        if (allSongs.length > 0) {
          const lastSession = await storage.getPlaybackState();
          const targetSong = allSongs.find((s) => s.id === lastSession?.songId) || allSongs[0];
          setCurrentSong(targetSong);
          if (targetSong) {
            audioEngine.loadSong(targetSong);
          }
        }
      } catch (err) {
        console.error('[PlayerContext] Boot error:', err);
      }
    };

    initApp();
  }, []);

  // Listen to AudioEngine Events
  useEffect(() => {
    const handleTimeUpdate = (time: number) => setCurrentTime(time);
    const handleDurationChange = (dur: number) => setDuration(dur);
    const handleStateChange = (state: PlaybackState) => setPlaybackState(state);
    const handleEnded = () => handleTrackEnded();

    audioEngine.on('timeupdate', handleTimeUpdate);
    audioEngine.on('durationchange', handleDurationChange);
    audioEngine.on('statechange', handleStateChange);
    audioEngine.on('ended', handleEnded);

    return () => {
      audioEngine.off('timeupdate', handleTimeUpdate);
      audioEngine.off('durationchange', handleDurationChange);
      audioEngine.off('statechange', handleStateChange);
      audioEngine.off('ended', handleEnded);
    };
  }, [queue, currentSong, repeatMode, isShuffled]);

  // Resume State Periodic Saver (Every 5 seconds per spec)
  useEffect(() => {
    resumeSaveIntervalRef.current = setInterval(() => {
      if (currentSong) {
        storage.savePlaybackState({
          songId: currentSong.id,
          currentTime: audioEngine.getCurrentTime(),
          queueIds: queue.map((s) => s.id),
        });
      }
    }, 5000);

    return () => {
      if (resumeSaveIntervalRef.current) {
        clearInterval(resumeSaveIntervalRef.current);
      }
    };
  }, [currentSong, queue]);

  // Dynamic Blur & Artwork Contrast Analysis Effect
  useEffect(() => {
    let isMounted = true;

    const analyze = async () => {
      if (currentSong?.cover_url) {
        const metrics = await dynamicBlurEngine.analyzeArtwork(
          currentSong.cover_url,
          userSettings.dynamic_blur_mode || 'adaptive_auto',
          userSettings.dynamic_blur_intensity || 1.0
        );
        if (isMounted) {
          setArtworkAnalysis(metrics);
        }
      } else {
        const fallback = await dynamicBlurEngine.analyzeArtwork(
          undefined,
          userSettings.dynamic_blur_mode || 'adaptive_auto',
          userSettings.dynamic_blur_intensity || 1.0
        );
        if (isMounted) {
          setArtworkAnalysis(fallback);
        }
      }
    };

    analyze();

    return () => {
      isMounted = false;
    };
  }, [currentSong?.cover_url, userSettings.dynamic_blur_mode, userSettings.dynamic_blur_intensity]);

  // Apply Theme CSS variables
  const applyThemeVariables = (theme: ThemeOption) => {
    const root = document.documentElement;
    root.style.setProperty('--aurora-accent', theme.accent);
    root.style.setProperty('--aurora-accent-glow', theme.glow);
    root.style.setProperty('--aurora-bg', theme.bg);
    root.style.setProperty('--aurora-surface', theme.surface);
    root.style.setProperty('--aurora-border', theme.border);
  };

  const applyFontVariable = (fontFamily: string) => {
    const matched = FONT_OPTIONS.find((f) => f.id === fontFamily) || FONT_OPTIONS[0];
    document.body.style.fontFamily = matched.family;
  };

  // ==========================================
  // TRANSPORT ACTIONS
  // ==========================================

  const playSong = async (song: Song, newQueue?: Song[]) => {
    try {
      if (newQueue) {
        setQueue(newQueue);
      } else if (!queue.some((s) => s.id === song.id)) {
        setQueue((prev) => [song, ...prev]);
      }

      if (currentSong && currentSong.id !== song.id) {
        setHistory((prev) => [currentSong, ...prev.slice(0, 30)]);
      }

      setCurrentSong(song);
      await audioEngine.loadSong(song);
      await audioEngine.play();

      // Update play count & last played
      const updatedSong: Song = {
        ...song,
        play_count: (song.play_count || 0) + 1,
        last_played: Date.now(),
      };
      await storage.saveSong(updatedSong);
      setSongs((prev) => prev.map((s) => (s.id === song.id ? updatedSong : s)));
    } catch (e) {
      console.error('[PlayerContext] Play error:', e);
    }
  };

  const playNext = (song: Song) => {
    setQueue((prevQueue) => {
      const filtered = prevQueue.filter((s) => s.id !== song.id);
      if (!currentSong) {
        return [song, ...filtered];
      }
      const currentIndex = filtered.findIndex((s) => s.id === currentSong.id);
      if (currentIndex === -1) {
        return [currentSong, song, ...filtered];
      }
      const nextQueue = [...filtered];
      nextQueue.splice(currentIndex + 1, 0, song);
      return nextQueue;
    });

    if (!currentSong) {
      playSong(song);
    }
  };

  const addToQueue = (song: Song) => {
    setQueue((prevQueue) => {
      const filtered = prevQueue.filter((s) => s.id !== song.id);
      return [...filtered, song];
    });

    if (!currentSong) {
      playSong(song);
    }
  };

  const togglePlay = () => {
    audioEngine.togglePlay();
  };

  const stopPlayback = () => {
    audioEngine.pause();
    audioEngine.seek(0);
    setCurrentTime(0);
  };

  const seek = (seconds: number) => {
    audioEngine.seek(seconds);
    setCurrentTime(seconds);
  };

  const nextTrack = useCallback(() => {
    if (queue.length === 0) return;

    if (repeatMode === 'one' && currentSong) {
      seek(0);
      audioEngine.play();
      return;
    }

    const currentIndex = queue.findIndex((s) => s.id === currentSong?.id);
    let nextIndex = 0;

    if (isShuffled && queue.length > 1) {
      let randomIndex = currentIndex;
      while (randomIndex === currentIndex) {
        randomIndex = Math.floor(Math.random() * queue.length);
      }
      nextIndex = randomIndex;
    } else if (currentIndex !== -1 && currentIndex < queue.length - 1) {
      nextIndex = currentIndex + 1;
    } else if (repeatMode === 'all') {
      nextIndex = 0;
    } else {
      audioEngine.pause();
      return;
    }

    const nextSong = queue[nextIndex];
    if (nextSong) {
      playSong(nextSong);
    }
  }, [queue, currentSong, isShuffled, repeatMode]);

  const previousTrack = useCallback(() => {
    if (currentTime > 3) {
      seek(0);
      return;
    }

    if (history.length > 0) {
      const prevSong = history[0];
      setHistory((prev) => prev.slice(1));
      playSong(prevSong);
      return;
    }

    const currentIndex = queue.findIndex((s) => s.id === currentSong?.id);
    if (currentIndex > 0) {
      playSong(queue[currentIndex - 1]);
    } else {
      seek(0);
    }
  }, [currentTime, history, queue, currentSong]);

  const handleTrackEnded = useCallback(() => {
    if (repeatMode === 'one' && currentSong) {
      seek(0);
      audioEngine.play();
    } else {
      nextTrack();
    }
  }, [repeatMode, currentSong, nextTrack]);

  useEffect(() => {
    audioEngine.setLoop(repeatMode === 'one');
  }, [repeatMode]);

  const setVolume = (vol: number) => {
    setVolumeState(vol);
    audioEngine.setVolume(vol);
  };

  const setPlaybackRate = (rate: number) => {
    setPlaybackRateState(rate);
    audioEngine.setPlaybackRate(rate);
  };

  const setPitchLock = (locked: boolean) => {
    setIsPitchLockedState(locked);
    audioEngine.setPreservesPitch(locked);
  };

  const togglePitchLock = () => {
    const next = !isPitchLocked;
    setIsPitchLockedState(next);
    audioEngine.setPreservesPitch(next);
  };

  const setSingleSongLoop = (enabled: boolean) => {
    setRepeatMode(enabled ? 'one' : 'off');
  };

  const toggleRepeat = () => {
    const modes: RepeatMode[] = ['off', 'all', 'one'];
    const nextMode = modes[(modes.indexOf(repeatMode) + 1) % modes.length];
    setRepeatMode(nextMode);
  };

  const toggleShuffle = () => {
    setIsShuffled((prev) => !prev);
  };

  // ==========================================
  // DSP MODIFIERS (50ms Smooth Ramped)
  // ==========================================

  const setBassBoost = (enabled: boolean, gainDb: number) => {
    audioEngine.setBassBoost(enabled, gainDb);
    setDspSettings(audioEngine.getDSPSettings());
  };

  const setTrebleBoost = (enabled: boolean, gainDb: number) => {
    audioEngine.setTrebleBoost(enabled, gainDb);
    setDspSettings(audioEngine.getDSPSettings());
  };

  const setEQBandGain = (bandIndex: number, gainDb: number) => {
    audioEngine.setEQBandGain(bandIndex, gainDb);
    setDspSettings(audioEngine.getDSPSettings());
  };

  const setEQBands = (bands: number[], presetId: string = 'custom') => {
    audioEngine.setEQBands(bands, presetId);
    setDspSettings(audioEngine.getDSPSettings());
  };

  const setEQBypass = (bypass: boolean) => {
    audioEngine.setEQBypass(bypass);
    setDspSettings(audioEngine.getDSPSettings());
  };

  const setCompressor = (enabled: boolean, settings?: Partial<DSPSettings['compressor']>) => {
    audioEngine.setCompressor(enabled, settings);
    setDspSettings(audioEngine.getDSPSettings());
  };

  const setLimiter = (enabled: boolean, thresholdDb?: number) => {
    audioEngine.setLimiter(enabled, thresholdDb);
    setDspSettings(audioEngine.getDSPSettings());
  };

  const setMakeUpGain = (enabled: boolean, gainDb: number) => {
    audioEngine.setMakeUpGain(enabled, gainDb);
    setDspSettings(audioEngine.getDSPSettings());
  };

  const setAIEnhancementEnabled = (enabled: boolean) => {
    const nextSettings = audioEngine.getDSPSettings();
    nextSettings.aiEnhancement.enabled = enabled;
    audioEngine.applyAllDSPSettings(nextSettings);
    setDspSettings(audioEngine.getDSPSettings());
  };

  const setLoudnessMatch = (enabled: boolean) => {
    const nextSettings = audioEngine.getDSPSettings();
    nextSettings.loudnessMatch.enabled = enabled;
    audioEngine.applyAllDSPSettings(nextSettings);
    setDspSettings(audioEngine.getDSPSettings());
  };

  const setKaraokeMode = (enabled: boolean, vocalReduction: number = 1.0, preserveBass: boolean = true) => {
    audioEngine.setKaraokeMode(enabled, vocalReduction, preserveBass);
    setDspSettings(audioEngine.getDSPSettings());
  };

  const toggleKaraokeMode = () => {
    const current = dspSettings.karaokeMode?.enabled ?? false;
    audioEngine.setKaraokeMode(!current, dspSettings.karaokeMode?.vocalReduction ?? 1.0, dspSettings.karaokeMode?.preserveBass ?? true);
    setDspSettings(audioEngine.getDSPSettings());
  };

  const setDolbyAtmos = (enabled: boolean, options?: Partial<DSPSettings['dolbyAtmos']>) => {
    audioEngine.setDolbyAtmos(enabled, options);
    setDspSettings(audioEngine.getDSPSettings());
  };

  const toggleDolbyAtmos = () => {
    const current = dspSettings.dolbyAtmos?.enabled ?? false;
    audioEngine.setDolbyAtmos(!current, dspSettings.dolbyAtmos);
    setDspSettings(audioEngine.getDSPSettings());
  };

  const resetDSPToDefault = () => {
    audioEngine.applyAllDSPSettings(DEFAULT_DSP_SETTINGS);
    setDspSettings(DEFAULT_DSP_SETTINGS);
  };

  // ==========================================
  // LIBRARY & FILE IMPORT
  // ==========================================

  const importFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    const newSongs: Song[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (!file.type.startsWith('audio/') && !/\.(mp3|flac|wav|aac|m4a|ogg|opus|aiff)$/i.test(file.name)) {
        continue;
      }

      // Parse metadata from filename
      const cleanName = file.name.replace(/\.[^/.]+$/, '');
      let title = cleanName;
      let artist = 'Local Artist';
      let album = 'Local Collection';

      if (cleanName.includes(' - ')) {
        const parts = cleanName.split(' - ');
        artist = parts[0].trim();
        title = parts[1].trim();
      }

      const songId = `imported_${Date.now()}_${i}_${Math.random().toString(36).substring(2, 7)}`;
      const format = file.name.split('.').pop()?.toLowerCase() || 'mp3';
      const coverUrl = generateGradientSvgCover(title, artist, 'linear-gradient(135deg, #1565FF 0%, #8B5CF6 100%)');

      const song: Song = {
        id: songId,
        title,
        artist,
        album,
        genre: 'Local Audio',
        duration: 0,
        audio_blob: file,
        cover_url: coverUrl,
        is_favorite: false,
        play_count: 0,
        file_format: format,
        sample_rate: 44100,
        bitrate: 320,
        year: new Date().getFullYear(),
      };

      // Measure duration quickly using Audio element safely
      try {
        const tempUrl = URL.createObjectURL(file);
        const tempAudio = new Audio();
        tempAudio.preload = 'metadata';
        await new Promise<void>((res) => {
          const cleanup = () => {
            try {
              URL.revokeObjectURL(tempUrl);
            } catch (_) {}
            res();
          };
          tempAudio.onloadedmetadata = () => {
            if (Number.isFinite(tempAudio.duration)) {
              song.duration = Math.round(tempAudio.duration);
            }
            cleanup();
          };
          tempAudio.onerror = () => {
            cleanup();
          };
          tempAudio.src = tempUrl;
        });
      } catch (e) {
        // Fallback default duration
        song.duration = 180;
      }

      newSongs.push(song);
    }

    if (newSongs.length > 0) {
      await storage.saveSongs(newSongs);
      setSongs((prev) => [...newSongs, ...prev]);
      setQueue((prev) => [...prev, ...newSongs]);

      // If nothing was playing, load the first imported song
      if (!currentSong && newSongs.length > 0) {
        playSong(newSongs[0]);
      }
    }
  };

  const toggleFavorite = async (songId: string) => {
    const song = songs.find((s) => s.id === songId);
    if (!song) return;

    const updated: Song = { ...song, is_favorite: !song.is_favorite };
    await storage.saveSong(updated);
    setSongs((prev) => prev.map((s) => (s.id === songId ? updated : s)));
    if (currentSong?.id === songId) {
      setCurrentSong(updated);
    }
  };

  const addSong = async (newSong: Song) => {
    await storage.saveSong(newSong);
    setSongs((prev) => [newSong, ...prev]);
  };

  const refreshLibrary = async () => {
    const loadedSongs = await storage.getAllSongs();
    setSongs(loadedSongs);
  };

  const deleteSong = async (songId: string) => {
    await storage.deleteSong(songId);
    setSongs((prev) => prev.filter((s) => s.id !== songId));
    setQueue((prev) => prev.filter((s) => s.id !== songId));
    if (currentSong?.id === songId) {
      nextTrack();
    }
  };

  const deleteSongs = async (songIds: string[]) => {
    if (!songIds || songIds.length === 0) return;
    const songSet = new Set(songIds);
    for (const id of songIds) {
      await storage.deleteSong(id);
    }
    setSongs((prev) => prev.filter((s) => !songSet.has(s.id)));
    setQueue((prev) => prev.filter((s) => !songSet.has(s.id)));
    if (currentSong && songSet.has(currentSong.id)) {
      nextTrack();
    }
  };

  const createPlaylist = async (name: string, description: string = '', songIds: string[] = []) => {
    const newPlaylist: Playlist = {
      id: `playlist_${Date.now()}`,
      name,
      description,
      song_ids: songIds,
      created_date: Date.now(),
      updated_date: Date.now(),
      cover_url: songs.find((s) => songIds.includes(s.id))?.cover_url || songs[0]?.cover_url,
    };

    await storage.savePlaylist(newPlaylist);
    setPlaylists((prev) => [newPlaylist, ...prev]);
    return newPlaylist;
  };

  const deletePlaylist = async (playlistId: string) => {
    await storage.deletePlaylist(playlistId);
    setPlaylists((prev) => prev.filter((p) => p.id !== playlistId));
  };

  const addSongToPlaylist = async (playlistId: string, songId: string) => {
    const pl = playlists.find((p) => p.id === playlistId);
    if (!pl || pl.song_ids.includes(songId)) return;

    const updated: Playlist = {
      ...pl,
      song_ids: [...pl.song_ids, songId],
      updated_date: Date.now(),
    };
    await storage.savePlaylist(updated);
    setPlaylists((prev) => prev.map((p) => (p.id === playlistId ? updated : p)));
  };

  const removeSongFromPlaylist = async (playlistId: string, songId: string) => {
    const pl = playlists.find((p) => p.id === playlistId);
    if (!pl) return;

    const updated: Playlist = {
      ...pl,
      song_ids: pl.song_ids.filter((id) => id !== songId),
      updated_date: Date.now(),
    };
    await storage.savePlaylist(updated);
    setPlaylists((prev) => prev.map((p) => (p.id === playlistId ? updated : p)));
  };

  // ==========================================
  // SETTINGS & THEME CUSTOMIZATION
  // ==========================================

  const updateSettings = async (newSettings: Partial<UserSettings>) => {
    const updated = { ...userSettings, ...newSettings };
    setUserSettings(updated);
    await storage.saveUserSettings(updated);
  };

  const setTheme = (themeId: string) => {
    const matched = THEME_PRESETS.find((t) => t.id === themeId) || THEME_PRESETS[0];
    setCurrentTheme(matched);
    applyThemeVariables(matched);
    updateSettings({ theme_id: themeId, accent_color: matched.accent });
  };

  const setFontFamily = (fontId: string) => {
    applyFontVariable(fontId);
    updateSettings({ font_family: fontId });
  };

  const isPlaying = playbackState === 'playing';

  return (
    <PlayerContext.Provider
      value={{
        songs,
        playlists,
        currentSong,
        queue,
        history,
        playbackState,
        isPlaying,
        currentTime,
        duration,
        volume,
        playbackRate,
        repeatMode,
        isShuffled,
        activeTab,
        setActiveTab,
        isFullScreenPlayerOpen,
        setIsFullScreenPlayerOpen,
        dspSettings,
        dspMetrics,
        setBassBoost,
        setTrebleBoost,
        setEQBandGain,
        setEQBands,
        setEQBypass,
        setCompressor,
        setLimiter,
        setMakeUpGain,
        setAIEnhancementEnabled,
        setLoudnessMatch,
        setKaraokeMode,
        toggleKaraokeMode,
        setDolbyAtmos,
        toggleDolbyAtmos,
        resetDSPToDefault,
        isPitchLocked,
        togglePitchLock,
        setPitchLock,
        playSong,
        playNext,
        addToQueue,
        togglePlay,
        stopPlayback,
        seek,
        nextTrack,
        previousTrack,
        setVolume,
        setPlaybackRate,
        setRepeatMode,
        setSingleSongLoop,
        toggleRepeat,
        toggleShuffle,
        importFiles,
        addSong,
        refreshLibrary,
        toggleFavorite,
        deleteSong,
        deleteSongs,
        createPlaylist,
        deletePlaylist,
        addSongToPlaylist,
        removeSongFromPlaylist,
        userSettings,
        updateSettings,
        currentTheme,
        setTheme,
        setFontFamily,
        artworkAnalysis,
      }}
    >
      {children}
    </PlayerContext.Provider>
  );
};

export const usePlayer = () => {
  const context = useContext(PlayerContext);
  if (!context) {
    throw new Error('usePlayer must be used within a PlayerProvider');
  }
  return context;
};
