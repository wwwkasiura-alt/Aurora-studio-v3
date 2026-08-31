/**
 * Lark Player & Spotify Settings & Personalization Suite
 * 
 * Modular Sub-Page Navigator System:
 * Each setting category opens in its own compact, focused sub-page.
 */

import React, { useState, useRef, useEffect } from 'react';
import { usePlayer, THEME_PRESETS, FONT_OPTIONS } from '../../context/PlayerContext';
import { audioEngine } from '../../lib/AudioEngine';

const DeveloperDSPTelemetry: React.FC = () => {
  const [metrics, setMetrics] = useState(() => audioEngine.getDSPMetrics());

  useEffect(() => {
    const timer = setInterval(() => {
      setMetrics(audioEngine.getDSPMetrics());
    }, 250);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="p-3.5 rounded-xl bg-purple-950/20 border border-purple-500/30 font-mono text-xs text-purple-200 space-y-1">
      <div className="font-bold flex items-center gap-2 text-purple-300 mb-1">
        <Code className="w-4 h-4" /> Live DSP Telemetry Stream:
      </div>
      <div>• Audio Context: ACTIVE (64-Bit Float Precision)</div>
      <div>• Output Peak: {metrics.outputPeak.toFixed(1)} dB</div>
      <div>• RMS Level: {metrics.outputRms.toFixed(1)} dB</div>
    </div>
  );
};
import { NOTIFICATION_STYLES } from '../common/NotificationBarThemePreview';
import { storage } from '../../lib/storage';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Palette, 
  Type, 
  Cpu, 
  Check, 
  Battery, 
  Code,
  Bell,
  FolderArchive,
  Download,
  Upload,
  FileJson,
  Info,
  SunMedium,
  Smartphone,
  Maximize2,
  ChevronRight,
  ChevronLeft,
  Settings,
  Sparkles,
  Sliders,
  Image as ImageIcon,
  Eye,
  Layers,
  RotateCcw,
  ShieldCheck,
  Terminal,
  Package,
  ExternalLink,
  Share2
} from 'lucide-react';

type SettingSubPage = 
  | null 
  | 'mobile_layout' 
  | 'typography' 
  | 'app_themes' 
  | 'bg_wallpaper'
  | 'notification_themes' 
  | 'blur_optics' 
  | 'audio_params' 
  | 'advanced_tools'
  | 'android_apk';

