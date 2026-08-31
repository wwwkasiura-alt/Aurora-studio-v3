/**
 * Aurora Studio - Custom DSP & EQ Preset Manager
 * 
 * Features:
 * 1. Save live DSP settings (10-Band EQ, Bass shelf, Treble shelf, Compressor, Limiter) as named custom presets
 * 2. Save & Load directly from IndexedDB persistent storage
 * 3. Export presets as downloadable .json files
 * 4. Import external preset .json files
 * 5. One-click preset load, overwrite, or delete
 */

import React, { useState, useEffect, useRef } from 'react';
import { usePlayer } from '../../context/PlayerContext';
import { AudioPreset, DSPSettings } from '../../types';
import { storage } from '../../lib/storage';
import { 
  Save, 
  Download, 
  Upload, 
  Trash2, 
  Check, 
  Sliders, 
  FolderPlus, 
  Layers, 
  Sparkles,
  FileJson,
  X
} from 'lucide-react';

interface PresetManagerProps {
  onClose?: () => void;
}

export const CustomPresetManager: React.FC<PresetManagerProps> = ({ onClose }) => {
  const { dspSettings, setEQBands, setBassBoost, setTrebleBoost, setCompressor, setLimiter, setMakeUpGain } = usePlayer();
  const [customPresets, setCustomPresets] = useState<AudioPreset[]>([]);
  const [newPresetName, setNewPresetName] = useState('');
  const [newPresetDesc, setNewPresetDesc] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const fileImportRef = useRef<HTMLInputElement | null>(null);

  // Load custom presets from IndexedDB
  const loadStoredPresets = async () => {
    try {
      const stored = await storage.getAllCustomPresets();
      setCustomPresets(stored);
    } catch (e) {
      console.error('Failed to load custom presets from storage', e);
    }
  };

  useEffect(() => {
    loadStoredPresets();
  }, []);

  const handleSaveCurrentDSP = async () => {
    if (!newPresetName.trim()) return;

    const newPreset: AudioPreset = {
      id: `custom_preset_${Date.now()}`,
      name: newPresetName.trim(),
      description: newPresetDesc.trim() || 'Custom audiophile studio mastering profile.',
      is_default: false,
      dsp_settings: JSON.parse(JSON.stringify(dspSettings)),
    };

    await storage.saveCustomPreset(newPreset);
    await loadStoredPresets();

    setNewPresetName('');
    setNewPresetDesc('');
    setIsCreating(false);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const handleApplyPreset = (preset: AudioPreset) => {
    const s = preset.dsp_settings;
    if (s.eq?.bands) {
      setEQBands(s.eq.bands, preset.id);
    }
    if (s.bassBoost) {
      setBassBoost(s.bassBoost.enabled, s.bassBoost.gainDb);
    }
    if (s.trebleBoost) {
      setTrebleBoost(s.trebleBoost.enabled, s.trebleBoost.gainDb);
    }
    if (s.compressor) {
      setCompressor(s.compressor.enabled, s.compressor);
    }
    if (s.limiter) {
      setLimiter(s.limiter.enabled, s.limiter.threshold);
    }
    if (s.makeUpGain) {
      setMakeUpGain(s.makeUpGain.enabled, s.makeUpGain.gainDb);
    }
  };

  const handleDeletePreset = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Delete this custom DSP preset?')) {
      await storage.deleteCustomPreset(id);
      await loadStoredPresets();
    }
  };

  const handleExportJSON = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(customPresets, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `aurora_studio_dsp_presets_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const parsed = JSON.parse(evt.target?.result as string);
        if (Array.isArray(parsed)) {
          for (const item of parsed) {
            if (item.name && item.dsp_settings) {
              await storage.saveCustomPreset({
                ...item,
                id: item.id || `imported_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`
              });
            }
          }
          await loadStoredPresets();
        } else if (parsed.name && parsed.dsp_settings) {
          await storage.saveCustomPreset({
            ...parsed,
            id: parsed.id || `imported_${Date.now()}`
          });
          await loadStoredPresets();
        }
      } catch (err) {
        alert('Invalid JSON preset file format.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="flex flex-col gap-6 p-6 rounded-2xl bg-slate-900/90 border border-white/10 backdrop-blur-xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-purple-500/20 text-purple-400 border border-purple-500/30">
            <Save className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              Custom DSP Profile Manager
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
                IndexedDB Persistent
              </span>
            </h3>
            <p className="text-xs text-slate-400">Save, export, and import your own tailored 10-Band EQ & dynamic curves</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {onClose && (
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={() => setIsCreating(!isCreating)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/30 transition-all"
        >
          <FolderPlus className="w-4 h-4" />
          Save Current DSP as New Preset
        </button>

        <div className="flex items-center gap-2">
          <input
            ref={fileImportRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={handleImportJSON}
          />
          <button
            onClick={() => fileImportRef.current?.click()}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-white/10 transition-all"
            title="Import Presets from JSON"
          >
            <Upload className="w-3.5 h-3.5" />
            Import JSON
          </button>

          <button
            onClick={handleExportJSON}
            disabled={customPresets.length === 0}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-white/10 transition-all disabled:opacity-40"
            title="Export All Presets to JSON"
          >
            <Download className="w-3.5 h-3.5" />
            Export JSON
          </button>
        </div>
      </div>

      {/* Save Success Alert */}
      {saveSuccess && (
        <div className="p-3 rounded-xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-2">
          <Check className="w-4 h-4" />
          Custom DSP profile successfully saved to permanent storage!
        </div>
      )}

      {/* Create New Preset Form Drawer */}
      {isCreating && (
        <div className="p-4 rounded-xl bg-slate-950/80 border border-blue-500/30 flex flex-col gap-3">
          <span className="text-xs font-bold text-slate-200 uppercase tracking-wider">Save Current Signal Chain</span>
          <input
            type="text"
            placeholder="Preset Name (e.g. My Warm Sennheiser Master)..."
            value={newPresetName}
            onChange={(e) => setNewPresetName(e.target.value)}
            className="w-full p-2.5 rounded-lg bg-slate-900 border border-white/10 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
          <input
            type="text"
            placeholder="Optional Description (e.g. +3dB Sub-Bass, -1dB 1kHz Scoop)..."
            value={newPresetDesc}
            onChange={(e) => setNewPresetDesc(e.target.value)}
            className="w-full p-2.5 rounded-lg bg-slate-900 border border-white/10 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
          <div className="flex justify-end gap-2 pt-1">
            <button
              onClick={() => setIsCreating(false)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 text-slate-400 hover:text-white"
            >
              Cancel
            </button>
            <button
              onClick={handleSaveCurrentDSP}
              disabled={!newPresetName.trim()}
              className="px-4 py-1.5 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white shadow-md disabled:opacity-50"
            >
              Save Preset
            </button>
          </div>
        </div>
      )}

      {/* Presets List */}
      <div className="flex flex-col gap-3">
        <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
          Saved Custom Profiles ({customPresets.length})
        </span>

        {customPresets.length === 0 ? (
          <div className="p-8 rounded-xl bg-slate-950/40 border border-white/5 text-center text-xs text-slate-500">
            No custom DSP presets saved yet. Tweak the 10-Band EQ, Bass Boost, or Compressor in the DSP Studio and click "Save Current DSP as New Preset".
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 max-h-[380px] overflow-y-auto pr-1">
            {customPresets.map((preset) => {
              const bands = preset.dsp_settings.eq?.bands || [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
              const bassBoost = preset.dsp_settings.bassBoost?.gainDb || 0;
              const trebleBoost = preset.dsp_settings.trebleBoost?.gainDb || 0;

              return (
                <div
                  key={preset.id}
                  onClick={() => handleApplyPreset(preset)}
                  className="p-4 rounded-xl bg-slate-950/70 border border-white/10 hover:border-purple-500/40 hover:bg-slate-900/60 cursor-pointer flex flex-col justify-between gap-3 transition-all group"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <h4 className="text-sm font-bold text-white truncate">{preset.name}</h4>
                      <button
                        onClick={(e) => handleDeletePreset(preset.id, e)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-all opacity-0 group-hover:opacity-100"
                        title="Delete Preset"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed mb-2">
                      {preset.description}
                    </p>

                    <div className="flex items-center gap-2 text-[10px] font-mono text-slate-400">
                      <span>Bass: {bassBoost >= 0 ? `+${bassBoost}` : bassBoost}dB</span>
                      <span>•</span>
                      <span>Treble: {trebleBoost >= 0 ? `+${trebleBoost}` : trebleBoost}dB</span>
                    </div>
                  </div>

                  {/* Micro EQ Curve Sparkline */}
                  <div className="flex items-end gap-1 h-7 pt-1 px-1 bg-slate-900/80 rounded-lg border border-white/5">
                    {bands.map((val, idx) => {
                      const barHeight = Math.max(3, ((val + 12) / 24) * 24);
                      return (
                        <div
                          key={idx}
                          className="flex-1 bg-purple-500 rounded-t-sm"
                          style={{ height: `${barHeight}px` }}
                        />
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
