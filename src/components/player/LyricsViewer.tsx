/**
 * Lark Player & Spotify Style Synchronized Floating/FullScreen Lyrics Viewer
 * 
 * Features matching Lark Player:
 * 1. Synchronized karaoke-style active line highlighting with progressive glow
 * 2. Big smooth auto-scrolling typography with clickable seek to timestamp
 * 3. Quick offset adjustment (+0.5s / -0.5s) to calibrate out-of-sync lyrics
 * 4. Offline LRC file import & integrated LRC text editor
 * 5. Dynamic blurred backdrop mirroring Lark / Spotify immersive lyrics layout
 */

import React, { useState, useEffect, useRef } from 'react';
import { usePlayer } from '../../context/PlayerContext';
import { storage } from '../../lib/storage';
import { 
  AlignLeft, 
  Sparkles, 
  Edit3, 
  Check, 
  X, 
  Plus, 
  Minus, 
  RotateCcw,
  Upload,
  Music2,
  FileText,
  Mic,
  MicOff,
  VolumeX,
  Radio
} from 'lucide-react';

interface LyricsProps {
  onClose?: () => void;
  compact?: boolean;
}

export const LyricsViewer: React.FC<LyricsProps> = ({ onClose, compact = false }) => {
  const { currentSong, currentTime, seek, currentTheme, dspSettings, toggleKaraokeMode, setKaraokeMode } = usePlayer();
  const isKaraokeActive = dspSettings.karaokeMode?.enabled ?? false;
  const [activeLineIndex, setActiveLineIndex] = useState<number>(-1);
  const [isEditing, setIsEditing] = useState(false);
  const [rawLrcText, setRawLrcText] = useState('');
  const [customParsedLyrics, setCustomParsedLyrics] = useState<Array<{ time: number; text: string }> | null>(null);
  const [syncOffsetSec, setSyncOffsetSec] = useState<number>(0);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const activeLineRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Reset custom states whenever track changes
  useEffect(() => {
    setCustomParsedLyrics(null);
    setIsEditing(false);
    setRawLrcText('');
    setSyncOffsetSec(0);
    setActiveLineIndex(-1);
  }, [currentSong?.id]);

  // Parse raw LRC string into timestamped items
  const parseLRC = (text: string): Array<{ time: number; text: string }> => {
    if (!text || !text.trim()) return [];
    const lines = text.split('\n');
    const result: Array<{ time: number; text: string }> = [];
    const timeRegex = /\[(\d{2}):(\d{2})(?:\.(\d{2,3}))?\]/g;

    lines.forEach((line) => {
      let match;
      const cleanText = line.replace(timeRegex, '').trim();
      timeRegex.lastIndex = 0;
      while ((match = timeRegex.exec(line)) !== null) {
        const min = parseInt(match[1], 10);
        const sec = parseInt(match[2], 10);
        const ms = match[3] ? (match[3].length === 2 ? parseInt(match[3], 10) * 10 : parseInt(match[3], 10)) : 0;
        const totalTime = min * 60 + sec + ms / 1000;
        if (cleanText) {
          result.push({ time: totalTime, text: cleanText });
        }
      }
    });

    return result.sort((a, b) => a.time - b.time);
  };

  // Resolve current active lyrics list - returns EMPTY array if no lyrics exist in audio
  const lyricsList = React.useMemo(() => {
    if (customParsedLyrics) return customParsedLyrics;

    if (currentSong?.lrc_synced_lyrics && currentSong.lrc_synced_lyrics.length > 0) {
      return currentSong.lrc_synced_lyrics;
    }

    if (currentSong?.lyrics && currentSong.lyrics.trim().length > 0) {
      const parsed = parseLRC(currentSong.lyrics);
      if (parsed.length > 0) return parsed;
      
      const plainLines = currentSong.lyrics.split('\n').map(l => l.trim()).filter(Boolean);
      if (plainLines.length > 0) {
        const songDuration = currentSong.duration || 60;
        const interval = songDuration / plainLines.length;
        return plainLines.map((line, idx) => ({
          time: idx * interval,
          text: line
        }));
      }
    }

    // No lyrics embedded or provided => return empty list
    return [];
  }, [currentSong, customParsedLyrics]);

  // Track active line based on current playback time + user sync offset
  useEffect(() => {
    if (!lyricsList || lyricsList.length === 0) {
      setActiveLineIndex(-1);
      return;
    }

    const adjustedTime = Math.max(0, currentTime + syncOffsetSec);
    let currentIndex = -1;
    for (let i = 0; i < lyricsList.length; i++) {
      if (adjustedTime >= lyricsList[i].time) {
        currentIndex = i;
      } else {
        break;
      }
    }

    setActiveLineIndex(currentIndex);
  }, [currentTime, syncOffsetSec, lyricsList]);

  // Lark Player / Spotify style center auto-scroll
  useEffect(() => {
    if (activeLineRef.current && containerRef.current && !isEditing && lyricsList.length > 0) {
      activeLineRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
  }, [activeLineIndex, isEditing, lyricsList.length]);

  const handleSaveCustomLrc = async () => {
    if (!rawLrcText.trim()) {
      setCustomParsedLyrics([]);
      setIsEditing(false);
      return;
    }
    const parsed = parseLRC(rawLrcText);
    if (parsed.length > 0) {
      setCustomParsedLyrics(parsed);
    } else {
      const plainLines = rawLrcText.split('\n').map(l => l.trim()).filter(Boolean);
      const songDuration = currentSong?.duration || 60;
      const interval = songDuration / (plainLines.length || 1);
      setCustomParsedLyrics(plainLines.map((line, idx) => ({
        time: idx * interval,
        text: line
      })));
    }

    // Persist to current song in storage if available
    if (currentSong) {
      try {
        const updated = {
          ...currentSong,
          lyrics: rawLrcText.trim(),
          has_embedded_lyrics: true,
          lrc_synced_lyrics: parsed.length > 0 ? parsed : undefined
        };
        await storage.saveSong(updated);
      } catch (err) {
        console.warn('Could not persist lyrics to storage', err);
      }
    }

    setIsEditing(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      const content = evt.target?.result as string;
      if (content) {
        const parsed = parseLRC(content);
        if (parsed.length > 0) {
          setCustomParsedLyrics(parsed);
          setRawLrcText(content);
        } else {
          const plainLines = content.split('\n').map(l => l.trim()).filter(Boolean);
          const songDuration = currentSong?.duration || 60;
          const interval = songDuration / (plainLines.length || 1);
          setCustomParsedLyrics(plainLines.map((line, idx) => ({
            time: idx * interval,
            text: line
          })));
          setRawLrcText(content);
        }

        if (currentSong) {
          try {
            const updated = {
              ...currentSong,
              lyrics: content.trim(),
              has_embedded_lyrics: true,
              lrc_synced_lyrics: parsed.length > 0 ? parsed : undefined
            };
            await storage.saveSong(updated);
          } catch (err) {
            console.warn('Could not persist lyrics to storage', err);
          }
        }
      }
    };
    reader.readAsText(file);
  };

  const formatLineTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const hasLyrics = lyricsList.length > 0;

  return (
    <div className={`relative flex flex-col h-full rounded-3xl bg-slate-950/90 border border-white/10 backdrop-blur-3xl overflow-hidden ${
      compact ? 'p-4' : 'p-6'
    }`}>
      {/* Lark / Spotify Ambient Background Blur */}
      <div 
        className="absolute inset-0 pointer-events-none opacity-30"
        style={{
          background: `radial-gradient(ellipse at top, ${currentTheme.glow} 0%, transparent 70%)`
        }}
      />

      {/* Header with Lark Player Controls */}
      <div className="relative z-10 flex items-center justify-between border-b border-white/10 pb-3 mb-2">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-blue-500/20 text-blue-400 border border-blue-500/30">
            <AlignLeft className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-white">
                Synchronized Lyrics
              </h3>
              {hasLyrics ? (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-semibold">
                  LRC Live
                </span>
              ) : (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-800/80 text-slate-400 border border-white/10 font-semibold">
                  No Lyrics
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-400">
              {hasLyrics ? 'Tap any line to jump audio directly' : 'No embedded lyric tracks found'}
            </p>
          </div>
        </div>

        {/* Sync Offset Calibration (+/- 0.5s) & Edit Actions & Karaoke Toggle */}
        <div className="flex items-center gap-1.5">
          {/* Karaoke Mode Toggle Button */}
          <button
            onClick={toggleKaraokeMode}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 shadow-sm active:scale-95 ${
              isKaraokeActive
                ? 'bg-gradient-to-r from-rose-500 to-pink-600 text-white shadow-rose-900/40 shadow-md ring-1 ring-rose-400/50'
                : 'bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-white border border-white/10'
            }`}
            title={
              isKaraokeActive
                ? 'Karaoke Mode Active: Vocals filtered from audio stream (Click to restore vocals)'
                : 'Toggle Karaoke Mode: Remove vocal center channel in real-time for sing-along'
            }
          >
            {isKaraokeActive ? (
              <>
                <Mic className="w-3.5 h-3.5 animate-bounce text-white" />
                <span className="text-[11px] font-bold tracking-tight">Karaoke ON</span>
              </>
            ) : (
              <>
                <MicOff className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-[11px] font-medium hidden sm:inline">Karaoke</span>
              </>
            )}
          </button>

          {/* Sync Offset Tools (only shown when lyrics are available) */}
          {hasLyrics && (
            <div className="flex items-center gap-1 px-2 py-1 rounded-xl bg-slate-900/80 border border-white/10 text-xs font-mono text-slate-300">
              <button
                onClick={() => setSyncOffsetSec((prev) => +(prev - 0.5).toFixed(1))}
                className="p-1 hover:text-white transition-colors"
                title="Lyrics earlier (-0.5s)"
              >
                <Minus className="w-3 h-3" />
              </button>
              <span className="text-[10px] font-semibold min-w-[36px] text-center">
                {syncOffsetSec > 0 ? `+${syncOffsetSec}s` : `${syncOffsetSec}s`}
              </span>
              <button
                onClick={() => setSyncOffsetSec((prev) => +(prev + 0.5).toFixed(1))}
                className="p-1 hover:text-white transition-colors"
                title="Lyrics later (+0.5s)"
              >
                <Plus className="w-3 h-3" />
              </button>
              {syncOffsetSec !== 0 && (
                <button
                  onClick={() => setSyncOffsetSec(0)}
                  className="p-1 text-slate-400 hover:text-amber-300 transition-colors"
                  title="Reset sync offset"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
              )}
            </div>
          )}

          {/* Import .lrc file button */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".lrc,.txt"
            className="hidden"
            onChange={handleFileUpload}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="p-2 rounded-xl bg-slate-900/80 hover:bg-slate-800 text-slate-400 hover:text-white border border-white/10 transition-all flex items-center gap-1 text-xs"
            title="Import .LRC File"
          >
            <Upload className="w-3.5 h-3.5" />
            {!compact && <span className="text-[11px] font-medium hidden sm:inline">Import LRC</span>}
          </button>

          {/* Edit LRC Text */}
          <button
            onClick={() => {
              if (!isEditing) {
                if (lyricsList.length > 0) {
                  const serialized = lyricsList.map(l => {
                    const m = Math.floor(l.time / 60);
                    const s = Math.floor(l.time % 60);
                    const ms = Math.floor((l.time % 1) * 100);
                    return `[${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}.${ms < 10 ? '0' : ''}${ms}] ${l.text}`;
                  }).join('\n');
                  setRawLrcText(serialized);
                } else {
                  setRawLrcText(currentSong?.lyrics || '');
                }
              }
              setIsEditing(!isEditing);
            }}
            className={`p-2 rounded-xl transition-all flex items-center gap-1 text-xs ${
              isEditing ? 'bg-blue-600 text-white' : 'bg-slate-900/80 text-slate-400 hover:text-white border border-white/10'
            }`}
            title={isEditing ? 'Cancel Edit' : (hasLyrics ? 'Edit LRC Text' : 'Add Lyrics')}
          >
            <Edit3 className="w-3.5 h-3.5" />
            {!compact && (
              <span className="text-[11px] font-medium hidden sm:inline">
                {isEditing ? 'Cancel' : (hasLyrics ? 'Edit' : 'Add')}
              </span>
            )}
          </button>

          {onClose && (
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-all"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Karaoke Active Live Banner */}
      {isKaraokeActive && (
        <div className="relative z-10 mb-3 px-3.5 py-2.5 rounded-2xl bg-gradient-to-r from-rose-950/70 via-pink-950/50 to-slate-900/90 border border-rose-500/40 backdrop-blur-md flex items-center justify-between gap-3 shadow-lg shadow-rose-950/30">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-1.5 rounded-xl bg-rose-500/20 text-rose-300 border border-rose-500/40 animate-pulse shrink-0">
              <Mic className="w-4 h-4" />
            </div>
            <div className="truncate">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-rose-200 tracking-tight">Karaoke Mode Active</span>
                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-rose-500/30 text-rose-200 font-semibold border border-rose-400/30">
                  Vocals Cut
                </span>
              </div>
              <p className="text-[10px] text-rose-300/80 truncate">
                Center vocal frequency cancellation applied in real-time
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setKaraokeMode(true, 1.0, !(dspSettings.karaokeMode?.preserveBass ?? true))}
              className={`px-2 py-1 rounded-lg text-[10px] font-mono transition-all border ${
                dspSettings.karaokeMode?.preserveBass
                  ? 'bg-rose-500/30 text-rose-200 border-rose-400/40 font-semibold'
                  : 'bg-black/30 text-slate-400 border-white/10'
              }`}
              title="Preserve Kick & Bass Punch below 180Hz"
            >
              {dspSettings.karaokeMode?.preserveBass ? 'Bass Lock ON' : 'Full Cut'}
            </button>
            <button
              onClick={toggleKaraokeMode}
              className="px-2 py-1 rounded-lg text-[10px] font-semibold bg-white/10 hover:bg-rose-600 text-white transition-all border border-white/10"
            >
              Turn Off
            </button>
          </div>
        </div>
      )}

      {/* Lyrics Content / Editor / Empty State */}
      {isEditing ? (
        <div className="relative z-10 flex-1 flex flex-col gap-3">
          <div className="text-xs text-slate-400 flex items-center justify-between">
            <span>
              Paste or type LRC timestamps (e.g. <code className="text-blue-400">[01:23.45] Lyric line</code>):
            </span>
            <span className="text-[10px] text-slate-500 font-mono">
              Auto-sync on save
            </span>
          </div>
          <textarea
            value={rawLrcText}
            onChange={(e) => setRawLrcText(e.target.value)}
            className="flex-1 w-full p-4 rounded-2xl bg-slate-900/90 border border-white/10 text-xs font-mono text-slate-100 focus:outline-none focus:border-blue-500 resize-none leading-relaxed"
            placeholder="[00:00.00] First lyric line&#10;[00:04.50] Second lyric line..."
          />
          <div className="flex justify-end gap-2">
            <button
              onClick={() => setIsEditing(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-800 text-slate-300 hover:bg-slate-700 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSaveCustomLrc}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white shadow-md flex items-center gap-1.5 transition-colors"
            >
              <Check className="w-4 h-4" />
              Apply Lyrics
            </button>
          </div>
        </div>
      ) : hasLyrics ? (
        <div 
          ref={containerRef}
          className="relative z-10 flex-1 overflow-y-auto pr-2 space-y-5 py-10 scrollbar-thin text-left select-none max-w-2xl mx-auto w-full"
        >
          {lyricsList.map((line, index) => {
            const isActive = index === activeLineIndex;
            const isPast = index < activeLineIndex;

            return (
              <div
                key={index}
                ref={isActive ? activeLineRef : null}
                onClick={() => seek(line.time)}
                className={`group py-3 px-4 rounded-2xl cursor-pointer transition-all duration-300 transform ${
                  isActive
                    ? 'text-white font-black text-xl sm:text-2xl scale-[1.02] opacity-100 drop-shadow-[0_0_15px_rgba(255,255,255,0.4)]'
                    : isPast
                    ? 'text-slate-400 hover:text-slate-200 text-base sm:text-lg font-medium opacity-65'
                    : 'text-slate-600 hover:text-slate-400 text-base sm:text-lg font-medium opacity-40'
                }`}
                style={{
                  color: isActive ? (currentTheme.accent || '#ffffff') : undefined,
                }}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="leading-snug tracking-tight">{line.text}</span>
                  <span className="text-[10px] font-mono text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity">
                    {formatLineTime(line.time)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Clean Empty State when no lyrics exist in audio */
        <div className="relative z-10 flex-1 flex flex-col items-center justify-center text-center p-6 space-y-4">
          <div className="w-16 h-16 rounded-3xl bg-slate-900/80 border border-white/10 flex items-center justify-center text-slate-500 shadow-xl">
            <MicOff className="w-7 h-7 stroke-[1.5]" />
          </div>

          <div className="space-y-1.5 max-w-xs">
            <h4 className="text-base font-bold text-slate-200">
              No Lyrics Available
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              This high-quality audio file has no embedded or synchronized lyrics.
            </p>
          </div>

          {currentSong && (
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900/60 border border-white/5 text-[11px] font-mono text-slate-400">
              <span>{currentSong.file_format?.toUpperCase() || 'AUDIO'}</span>
              <span>•</span>
              <span>{currentSong.bitrate_kbps ? `${currentSong.bitrate_kbps} kbps` : 'Lossless / HD'}</span>
            </div>
          )}

          <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-white/10 transition-all flex items-center gap-2 hover:scale-[1.02]"
            >
              <Upload className="w-3.5 h-3.5 text-blue-400" />
              <span>Import .LRC File</span>
            </button>

            <button
              onClick={() => {
                setRawLrcText('');
                setIsEditing(true);
              }}
              className="px-4 py-2.5 rounded-xl bg-blue-600/30 hover:bg-blue-600/50 text-blue-300 text-xs font-semibold border border-blue-500/30 transition-all flex items-center gap-2 hover:scale-[1.02]"
            >
              <Edit3 className="w-3.5 h-3.5 text-blue-400" />
              <span>Add / Write Lyrics</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
