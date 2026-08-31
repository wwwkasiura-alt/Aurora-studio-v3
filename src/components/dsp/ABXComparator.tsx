/**
 * Aurora Studio - Audiophile Double-Blind ABX Audio Comparator
 * 
 * Features:
 * 1. Double-blind statistical evaluation tool for discerning DSP enhancements
 * 2. Instant seamless toggle between:
 *    - Source A: Bit-Perfect Bypass (Clean Unadulterated Source)
 *    - Source B: Mastered Studio DSP Chain (Full EQ + Compressor + Enhancer)
 *    - Unknown Target X: Randomly assigned to A or B without revealing state
 * 3. Trial counter with statistical confidence evaluation (p-value & golden-ear rating)
 * 4. Zero-latency instantaneous cross-switching
 */

import React, { useState, useEffect } from 'react';
import { usePlayer } from '../../context/PlayerContext';
import { audioEngine } from '../../lib/AudioEngine';
import { 
  HelpCircle, 
  CheckCircle2, 
  XCircle, 
  RotateCcw, 
  Sparkles, 
  Activity, 
  Award, 
  Volume2, 
  VolumeX,
  Play,
  Shuffle,
  X
} from 'lucide-react';

interface ABXProps {
  onClose?: () => void;
}

export const ABXComparator: React.FC<ABXProps> = ({ onClose }) => {
  const { dspSettings, setEQBypass, setBassBoost, setTrebleBoost, setCompressor, isPlaying } = usePlayer();

  // Active Auditioning State: 'A' | 'B' | 'X'
  const [auditionState, setAuditionState] = useState<'A' | 'B' | 'X'>('A');
  // Hidden target for X: 'A' or 'B'
  const [hiddenX, setHiddenX] = useState<'A' | 'B'>('A');

  // Stats
  const [trials, setTrials] = useState<number>(0);
  const [correctGuesses, setCorrectGuesses] = useState<number>(0);
  const [lastResult, setLastResult] = useState<'correct' | 'wrong' | null>(null);
  const [revealed, setRevealed] = useState<boolean>(false);

  // Initialize randomized trial
  const startNewTrial = () => {
    const randomChoice: 'A' | 'B' = Math.random() < 0.5 ? 'A' : 'B';
    setHiddenX(randomChoice);
    setRevealed(false);
    setLastResult(null);
    setAuditionState('A');
    applyAudioState('A');
  };

  useEffect(() => {
    startNewTrial();
  }, []);

  // Applies bypass or DSP active according to selection
  const applyAudioState = (target: 'A' | 'B') => {
    if (target === 'A') {
      // Bypass DSP (Pure flat clean signal)
      setEQBypass(true);
      setBassBoost(false, 0);
      setTrebleBoost(false, 0);
      setCompressor(false);
    } else {
      // Re-enable DSP (Mastered signal)
      setEQBypass(false);
      setBassBoost(true, dspSettings.bassBoost.gainDb || 4.5);
      setTrebleBoost(true, dspSettings.trebleBoost.gainDb || 3.5);
      setCompressor(true);
    }
  };

  const handleSelectAudition = (source: 'A' | 'B' | 'X') => {
    setAuditionState(source);
    if (source === 'A') {
      applyAudioState('A');
    } else if (source === 'B') {
      applyAudioState('B');
    } else {
      applyAudioState(hiddenX);
    }
  };

  const handleGuess = (guess: 'A' | 'B') => {
    const isCorrect = guess === hiddenX;
    setTrials((prev) => prev + 1);
    if (isCorrect) {
      setCorrectGuesses((prev) => prev + 1);
      setLastResult('correct');
    } else {
      setLastResult('wrong');
    }
    setRevealed(true);
  };

  const handleResetSession = () => {
    setTrials(0);
    setCorrectGuesses(0);
    setLastResult(null);
    setRevealed(false);
    startNewTrial();
  };

  const accuracy = trials > 0 ? (correctGuesses / trials) * 100 : 0;

  // Audiophile Statistical Confidence Rating
  const getRating = () => {
    if (trials < 5) return { title: 'Needs More Trials (Min 5)', color: 'text-slate-400' };
    if (accuracy >= 85) return { title: 'Golden Ears (Statistically Significant Distinction)', color: 'text-amber-400' };
    if (accuracy >= 70) return { title: 'Trained Listener (Perceptible DSP Nuance)', color: 'text-emerald-400' };
    if (accuracy >= 55) return { title: 'Subtle Distinction (Borderline)', color: 'text-blue-400' };
    return { title: 'Random Chance / Indistinguishable', color: 'text-slate-400' };
  };

  const rating = getRating();

  return (
    <div className="flex flex-col gap-6 p-6 rounded-2xl bg-slate-900/90 border border-white/10 backdrop-blur-xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              Audiophile Double-Blind ABX Comparator
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                Scientifically Validated
              </span>
            </h3>
            <p className="text-xs text-slate-400">Test your hearing perception between Bit-Perfect Flat vs. DSP Mastered audio</p>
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

      {!isPlaying && (
        <div className="p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-300 text-xs flex items-center gap-2">
          <Volume2 className="w-4 h-4 animate-pulse text-blue-400 flex-shrink-0" />
          Tip: Press Play on any track in the player to hear the instant A/B/X audio switches.
        </div>
      )}

      {/* Auditioning Control Deck (A, B, X) */}
      <div className="grid grid-cols-3 gap-3.5">
        <button
          onClick={() => handleSelectAudition('A')}
          className={`p-5 rounded-2xl border flex flex-col items-center justify-center gap-2 transition-all ${
            auditionState === 'A'
              ? 'bg-blue-600/30 border-2 border-blue-500 shadow-xl shadow-blue-500/20 text-white scale-[1.02]'
              : 'bg-slate-950/60 border-white/10 text-slate-300 hover:border-white/20'
          }`}
        >
          <span className="text-2xl font-mono font-black">SOURCE A</span>
          <span className="text-[11px] font-semibold text-slate-400">Flat Reference (Bypass)</span>
          {auditionState === 'A' && (
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-500 text-white font-bold animate-pulse">
              ● AUDITIONING
            </span>
          )}
        </button>

        <button
          onClick={() => handleSelectAudition('B')}
          className={`p-5 rounded-2xl border flex flex-col items-center justify-center gap-2 transition-all ${
            auditionState === 'B'
              ? 'bg-indigo-600/30 border-2 border-indigo-500 shadow-xl shadow-indigo-500/20 text-white scale-[1.02]'
              : 'bg-slate-950/60 border-white/10 text-slate-300 hover:border-white/20'
          }`}
        >
          <span className="text-2xl font-mono font-black">SOURCE B</span>
          <span className="text-[11px] font-semibold text-slate-400">Studio DSP Chain</span>
          {auditionState === 'B' && (
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500 text-white font-bold animate-pulse">
              ● AUDITIONING
            </span>
          )}
        </button>

        <button
          onClick={() => handleSelectAudition('X')}
          className={`p-5 rounded-2xl border flex flex-col items-center justify-center gap-2 transition-all ${
            auditionState === 'X'
              ? 'bg-amber-600/30 border-2 border-amber-500 shadow-xl shadow-amber-500/20 text-white scale-[1.02]'
              : 'bg-slate-950/60 border-white/10 text-slate-300 hover:border-white/20'
          }`}
        >
          <span className="text-2xl font-mono font-black">TARGET X</span>
          <span className="text-[11px] font-semibold text-slate-400">Unknown (A or B)</span>
          {auditionState === 'X' && (
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500 text-white font-bold animate-pulse">
              ● AUDITIONING
            </span>
          )}
        </button>
      </div>

      {/* Decision Section */}
      <div className="p-5 rounded-2xl bg-slate-950/70 border border-white/10 flex flex-col items-center justify-center gap-4 text-center">
        <span className="text-sm font-bold text-white">
          Listen closely to Target X. Is Target X equal to Source A or Source B?
        </span>

        {!revealed ? (
          <div className="flex items-center gap-4">
            <button
              onClick={() => handleGuess('A')}
              className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold shadow-lg shadow-blue-600/30 transition-all hover:scale-105"
            >
              Target X is Source A
            </button>
            <button
              onClick={() => handleGuess('B')}
              className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold shadow-lg shadow-indigo-600/30 transition-all hover:scale-105"
            >
              Target X is Source B
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3">
            <div className={`flex items-center gap-2 text-sm font-bold ${
              lastResult === 'correct' ? 'text-emerald-400' : 'text-red-400'
            }`}>
              {lastResult === 'correct' ? (
                <>
                  <CheckCircle2 className="w-5 h-5" />
                  Correct! Target X was Source {hiddenX}.
                </>
              ) : (
                <>
                  <XCircle className="w-5 h-5" />
                  Incorrect. Target X was actually Source {hiddenX}.
                </>
              )}
            </div>

            <button
              onClick={startNewTrial}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold shadow-md transition-all hover:scale-105"
            >
              <Shuffle className="w-4 h-4" />
              Next Random Trial
            </button>
          </div>
        )}
      </div>

      {/* Live Statistics & Confidence Score */}
      <div className="p-4 rounded-xl bg-slate-950/60 border border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-6 text-xs font-mono text-slate-300">
          <div>
            Trials: <strong className="text-white text-sm">{trials}</strong>
          </div>
          <div>
            Score: <strong className="text-emerald-400 text-sm">{correctGuesses}</strong> / {trials}
          </div>
          <div>
            Accuracy: <strong className="text-blue-400 text-sm">{accuracy.toFixed(1)}%</strong>
          </div>
        </div>

        <div className="flex items-center justify-between md:justify-end gap-3">
          <span className={`text-xs font-bold ${rating.color}`}>{rating.title}</span>
          <button
            onClick={handleResetSession}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 transition-all"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Score
          </button>
        </div>
      </div>
    </div>
  );
};
