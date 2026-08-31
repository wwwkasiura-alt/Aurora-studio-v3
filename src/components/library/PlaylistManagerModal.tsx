/**
 * Aurora Studio - Playlist Creator & Song Selector Modal
 * 
 * Features:
 * 1. Create custom playlists with custom title, description, and aesthetic cover gradients
 * 2. Multi-select songs to add/remove with instant search filtering
 * 3. Save directly to IndexedDB via PlayerContext
 */

import React, { useState } from 'react';
import { usePlayer } from '../../context/PlayerContext';
import { Song, Playlist } from '../../types';
import { 
  ListMusic, 
  Plus, 
  Search, 
  Check, 
  X, 
  Disc, 
  Music, 
  Sparkles,
  Trash2
} from 'lucide-react';

interface PlaylistModalProps {
  playlistToEdit?: Playlist | null;
  onClose: () => void;
}

const GRADIENT_PRESETS = [
  'linear-gradient(135deg, #1565FF 0%, #7C3AED 100%)',
  'linear-gradient(135deg, #EC4899 0%, #8B5CF6 100%)',
  'linear-gradient(135deg, #10B981 0%, #06B6D4 100%)',
  'linear-gradient(135deg, #F59E0B 0%, #EF4444 100%)',
  'linear-gradient(135deg, #6366F1 0%, #D946EF 100%)',
  'linear-gradient(135deg, #0F172A 0%, #334155 100%)',
];

export const PlaylistManagerModal: React.FC<PlaylistModalProps> = ({ playlistToEdit, onClose }) => {
  const { songs, createPlaylist, deletePlaylist } = usePlayer();

  const [name, setName] = useState(playlistToEdit?.name || '');
  const [description, setDescription] = useState(playlistToEdit?.description || '');
  const [selectedSongIds, setSelectedSongIds] = useState<string[]>(playlistToEdit?.song_ids || []);
  const [selectedGradient, setSelectedGradient] = useState(GRADIENT_PRESETS[0]);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredSongs = songs.filter((s) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return s.title.toLowerCase().includes(q) || s.artist.toLowerCase().includes(q);
  });

  const toggleSongSelection = (id: string) => {
    setSelectedSongIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSave = async () => {
    if (!name.trim()) return;

    if (playlistToEdit) {
      // update existing
      await deletePlaylist(playlistToEdit.id);
    }

    await createPlaylist(name.trim(), description.trim(), selectedSongIds);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-slate-900 border border-white/10 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
              <ListMusic className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                {playlistToEdit ? 'Edit Playlist' : 'Create New Playlist'}
              </h3>
              <p className="text-xs text-slate-400">Curate tracks for seamless audiophile playback</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Playlist Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Late Night Synthwave & Mastering..."
              className="w-full p-2.5 rounded-xl bg-slate-950 border border-white/10 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Description (Optional)</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Reference playlist for testing sub-bass and dynamic range..."
              className="w-full p-2.5 rounded-xl bg-slate-950 border border-white/10 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* Color Gradient Style */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-2">Cover Gradient Style</label>
            <div className="flex items-center gap-2.5">
              {GRADIENT_PRESETS.map((grad, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setSelectedGradient(grad)}
                  className={`w-9 h-9 rounded-xl transition-all ${
                    selectedGradient === grad ? 'ring-2 ring-white scale-110 shadow-lg' : 'opacity-70 hover:opacity-100'
                  }`}
                  style={{ background: grad }}
                />
              ))}
            </div>
          </div>

          {/* Song Selection */}
          <div className="pt-2">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-slate-300">
                Select Songs ({selectedSongIds.length} chosen)
              </label>
              <div className="relative w-48">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Filter songs..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-950 border border-white/10 text-xs text-white placeholder-slate-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
              {filteredSongs.map((s) => {
                const isSelected = selectedSongIds.includes(s.id);
                return (
                  <div
                    key={s.id}
                    onClick={() => toggleSongSelection(s.id)}
                    className={`flex items-center justify-between p-2 rounded-xl cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-indigo-600/20 border border-indigo-500/40 text-white'
                        : 'bg-slate-950/60 border border-white/5 text-slate-300 hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className={`w-4 h-4 rounded border flex items-center justify-center transition-all ${
                        isSelected ? 'bg-indigo-600 border-indigo-500 text-white' : 'border-white/20'
                      }`}>
                        {isSelected && <Check className="w-3 h-3" />}
                      </div>
                      <span className="text-xs font-semibold truncate">{s.title}</span>
                      <span className="text-[10px] text-slate-400 truncate">• {s.artist}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-white/10 flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:bg-white/10 transition-all"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={!name.trim()}
            className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-lg shadow-indigo-600/30 transition-all hover:scale-105 disabled:opacity-50"
          >
            <Check className="w-4 h-4" />
            {playlistToEdit ? 'Save Playlist' : 'Create Playlist'}
          </button>
        </div>
      </div>
    </div>
  );
};
