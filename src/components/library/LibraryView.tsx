/**
 * Lark Player Music Library & Offline Media Manager
 * 
 * Re-engineers Lark Player's signature sub-tabs:
 * 1. Songs (All tracks with search, sorting, bitrate & codec pills)
 * 2. Folders (Directory-based tree browser with instant folder playback)
 * 3. Playlists (Custom playlists manager)
 * 4. Artists (Grouped by artist catalog)
 * 5. Albums (Grouped by album artwork & discography)
 * 6. Favorites (Quick access to starred tracks)
 * 7. Ringtone Cutter launcher for any song
 */

import React, { useState, useRef } from 'react';
import { usePlayer } from '../../context/PlayerContext';
import { Song, Playlist } from '../../types';
import { storage } from '../../lib/storage';
import { TrackMetadataEditor } from './TrackMetadataEditor';
import { PlaylistManagerModal } from './PlaylistManagerModal';
import { FoldersBrowser } from './FoldersBrowser';
import { RingtoneCutterModal } from '../tools/RingtoneCutterModal';
import { 
  Music, 
  Folder, 
  UploadCloud, 
  Heart, 
  Play, 
  Pause, 
  MoreVertical, 
  Trash2, 
  Search, 
  Sparkles, 
  Disc3, 
  ListMusic,
  FileEdit,
  Plus,
  Scissors,
  Users,
  Layers,
  FileAudio,
  X,
  ListPlus,
  FastForward,
  CheckCircle2,
  Repeat1,
  CheckSquare,
  Square,
  Trash,
  Share2,
  Copy,
  Download,
  Send,
  MessageCircle,
  Mail,
  ExternalLink,
  Check,
  ArrowUpDown
} from 'lucide-react';

type LibraryTab = 'songs' | 'folders' | 'playlists' | 'artists' | 'albums' | 'favorites';

