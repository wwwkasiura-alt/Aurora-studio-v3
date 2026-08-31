/**
 * Aurora & Lark Player - Audiophile Media Player Application
 * 
 * Re-engineers Lark Player & Spotify UI/UX:
 * 1. Offline Multimedia (Lossless Audio Library + Folder Browser)
 * 2. Floating Notification Bar with Signature Themes (Lark Glass, Spotify Dark, Cyber Neon, Sunset Amber, Android Material)
 * 3. 4 Core Sections: Music (with Folder Browser) • Equalizer (10-Band EQ & Pro DSP Studio) • Tools (Ringtone Cutter & Tap Tempo BPM) • Settings
 * 4. 15 Fixed Audio Presets & Super Bass DSP Engine
 * 5. Synchronized Floating Lyrics & ID3 Tag Manager
 * 6. Smooth Framer Motion Tab Transitions
 */

import React, { useState, useEffect, useRef } from 'react';
import { PlayerProvider, usePlayer } from './context/PlayerContext';
import { Header } from './components/common/Header';
import { MobileStatusHeader } from './components/common/MobileStatusHeader';
import { FloatingNotificationWidget } from './components/common/NotificationBarThemePreview';
import { BottomNavigation } from './components/navigation/BottomNavigation';
import { DSPStudio } from './components/dsp/DSPStudio';
import { LibraryView } from './components/library/LibraryView';
import { ToolsView } from './components/tools/ToolsView';
import { SettingsView } from './components/settings/SettingsView';
import { MiniPlayer } from './components/player/MiniPlayer';
import { MainPlayer } from './components/player/MainPlayer';
import { KeyboardShortcutsModal } from './components/common/KeyboardShortcutsModal';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sliders, 
  Music2, 
  Wrench, 
  Settings, 
  Disc3 
} from 'lucide-react';

