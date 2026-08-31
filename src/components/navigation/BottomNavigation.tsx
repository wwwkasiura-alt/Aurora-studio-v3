/**
 * Apple Music & Spotify Style Navigation Bar (Mobile & Bottom Bar)
 * 
 * Signature Tabs:
 * 1. Music (Library, Folders, Playlists, Artists, Albums)
 * 2. Equalizer (10-Band EQ & Pro DSP Studio)
 * 3. Tools (Ringtone Cutter & Tap Tempo BPM Suite)
 * 4. Settings (Themes, Notification Bar & Auto-Sync)
 */

import React from 'react';
import { usePlayer } from '../../context/PlayerContext';
import { ActiveTab } from '../../types';
import { 
  Music2, 
  Sliders, 
  Wrench, 
  Settings 
} from 'lucide-react';

export const BottomNavigation: React.FC = () => {
  const { activeTab, setActiveTab, currentTheme, userSettings } = usePlayer();
  const isMobileFrame = userSettings.app_layout_mode === 'mobile_frame';

  const navItems: { id: ActiveTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'library', label: 'Music', icon: Music2 },
    { id: 'studio', label: 'Equalizer', icon: Sliders },
    { id: 'tools', label: 'Tools', icon: Wrench },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <nav className={`fixed bottom-0 left-0 right-0 z-30 bg-black/95 backdrop-blur-2xl border-t border-white/10 ${isMobileFrame ? 'block' : 'block sm:hidden'}`}>
      <div className="flex items-center justify-around py-2 px-2 max-w-md mx-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center gap-1 py-1 px-4 rounded-xl transition-all ${
                isActive
                  ? 'font-bold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              style={{
                color: isActive ? currentTheme.accent : undefined,
              }}
            >
              <Icon className={`w-5 h-5 ${isActive ? 'scale-110' : ''} transition-transform`} />
              <span className="text-[10px] tracking-tight">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
