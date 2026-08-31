/**
 * Aurora Studio - Audio Tag / Track Metadata Editor & BPM Tap Tempo
 * 
 * Features:
 * 1. Edit Song Title, Artist, Album, Genre, Year, and Lyrics
 * 2. Real-time BPM Tap Tempo counter tool
 * 3. Persists modified tags straight into IndexedDB permanent storage
 */

import React, { useState, useEffect } from 'react';
import { usePlayer } from '../../context/PlayerContext';
import { Song } from '../../types';
import { storage } from '../../lib/storage';
import { 
  FileEdit, 
  Save, 
  X, 
  Music, 
  Disc, 
  Calendar, 
  Tag, 
  Activity, 
  Sparkles,
  Check
} from 'lucide-react';

interface MetadataEditorProps {
  song: Song;
  onClose: () => void;
}

export const TrackMetadataEditor: React.FC<MetadataEditorProps> = ({ song, onClose }) => {
  const { songs, playSong, currentSong } = usePlayer();

  const [title, setTitle] = useState(song.title);
  const [artist, setArtist] = useState(song.artist);
  const [album, setAlbum] = useState(song.album);
  const [genre, setGenre] = useState(song.genre);
  const [year, setYear] = useState(song.year ? song.year.toString() : '2026');
  const [lyrics, setLyrics] = useState(song.lyrics || '');
  const [isSaved, setIsSaved] = useState(false);

  // BPM Tap Tempo state
  const [tapTimes, setTapTimes] = useState<number[]>([]);
  const [calculatedBpm, setCalculatedBpm] = useState<number | null>(null);

  const handleTap = () => {
    const now = Date.now();
    const newTaps = [...tapTimes.filter((t) => now - t < 3000), now];
    setTapTimes(newTaps);

    if (newTaps.length >= 2) {
      const intervals = [];
      for (let i = 1; i < newTaps.length; i++) {
        intervals.push(newTaps[i] - newTaps[i - 1]);
      }
      const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
      const bpm = Math.round(60000 / avgInterval);
      setCalculatedBpm(bpm);
    }
  };

  const handleSave = async () => {
    const updatedSong: Song = {
      ...song,
      title: title.trim() || song.title,
      artist: artist.trim() || song.artist,
      album: album.trim() || song.album,
      genre: genre.trim() || song.genre,
      year: parseInt(year, 10) || song.year,
      lyrics: lyrics.trim() || song.lyrics,
    };

    await storage.saveSong(updatedSong);
    setIsSaved(true);
    setTimeout(() => {
      onClose();
    }, 1000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-slate-900 border border-white/10 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-500/20 text-blue-400 border border-blue-500/30">
              <FileEdit className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Audio Metadata & Tag Editor</h3>
              <p className="text-xs text-slate-400">Edit ID3 tags and persistent track information</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Title */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Music className="w-3.5 h-3.5 text-blue-400" /> Track Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-slate-950 border border-white/10 text-xs text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            {/* Artist */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Disc className="w-3.5 h-3.5 text-indigo-400" /> Artist Name
              </label>
              <input
                type="text"
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-slate-950 border border-white/10 text-xs text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            {/* Album */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-purple-400" /> Album
              </label>
              <input
                type="text"
                value={album}
                onChange={(e) => setAlbum(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-slate-950 border border-white/10 text-xs text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            {/* Genre */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-emerald-400" /> Genre
              </label>
              <input
                type="text"
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-slate-950 border border-white/10 text-xs text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            {/* Year */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-amber-400" /> Year
              </label>
              <input
                type="number"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-slate-950 border border-white/10 text-xs font-mono text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            {/* BPM Tap Tempo Tool */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-cyan-400" /> Tap Tempo (BPM Detector)
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleTap}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold shadow-md transition-all active:scale-95 text-center"
                >
                  {calculatedBpm ? `${calculatedBpm} BPM (Tap)` : 'Tap in Rhythm'}
                </button>
                {calculatedBpm && (
                  <button
                    type="button"
                    onClick={() => {
                      setTapTimes([]);
                      setCalculatedBpm(null);
                    }}
                    className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Lyrics Field */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Embedded Lyrics / LRC Timestamps
            </label>
            <textarea
              rows={4}
              value={lyrics}
              onChange={(e) => setLyrics(e.target.value)}
              className="w-full p-3 rounded-xl bg-slate-950 border border-white/10 text-xs font-mono text-white focus:outline-none focus:border-blue-500 resize-none leading-relaxed"
              placeholder="[00:00.00] Lyrics or plain text..."
            />
          </div>
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-white/10 flex items-center justify-between">
          <div>
            {isSaved && (
              <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                <Check className="w-4 h-4" /> Metadata successfully saved!
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:bg-white/10 transition-all"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-lg shadow-blue-600/30 transition-all hover:scale-105"
            >
              <Save className="w-4 h-4" />
              Save Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
