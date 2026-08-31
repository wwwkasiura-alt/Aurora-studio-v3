/**
 * Aurora Studio - 15 EQ Presets Selector Drawer / Modal
 */

import React, { useState } from 'react';
import { usePlayer } from '../../context/PlayerContext';
import { STUDIO_EQ_PRESETS, EQPresetDefinition } from '../../lib/EqualizerPresets';
import { Sliders, Sparkles, Check, ChevronRight, X } from 'lucide-react';

interface PresetsProps {
  onClose?: () => void;
}

export const EqualizerPresetsSelector: React.FC<PresetsProps> = ({ onClose }) => {
  const { dspSettings, setEQBands } = usePlayer();
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const categories = ['All', 'Electronic & Bass', 'Urban & Pop', 'Acoustic & Classical', 'Rock & Metal', 'Reference & Specialty'];

  const filteredPresets = STUDIO_EQ_PRESETS.filter((p) => {
    if (selectedCategory === 'All') return true;
    return p.category === selectedCategory;
  });

  return (
    <div className="flex flex-col gap-5 p-6 rounded-2xl bg-slate-900/90 border border-white/10 backdrop-blur-xl">
      <div className="flex items-center justify-between border-b border-white/10 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-600/20 text-blue-400 border border-blue-500/30">
            <Sliders className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">15 Studio Equalizer Presets</h3>
            <p className="text-xs text-slate-400">Mastering-grade curves calibrated across 10 discrete audio bands</p>
          </div>
        </div>

        {onClose && (
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Category Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
              selectedCategory === cat
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-slate-950/60 text-slate-400 hover:text-white border border-white/5'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Presets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 max-h-[480px] overflow-y-auto pr-1">
        {filteredPresets.map((preset) => {
          const isSelected = dspSettings.eq.presetId === preset.id;

          return (
            <div
              key={preset.id}
              onClick={() => setEQBands(preset.bands, preset.id)}
              className={`p-4 rounded-xl border cursor-pointer flex flex-col justify-between gap-3 transition-all duration-200 ${
                isSelected
                  ? 'bg-blue-600/20 border-2 border-blue-500 shadow-xl shadow-blue-500/20'
                  : 'bg-slate-950/60 border-white/10 hover:border-white/25 hover:bg-slate-900/60'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2">
                    <span 
                      className="w-2.5 h-2.5 rounded-full" 
                      style={{ backgroundColor: preset.color }} 
                    />
                    <span className="text-sm font-bold text-white">{preset.name}</span>
                  </div>
                  {isSelected && <Check className="w-4 h-4 text-blue-400" />}
                </div>

                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 text-slate-300 inline-block mb-2">
                  {preset.targetGenre}
                </span>

                <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                  {preset.description}
                </p>
              </div>

              {/* Micro EQ Visual Curve Sparkline */}
              <div className="flex items-end gap-1 h-7 pt-1 px-1 bg-slate-900/80 rounded-lg border border-white/5">
                {preset.bands.map((val, idx) => {
                  const barHeight = Math.max(3, ((val + 12) / 24) * 24);
                  return (
                    <div
                      key={idx}
                      className="flex-1 rounded-t-sm transition-all"
                      style={{
                        height: `${barHeight}px`,
                        backgroundColor: isSelected ? '#60a5fa' : preset.color,
                        opacity: isSelected ? 1.0 : 0.7,
                      }}
                    />
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
