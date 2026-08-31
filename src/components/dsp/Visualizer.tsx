/**
 * Aurora Studio - High-Performance Audiophile Spectral Visualizer
 * 
 * 1. Data Source: Taps last analyser in chain (fftSize 2048, smoothing 0.75, -90dB to -10dB).
 *    Fills Float32Array of 1024 dB values per frame with zero React state.
 * 2. Log-Spaced Binning: Precomputes barCount + 1 exponential edges between bin 2 and 0.85 * total.
 * 3. Ballistics: Exponential smoother with asymmetric coefficients (attack 0.6, decay 0.15).
 * 4. Mirror Layout: Grows symmetrically from vertical center outward (or bottom-up when mirror=false).
 * 5. GPU Cinematic Glow: Two stacked canvases; back canvas uses CSS filter: blur(14px) and 70% opacity.
 * 6. Rendering Loop: 60 FPS requestAnimationFrame with Retina devicePixelRatio ResizeObserver.
 */

import React, { useRef, useEffect } from 'react';
import { audioEngine } from '../../lib/AudioEngine';
import { usePlayer } from '../../context/PlayerContext';

export interface VisualizerProps {
  barCount?: number;
  mirror?: boolean;
  accentColor?: string;
  className?: string;
  style?: React.CSSProperties;
}