const PRESET_WALLPAPERS = [
  { name: 'Abstract Aurora', url: 'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=1200&q=80' },
  { name: 'Cyber Synth', url: 'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?w=1200&q=80' },
  { name: 'Velvet Blue', url: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=1200&q=80' },
  { name: 'OLED Dark Silk', url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200&q=80' },
  { name: 'Cyber Sunset', url: 'https://images.unsplash.com/photo-1508739773434-c26b3d09e071?w=1200&q=80' },
  { name: 'Studio Acoustic', url: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=1200&q=80' },
];

export const SettingsView: React.FC = () => {
  const {
    userSettings,
    updateSettings,
    currentTheme,
    setTheme,
    setFontFamily,
    dspSettings,
    setEQBands,
    setBassBoost,
    setTrebleBoost,
    artworkAnalysis,
  } = usePlayer();

  const [activeSubPage, setActiveSubPage] = useState<SettingSubPage>(null);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [isAppInstalled, setIsAppInstalled] = useState<boolean>(false);
  const fileImportRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e);
    };

    const handleAppInstalled = () => {
      setIsAppInstalled(true);
      setInstallPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);

    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsAppInstalled(true);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleTriggerInstall = async () => {
    if (!installPrompt) {
      alert('To install on Android: Tap the 3-dots browser menu in Chrome and select "Install app" or "Add to Home screen".');
      return;
    }
    installPrompt.prompt();
    const result = await installPrompt.userChoice;
    if (result.outcome === 'accepted') {
      setIsAppInstalled(true);
    }
    setInstallPrompt(null);
  };

  // JSON Preset Export
  const handleExportJSON = async () => {
    try {
      const customPresets = await storage.getAllCustomPresets();
      const exportPayload = {
        app: 'Aurora & Lark Audio Engine',
        version: '2.5.0',
        timestamp: new Date().toISOString(),
        active_dsp_settings: dspSettings,
        user_settings: userSettings,
        stored_presets: customPresets,
      };

      const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(exportPayload, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute('href', dataStr);
      downloadAnchor.setAttribute('download', `lark_aurora_dsp_profile_${Date.now()}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
    } catch (err) {
      console.error('Export failed', err);
    }
  };

  // JSON Preset Import
  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const parsed = JSON.parse(evt.target?.result as string);
        
        if (parsed.active_dsp_settings) {
          const s = parsed.active_dsp_settings;
          if (s.eq?.bands) setEQBands(s.eq.bands, s.eq.presetId || 'custom');
          if (s.bassBoost) setBassBoost(s.bassBoost.enabled, s.bassBoost.gainDb);
          if (s.trebleBoost) setTrebleBoost(s.trebleBoost.enabled, s.trebleBoost.gainDb);
        }

        if (parsed.stored_presets && Array.isArray(parsed.stored_presets)) {
          for (const item of parsed.stored_presets) {
            if (item.name && item.dsp_settings) {
              await storage.saveCustomPreset({
                ...item,
                id: item.id || `imported_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`
              });
            }
          }
        }

        setImportStatus('JSON profile successfully loaded!');
        setTimeout(() => setImportStatus(null), 3500);
      } catch (err) {
        setImportStatus('Error: Invalid JSON preset format.');
        setTimeout(() => setImportStatus(null), 3500);
      }
    };
    reader.readAsText(file);
  };

  const selectedFont = FONT_OPTIONS.find(f => f.id === userSettings.font_family) || FONT_OPTIONS[0];

  return (
    <div className="flex flex-col gap-5 p-4 md:p-6 max-w-3xl mx-auto pb-32">
      <AnimatePresence mode="wait">
        {activeSubPage === null ? (
          /* ========================================================================= */
          /* MAIN SETTINGS MENU INDEX PAGE                                             */
          /* ========================================================================= */
          <motion.div 
            key="main_menu"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col gap-4"
          >
            {/* Compact Header */}
            <div className="p-5 rounded-2xl bg-slate-900/70 border border-white/10 backdrop-blur-xl flex items-center justify-between shadow-xl">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-xl bg-blue-600/20 text-blue-400 border border-blue-500/30">
                  <Settings className="w-5 h-5" />
                </div>
                <div>
                  <h1 className="text-lg font-bold text-white tracking-wide">Settings & Preferences</h1>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Tap any option to open its dedicated page
                  </p>
                </div>
              </div>
            </div>

            {/* Category Cards Menu */}
            <div className="flex flex-col gap-2.5">
              {/* 1. Mobile Screen Fit & Frame Mode */}
              <button
                onClick={() => setActiveSubPage('mobile_layout')}
                className="p-4 rounded-2xl bg-slate-900/60 border border-white/10 hover:border-amber-400/50 hover:bg-slate-900/90 transition-all flex items-center justify-between text-left group shadow-lg"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 group-hover:scale-105 transition-transform">
                    <Smartphone className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-white group-hover:text-amber-300 transition-colors">
                      Mobile Screen Fit & Frame Mode
                    </h3>
                    <p className="text-xs text-slate-400 truncate mt-0.5">
                      Smartphone screen container or fluid desktop viewport
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/20">
                    {userSettings.app_layout_mode === 'mobile_frame' ? '📱 Mobile Frame' : '🖥️ Fluid Desktop'}
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
                </div>
              </button>

              {/* 2. Audiophile Typography Engine */}
              <button
                onClick={() => setActiveSubPage('typography')}
                className="p-4 rounded-2xl bg-slate-900/60 border border-white/10 hover:border-indigo-400/50 hover:bg-slate-900/90 transition-all flex items-center justify-between text-left group shadow-lg"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="p-2.5 rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 group-hover:scale-105 transition-transform">
                    <Type className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-white group-hover:text-indigo-300 transition-colors">
                      Audiophile Typography Engine
                    </h3>
                    <p className="text-xs text-slate-400 truncate mt-0.5">
                      Font pairings (Inter, Playfair, Outfit, Space Grotesk)
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 truncate max-w-[110px]">
                    {selectedFont.name.split(' ')[0]}
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
                </div>
              </button>

              {/* 3. Application Themes */}
              <button
                onClick={() => setActiveSubPage('app_themes')}
                className="p-4 rounded-2xl bg-slate-900/60 border border-white/10 hover:border-blue-400/50 hover:bg-slate-900/90 transition-all flex items-center justify-between text-left group shadow-lg"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="p-2.5 rounded-xl bg-blue-500/20 text-blue-400 border border-blue-500/30 group-hover:scale-105 transition-transform">
                    <Palette className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-white group-hover:text-blue-300 transition-colors">
                      Application Themes
                    </h3>
                    <p className="text-xs text-slate-400 truncate mt-0.5">
                      Spotify Green, Lark Blue, Sunset Amber & AMOLED Dark
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-300 border border-blue-500/20">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: currentTheme.accent }} />
                    <span className="text-[11px] font-semibold">{currentTheme.name}</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
                </div>
              </button>

              {/* 3.5. Custom Photo Background & Glassy Mirror Look */}
              <button
                onClick={() => setActiveSubPage('bg_wallpaper')}
                className="p-4 rounded-2xl bg-slate-900/60 border border-white/10 hover:border-fuchsia-400/50 hover:bg-slate-900/90 transition-all flex items-center justify-between text-left group shadow-lg"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="p-2.5 rounded-xl bg-fuchsia-500/20 text-fuchsia-400 border border-fuchsia-500/30 group-hover:scale-105 transition-transform">
                    <ImageIcon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-white group-hover:text-fuchsia-300 transition-colors">
                      Custom Photo Background & Glassy Mirror
                    </h3>
                    <p className="text-xs text-slate-400 truncate mt-0.5">
                      Upload photo, manual blur controls & transparent mirror aesthetic
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-fuchsia-500/10 text-fuchsia-300 border border-fuchsia-500/20">
                    {userSettings.custom_bg_enabled ? '🖼️ Custom Photo' : 'Off'}
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
                </div>
              </button>

              {/* 4. Lark Notification Bar Themes */}
              <button
                onClick={() => setActiveSubPage('notification_themes')}
                className="p-4 rounded-2xl bg-slate-900/60 border border-white/10 hover:border-cyan-400/50 hover:bg-slate-900/90 transition-all flex items-center justify-between text-left group shadow-lg"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="p-2.5 rounded-xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 group-hover:scale-105 transition-transform">
                    <Bell className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-white group-hover:text-cyan-300 transition-colors">
                      Lark Notification Bar Themes
                    </h3>
                    <p className="text-xs text-slate-400 truncate mt-0.5">
                      Persistent overlay style & floating player controls
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
                    {userSettings.notification_theme || 'Lark Glass'}
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
                </div>
              </button>

              {/* 5. Dynamic Blur & Artwork Optics */}
              <button
                onClick={() => setActiveSubPage('blur_optics')}
                className="p-4 rounded-2xl bg-slate-900/60 border border-white/10 hover:border-amber-400/50 hover:bg-slate-900/90 transition-all flex items-center justify-between text-left group shadow-lg"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 group-hover:scale-105 transition-transform">
                    <SunMedium className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-white group-hover:text-amber-300 transition-colors">
                      Dynamic Blur & Artwork Optics
                    </h3>
                    <p className="text-xs text-slate-400 truncate mt-0.5">
                      Luminance analysis, contrast curves & backdrop blur
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/20">
                    {artworkAnalysis.blurRadiusPx}px Blur
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
                </div>
              </button>

              {/* 6. Core Audio Parameters */}
              <button
                onClick={() => setActiveSubPage('audio_params')}
                className="p-4 rounded-2xl bg-slate-900/60 border border-white/10 hover:border-emerald-400/50 hover:bg-slate-900/90 transition-all flex items-center justify-between text-left group shadow-lg"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 group-hover:scale-105 transition-transform">
                    <Cpu className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-white group-hover:text-emerald-300 transition-colors">
                      Core Audio Parameters
                    </h3>
                    <p className="text-xs text-slate-400 truncate mt-0.5">
                      ReplayGain loudness, gapless playback, visualizer mirror
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                    {userSettings.replay_gain ? 'ReplayGain ON' : 'Standard'}
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
                </div>
              </button>

              {/* 7. Advanced Utilities & Backup */}
              <button
                onClick={() => setActiveSubPage('advanced_tools')}
                className="p-4 rounded-2xl bg-slate-900/60 border border-white/10 hover:border-purple-400/50 hover:bg-slate-900/90 transition-all flex items-center justify-between text-left group shadow-lg"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="p-2.5 rounded-xl bg-purple-500/20 text-purple-400 border border-purple-500/30 group-hover:scale-105 transition-transform">
                    <FolderArchive className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-white group-hover:text-purple-300 transition-colors">
                      Advanced Utilities & Backup
                    </h3>
                    <p className="text-xs text-slate-400 truncate mt-0.5">
                      Battery saver, JSON profile import/export & telemetry
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-purple-500/10 text-purple-300 border border-purple-500/20">
                    JSON Profile
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
                </div>
              </button>

              {/* 8. Android 8+ APK & PWA App Installation */}
              <button
                onClick={() => setActiveSubPage('android_apk')}
                className="p-4 rounded-2xl bg-gradient-to-r from-slate-900/80 via-emerald-950/20 to-slate-900/80 border border-emerald-500/30 hover:border-emerald-400 hover:bg-slate-900 transition-all flex items-center justify-between text-left group shadow-lg shadow-emerald-950/20"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 group-hover:scale-105 transition-transform">
                    <Package className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-white group-hover:text-emerald-300 transition-colors">
                        Android 8+ APK & Install App
                      </h3>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold">
                        API 26+
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 truncate mt-0.5">
                      Install native standalone app or build APK for Android 8.0 Oreo to Android 15
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                    {isAppInstalled ? '✅ Installed' : '📱 Ready'}
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
                </div>
              </button>
            </div>
          </motion.div>
        ) : (
          /* ========================================================================= */
          /* DEDICATED COMPACT SUB-PAGES                                               */
          /* ========================================================================= */
          <motion.div
            key={activeSubPage}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.22 }}
            className="flex flex-col gap-4"
          >
            {/* Sub-Page Top Back Header */}
            <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-900/80 border border-white/10 backdrop-blur-xl shadow-xl">
              <button
                onClick={() => setActiveSubPage(null)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-all border border-white/10"
              >
                <ChevronLeft className="w-4 h-4" />
                Settings
              </button>

              <span className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider">
                Category View
              </span>
            </div>

            {/* SUB-PAGE 1: MOBILE SCREEN FIT & FRAME MODE */}
            {activeSubPage === 'mobile_layout' && (
              <div className="p-5 rounded-2xl bg-slate-900/70 border border-white/10 backdrop-blur-xl flex flex-col gap-4 shadow-xl">
                <div className="flex items-center gap-3 border-b border-white/10 pb-3">
                  <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
                    <Smartphone className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-white">Mobile Screen Fit & Frame Mode</h2>
                    <p className="text-xs text-slate-400 mt-0.5">Switch layout between compact smartphone screen container or fluid view</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    onClick={() => updateSettings({ app_layout_mode: 'mobile_frame' })}
                    className={`p-4 rounded-xl border text-left flex flex-col gap-2 transition-all ${
                      userSettings.app_layout_mode === 'mobile_frame'
                        ? 'border-2 border-amber-400 bg-amber-500/10 shadow-lg shadow-amber-500/10'
                        : 'border-white/10 bg-slate-950/60 hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-white flex items-center gap-2">
                        <Smartphone className="w-4 h-4 text-amber-400" />
                        📱 Smartphone Frame Mode
                      </span>
                      {userSettings.app_layout_mode === 'mobile_frame' && <Check className="w-4 h-4 text-amber-400" />}
                    </div>
                    <p className="text-xs text-slate-400">
                      Fits into a compact smartphone screen frame with Dynamic Island status bar.
                    </p>
                  </button>

                  <button
                    onClick={() => updateSettings({ app_layout_mode: 'fluid_responsive' })}
                    className={`p-4 rounded-xl border text-left flex flex-col gap-2 transition-all ${
                      userSettings.app_layout_mode !== 'mobile_frame'
                        ? 'border-2 border-blue-500 bg-blue-600/20 shadow-lg shadow-blue-500/20'
                        : 'border-white/10 bg-slate-950/60 hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-white flex items-center gap-2">
                        <Maximize2 className="w-4 h-4 text-blue-400" />
                        🖥️ Fluid Desktop View
                      </span>
                      {userSettings.app_layout_mode !== 'mobile_frame' && <Check className="w-4 h-4 text-blue-400" />}
                    </div>
                    <p className="text-xs text-slate-400">
                      Expands across full browser width with top tab navigation bar.
                    </p>
                  </button>
                </div>

                {userSettings.app_layout_mode === 'mobile_frame' && (
                  <div className="p-4 rounded-xl bg-slate-950/70 border border-white/5 flex flex-col gap-2.5 mt-1">
                    <span className="text-xs font-bold text-slate-300">Select Smartphone Width Profile</span>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { width: 375, name: '375px (Compact)' },
                        { width: 390, name: '390px (iPhone 15)' },
                        { width: 412, name: '412px (Android Pro)' },
                      ].map((p) => {
                        const isSelected = (userSettings.mobile_frame_width || 390) === p.width;
                        return (
                          <button
                            key={p.width}
                            onClick={() => updateSettings({ mobile_frame_width: p.width })}
                            className={`py-2 px-2.5 rounded-lg border text-xs font-bold text-center transition-all ${
                              isSelected
                                ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                                : 'border-white/10 bg-slate-900 text-slate-400 hover:text-white'
                            }`}
                          >
                            {p.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* SUB-PAGE 2: AUDIOPHILE TYPOGRAPHY ENGINE */}
            {activeSubPage === 'typography' && (
              <div className="p-5 rounded-2xl bg-slate-900/70 border border-white/10 backdrop-blur-xl flex flex-col gap-4 shadow-xl">
                <div className="flex items-center gap-3 border-b border-white/10 pb-3">
                  <div className="p-2.5 rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
                    <Type className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-white">Audiophile Typography Engine</h2>
                    <p className="text-xs text-slate-400 mt-0.5">Select high-fidelity display font pairs for title & metadata rendering</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {FONT_OPTIONS.map((font) => {
                    const isSelected = userSettings.font_family === font.id;
                    return (
                      <button
                        key={font.id}
                        onClick={() => setFontFamily(font.id)}
                        className={`p-3.5 rounded-xl border text-left transition-all ${
                          isSelected
                            ? 'border-2 border-indigo-500 bg-indigo-600/20 shadow-lg shadow-indigo-500/20'
                            : 'border-white/10 bg-slate-950/60 hover:border-white/20'
                        }`}
                      >
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-xs font-semibold text-slate-300">{font.name}</span>
                          {isSelected && <Check className="w-4 h-4 text-indigo-400" />}
                        </div>
                        <span 
                          className="text-sm font-medium text-white block truncate"
                          style={{ fontFamily: font.family }}
                        >
                          {font.previewText}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* SUB-PAGE 3: APPLICATION THEMES */}
            {activeSubPage === 'app_themes' && (
              <div className="p-5 rounded-2xl bg-slate-900/70 border border-white/10 backdrop-blur-xl flex flex-col gap-4 shadow-xl">
                <div className="flex items-center gap-3 border-b border-white/10 pb-3">
                  <div className="p-2.5 rounded-xl bg-blue-500/20 text-blue-400 border border-blue-500/30">
                    <Palette className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-white">Application Themes</h2>
                    <p className="text-xs text-slate-400 mt-0.5">Spotify Green, Lark Player Blue, Sunset Amber & AMOLED Dark presets</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {THEME_PRESETS.map((theme) => {
                    const isSelected = currentTheme.id === theme.id;
                    return (
                      <button
                        key={theme.id}
                        onClick={() => setTheme(theme.id)}
                        className={`p-3.5 rounded-xl border flex flex-col gap-2.5 text-left transition-all ${
                          isSelected
                            ? 'border-2 border-white bg-slate-800/90 shadow-xl'
                            : 'border-white/10 bg-slate-950/60 hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span 
                              className="w-4 h-4 rounded-full shadow-md"
                              style={{ backgroundColor: theme.accent, boxShadow: `0 0 10px ${theme.glow}` }}
                            />
                            <span 
                              className="w-3 h-3 rounded-full border border-white/20"
                              style={{ backgroundColor: theme.bg }}
                            />
                          </div>
                          {isSelected && <Check className="w-4 h-4 text-white" />}
                        </div>
                        <span className="text-xs font-bold text-white truncate">{theme.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* SUB-PAGE 3.5: CUSTOM PHOTO BACKGROUND & GLASSY MIRROR LOOK */}
            {activeSubPage === 'bg_wallpaper' && (
              <div className="p-5 rounded-2xl bg-slate-900/70 border border-white/10 backdrop-blur-xl flex flex-col gap-5 shadow-xl">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-fuchsia-500/20 text-fuchsia-400 border border-fuchsia-500/30">
                      <ImageIcon className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-white">Custom Photo Wallpaper & Glassy Mirror</h2>
                      <p className="text-xs text-slate-400 mt-0.5">Upload photo background, manual blur controls & transparent mirror aesthetic</p>
                    </div>
                  </div>

                  {/* Enable Toggle */}
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-300">Custom Photo:</span>
                    <button
                      onClick={() => updateSettings({ custom_bg_enabled: !userSettings.custom_bg_enabled })}
                      className={`w-12 h-6 rounded-full p-1 transition-colors ${
                        userSettings.custom_bg_enabled ? 'bg-fuchsia-600' : 'bg-slate-800'
                      }`}
                    >
                      <div className={`w-4 h-4 rounded-full bg-white transition-transform ${
                        userSettings.custom_bg_enabled ? 'translate-x-6' : 'translate-x-0'
                      }`} />
                    </button>
                  </div>
                </div>

                {/* 1. Photo Upload & Curated Preset Wallpapers */}
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-200">Select or Upload Background Photo</label>
                    <span className="text-[11px] font-mono text-fuchsia-300">
                      {userSettings.custom_bg_enabled ? 'Active Wallpaper Loaded' : 'Disabled'}
                    </span>
                  </div>

                  {/* File Upload Button */}
                  <label className="p-4 rounded-2xl border-2 border-dashed border-fuchsia-500/40 hover:border-fuchsia-400 bg-fuchsia-500/10 hover:bg-fuchsia-500/20 transition-all cursor-pointer flex flex-col items-center justify-center gap-2 text-fuchsia-300 text-center">
                    <Upload className="w-6 h-6" />
                    <span className="text-xs font-bold text-white">Upload Your Favorite Photo / Image</span>
                    <span className="text-[10px] text-slate-400">JPG, PNG, WebP or High-Res Audio Cover</span>
                    <input 
                      type="file" 
                      accept="image/*" 
                      className="hidden" 
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = (evt) => {
                          const dataUrl = evt.target?.result as string;
                          if (dataUrl) {
                            updateSettings({ custom_bg_url: dataUrl, custom_bg_enabled: true });
                          }
                        };
                        reader.readAsDataURL(file);
                      }}
                    />
                  </label>

                  {/* Preset Wallpapers Gallery */}
                  <div className="flex flex-col gap-2 pt-2">
                    <span className="text-[11px] font-semibold text-slate-400">Curated Studio Wallpaper Presets</span>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                      {PRESET_WALLPAPERS.map((wp) => {
                        const isSelected = userSettings.custom_bg_url === wp.url && userSettings.custom_bg_enabled;
                        return (
                          <button
                            key={wp.name}
                            onClick={() => updateSettings({ custom_bg_url: wp.url, custom_bg_enabled: true })}
                            className={`h-16 rounded-xl overflow-hidden border relative group transition-all ${
                              isSelected 
                                ? 'border-2 border-fuchsia-400 scale-105 shadow-lg shadow-fuchsia-500/30' 
                                : 'border-white/10 opacity-70 hover:opacity-100'
                            }`}
                          >
                            <img src={wp.url} alt={wp.name} className="w-full h-full object-cover" />
                            <span className="absolute inset-x-0 bottom-0 p-1 bg-black/75 text-[9px] font-bold text-white truncate text-center">
                              {wp.name}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* 2. Manual Blur Quality Slider */}
                <div className="p-4 rounded-xl bg-slate-950/60 border border-white/5 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <SunMedium className="w-4 h-4 text-fuchsia-400" />
                      <span className="text-xs font-bold text-slate-200">Manual Background Blur Quality</span>
                    </div>
                    <span className="text-xs font-mono font-bold text-fuchsia-300">
                      {userSettings.bg_blur_px ?? 24}px
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="60"
                    step="2"
                    value={userSettings.bg_blur_px ?? 24}
                    onChange={(e) => updateSettings({ bg_blur_px: parseInt(e.target.value) })}
                    className="w-full h-2 bg-slate-800 rounded-lg cursor-pointer accent-fuchsia-400"
                  />
                  <div className="flex justify-between text-[10px] font-mono text-slate-400">
                    <span>0px (Crisp Sharp Photo)</span>
                    <span>24px (Soft Frost)</span>
                    <span>60px (Deep Diffusion)</span>
                  </div>
                </div>

                {/* 3. Dark Overlay Dimness Slider */}
                <div className="p-4 rounded-xl bg-slate-950/60 border border-white/5 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Eye className="w-4 h-4 text-fuchsia-400" />
                      <span className="text-xs font-bold text-slate-200">Background Overlay Dark Dimness</span>
                    </div>
                    <span className="text-xs font-mono font-bold text-fuchsia-300">
                      {(((userSettings.bg_overlay_opacity ?? 0.5)) * 100).toFixed(0)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="0.9"
                    step="0.05"
                    value={userSettings.bg_overlay_opacity ?? 0.5}
                    onChange={(e) => updateSettings({ bg_overlay_opacity: parseFloat(e.target.value) })}
                    className="w-full h-2 bg-slate-800 rounded-lg cursor-pointer accent-fuchsia-400"
                  />
                </div>

                {/* 4. Transparent Mirror Look & Glossy Sheen */}
                <div className="p-4 rounded-xl bg-slate-950/60 border border-white/5 flex flex-col gap-3">
                  <div className="flex items-center justify-between border-b border-white/5 pb-2">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-fuchsia-400" />
                      <span className="text-xs font-bold text-white">Glassy Specular Mirror Reflection</span>
                    </div>
                    <button
                      onClick={() => updateSettings({ glass_mirror_reflect: !userSettings.glass_mirror_reflect })}
                      className={`w-10 h-5 rounded-full p-0.5 transition-colors ${
                        userSettings.glass_mirror_reflect !== false ? 'bg-fuchsia-600' : 'bg-slate-800'
                      }`}
                    >
                      <div className={`w-4 h-4 rounded-full bg-white transition-transform ${
                        userSettings.glass_mirror_reflect !== false ? 'translate-x-5' : 'translate-x-0'
                      }`} />
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Renders specular light reflections and glass border highlights over app panels for a transparent mirror aesthetic.
                  </p>
                </div>

                {/* Reset Button */}
                <button
                  onClick={() => updateSettings({ custom_bg_enabled: false, custom_bg_url: '', bg_blur_px: 24, bg_overlay_opacity: 0.5, glass_mirror_reflect: true })}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-all border border-white/10 flex items-center justify-center gap-2 self-start"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset to Default Background
                </button>
              </div>
            )}

            {/* SUB-PAGE 4: LARK NOTIFICATION BAR THEMES */}
            {activeSubPage === 'notification_themes' && (
              <div className="p-5 rounded-2xl bg-slate-900/70 border border-white/10 backdrop-blur-xl flex flex-col gap-4 shadow-xl">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
                      <Bell className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-white">Notification Bar Themes</h2>
                      <p className="text-xs text-slate-400 mt-0.5">Signature styles for persistent status bar notification</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-slate-300">Floating Widget:</span>
                    <button
                      onClick={() => updateSettings({ show_floating_notification: !userSettings.show_floating_notification })}
                      className={`w-12 h-6 rounded-full p-1 transition-colors ${
                        userSettings.show_floating_notification !== false ? 'bg-cyan-600' : 'bg-slate-800'
                      }`}
                    >
                      <div className={`w-4 h-4 rounded-full bg-white transition-transform ${
                        userSettings.show_floating_notification !== false ? 'translate-x-6' : 'translate-x-0'
                      }`} />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {NOTIFICATION_STYLES.map((style) => {
                    const isSelected = (userSettings.notification_theme || 'lark_glass') === style.id;

                    return (
                      <div
                        key={style.id}
                        onClick={() => updateSettings({ notification_theme: style.id as any, show_floating_notification: true })}
                        className={`p-3.5 rounded-2xl border cursor-pointer flex flex-col justify-between gap-3 transition-all ${
                          isSelected
                            ? 'bg-blue-600/20 border-2 border-blue-500 shadow-xl'
                            : 'bg-slate-950/70 border-white/10 hover:border-white/20'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <div className="flex items-center gap-2">
                              <span 
                                className="w-3 h-3 rounded-full shadow" 
                                style={{ backgroundColor: style.accentColor }} 
                              />
                              <span className="text-xs font-bold text-white">{style.name}</span>
                            </div>
                            {isSelected && <Check className="w-4 h-4 text-blue-400" />}
                          </div>

                          <p className="text-[11px] text-slate-400 leading-relaxed">
                            {style.description}
                          </p>
                        </div>

                        <div className={`p-2 rounded-xl border text-[10px] font-mono flex items-center justify-between ${style.bgClass}`}>
                          <span className="text-white truncate">♪ Now Playing...</span>
                          <span className={`px-1.5 py-0.2 rounded font-bold ${style.badgeColor}`}>
                            {style.badge}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* SUB-PAGE 5: DYNAMIC BLUR & ARTWORK OPTICS */}
            {activeSubPage === 'blur_optics' && (
              <div className="p-5 rounded-2xl bg-slate-900/70 border border-white/10 backdrop-blur-xl flex flex-col gap-4 shadow-xl">
                <div className="flex items-center gap-3 border-b border-white/10 pb-3">
                  <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
                    <SunMedium className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-white">Dynamic Blur & Artwork Contrast</h2>
                    <p className="text-xs text-slate-400 mt-0.5">Perceptual optics engine analyzing live album cover luminance & contrast</p>
                  </div>
                </div>

                {/* Telemetry Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="p-3 rounded-xl bg-slate-950/70 border border-white/5 flex flex-col gap-1">
                    <span className="text-[10px] font-mono text-slate-400 uppercase">Avg Luminance</span>
                    <span className="text-sm font-bold font-mono text-white">
                      {(artworkAnalysis.avgLuminance * 100).toFixed(0)}%
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-950/70 border border-white/5 flex flex-col gap-1">
                    <span className="text-[10px] font-mono text-slate-400 uppercase">Contrast Ratio</span>
                    <span className="text-sm font-bold font-mono text-white">
                      {artworkAnalysis.contrastRatio.toFixed(2)}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-950/70 border border-white/5 flex flex-col gap-1">
                    <span className="text-[10px] font-mono text-slate-400 uppercase">Blur Radius</span>
                    <span className="text-sm font-bold font-mono text-amber-300">
                      {artworkAnalysis.blurRadiusPx}px
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-950/70 border border-white/5 flex flex-col gap-1">
                    <span className="text-[10px] font-mono text-slate-400 uppercase">Dominant Hex</span>
                    <div className="flex items-center gap-1.5">
                      <span className="w-3.5 h-3.5 rounded-full border border-white/20" style={{ backgroundColor: artworkAnalysis.dominantHex }} />
                      <span className="text-xs font-mono font-bold text-slate-200">{artworkAnalysis.dominantHex}</span>
                    </div>
                  </div>
                </div>

                {/* Blur Mode Options */}
                <div className="flex flex-col gap-2 pt-1">
                  <label className="text-xs font-bold text-slate-300">Blur Preset Algorithm</label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: 'adaptive_auto', title: 'Adaptive Auto', desc: 'Contrast-driven (24-64px)' },
                      { id: 'deep_atmosphere', title: 'Deep Atmosphere', desc: 'Diffusion blur (48-80px)' },
                      { id: 'subtle_frost', title: 'Subtle Frost', desc: 'Crisp glass blur (18-36px)' },
                      { id: 'disabled', title: 'Fixed 16px', desc: 'Static backdrop filter' },
                    ].map((m) => {
                      const isSelected = (userSettings.dynamic_blur_mode || 'adaptive_auto') === m.id;
                      return (
                        <button
                          key={m.id}
                          onClick={() => updateSettings({ dynamic_blur_mode: m.id as any })}
                          className={`p-3 rounded-xl border text-left flex flex-col gap-1 transition-all ${
                            isSelected
                              ? 'border-2 border-amber-400 bg-amber-500/10 shadow-md'
                              : 'border-white/10 bg-slate-950/50 hover:border-white/20'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-white">{m.title}</span>
                            {isSelected && <Check className="w-3.5 h-3.5 text-amber-400" />}
                          </div>
                          <span className="text-[10px] text-slate-400">{m.desc}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Blur Multiplier */}
                <div className="p-3.5 rounded-xl bg-slate-950/60 border border-white/5 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-300">Blur Multiplier</span>
                    <span className="text-xs font-mono font-bold text-amber-300">
                      {((userSettings.dynamic_blur_intensity || 1.0) * 100).toFixed(0)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="1.5"
                    step="0.05"
                    value={userSettings.dynamic_blur_intensity || 1.0}
                    onChange={(e) => updateSettings({ dynamic_blur_intensity: parseFloat(e.target.value) })}
                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-400"
                  />
                </div>
              </div>
            )}

            {/* SUB-PAGE 6: CORE AUDIO PARAMETERS */}
            {activeSubPage === 'audio_params' && (
              <div className="p-5 rounded-2xl bg-slate-900/70 border border-white/10 backdrop-blur-xl flex flex-col gap-4 shadow-xl">
                <div className="flex items-center gap-3 border-b border-white/10 pb-3">
                  <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                    <Cpu className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-white">Core Audio Parameters</h2>
                    <p className="text-xs text-slate-400 mt-0.5">ReplayGain loudness normalization, gapless engine, and visualizer symmetry</p>
                  </div>
                </div>

                <div className="flex flex-col gap-3">
                  <div className="p-4 rounded-xl bg-slate-950/60 border border-white/5 flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-white block">ReplayGain / Loudness Normalization</span>
                      <span className="text-[11px] text-slate-400 block mt-0.5">Auto-matches track loudness to -14 LUFS target</span>
                    </div>
                    <button
                      onClick={() => updateSettings({ replay_gain: !userSettings.replay_gain })}
                      className={`w-12 h-6 rounded-full p-1 transition-colors ${
                        userSettings.replay_gain ? 'bg-emerald-600' : 'bg-slate-800'
                      }`}
                    >
                      <div className={`w-4 h-4 rounded-full bg-white transition-transform ${
                        userSettings.replay_gain ? 'translate-x-6' : 'translate-x-0'
                      }`} />
                    </button>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-950/60 border border-white/5 flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-white block">Gapless Playback Engine</span>
                      <span className="text-[11px] text-slate-400 block mt-0.5">Zero-latency seamless audio track transitions</span>
                    </div>
                    <button
                      onClick={() => updateSettings({ gapless_playback: !userSettings.gapless_playback })}
                      className={`w-12 h-6 rounded-full p-1 transition-colors ${
                        userSettings.gapless_playback ? 'bg-emerald-600' : 'bg-slate-800'
                      }`}
                    >
                      <div className={`w-4 h-4 rounded-full bg-white transition-transform ${
                        userSettings.gapless_playback ? 'translate-x-6' : 'translate-x-0'
                      }`} />
                    </button>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-950/60 border border-white/5 flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-white block">Visualizer Mirror Layout</span>
                      <span className="text-[11px] text-slate-400 block mt-0.5">Symmetric center-outward spectrum bars (ON)</span>
                    </div>
                    <button
                      onClick={() => updateSettings({ visualizer_mirror: userSettings.visualizer_mirror === false ? true : false })}
                      className={`w-12 h-6 rounded-full p-1 transition-colors ${
                        userSettings.visualizer_mirror !== false ? 'bg-emerald-600' : 'bg-slate-800'
                      }`}
                    >
                      <div className={`w-4 h-4 rounded-full bg-white transition-transform ${
                        userSettings.visualizer_mirror !== false ? 'translate-x-6' : 'translate-x-0'
                      }`} />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* SUB-PAGE 7: ADVANCED UTILITIES & BACKUP */}
            {activeSubPage === 'advanced_tools' && (
              <div className="p-5 rounded-2xl bg-slate-900/70 border border-white/10 backdrop-blur-xl flex flex-col gap-4 shadow-xl">
                <div className="flex items-center gap-3 border-b border-white/10 pb-3">
                  <div className="p-2.5 rounded-xl bg-purple-500/20 text-purple-400 border border-purple-500/30">
                    <FolderArchive className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-white">Advanced Utilities & Backup</h2>
                    <p className="text-xs text-slate-400 mt-0.5">Battery saver optimization, JSON profile backup/restore & telemetry</p>
                  </div>
                </div>

                {importStatus && (
                  <div className={`p-3 rounded-xl text-xs font-semibold border flex items-center gap-2 ${
                    importStatus.includes('Error') 
                      ? 'bg-red-500/20 text-red-300 border-red-500/30' 
                      : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                  }`}>
                    <Info className="w-4 h-4" />
                    {importStatus}
                  </div>
                )}

                <div className="flex flex-col gap-3">
                  {/* Battery Saver */}
                  <div className="p-4 rounded-xl bg-slate-950/70 border border-white/5 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-400">
                        <Battery className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-xs font-bold text-white block">Battery Saver Mode</span>
                        <span className="text-[11px] text-slate-400 block mt-0.5">Throttles visualizer FFT frame rate to extend battery</span>
                      </div>
                    </div>
                    <button
                      onClick={() => updateSettings({ battery_saver: !userSettings.battery_saver })}
                      className={`w-12 h-6 rounded-full p-1 transition-colors ${
                        userSettings.battery_saver ? 'bg-emerald-600' : 'bg-slate-800'
                      }`}
                    >
                      <div className={`w-4 h-4 rounded-full bg-white transition-transform ${
                        userSettings.battery_saver ? 'translate-x-6' : 'translate-x-0'
                      }`} />
                    </button>
                  </div>

                  {/* Diagnostic Mode */}
                  <div className="p-4 rounded-xl bg-slate-950/70 border border-white/5 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-purple-500/20 text-purple-400">
                        <Code className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="text-xs font-bold text-white block">Developer Diagnostic Telemetry</span>
                        <span className="text-[11px] text-slate-400 block mt-0.5">Inspect real-time DSP stream peak & RMS levels</span>
                      </div>
                    </div>
                    <button
                      onClick={() => updateSettings({ developer_mode: !userSettings.developer_mode })}
                      className={`w-12 h-6 rounded-full p-1 transition-colors ${
                        userSettings.developer_mode ? 'bg-purple-600' : 'bg-slate-800'
                      }`}
                    >
                      <div className={`w-4 h-4 rounded-full bg-white transition-transform ${
                        userSettings.developer_mode ? 'translate-x-6' : 'translate-x-0'
                      }`} />
                    </button>
                  </div>
                </div>

                {/* JSON Export & Import */}
                <div className="p-4 rounded-xl bg-slate-950/80 border border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 mt-1">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-xl bg-blue-500/20 text-blue-400 border border-blue-500/30">
                      <FileJson className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-white block">JSON Profile Export & Import</span>
                      <span className="text-[11px] text-slate-400 block mt-0.5">Backup or share custom DSP profiles (.json)</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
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
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Import
                    </button>

                    <button
                      onClick={handleExportJSON}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white shadow-md transition-all"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Export
                    </button>
                  </div>
                </div>

                {/* Diagnostic Log */}
                {userSettings.developer_mode && (
                  <DeveloperDSPTelemetry />
                )}
              </div>
            )}

            {/* Sub-Page 8: Android 8+ APK & App Installation */}
            {activeSubPage === 'android_apk' && (
              <div className="p-6 rounded-2xl bg-slate-900/70 border border-emerald-500/30 backdrop-blur-xl shadow-xl flex flex-col gap-5">
                <div className="flex items-center justify-between pb-4 border-b border-white/10">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                      <Smartphone className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-base font-bold text-white">Android 8+ APK & Native Installation</h2>
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold">
                          API 26 to API 35
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Targeting Android 8.0 Oreo, 9 Pie, 10, 11, 12, 13, 14, 15
                      </p>
                    </div>
                  </div>
                </div>

                {/* Primary Installation Card */}
                <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-950/40 via-slate-950/80 to-slate-900/90 border border-emerald-500/40 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-white block flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-emerald-400" />
                        1-Tap Android App Installation (PWA / Standalone)
                      </span>
                      <span className="text-[11px] text-slate-400 block mt-1">
                        Runs full screen without browser URL bars, works 100% offline, and integrates with the Android audio engine.
                      </span>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold font-mono border flex-shrink-0 ${
                      isAppInstalled
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                        : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                    }`}>
                      {isAppInstalled ? 'Installed' : 'Ready to Install'}
                    </span>
                  </div>

                  <button
                    onClick={handleTriggerInstall}
                    className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 text-white text-xs font-bold shadow-xl shadow-emerald-900/40 transition-all flex items-center justify-center gap-2 hover:scale-[1.01] active:scale-[0.99]"
                  >
                    <Download className="w-4 h-4" />
                    {isAppInstalled ? 'Re-install / Launch Standalone App' : 'Install Aurora Studio on Android'}
                  </button>

                  <div className="text-[11px] text-slate-400 bg-black/40 p-3 rounded-xl border border-white/5 space-y-1">
                    <p className="font-semibold text-slate-300">💡 Manual Install on Android 8+ Chrome/Brave/Edge:</p>
                    <p>1. Tap the <strong>three vertical dots (⋮)</strong> in your browser's top-right corner.</p>
                    <p>2. Tap <strong>"Install app"</strong> or <strong>"Add to Home screen"</strong>.</p>
                    <p>3. Aurora Studio will appear on your Android home screen and app drawer as an independent app.</p>
                  </div>
                </div>

                {/* Android 8+ Target Specifications */}
                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                    <Package className="w-4 h-4 text-emerald-400" />
                    Android 8.0+ (Oreo+) Compatibility Specifications
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    <div className="p-3 rounded-xl bg-slate-950/60 border border-white/5 space-y-1">
                      <span className="font-bold text-emerald-300 flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5" /> Background Audio Service
                      </span>
                      <p className="text-[11px] text-slate-400">
                        Uses Android MediaSession API to keep playing audio in the background and on lock screen.
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-950/60 border border-white/5 space-y-1">
                      <span className="font-bold text-emerald-300 flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5" /> Notification Shade Controls
                      </span>
                      <p className="text-[11px] text-slate-400">
                        Interactive media notification with album art, play/pause, skip, and [X] stop processing.
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-950/60 border border-white/5 space-y-1">
                      <span className="font-bold text-emerald-300 flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5" /> 100% Offline Storage
                      </span>
                      <p className="text-[11px] text-slate-400">
                        IndexedDB + ServiceWorker caching ensures zero network connection is required once loaded.
                      </p>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-950/60 border border-white/5 space-y-1">
                      <span className="font-bold text-emerald-300 flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5" /> Web Audio DSP Acceleration
                      </span>
                      <p className="text-[11px] text-slate-400">
                        Hardware-accelerated 64-bit float audio nodes for 10-band EQ, bass boost, and compressor.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Build Native APK using Capacitor / Bubblewrap */}
                <div className="p-4 rounded-2xl bg-slate-950/80 border border-white/10 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white flex items-center gap-2">
                      <Terminal className="w-4 h-4 text-cyan-400" />
                      Build Standalone Native APK (Android Studio / Capacitor)
                    </span>
                    <span className="text-[10px] font-mono text-cyan-300 bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/20">
                      Capacitor / TWA
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    The project includes pre-configured <code className="text-cyan-300">capacitor.config.json</code> and <code className="text-cyan-300">twa-manifest.json</code> configured with <code className="text-emerald-300">minSdk: 26</code>.
                  </p>

                  <div className="bg-slate-900 p-3 rounded-xl border border-white/5 font-mono text-[11px] text-slate-300 space-y-1 overflow-x-auto">
                    <p className="text-slate-500"># 1. Build the production web assets:</p>
                    <p className="text-emerald-400">npm run build</p>
                    <p className="text-slate-500 mt-2"># 2. Add Android platform & sync (Capacitor):</p>
                    <p className="text-emerald-400">npx cap add android</p>
                    <p className="text-emerald-400">npx cap sync</p>
                    <p className="text-slate-500 mt-2"># 3. Open in Android Studio & build APK:</p>
                    <p className="text-emerald-400">npx cap open android</p>
                    <p className="text-slate-500 mt-2"># Or using Bubblewrap CLI for instant APK:</p>
                    <p className="text-cyan-400">npx @bubblewrap/cli build</p>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
