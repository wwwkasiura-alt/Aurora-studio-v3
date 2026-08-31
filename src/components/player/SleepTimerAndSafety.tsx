/**
 * Aurora Studio - Sleep Timer & Audiophile Ear Safety Dose Monitor
 * 
 * Features:
 * 1. Sleep Timer with 15m, 30m, 45m, 60m presets and custom duration
 * 2. Smooth 15-second exponential audio fade-out before playback stop
 * 3. Hearing Safety Sound Dose Meter (WHO 85 dBA standard)
 * 4. Real-time daily exposure dose calculation based on volume level and time
 */

import React, { useState, useEffect } from 'react';
import { usePlayer } from '../../context/PlayerContext';
import { 
  Moon, 
  Clock, 
  ShieldAlert, 
  Volume2, 
  VolumeX, 
  Check, 
  X, 
  AlertTriangle,
  Play,
  Pause,
  Sparkles
} from 'lucide-react';

interface SleepTimerProps {
  onClose?: () => void;
}

export const SleepTimerAndSafety: React.FC<SleepTimerProps> = ({ onClose }) => {
  const { volume, setVolume, isPlaying, togglePlay } = usePlayer();

  // Sleep Timer States
  const [sleepTimerRemaining, setSleepTimerRemaining] = useState<number | null>(null);
  const [customMinutes, setCustomMinutes] = useState<string>('20');
  const [isFadingOut, setIsFadingOut] = useState(false);

  // Hearing Safety Daily Dose States
  const [exposureSeconds, setExposureSeconds] = useState<number>(() => {
    const saved = localStorage.getItem('aurora_ear_exposure_secs');
    return saved ? parseInt(saved, 10) : 0;
  });

  // Calculate equivalent sound level (dBA) based on volume slider
  // 100% volume ~ 92-95 dBA with high-gain headphones
  // 70% volume ~ 80 dBA
  // 50% volume ~ 72 dBA
  const estimatedDba = Math.round(60 + volume * 35);

  // Calculate daily dose percentage based on WHO 85dB 8hr standard
  // Each 3dB increase halves allowable exposure time (NIOSH exchange rate)
  // Max safe daily allowance in seconds at estimatedDba:
  const maxSafeSeconds = 8 * 3600 / Math.pow(2, (estimatedDba - 85) / 3);
  const soundDosePercent = Math.min(100, (exposureSeconds / Math.max(1, maxSafeSeconds)) * 100);

  // Accumulate exposure when music is playing
  useEffect(() => {
    if (!isPlaying) return;

    const interval = setInterval(() => {
      setExposureSeconds((prev) => {
        const next = prev + 1;
        localStorage.setItem('aurora_ear_exposure_secs', next.toString());
        return next;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isPlaying]);

  // Sleep Timer Countdown Loop & Fadeout
  useEffect(() => {
    if (sleepTimerRemaining === null || sleepTimerRemaining <= 0) return;

    const timer = setInterval(() => {
      setSleepTimerRemaining((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          // Trigger smooth fade out & stop
          handleSleepTimeout();
          return null;
        }

        // Trigger gentle fade out in the last 15 seconds
        if (prev <= 15 && !isFadingOut) {
          setIsFadingOut(true);
          const initialVol = volume;
          const fadeStep = initialVol / 15;
          let currentFadeVol = initialVol;

          const fadeInterval = setInterval(() => {
            currentFadeVol = Math.max(0, currentFadeVol - fadeStep);
            setVolume(currentFadeVol);
            if (currentFadeVol <= 0.02) {
              clearInterval(fadeInterval);
              togglePlay(); // Pause
              setIsFadingOut(false);
              setVolume(initialVol); // Restore user volume for next session
            }
          }, 1000);
        }

        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [sleepTimerRemaining, volume, isFadingOut]);

  const handleSleepTimeout = () => {
    if (isPlaying) {
      togglePlay();
    }
    setSleepTimerRemaining(null);
    setIsFadingOut(false);
  };

  const startTimer = (minutes: number) => {
    setSleepTimerRemaining(minutes * 60);
    setIsFadingOut(false);
  };

  const cancelTimer = () => {
    setSleepTimerRemaining(null);
    setIsFadingOut(false);
  };

  const formatTimer = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const resetDose = () => {
    setExposureSeconds(0);
    localStorage.setItem('aurora_ear_exposure_secs', '0');
  };

  return (
    <div className="flex flex-col gap-6 p-6 rounded-2xl bg-slate-900/90 border border-white/10 backdrop-blur-xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-500/20 text-blue-400 border border-blue-500/30">
            <Moon className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              Sleep Timer & Hearing Health Monitor
            </h3>
            <p className="text-xs text-slate-400">Automated volume fade-out & WHO safe listening sound dose monitoring</p>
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

      {/* 1. Sleep Timer Section */}
      <div className="p-5 rounded-2xl bg-slate-950/70 border border-white/10 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-blue-400" />
            <span className="text-sm font-bold text-white">Sleep Timer</span>
          </div>

          {sleepTimerRemaining !== null && (
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-blue-600/30 text-blue-300 border border-blue-500/40 animate-pulse">
                {isFadingOut ? 'Fading out...' : `Ends in: ${formatTimer(sleepTimerRemaining)}`}
              </span>
              <button
                onClick={cancelTimer}
                className="p-1 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-all"
                title="Cancel Sleep Timer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Preset Duration Buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {[15, 30, 45, 60].map((mins) => {
            const isActive = sleepTimerRemaining !== null && Math.abs(sleepTimerRemaining - mins * 60) < 5;
            return (
              <button
                key={mins}
                onClick={() => startTimer(mins)}
                className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-all ${
                  isActive
                    ? 'bg-blue-600 border-blue-500 text-white shadow-lg'
                    : 'bg-slate-900 border-white/10 text-slate-300 hover:bg-slate-800 hover:border-white/20'
                }`}
              >
                {mins} Minutes
              </button>
            );
          })}
        </div>

        {/* Custom Duration Input */}
        <div className="flex items-center gap-2 pt-1">
          <input
            type="number"
            min="1"
            max="300"
            value={customMinutes}
            onChange={(e) => setCustomMinutes(e.target.value)}
            className="w-24 px-3 py-2 rounded-xl bg-slate-900 border border-white/10 text-xs font-mono text-white focus:outline-none focus:border-blue-500"
            placeholder="Mins"
          />
          <button
            onClick={() => {
              const mins = parseInt(customMinutes, 10);
              if (mins > 0) startTimer(mins);
            }}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white border border-white/10 transition-all"
          >
            Set Custom Minutes
          </button>
        </div>
      </div>

      {/* 2. Ear Health & Sound Dose Meter */}
      <div className="p-5 rounded-2xl bg-slate-950/70 border border-white/10 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-emerald-400" />
            <span className="text-sm font-bold text-white">Hearing Health & Daily Sound Dose</span>
          </div>

          <button
            onClick={resetDose}
            className="text-[11px] text-slate-400 hover:text-white transition-colors"
          >
            Reset Dose
          </button>
        </div>

        <div className="flex items-center justify-between text-xs font-mono text-slate-300">
          <div>Estimated SPL: <strong className="text-white text-sm">~{estimatedDba} dBA</strong></div>
          <div>Daily Sound Dose: <strong className={`text-sm ${
            soundDosePercent > 80 ? 'text-red-400' : soundDosePercent > 50 ? 'text-amber-400' : 'text-emerald-400'
          }`}>{soundDosePercent.toFixed(1)}%</strong></div>
        </div>

        {/* Visual Progress Gauge */}
        <div className="w-full h-3 rounded-full bg-slate-900 border border-white/5 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              soundDosePercent > 80 
                ? 'bg-gradient-to-r from-amber-500 to-red-500 shadow-md shadow-red-500/50' 
                : soundDosePercent > 50
                ? 'bg-gradient-to-r from-emerald-500 to-amber-500'
                : 'bg-gradient-to-r from-blue-500 to-emerald-500'
            }`}
            style={{ width: `${Math.max(4, soundDosePercent)}%` }}
          />
        </div>

        <p className="text-[11px] text-slate-400 leading-relaxed">
          Based on the World Health Organization (WHO) and NIOSH 85 dBA 8-hour daily occupational noise recommendation. Keeping volume under 70% preserves hearing integrity over long mixing and listening sessions.
        </p>
      </div>
    </div>
  );
};
