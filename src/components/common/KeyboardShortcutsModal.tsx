/**
 * Aurora Studio - Global Keyboard Shortcuts Modal & Quick Reference
 */

import React from 'react';
import { 
  Keyboard, 
  X, 
  Play, 
  Volume2, 
  Shuffle, 
  Repeat, 
  Sliders, 
  AlignLeft, 
  Command
} from 'lucide-react';

interface ShortcutsProps {
  onClose: () => void;
}

export const KeyboardShortcutsModal: React.FC<ShortcutsProps> = ({ onClose }) => {
  const shortcuts = [
    { key: 'Space', desc: 'Play / Pause Audio' },
    { key: '← / →', desc: 'Seek Backward / Forward 5 Seconds' },
    { key: '↑ / ↓', desc: 'Volume Up / Down 5%' },
    { key: 'M', desc: 'Mute / Restore Volume' },
    { key: 'L', desc: 'Toggle Synchronized Lyrics Overlay' },
    { key: 'S', desc: 'Toggle Shuffle Mode' },
    { key: 'R', desc: 'Cycle Repeat Mode (Off / All / One)' },
    { key: 'B', desc: 'Toggle Sub-Bass Boost (+4.5 dB)' },
    { key: 'E', desc: 'Open DSP Audio Studio & 10-Band EQ' },
    { key: 'N', desc: 'Next Audio Track' },
    { key: 'P', desc: 'Previous Audio Track' },
    { key: '?', desc: 'Show / Hide Keyboard Shortcuts Guide' },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-slate-900 border border-white/10 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-500/20 text-blue-400 border border-blue-500/30">
              <Keyboard className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Global Studio Hotkeys</h3>
              <p className="text-xs text-slate-400">Desktop & hardware keyboard shortcuts</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Shortcuts List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-2.5">
          {shortcuts.map((sc, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950/60 border border-white/5"
            >
              <span className="text-xs text-slate-300 font-medium">{sc.desc}</span>
              <kbd className="px-2.5 py-1 rounded-lg bg-slate-800 border border-white/10 text-xs font-mono font-bold text-blue-300 shadow-sm">
                {sc.key}
              </kbd>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-white/10 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white transition-all shadow-md"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
};