export const Visualizer: React.FC<VisualizerProps> = ({
  barCount = 48,
  mirror,
  accentColor,
  className = 'w-full h-full',
  style,
}) => {
  const { userSettings, currentTheme } = usePlayer();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const backCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const frontCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Resolved mirror setting: prop overrides userSettings, defaults to true
  const isMirrored = mirror !== undefined ? mirror : (userSettings.visualizer_mirror ?? true);

  // Ballistics memory per bar (fast attack, slow decay)
  const prevValuesRef = useRef<Float32Array>(new Float32Array(barCount));
  const freqDataRef = useRef<Float32Array>(new Float32Array(1024));

  // Log-spaced edges precomputation
  const edgesRef = useRef<Float32Array>(new Float32Array(barCount + 1));

  useEffect(() => {
    // Recompute edges when barCount changes
    const totalBins = 1024;
    const minBin = 2; // skip DC offset
    const maxBin = Math.floor(0.85 * totalBins); // 870, skip near-empty top
    const logMin = Math.log(minBin);
    const logMax = Math.log(maxBin);
    const edges = new Float32Array(barCount + 1);

    for (let i = 0; i <= barCount; i++) {
      edges[i] = Math.exp(logMin + ((logMax - logMin) * i) / barCount);
    }
    edgesRef.current = edges;

    // Reset ballistics buffer size if barCount changed
    if (prevValuesRef.current.length !== barCount) {
      prevValuesRef.current = new Float32Array(barCount);
    }
  }, [barCount]);

  useEffect(() => {
    const container = containerRef.current;
    const backCanvas = backCanvasRef.current;
    const frontCanvas = frontCanvasRef.current;
    if (!container || !backCanvas || !frontCanvas) return;

    const backCtx = backCanvas.getContext('2d', { alpha: true });
    const frontCtx = frontCanvas.getContext('2d', { alpha: true });
    if (!backCtx || !frontCtx) return;

    let animationFrameId: number;
    let width = 0;
    let height = 0;
    let dpr = window.devicePixelRatio || 1;

    // Retina-sharp ResizeObserver
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const rect = entry.contentRect;
        if (rect.width > 0 && rect.height > 0) {
          const newDpr = window.devicePixelRatio || 1;
          const newPixelW = Math.round(rect.width * newDpr);
          const newPixelH = Math.round(rect.height * newDpr);

          if (backCanvas.width !== newPixelW || backCanvas.height !== newPixelH) {
            width = rect.width;
            height = rect.height;
            dpr = newDpr;

            // Backing store allocation (only when dimensions change)
            backCanvas.width = newPixelW;
            backCanvas.height = newPixelH;
            frontCanvas.width = newPixelW;
            frontCanvas.height = newPixelH;

            backCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
            frontCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
          }
        }
      }
    });

    resizeObserver.observe(container);

    // Color theme resolution
    const themeAccent = accentColor || currentTheme.accent || '#3b82f6';

    // 60 FPS Render Loop
    const render = () => {
      animationFrameId = requestAnimationFrame(render);

      if (width <= 0 || height <= 0) return;

      // 1. Where data comes from: read 1024 float dB values
      audioEngine.getFrequencyData(freqDataRef.current);
      const freqData = freqDataRef.current;
      const edges = edgesRef.current;
      const prevValues = prevValuesRef.current;
      const count = barCount;

      // Calculate smooth bar values with log binning & ballistics
      const nextValues = new Float32Array(count);

      for (let i = 0; i < count; i++) {
        const startBin = Math.floor(edges[i]);
        const endBin = Math.max(startBin + 1, Math.floor(edges[i + 1]));

        let maxDb = -90;
        for (let b = startBin; b < endBin && b < 1024; b++) {
          const val = freqData[b];
          if (val > maxDb) {
            maxDb = val;
          }
        }

        // 2. Normalise -90 dB ... -10 dB into 0 ... 1
        const norm = Math.max(0, Math.min(1, (maxDb + 90) / 80));

        // 3. Ballistics (fast attack 0.6, slow decay 0.15)
        const prev = prevValues[i] || 0;
        const next = norm > prev ? prev * 0.4 + norm * 0.6 : prev * 0.85 + norm * 0.15;
        prevValues[i] = next;
        nextValues[i] = next;
      }

      // Shared drawing geometry
      const gap = Math.max(1.5, Math.min(4, (width / count) * 0.2));
      const totalGaps = gap * (count - 1);
      const barWidth = Math.max(1, (width - totalGaps) / count);
      const midY = height / 2;
      const radius = Math.min(barWidth / 2, 4);

      const drawBars = (ctx: CanvasRenderingContext2D) => {
        ctx.clearRect(0, 0, width, height);

        // Pre-create dynamic audiophile gradient
        const gradient = ctx.createLinearGradient(0, isMirrored ? 0 : height, 0, isMirrored ? height : 0);
        if (themeAccent === '#EF4444') {
          // Crimson
          gradient.addColorStop(0, '#f87171');
          gradient.addColorStop(0.5, '#ef4444');
          gradient.addColorStop(1, '#991b1b');
        } else if (themeAccent === '#10B981') {
          // Emerald
          gradient.addColorStop(0, '#34d399');
          gradient.addColorStop(0.5, '#10b981');
          gradient.addColorStop(1, '#065f46');
        } else if (themeAccent === '#8B5CF6') {
          // Violet
          gradient.addColorStop(0, '#c084fc');
          gradient.addColorStop(0.5, '#8b5cf6');
          gradient.addColorStop(1, '#581c87');
        } else if (themeAccent === '#F59E0B') {
          // Amber
          gradient.addColorStop(0, '#fbbf24');
          gradient.addColorStop(0.5, '#f59e0b');
          gradient.addColorStop(1, '#92400e');
        } else {
          // Electric Blue (Default)
          gradient.addColorStop(0, '#60a5fa');
          gradient.addColorStop(0.5, '#3b82f6');
          gradient.addColorStop(1, '#1e3a8a');
        }

        ctx.fillStyle = gradient;

        for (let i = 0; i < count; i++) {
          const next = nextValues[i];
          const x = i * (barWidth + gap);

          if (isMirrored) {
            // 4. Mirror layout: centre outward, height = next * h * 0.48, at y = midY - barH, double height
            const barH = Math.max(1, next * height * 0.48);
            const y = midY - barH;
            const fullH = barH * 2;

            ctx.beginPath();
            if (ctx.roundRect) {
              ctx.roundRect(x, y, barWidth, fullH, radius);
            } else {
              ctx.rect(x, y, barWidth, fullH);
            }
            ctx.fill();
          } else {
            // Classic bottom-up layout using 0.92 of height
            const barH = Math.max(2, next * height * 0.92);
            const y = height - barH;

            ctx.beginPath();
            if (ctx.roundRect) {
              ctx.roundRect(x, y, barWidth, barH, [radius, radius, 0, 0]);
            } else {
              ctx.rect(x, y, barWidth, barH);
            }
            ctx.fill();
          }
        }
      };

      // 5. Render identical geometry to back (glow) and front (crisp)
      drawBars(backCtx);
      drawBars(frontCtx);
    };

    animationFrameId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
    };
  }, [barCount, isMirrored, accentColor, currentTheme.accent]);

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden ${className}`}
      style={style}
    >
      {/* 5. Back canvas: GPU compositor bloom (blur 14px, 70% opacity) */}
      <canvas
        ref={backCanvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
        style={{
          filter: 'blur(14px)',
          opacity: 0.7,
        }}
      />

      {/* Front canvas: crisp geometry */}
      <canvas
        ref={frontCanvasRef}
        className="absolute inset-0 w-full h-full"
      />
    </div>
  );
};