const AppContent: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    togglePlay,
    seek,
    currentTime,
    duration,
    setVolume,
    volume,
    nextTrack,
    previousTrack,
    toggleShuffle,
    toggleRepeat,
    isFullScreenPlayerOpen,
    setIsFullScreenPlayerOpen,
    dspSettings,
    setBassBoost,
    setEQBypass,
    currentTheme,
    userSettings,
  } = usePlayer();

  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);

  const playerStateRef = useRef({
    currentTime,
    duration,
    volume,
    isFullScreenPlayerOpen,
    dspSettings,
    togglePlay,
    seek,
    setVolume,
    nextTrack,
    previousTrack,
    toggleShuffle,
    toggleRepeat,
    setIsFullScreenPlayerOpen,
    setBassBoost,
    setEQBypass,
    setActiveTab,
  });

  useEffect(() => {
    playerStateRef.current = {
      currentTime,
      duration,
      volume,
      isFullScreenPlayerOpen,
      dspSettings,
      togglePlay,
      seek,
      setVolume,
      nextTrack,
      previousTrack,
      toggleShuffle,
      toggleRepeat,
      setIsFullScreenPlayerOpen,
      setBassBoost,
      setEQBypass,
      setActiveTab,
    };
  });

  // Global Keyboard Shortcuts (Runs once on mount)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't capture when typing in inputs or textareas
      if (
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(
          (e.target as HTMLElement).tagName
        )
      ) {
        return;
      }

      const st = playerStateRef.current;

      switch (e.key) {
        case ' ': // Space: Play/Pause
          e.preventDefault();
          st.togglePlay();
          break;
        case 'ArrowRight': // Right Arrow: Seek forward 5s
          e.preventDefault();
          st.seek(Math.min(st.duration, st.currentTime + 5));
          break;
        case 'ArrowLeft': // Left Arrow: Seek backward 5s
          e.preventDefault();
          st.seek(Math.max(0, st.currentTime - 5));
          break;
        case 'ArrowUp': // Up Arrow: Volume up 5%
          e.preventDefault();
          st.setVolume(Math.min(1, st.volume + 0.05));
          break;
        case 'ArrowDown': // Down Arrow: Volume down 5%
          e.preventDefault();
          st.setVolume(Math.max(0, st.volume - 0.05));
          break;
        case 'n':
        case 'N': // N: Next Track
          st.nextTrack();
          break;
        case 'p':
        case 'P': // P: Previous Track
          st.previousTrack();
          break;
        case 's':
        case 'S': // S: Toggle Shuffle
          st.toggleShuffle();
          break;
        case 'r':
        case 'R': // R: Toggle Repeat
          st.toggleRepeat();
          break;
        case 'f':
        case 'F': // F: Toggle Fullscreen Player
          st.setIsFullScreenPlayerOpen(!st.isFullScreenPlayerOpen);
          break;
        case 'b':
        case 'B': // B: Toggle Bass Boost
          st.setBassBoost(!st.dspSettings.bassBoost.enabled, st.dspSettings.bassBoost.gainDb);
          break;
        case 'e':
        case 'E': // E: Toggle EQ Bypass
          st.setEQBypass(!st.dspSettings.eq.bypass);
          break;
        case '1':
          st.setActiveTab('library');
          break;
        case '2':
          st.setActiveTab('studio');
          break;
        case '3':
          st.setActiveTab('tools');
          break;
        case '4':
          st.setActiveTab('settings');
          break;
        case '?': // Open Shortcuts Help
          setIsShortcutsOpen((prev) => !prev);
          break;
        case 'Escape':
          setIsShortcutsOpen(false);
          st.setIsFullScreenPlayerOpen(false);
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const isMobileFrame = userSettings.app_layout_mode === 'mobile_frame';
  const frameWidth = userSettings.mobile_frame_width || 390;

  const hasCustomBg = userSettings.custom_bg_enabled && userSettings.custom_bg_url;
  const bgBlurPx = userSettings.bg_blur_px ?? 24;
  const bgOpacity = userSettings.bg_overlay_opacity ?? 0.5;

  return (
    <div 
      className={`min-h-screen text-slate-100 flex flex-col selection:bg-blue-600/30 selection:text-blue-200 transition-colors relative overflow-x-hidden ${
        isMobileFrame ? 'items-center justify-center p-0 sm:p-4 bg-slate-950' : ''
      }`}
      style={{ backgroundColor: isMobileFrame ? '#030712' : currentTheme.bg }}
    >
      {/* Custom Uploaded Background Photo Backdrop Layer */}
      {hasCustomBg && (
        <div 
          className="fixed inset-0 pointer-events-none z-0 overflow-hidden transition-all duration-500 scale-105 bg-slate-950"
          style={{
            backgroundImage: `url(${userSettings.custom_bg_url})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            filter: `blur(${bgBlurPx}px)`,
          }}
        />
      )}

      {/* Custom Background Overlay Tint */}
      {hasCustomBg && (
        <div 
          className="fixed inset-0 pointer-events-none z-[1] transition-all duration-500"
          style={{
            backgroundColor: `rgba(5, 7, 14, ${Math.max(0.35, bgOpacity)})`,
          }}
        />
      )}

      {/* Bottom Vignette Protection Layer - prevents lower screen from turning white on bright photos */}
      {hasCustomBg && (
        <div 
          className="fixed inset-x-0 bottom-0 h-96 pointer-events-none z-[2] bg-gradient-to-t from-slate-950 via-slate-950/80 to-transparent"
        />
      )}

      {/* Glassy Mirror Reflection Sheen Highlight */}
      {hasCustomBg && userSettings.glass_mirror_reflect && (
        <div 
          className="fixed inset-0 pointer-events-none z-[3] opacity-20 bg-gradient-to-tr from-transparent via-white/10 to-transparent"
        />
      )}

      {/* Smartphone Device Frame Container */}
      <div 
        className={`w-full flex-1 flex flex-col transition-all relative z-10 ${
          isMobileFrame 
            ? 'max-w-full sm:max-w-[412px] my-0 sm:my-3 border-0 sm:border-[10px] sm:border-slate-900 rounded-none sm:rounded-[44px] shadow-none sm:shadow-2xl sm:shadow-blue-900/40 overflow-hidden bg-slate-950 min-h-screen sm:min-h-[760px] sm:max-h-[92vh]' 
            : ''
        }`}
        style={{ 
          maxWidth: isMobileFrame ? `${frameWidth}px` : undefined,
          backgroundColor: isMobileFrame 
            ? (hasCustomBg ? 'transparent' : currentTheme.bg) 
            : (hasCustomBg ? 'transparent' : undefined),
        }}
      >
        {/* Mobile Dynamic Island Status Header Bar */}
        {isMobileFrame && <MobileStatusHeader />}

        {/* Top Header with live audio stream telemetry */}
        <Header onOpenShortcuts={() => setIsShortcutsOpen(true)} />

        {/* Desktop 4-Tab Switcher (Apple Music & Spotify Pro Glass Layout) */}
        {!isMobileFrame && (
          <div className="hidden sm:flex items-center justify-center gap-2 pt-4 px-6 max-w-7xl mx-auto w-full">
            <div className="flex items-center p-1.5 rounded-2xl bg-slate-900/80 border border-white/10 backdrop-blur-2xl shadow-xl">
              <button
                onClick={() => setActiveTab('library')}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                  activeTab === 'library'
                    ? 'text-white shadow-lg'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
                style={
                  activeTab === 'library'
                    ? {
                        backgroundColor: currentTheme.accent,
                        boxShadow: `0 4px 14px ${currentTheme.glow}`,
                      }
                    : undefined
                }
              >
                <Music2 className="w-4 h-4" />
                Music Library
              </button>

              <button
                onClick={() => setActiveTab('studio')}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                  activeTab === 'studio'
                    ? 'text-white shadow-lg'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
                style={
                  activeTab === 'studio'
                    ? {
                        backgroundColor: currentTheme.accent,
                        boxShadow: `0 4px 14px ${currentTheme.glow}`,
                      }
                    : undefined
                }
              >
                <Sliders className="w-4 h-4" />
                Equalizer & DSP
              </button>

              <button
                onClick={() => setActiveTab('tools')}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                  activeTab === 'tools'
                    ? 'text-white shadow-lg'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
                style={
                  activeTab === 'tools'
                    ? {
                        backgroundColor: currentTheme.accent,
                        boxShadow: `0 4px 14px ${currentTheme.glow}`,
                      }
                    : undefined
                }
              >
                <Wrench className="w-4 h-4" />
                DSP Tools & Ringtone
              </button>

              <button
                onClick={() => setActiveTab('settings')}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                  activeTab === 'settings'
                    ? 'text-white shadow-lg'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
                style={
                  activeTab === 'settings'
                    ? {
                        backgroundColor: currentTheme.accent,
                        boxShadow: `0 4px 14px ${currentTheme.glow}`,
                      }
                    : undefined
                }
              >
                <Settings className="w-4 h-4" />
                Settings & Themes
              </button>
            </div>
          </div>
        )}

        {/* Main Tab Views Wrapped in Smooth Motion Animation */}
        <main className="flex-1 w-full relative overflow-x-hidden overflow-y-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="w-full h-full"
            >
              {activeTab === 'library' && <LibraryView />}
              {activeTab === 'studio' && <DSPStudio />}
              {activeTab === 'tools' && <ToolsView />}
              {activeTab === 'settings' && <SettingsView />}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Lark Player Floating Notification Bar Widget */}
        {userSettings.show_floating_notification !== false && (
          <FloatingNotificationWidget />
        )}

        {/* Persistent Mini Player */}
        <MiniPlayer />

        {/* Full-screen Player Modal */}
        <MainPlayer />

        {/* Mobile Bottom Navigation */}
        <BottomNavigation />
      </div>

      {/* Keyboard Shortcuts Reference Modal */}
      {isShortcutsOpen && (
        <KeyboardShortcutsModal onClose={() => setIsShortcutsOpen(false)} />
      )}
    </div>
  );
};

export default function App() {
  return (
    <PlayerProvider>
      <AppContent />
    </PlayerProvider>
  );
}