export const LibraryView: React.FC = () => {
  const {
    songs,
    playlists,
    currentSong,
    isPlaying,
    repeatMode,
    setRepeatMode,
    setSingleSongLoop,
    playSong,
    playNext,
    addToQueue,
    togglePlay,
    importFiles,
    toggleFavorite,
    deleteSong,
    deleteSongs,
    deletePlaylist,
    addSongToPlaylist,
    currentTheme,
  } = usePlayer();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<LibraryTab>('songs');
  type SortOption = 'title_asc' | 'title_desc' | 'artist_asc' | 'album_asc' | 'duration_desc' | 'duration_asc' | 'newest' | 'plays';
  const [sortBy, setSortBy] = useState<SortOption>('title_asc');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Context Menu & Toast Feedback
  const [contextMenu, setContextMenu] = useState<{ song: Song; x: number; y: number } | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 2500);
  };

  const handlePlayNext = (song: Song) => {
    playNext(song);
    triggerToast(`Added "${song.title}" to Play Next`);
    setContextMenu(null);
  };

  const handleAddToQueue = (song: Song) => {
    addToQueue(song);
    triggerToast(`Added "${song.title}" to Queue`);
    setContextMenu(null);
  };

  const handleLoopSong = (song: Song) => {
    if (repeatMode === 'one' && currentSong?.id === song.id) {
      setSingleSongLoop(false);
      triggerToast(`Single song loop disabled`);
    } else {
      if (currentSong?.id !== song.id) {
        playSong(song, filteredSongs);
      }
      setSingleSongLoop(true);
      triggerToast(`🔁 Single song loop activated for "${song.title}"`);
    }
    setContextMenu(null);
  };

  // Batch Operations State
  const [selectedSongIds, setSelectedSongIds] = useState<string[]>([]);
  const [isBatchMode, setIsBatchMode] = useState<boolean>(false);
  const [isBatchDeleteModalOpen, setIsBatchDeleteModalOpen] = useState<boolean>(false);

  const toggleSelectSong = (songId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSelectedSongIds((prev) =>
      prev.includes(songId) ? prev.filter((id) => id !== songId) : [...prev, songId]
    );
  };

  const selectAllFilteredSongs = () => {
    setSelectedSongIds(filteredSongs.map((s) => s.id));
  };

  const deselectAllSongs = () => {
    setSelectedSongIds([]);
  };

  const handleBatchDeleteConfirm = async () => {
    if (selectedSongIds.length === 0) return;
    const count = selectedSongIds.length;
    await deleteSongs(selectedSongIds);
    setSelectedSongIds([]);
    setIsBatchDeleteModalOpen(false);
    triggerToast(`🗑️ Deleted ${count} track${count > 1 ? 's' : ''}`);
  };

  const handleBatchAddToQueue = () => {
    if (selectedSongIds.length === 0) return;
    const songsToQueue = songs.filter((s) => selectedSongIds.includes(s.id));
    songsToQueue.forEach((s) => addToQueue(s));
    triggerToast(`✨ Added ${songsToQueue.length} track${songsToQueue.length > 1 ? 's' : ''} to Queue`);
  };

  const handleBatchPlayNext = () => {
    if (selectedSongIds.length === 0) return;
    const songsToQueue = songs.filter((s) => selectedSongIds.includes(s.id));
    [...songsToQueue].reverse().forEach((s) => playNext(s));
    triggerToast(`⏩ Added ${songsToQueue.length} track${songsToQueue.length > 1 ? 's' : ''} to Play Next`);
  };

  // Batch Share State & Logic
  const [isShareModalOpen, setIsShareModalOpen] = useState<boolean>(false);
  const [songsToShare, setSongsToShare] = useState<Song[]>([]);
  const [isSharingFiles, setIsSharingFiles] = useState<boolean>(false);
  const [copiedShareText, setCopiedShareText] = useState<boolean>(false);

  const handleOpenShareModal = (songIds: string[]) => {
    if (songIds.length === 0) return;
    const selected = songs.filter((s) => songIds.includes(s.id));
    if (selected.length === 0) return;
    setSongsToShare(selected);
    setIsShareModalOpen(true);
    setCopiedShareText(false);
  };

  const getAudioBlobForSong = async (song: Song): Promise<Blob | null> => {
    if (song.audio_blob) {
      if (song.audio_blob instanceof Blob) return song.audio_blob;
      if (song.audio_blob instanceof ArrayBuffer) return new Blob([song.audio_blob], { type: 'audio/mpeg' });
    }
    try {
      const fullSong = await storage.getSongById(song.id);
      if (fullSong?.audio_blob) {
        if (fullSong.audio_blob instanceof Blob) return fullSong.audio_blob;
        if (fullSong.audio_blob instanceof ArrayBuffer) return new Blob([fullSong.audio_blob], { type: 'audio/mpeg' });
      }
    } catch (e) {
      console.warn(e);
    }
    if (song.audio_url) {
      try {
        const res = await fetch(song.audio_url);
        return await res.blob();
      } catch (e) {
        console.warn(e);
      }
    }
    return null;
  };

  const generateShareSummaryText = (trackList: Song[]): string => {
    let text = `🎵 Aurora Studio Tracks (${trackList.length}):\n\n`;
    trackList.forEach((s, i) => {
      text += `${i + 1}. "${s.title}" - ${s.artist} [${s.album}]\n`;
    });
    text += `\nShared via Aurora Studio High-Fidelity Player`;
    return text;
  };

  const handleNativeShareFiles = async () => {
    if (songsToShare.length === 0) return;
    setIsSharingFiles(true);
    try {
      const filesToShare: File[] = [];
      for (const song of songsToShare) {
        const blob = await getAudioBlobForSong(song);
        if (blob) {
          const ext = song.file_format || 'mp3';
          const mimeType = ext === 'flac' ? 'audio/flac'
            : ext === 'wav' ? 'audio/wav'
            : ext === 'ogg' ? 'audio/ogg'
            : ext === 'm4a' || ext === 'aac' ? 'audio/aac'
            : 'audio/mpeg';
          const file = new File([blob], `${song.artist} - ${song.title}.${ext}`, { type: mimeType });
          filesToShare.push(file);
        }
      }

      if (filesToShare.length > 0 && navigator.canShare && navigator.canShare({ files: filesToShare })) {
        await navigator.share({
          files: filesToShare,
          title: songsToShare.length === 1 ? songsToShare[0].title : `${songsToShare.length} Shared Audio Tracks`,
          text: `Sharing ${songsToShare.length} audio track${songsToShare.length > 1 ? 's' : ''} from Aurora Studio`
        });
        triggerToast(`📲 Shared ${filesToShare.length} audio file${filesToShare.length > 1 ? 's' : ''}`);
      } else if (navigator.share) {
        await navigator.share({
          title: `Shared Songs (${songsToShare.length})`,
          text: generateShareSummaryText(songsToShare)
        });
        triggerToast(`📲 Shared track list summary`);
      } else {
        await navigator.clipboard.writeText(generateShareSummaryText(songsToShare));
        triggerToast(`📋 Clipboard copied - paste in any messaging app`);
      }
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        console.warn('Share failed:', err);
        triggerToast(`⚠️ Share sheet closed`);
      }
    } finally {
      setIsSharingFiles(false);
    }
  };

  const handleShareToPlatform = (platform: 'whatsapp' | 'telegram' | 'messages' | 'email') => {
    const summary = generateShareSummaryText(songsToShare);
    const encodedText = encodeURIComponent(summary);

    if (platform === 'whatsapp') {
      window.open(`https://api.whatsapp.com/send?text=${encodedText}`, '_blank');
    } else if (platform === 'telegram') {
      window.open(`https://t.me/share/url?url=${encodeURIComponent(window.location.href)}&text=${encodedText}`, '_blank');
    } else if (platform === 'messages') {
      window.open(`sms:?body=${encodedText}`, '_self');
    } else if (platform === 'email') {
      const subject = encodeURIComponent(`🎵 Shared Audio Tracks (${songsToShare.length})`);
      window.open(`mailto:?subject=${subject}&body=${encodedText}`, '_self');
    }
    triggerToast(`🚀 Opened ${platform.toUpperCase()} sharing`);
  };

  const handleCopyShareDetails = async () => {
    const summary = generateShareSummaryText(songsToShare);
    await navigator.clipboard.writeText(summary);
    setCopiedShareText(true);
    triggerToast(`📋 Track list copied to clipboard!`);
    setTimeout(() => setCopiedShareText(false), 2500);
  };

  const handleBatchDownloadAudioFiles = async () => {
    if (songsToShare.length === 0) return;
    setIsSharingFiles(true);
    let downloadedCount = 0;
    try {
      for (const song of songsToShare) {
        const blob = await getAudioBlobForSong(song);
        if (blob) {
          const ext = song.file_format || 'mp3';
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${song.artist} - ${song.title}.${ext}`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
          downloadedCount++;
        }
      }
      triggerToast(`💾 Downloaded ${downloadedCount} audio file${downloadedCount > 1 ? 's' : ''}`);
    } catch (err) {
      console.error('Download failed', err);
    } finally {
      setIsSharingFiles(false);
    }
  };

  // Modals
  const [editingSong, setEditingSong] = useState<Song | null>(null);
  const [isPlaylistModalOpen, setIsPlaylistModalOpen] = useState(false);
  const [editingPlaylist, setEditingPlaylist] = useState<Playlist | null>(null);
  const [ringtoneSong, setRingtoneSong] = useState<Song | null>(null);

  const filteredSongs = React.useMemo(() => {
    const list = songs.filter((song) => {
      if (activeTab === 'favorites' && !song.is_favorite) return false;
      if (!searchQuery.trim()) return true;
      const query = searchQuery.trim().toLowerCase();
      return (
        song.title.toLowerCase().includes(query) ||
        song.artist.toLowerCase().includes(query) ||
        song.album.toLowerCase().includes(query) ||
        (song.genre && song.genre.toLowerCase().includes(query))
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'title_asc') {
        return a.title.localeCompare(b.title);
      } else if (sortBy === 'title_desc') {
        return b.title.localeCompare(a.title);
      } else if (sortBy === 'artist_asc') {
        const comp = (a.artist || '').localeCompare(b.artist || '');
        return comp !== 0 ? comp : a.title.localeCompare(b.title);
      } else if (sortBy === 'album_asc') {
        const comp = (a.album || '').localeCompare(b.album || '');
        return comp !== 0 ? comp : a.title.localeCompare(b.title);
      } else if (sortBy === 'duration_asc') {
        return (a.duration || 0) - (b.duration || 0);
      } else if (sortBy === 'duration_desc') {
        return (b.duration || 0) - (a.duration || 0);
      } else if (sortBy === 'plays') {
        return (b.play_count || 0) - (a.play_count || 0);
      } else if (sortBy === 'newest') {
        return (b.created_at ? new Date(b.created_at).getTime() : 0) - (a.created_at ? new Date(a.created_at).getTime() : 0);
      }
      return 0;
    });
  }, [songs, activeTab, searchQuery, sortBy]);

  // Group by Artist with real-time search filtering
  const artistGroups = React.useMemo(() => {
    const map = new Map<string, Song[]>();
    const query = searchQuery.trim().toLowerCase();
    songs.forEach((s) => {
      if (query) {
        const match =
          s.title.toLowerCase().includes(query) ||
          s.artist.toLowerCase().includes(query) ||
          s.album.toLowerCase().includes(query);
        if (!match) return;
      }
      const a = s.artist || 'Unknown Artist';
      if (!map.has(a)) map.set(a, []);
      map.get(a)!.push(s);
    });
    return Array.from(map.entries()).map(([artist, artistSongs]) => ({
      artist,
      songs: artistSongs,
    }));
  }, [songs, searchQuery]);

  // Group by Album with real-time search filtering
  const albumGroups = React.useMemo(() => {
    const map = new Map<string, { album: string; artist: string; cover?: string; songs: Song[] }>();
    const query = searchQuery.trim().toLowerCase();
    songs.forEach((s) => {
      if (query) {
        const match =
          s.title.toLowerCase().includes(query) ||
          s.artist.toLowerCase().includes(query) ||
          s.album.toLowerCase().includes(query);
        if (!match) return;
      }
      const a = s.album || 'Singles & Unknown Albums';
      if (!map.has(a)) {
        map.set(a, {
          album: a,
          artist: s.artist,
          cover: s.cover_url,
          songs: [],
        });
      }
      map.get(a)!.songs.push(s);
    });
    return Array.from(map.values());
  }, [songs, searchQuery]);

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      importFiles(e.dataTransfer.files);
    }
  };

  const handlePlayPlaylist = (playlist: Playlist) => {
    const playlistSongs = songs.filter((s) => playlist.song_ids.includes(s.id));
    if (playlistSongs.length > 0) {
      playSong(playlistSongs[0], playlistSongs);
    }
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  return (
    <div className="flex flex-col gap-6 p-4 md:p-6 max-w-7xl mx-auto pb-32">
      {/* Search & File Dropzone Header */}
      <div 
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleFileDrop}
        className={`p-6 rounded-2xl border transition-all ${
          isDragging 
            ? 'bg-blue-600/20 border-blue-500 shadow-xl shadow-blue-600/30' 
            : 'bg-slate-900/60 border-white/10 backdrop-blur-xl'
        }`}
      >
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="w-full md:w-3/5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search by song title, artist, or album in real-time..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-950/70 border border-white/10 text-sm text-slate-100 placeholder-slate-500 focus:border-blue-500 focus:outline-none transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
                title="Clear search filter"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="audio/*,.mp3,.flac,.wav,.aac,.m4a,.ogg,.opus,.aiff"
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files.length > 0) {
                  importFiles(e.target.files);
                }
              }}
            />

            <button
              onClick={() => {
                setIsBatchMode(!isBatchMode);
                if (isBatchMode) setSelectedSongIds([]);
              }}
              className={`flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-md ${
                isBatchMode || selectedSongIds.length > 0
                  ? 'bg-purple-600 text-white shadow-purple-600/30 ring-2 ring-purple-400'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
              }`}
              title="Toggle Batch Selection Mode for deleting or queuing multiple songs"
            >
              <CheckSquare className="w-4 h-4 text-purple-300" />
              <span>
                {selectedSongIds.length > 0
                  ? `Batch (${selectedSongIds.length})`
                  : isBatchMode
                  ? 'Exit Batch'
                  : 'Batch Select'}
              </span>
            </button>

            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 md:flex-initial flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-lg shadow-blue-600/30 transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              <UploadCloud className="w-4 h-4" />
              Import Local Music
            </button>
          </div>
        </div>

        {searchQuery ? (
          <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-white/10 text-xs">
            <span className="text-blue-400 font-mono font-medium flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-blue-400" />
              Real-time filtering: Showing {filteredSongs.length} track{filteredSongs.length !== 1 ? 's' : ''} matching "{searchQuery}"
            </span>
            <button
              onClick={() => setSearchQuery('')}
              className="text-slate-400 hover:text-white underline text-[11px] font-mono"
            >
              Clear filter
            </button>
          </div>
        ) : (
          <p className="text-[11px] text-slate-400 text-center md:text-left mt-3 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-blue-400" />
            Offline Media Storage: Drag & drop MP3, FLAC, WAV, AAC, M4A, OGG files directly to save permanently in IndexedDB.
          </p>
        )}
      </div>

      {/* Lark Player 6 Sub-Tabs */}
      <div className="flex items-center justify-between border-b border-white/10 pb-3 flex-wrap gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full scrollbar-thin">
          <button
            onClick={() => setActiveTab('songs')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              activeTab === 'songs'
                ? 'bg-blue-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Music className="w-3.5 h-3.5" />
            Songs ({songs.length})
          </button>

          <button
            onClick={() => setActiveTab('folders')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              activeTab === 'folders'
                ? 'bg-amber-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Folder className="w-3.5 h-3.5" />
            Folders
          </button>

          <button
            onClick={() => setActiveTab('playlists')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              activeTab === 'playlists'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <ListMusic className="w-3.5 h-3.5" />
            Playlists ({playlists.length})
          </button>

          <button
            onClick={() => setActiveTab('artists')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              activeTab === 'artists'
                ? 'bg-purple-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Artists ({artistGroups.length})
          </button>

          <button
            onClick={() => setActiveTab('albums')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              activeTab === 'albums'
                ? 'bg-cyan-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Disc3 className="w-3.5 h-3.5" />
            Albums ({albumGroups.length})
          </button>

          <button
            onClick={() => setActiveTab('favorites')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              activeTab === 'favorites'
                ? 'bg-red-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Heart className="w-3.5 h-3.5 fill-current" />
            Favorites ({songs.filter((s) => s.is_favorite).length})
          </button>
        </div>

        {activeTab === 'playlists' && (
          <button
            onClick={() => {
              setEditingPlaylist(null);
              setIsPlaylistModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-md shadow-indigo-600/30 transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            New Playlist
          </button>
        )}
      </div>

      {/* 1. Folders Directory Tab */}
      {activeTab === 'folders' && (
        <FoldersBrowser
          songs={songs}
          onPlaySong={playSong}
          currentSong={currentSong}
          isPlaying={isPlaying}
          onImportFiles={importFiles}
        />
      )}

      {/* 2. Artists Tab */}
      {activeTab === 'artists' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {artistGroups.map(({ artist, songs: artistSongs }) => (
            <div
              key={artist}
              onClick={() => playSong(artistSongs[0], artistSongs)}
              className="p-4 rounded-2xl bg-slate-900/60 border border-white/10 hover:border-purple-500/40 hover:bg-slate-900/80 transition-all cursor-pointer flex items-center justify-between gap-3 group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-full bg-purple-500/20 text-purple-400 border border-purple-500/30 flex items-center justify-center font-bold text-sm">
                  {artist.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs font-bold text-white group-hover:text-purple-300 transition-colors truncate">
                    {artist}
                  </h4>
                  <p className="text-[10px] text-slate-400">{artistSongs.length} Tracks</p>
                </div>
              </div>
              <Play className="w-4 h-4 text-slate-400 group-hover:text-white" />
            </div>
          ))}
        </div>
      )}

      {/* 3. Albums Tab */}
      {activeTab === 'albums' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {albumGroups.map((albumItem) => (
            <div
              key={albumItem.album}
              onClick={() => playSong(albumItem.songs[0], albumItem.songs)}
              className="p-4 rounded-2xl bg-slate-900/60 border border-white/10 hover:border-cyan-500/40 hover:bg-slate-900/80 transition-all cursor-pointer flex items-center gap-3.5 group"
            >
              <div className="w-14 h-14 rounded-xl overflow-hidden bg-slate-950 flex-shrink-0 border border-white/10">
                {albumItem.cover ? (
                  <img src={albumItem.cover} alt={albumItem.album} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-cyan-950/40 text-cyan-400">
                    <Disc3 className="w-6 h-6" />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h4 className="text-xs font-bold text-white group-hover:text-cyan-300 transition-colors truncate">
                  {albumItem.album}
                </h4>
                <p className="text-[10px] text-slate-400 truncate mt-0.5">{albumItem.artist}</p>
                <p className="text-[9px] font-mono text-slate-500 mt-1">{albumItem.songs.length} Tracks</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 4. Playlists Tab */}
      {activeTab === 'playlists' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {playlists.map((playlist) => (
            <div
              key={playlist.id}
              className="p-4 rounded-2xl bg-slate-900/60 border border-white/10 hover:border-indigo-500/40 transition-all flex flex-col justify-between gap-3 group"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
                    <ListMusic className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white group-hover:text-indigo-300 transition-colors">
                      {playlist.name}
                    </h4>
                    <p className="text-[11px] text-slate-400">{playlist.song_ids.length} Tracks</p>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => {
                      setEditingPlaylist(playlist);
                      setIsPlaylistModalOpen(true);
                    }}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-white"
                  >
                    <FileEdit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => deletePlaylist(playlist.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-400"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <button
                onClick={() => handlePlayPlaylist(playlist)}
                disabled={playlist.song_ids.length === 0}
                className="w-full py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-md"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Play Playlist
              </button>
            </div>
          ))}
        </div>
      )}

      {/* 5. Songs & Favorites List View */}
      {(activeTab === 'songs' || activeTab === 'favorites') && (
        <div className="flex flex-col gap-2">
          {/* Sort By Control Bar */}
          <div className="flex items-center justify-between flex-wrap gap-2 px-3 py-2.5 rounded-2xl bg-slate-900/60 border border-white/10 mb-2 backdrop-blur-xl">
            <span className="text-xs text-slate-400 font-medium">
              Showing <span className="text-white font-bold">{filteredSongs.length}</span> track{filteredSongs.length !== 1 ? 's' : ''}
            </span>
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400 flex items-center gap-1.5 font-mono">
                <ArrowUpDown className="w-3.5 h-3.5 text-blue-400" /> Sort by:
              </span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="bg-slate-950 border border-white/15 rounded-xl px-3 py-1.5 text-xs text-slate-200 font-medium focus:outline-none focus:border-blue-500 transition-colors shadow-sm cursor-pointer"
              >
                <option value="title_asc">Title (A - Z)</option>
                <option value="title_desc">Title (Z - A)</option>
                <option value="artist_asc">Artist (A - Z)</option>
                <option value="album_asc">Album (A - Z)</option>
                <option value="duration_desc">Duration (Longest)</option>
                <option value="duration_asc">Duration (Shortest)</option>
                <option value="plays">Most Played</option>
                <option value="newest">Recently Added</option>
              </select>
            </div>
          </div>

          {/* Batch Actions Bar */}
          {(isBatchMode || selectedSongIds.length > 0) && filteredSongs.length > 0 && (
            <div className="sticky top-0 z-10 flex items-center justify-between flex-wrap gap-2.5 p-3.5 rounded-2xl bg-slate-900/95 border border-purple-500/40 shadow-2xl backdrop-blur-xl mb-2 animate-fadeIn">
              <div className="flex items-center gap-3">
                <button
                  onClick={
                    selectedSongIds.length === filteredSongs.length
                      ? deselectAllSongs
                      : selectAllFilteredSongs
                  }
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-all"
                >
                  {selectedSongIds.length === filteredSongs.length ? (
                    <>
                      <CheckSquare className="w-4 h-4 text-purple-400" />
                      Deselect All
                    </>
                  ) : (
                    <>
                      <Square className="w-4 h-4 text-slate-400" />
                      Select All ({filteredSongs.length})
                    </>
                  )}
                </button>
                <span className="text-xs font-mono font-bold text-purple-300 bg-purple-500/20 px-2.5 py-1 rounded-lg border border-purple-500/30">
                  {selectedSongIds.length} Selected
                </span>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {selectedSongIds.length > 0 && (
                  <>
                    <button
                      onClick={handleBatchPlayNext}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all shadow-md"
                    >
                      <FastForward className="w-3.5 h-3.5" />
                      Play Next ({selectedSongIds.length})
                    </button>
                    <button
                      onClick={handleBatchAddToQueue}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-md"
                    >
                      <ListPlus className="w-3.5 h-3.5" />
                      Add to Queue ({selectedSongIds.length})
                    </button>
                    <button
                      onClick={() => handleOpenShareModal(selectedSongIds)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition-all shadow-lg shadow-purple-600/30"
                      title="Share selected tracks across media apps, messaging, or files"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      Share ({selectedSongIds.length})
                    </button>
                    <button
                      onClick={() => setIsBatchDeleteModalOpen(true)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-all shadow-lg shadow-rose-600/30"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete ({selectedSongIds.length})
                    </button>
                  </>
                )}
                <button
                  onClick={() => {
                    setIsBatchMode(false);
                    setSelectedSongIds([]);
                  }}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10"
                  title="Close batch mode"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {filteredSongs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center gap-3 bg-slate-900/30 rounded-2xl border border-white/5 p-6">
              <Search className="w-8 h-8 text-slate-500 animate-pulse" />
              <p className="text-slate-300 text-sm font-medium">
                {searchQuery
                  ? `No audio tracks match "${searchQuery}"`
                  : 'No audio tracks found in your music library.'}
              </p>
              <p className="text-xs text-slate-500 max-w-sm">
                {searchQuery
                  ? 'Try searching by a different song title, artist name, or album.'
                  : 'Click "Import Local Music" or drag audio files directly into the player.'}
              </p>
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="mt-1 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all shadow-md"
                >
                  Clear Search Filter
                </button>
              )}
            </div>
          ) : (
            filteredSongs.map((song, index) => {
              const isCurrent = currentSong?.id === song.id;
              const isSelected = selectedSongIds.includes(song.id);

              return (
                <div
                  key={song.id}
                  onClick={(e) => {
                    if (isBatchMode || selectedSongIds.length > 0) {
                      toggleSelectSong(song.id, e);
                    } else if (isCurrent) {
                      togglePlay();
                    } else {
                      playSong(song, filteredSongs);
                    }
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setContextMenu({
                      song,
                      x: e.clientX,
                      y: e.clientY,
                    });
                  }}
                  className={`group flex items-center justify-between p-3 rounded-2xl cursor-pointer transition-all duration-200 ${
                    isSelected
                      ? 'bg-purple-950/40 border-2 border-purple-500/60 shadow-lg shadow-purple-900/20'
                      : isCurrent
                      ? 'glass-active-card'
                      : 'bg-slate-900/40 hover:bg-slate-800/60 border border-white/5'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    {/* Checkbox for Batch Select */}
                    {(isBatchMode || selectedSongIds.length > 0) ? (
                      <button
                        onClick={(e) => toggleSelectSong(song.id, e)}
                        className="p-1 text-purple-400 hover:scale-110 transition-transform"
                      >
                        {isSelected ? (
                          <CheckSquare className="w-5 h-5 text-purple-400 fill-purple-500/20" />
                        ) : (
                          <Square className="w-5 h-5 text-slate-500 hover:text-purple-300" />
                        )}
                      </button>
                    ) : (
                      <span className="text-xs font-mono font-bold text-slate-500 w-5 text-center">
                        {isCurrent && isPlaying ? (
                          <Disc3 className="w-4 h-4 text-blue-400 animate-spin mx-auto" />
                        ) : (
                          index + 1
                        )}
                      </span>
                    )}

                    {/* Album Art Cover */}
                    <div className="relative w-11 h-11 rounded-xl overflow-hidden bg-slate-950 flex-shrink-0 border border-white/10 shadow-sm">
                      {song.cover_url ? (
                        <img
                          src={song.cover_url}
                          alt={song.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-blue-950/30 text-blue-400">
                          <Music className="w-5 h-5" />
                        </div>
                      )}
                    </div>

                    {/* Metadata */}
                    <div className="min-w-0 flex-1">
                      <h4
                        className={`text-xs sm:text-sm font-bold truncate ${
                          isCurrent ? 'text-blue-400' : 'text-white group-hover:text-blue-300'
                        }`}
                      >
                        {song.title}
                      </h4>
                      <p className="text-[11px] text-slate-400 truncate mt-0.5">
                        {song.artist} • {song.album}
                      </p>
                    </div>
                  </div>

                  {/* Badges & Actions */}
                  <div className="flex items-center gap-1 sm:gap-2" onClick={(e) => e.stopPropagation()}>
                    {/* Codec & Bitrate */}
                    <span className="hidden md:inline-block text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-white/5 text-slate-400 border border-white/10 uppercase">
                      {song.codec || 'FLAC'}
                    </span>

                    <span className="text-[11px] font-mono text-slate-400 w-10 text-right mr-1">
                      {formatDuration(song.duration)}
                    </span>

                    {/* Quick Action: Play Next */}
                    <button
                      onClick={() => handlePlayNext(song)}
                      className="p-2 rounded-xl text-slate-400 hover:text-blue-400 hover:bg-white/10 transition-colors"
                      title="Play Next (Insert after currently playing song)"
                    >
                      <FastForward className="w-4 h-4" />
                    </button>

                    {/* Quick Action: Add to Queue */}
                    <button
                      onClick={() => handleAddToQueue(song)}
                      className="p-2 rounded-xl text-slate-400 hover:text-emerald-400 hover:bg-white/10 transition-colors"
                      title="Add to Queue (Append to bottom of queue)"
                    >
                      <ListPlus className="w-4 h-4" />
                    </button>

                    {/* Favorite Button */}
                    <button
                      onClick={() => toggleFavorite(song.id)}
                      className="p-2 rounded-xl text-slate-400 hover:text-red-400 hover:bg-white/10 transition-colors"
                      title={song.is_favorite ? 'Remove Favorite' : 'Mark Favorite'}
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          song.is_favorite ? 'fill-red-500 text-red-500' : ''
                        }`}
                      />
                    </button>

                    {/* More Options / Context Menu Trigger */}
                    <button
                      onClick={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        setContextMenu({
                          song,
                          x: rect.right - 220,
                          y: rect.bottom + 8,
                        });
                      }}
                      className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
                      title="More Actions Context Menu"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Floating Context Menu */}
      {contextMenu && (
        <>
          <div
            className="fixed inset-0 z-50 bg-black/20 backdrop-blur-[1px]"
            onClick={() => setContextMenu(null)}
            onContextMenu={(e) => {
              e.preventDefault();
              setContextMenu(null);
            }}
          />

          <div
            style={{
              position: 'fixed',
              left: `${Math.max(16, Math.min(contextMenu.x, window.innerWidth - 240))}px`,
              top: `${Math.max(16, Math.min(contextMenu.y, window.innerHeight - 360))}px`,
            }}
            className="z-50 w-56 p-1.5 rounded-2xl bg-slate-900/95 border border-white/15 shadow-2xl backdrop-blur-2xl text-slate-100 flex flex-col gap-1 animate-in fade-in zoom-in-95 duration-150"
          >
            {/* Header Track Summary */}
            <div className="px-3 py-2 border-b border-white/10 mb-1 flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg overflow-hidden bg-slate-950 flex-shrink-0 border border-white/10">
                {contextMenu.song.cover_url ? (
                  <img src={contextMenu.song.cover_url} alt="" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-blue-950 text-blue-400">
                    <Music className="w-4 h-4" />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-white truncate">{contextMenu.song.title}</p>
                <p className="text-[10px] text-slate-400 truncate">{contextMenu.song.artist}</p>
              </div>
            </div>

            {/* Menu Items */}
            <button
              onClick={() => handleLoopSong(contextMenu.song)}
              className={`flex items-center gap-2.5 w-full px-3 py-2 text-xs font-medium rounded-xl transition-colors ${
                repeatMode === 'one' && currentSong?.id === contextMenu.song.id
                  ? 'bg-emerald-600/30 text-emerald-300 font-bold'
                  : 'hover:bg-emerald-600/30 hover:text-emerald-300 text-slate-200'
              }`}
            >
              <Repeat1 className="w-4 h-4 text-emerald-400" />
              {repeatMode === 'one' && currentSong?.id === contextMenu.song.id
                ? 'Disable Single Song Loop'
                : 'Loop This Song (Repeat 1)'}
            </button>

            <button
              onClick={() => handlePlayNext(contextMenu.song)}
              className="flex items-center gap-2.5 w-full px-3 py-2 text-xs font-medium rounded-xl hover:bg-blue-600/30 hover:text-blue-300 text-slate-200 transition-colors"
            >
              <FastForward className="w-4 h-4 text-blue-400" />
              Play Next
            </button>

            <button
              onClick={() => handleAddToQueue(contextMenu.song)}
              className="flex items-center gap-2.5 w-full px-3 py-2 text-xs font-medium rounded-xl hover:bg-emerald-600/30 hover:text-emerald-300 text-slate-200 transition-colors"
            >
              <ListPlus className="w-4 h-4 text-emerald-400" />
              Add to Queue
            </button>

            <button
              onClick={() => {
                playSong(contextMenu.song, filteredSongs);
                setContextMenu(null);
              }}
              className="flex items-center gap-2.5 w-full px-3 py-2 text-xs font-medium rounded-xl hover:bg-purple-600/30 hover:text-purple-300 text-slate-200 transition-colors"
            >
              <Play className="w-4 h-4 text-purple-400 fill-current" />
              Play Now
            </button>

            <div className="my-1 border-t border-white/10" />

            <button
              onClick={() => {
                toggleFavorite(contextMenu.song.id);
                setContextMenu(null);
              }}
              className="flex items-center gap-2.5 w-full px-3 py-2 text-xs font-medium rounded-xl hover:bg-red-600/30 hover:text-red-300 text-slate-200 transition-colors"
            >
              <Heart
                className={`w-4 h-4 ${
                  contextMenu.song.is_favorite ? 'fill-red-500 text-red-500' : 'text-slate-400'
                }`}
              />
              {contextMenu.song.is_favorite ? 'Remove Favorite' : 'Mark Favorite'}
            </button>

            <button
              onClick={() => {
                setRingtoneSong(contextMenu.song);
                setContextMenu(null);
              }}
              className="flex items-center gap-2.5 w-full px-3 py-2 text-xs font-medium rounded-xl hover:bg-amber-600/30 hover:text-amber-300 text-slate-200 transition-colors"
            >
              <Scissors className="w-4 h-4 text-amber-400" />
              Make Ringtone
            </button>

            <button
              onClick={() => {
                handleOpenShareModal([contextMenu.song.id]);
                setContextMenu(null);
              }}
              className="flex items-center gap-2.5 w-full px-3 py-2 text-xs font-medium rounded-xl hover:bg-purple-600/30 hover:text-purple-300 text-slate-200 transition-colors"
            >
              <Share2 className="w-4 h-4 text-purple-400" />
              Share Track
            </button>

            <button
              onClick={() => {
                setEditingSong(contextMenu.song);
                setContextMenu(null);
              }}
              className="flex items-center gap-2.5 w-full px-3 py-2 text-xs font-medium rounded-xl hover:bg-cyan-600/30 hover:text-cyan-300 text-slate-200 transition-colors"
            >
              <FileEdit className="w-4 h-4 text-cyan-400" />
              Edit ID3 Tags
            </button>

            <div className="my-1 border-t border-white/10" />

            <button
              onClick={() => {
                deleteSong(contextMenu.song.id);
                setContextMenu(null);
              }}
              className="flex items-center gap-2.5 w-full px-3 py-2 text-xs font-medium rounded-xl hover:bg-red-600 hover:text-white text-red-400 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              Delete Track
            </button>
          </div>
        </>
      )}

      {/* Toast Confirmation Notification */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-slate-900/95 border border-blue-500/40 text-white text-xs font-bold shadow-2xl backdrop-blur-xl animate-in fade-in slide-in-from-top-3 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Metadata Editor Modal */}
      {editingSong && (
        <TrackMetadataEditor
          song={editingSong}
          onClose={() => setEditingSong(null)}
        />
      )}

      {/* Playlist Manager Modal */}
      {isPlaylistModalOpen && (
        <PlaylistManagerModal
          playlist={editingPlaylist}
          onClose={() => {
            setIsPlaylistModalOpen(false);
            setEditingPlaylist(null);
          }}
        />
      )}

      {/* Ringtone Cutter Modal */}
      {ringtoneSong && (
        <RingtoneCutterModal
          song={ringtoneSong}
          onClose={() => setRingtoneSong(null)}
        />
      )}

      {/* Batch Delete Confirmation Modal */}
      {isBatchDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
          <div className="bg-slate-900 border border-red-500/30 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-red-400">
              <div className="p-3 rounded-full bg-red-500/20 border border-red-500/30">
                <Trash2 className="w-6 h-6 text-red-400" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">
                  Delete {selectedSongIds.length} Selected Song{selectedSongIds.length > 1 ? 's' : ''}?
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  This action will permanently delete these tracks from your local music library storage.
                </p>
              </div>
            </div>

            {/* List Preview */}
            <div className="max-h-40 overflow-y-auto space-y-1.5 p-2.5 rounded-xl bg-slate-950/60 border border-white/5 text-xs">
              {songs
                .filter((s) => selectedSongIds.includes(s.id))
                .slice(0, 10)
                .map((song) => (
                  <div key={song.id} className="flex items-center justify-between text-slate-300 truncate">
                    <span className="truncate font-medium">• {song.title}</span>
                    <span className="text-[10px] text-slate-500 font-mono ml-2 truncate">{song.artist}</span>
                  </div>
                ))}
              {selectedSongIds.length > 10 && (
                <p className="text-[11px] text-slate-500 italic pt-1 text-center">
                  ...and {selectedSongIds.length - 10} more tracks
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setIsBatchDeleteModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleBatchDeleteConfirm}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-all shadow-lg shadow-rose-600/30 flex items-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                Delete {selectedSongIds.length} Song{selectedSongIds.length > 1 ? 's' : ''}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Batch Share Modal */}
      {isShareModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
          <div className="bg-slate-900 border border-purple-500/40 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-5">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-purple-600/20 border border-purple-500/30 text-purple-400">
                  <Share2 className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    Share {songsToShare.length} Track{songsToShare.length > 1 ? 's' : ''}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Send audio files or track info across media apps & messaging
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsShareModalOpen(false)}
                className="p-2 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Track Preview List */}
            <div className="max-h-40 overflow-y-auto space-y-2 p-3 rounded-2xl bg-slate-950/70 border border-white/5">
              {songsToShare.map((song) => (
                <div key={song.id} className="flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-7 h-7 rounded-lg bg-slate-800 overflow-hidden flex-shrink-0 border border-white/10 flex items-center justify-center text-purple-400">
                      {song.cover_url ? (
                        <img src={song.cover_url} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <Music className="w-3.5 h-3.5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-slate-200 truncate">{song.title}</p>
                      <p className="text-[10px] text-slate-400 truncate">{song.artist}</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-purple-300 bg-purple-500/10 px-2 py-0.5 rounded border border-purple-500/20 uppercase flex-shrink-0">
                    {song.file_format || 'MP3'}
                  </span>
                </div>
              ))}
            </div>

            {/* Primary Action: Native Share Sheet */}
            <button
              onClick={handleNativeShareFiles}
              disabled={isSharingFiles}
              className="w-full flex items-center justify-center gap-2.5 py-3.5 px-4 rounded-2xl bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white text-xs font-bold shadow-xl shadow-purple-600/25 transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50"
            >
              {isSharingFiles ? (
                <>
                  <Disc3 className="w-4 h-4 animate-spin" />
                  Preparing Audio File{songsToShare.length > 1 ? 's' : ''}...
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4" />
                  Open System Share Sheet (Share Audio Files)
                </>
              )}
            </button>

            {/* Quick Share Targets */}
            <div className="space-y-2">
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Direct Apps & Channels
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {/* WhatsApp */}
                <button
                  onClick={() => handleShareToPlatform('whatsapp')}
                  className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-950/40 hover:bg-emerald-900/60 border border-emerald-500/30 text-emerald-300 text-xs font-semibold transition-all hover:scale-[1.02]"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-400" />
                  <span>WhatsApp</span>
                </button>

                {/* Telegram */}
                <button
                  onClick={() => handleShareToPlatform('telegram')}
                  className="flex items-center gap-2 p-2.5 rounded-xl bg-sky-950/40 hover:bg-sky-900/60 border border-sky-500/30 text-sky-300 text-xs font-semibold transition-all hover:scale-[1.02]"
                >
                  <Send className="w-4 h-4 text-sky-400" />
                  <span>Telegram</span>
                </button>

                {/* SMS / Messages */}
                <button
                  onClick={() => handleShareToPlatform('messages')}
                  className="flex items-center gap-2 p-2.5 rounded-xl bg-blue-950/40 hover:bg-blue-900/60 border border-blue-500/30 text-blue-300 text-xs font-semibold transition-all hover:scale-[1.02]"
                >
                  <ExternalLink className="w-4 h-4 text-blue-400" />
                  <span>Messages</span>
                </button>

                {/* Email */}
                <button
                  onClick={() => handleShareToPlatform('email')}
                  className="flex items-center gap-2 p-2.5 rounded-xl bg-purple-950/40 hover:bg-purple-900/60 border border-purple-500/30 text-purple-300 text-xs font-semibold transition-all hover:scale-[1.02]"
                >
                  <Mail className="w-4 h-4 text-purple-400" />
                  <span>Email</span>
                </button>

                {/* Copy Text */}
                <button
                  onClick={handleCopyShareDetails}
                  className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-200 text-xs font-semibold transition-all hover:scale-[1.02]"
                >
                  {copiedShareText ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-400" />
                      <span className="text-emerald-400">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 text-slate-400" />
                      <span>Copy Details</span>
                    </>
                  )}
                </button>

                {/* Download Audio Files */}
                <button
                  onClick={handleBatchDownloadAudioFiles}
                  disabled={isSharingFiles}
                  className="flex items-center gap-2 p-2.5 rounded-xl bg-amber-950/40 hover:bg-amber-900/60 border border-amber-500/30 text-amber-300 text-xs font-semibold transition-all hover:scale-[1.02] disabled:opacity-50"
                >
                  <Download className="w-4 h-4 text-amber-400" />
                  <span>Download Audio</span>
                </button>
              </div>
            </div>

            <div className="pt-2 text-center">
              <button
                onClick={() => setIsShareModalOpen(false)}
                className="px-6 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-all"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
