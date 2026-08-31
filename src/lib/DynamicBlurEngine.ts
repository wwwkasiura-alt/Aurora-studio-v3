/**
 * Senior Software DSP & Apple Pro UI/UX Dynamic Blur & Contrast Engine
 * 
 * Dynamically analyzes album artwork colorimetry, luminance, and contrast distribution:
 * - High-Contrast Artwork: Dynamically expands Gaussian optical blur radius (36px - 64px)
 *   and introduces subtle dimming (0.82 - 0.88) to eliminate sharp edge distractions behind text.
 * - Low-Contrast / Moody Artwork: Applies tighter high-definition blur (18px - 28px) with
 *   perceptual saturation expansion (160% - 210%) and luminance elevation (1.08 - 1.18).
 * - Generates real-time backdrop-filter strings and CSS Custom Properties for seamless global UI adaptation.
 */

import { DynamicArtworkMetrics, DynamicBlurMode } from '../types';

const DEFAULT_METRICS: DynamicArtworkMetrics = {
  avgLuminance: 0.18,
  contrastRatio: 0.22,
  dominantRgb: [21, 101, 255],
  accentRgb: [124, 58, 237],
  dominantHex: '#1565FF',
  accentHex: '#7C3AED',
  isDark: true,
  isHighContrast: false,
  blurRadiusPx: 32,
  saturatePercent: 150,
  brightnessPercent: 100,
  overlayAlpha: 0.3,
  glassBackdropCss: 'blur(32px) saturate(150%) brightness(100%)',
};

class DynamicBlurEngine {
  private analysisCache: Map<string, DynamicArtworkMetrics> = new Map();
  private offscreenCanvas: HTMLCanvasElement | null = null;
  private offscreenCtx: CanvasRenderingContext2D | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      this.offscreenCanvas = document.createElement('canvas');
      this.offscreenCanvas.width = 32;
      this.offscreenCanvas.height = 32;
      this.offscreenCtx = this.offscreenCanvas.getContext('2d', { willReadFrequently: true });
    }
  }

  /**
   * Analyzes an artwork URL, SVG data URI, or image source.
   */
  public async analyzeArtwork(
    coverUrl?: string,
    mode: DynamicBlurMode = 'adaptive_auto',
    intensityMultiplier: number = 1.0
  ): Promise<DynamicArtworkMetrics> {
    if (!coverUrl || mode === 'disabled') {
      const fallback = { ...DEFAULT_METRICS };
      if (mode === 'disabled') {
        fallback.blurRadiusPx = 16;
        fallback.glassBackdropCss = 'blur(16px)';
      }
      this.applyCssVariables(fallback);
      return fallback;
    }

    const cacheKey = `${coverUrl}_${mode}_${intensityMultiplier.toFixed(2)}`;
    if (this.analysisCache.has(cacheKey)) {
      const cached = this.analysisCache.get(cacheKey)!;
      this.applyCssVariables(cached);
      return cached;
    }

    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';

      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to load artwork image'));
        img.src = coverUrl;
      });

      if (!this.offscreenCanvas || !this.offscreenCtx) {
        return DEFAULT_METRICS;
      }

      // Draw downsampled 32x32 image for fast calculation
      this.offscreenCtx.clearRect(0, 0, 32, 32);
      this.offscreenCtx.drawImage(img, 0, 0, 32, 32);
      const imgData = this.offscreenCtx.getImageData(0, 0, 32, 32);
      const data = imgData.data;

      let totalLuminance = 0;
      let totalR = 0;
      let totalG = 0;
      let totalB = 0;
      const pixelCount = 32 * 32;
      const luminances: number[] = [];
      const colorBuckets: { [key: string]: { count: number; r: number; g: number; b: number } } = {};

      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const a = data[i + 3];

        if (a < 50) continue; // Skip transparent pixels

        // Standard ITU-R BT.709 perceived luminance
        const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
        luminances.push(lum);
        totalLuminance += lum;
        totalR += r;
        totalG += g;
        totalB += b;

        // Group into coarse color buckets for dominant extraction
        const bucketKey = `${Math.floor(r / 32)}_${Math.floor(g / 32)}_${Math.floor(b / 32)}`;
        if (!colorBuckets[bucketKey]) {
          colorBuckets[bucketKey] = { count: 0, r: 0, g: 0, b: 0 };
        }
        colorBuckets[bucketKey].count++;
        colorBuckets[bucketKey].r += r;
        colorBuckets[bucketKey].g += g;
        colorBuckets[bucketKey].b += b;
      }

      const validCount = luminances.length || 1;
      const avgLum = totalLuminance / validCount;

      // Calculate standard deviation of luminance as Contrast Metric
      let varianceSum = 0;
      for (const lum of luminances) {
        varianceSum += Math.pow(lum - avgLum, 2);
      }
      const contrast = Math.sqrt(varianceSum / validCount);

      // Find top 2 dominant colors
      const sortedBuckets = Object.values(colorBuckets).sort((a, b) => b.count - a.count);
      const topBucket = sortedBuckets[0] || { count: 1, r: totalR, g: totalG, b: totalB };
      const secondBucket = sortedBuckets[1] || topBucket;

      const domR = Math.round(topBucket.r / topBucket.count);
      const domG = Math.round(topBucket.g / topBucket.count);
      const domB = Math.round(topBucket.b / topBucket.count);

      const secR = Math.round(secondBucket.r / secondBucket.count);
      const secG = Math.round(secondBucket.g / secondBucket.count);
      const secB = Math.round(secondBucket.b / secondBucket.count);

      const isDark = avgLum < 0.45;
      const isHighContrast = contrast > 0.22;

      // Dynamic calculation based on artwork parameters & selected mode
      let baseBlur: number;
      let saturate: number;
      let brightness: number;
      let alpha: number;

      if (mode === 'deep_atmosphere') {
        baseBlur = Math.round(48 + contrast * 40);
        saturate = Math.round(180 + (isDark ? 30 : 0));
        brightness = Math.round(isDark ? 110 : 85);
        alpha = 0.42;
      } else if (mode === 'subtle_frost') {
        baseBlur = Math.round(20 + contrast * 20);
        saturate = 130;
        brightness = Math.round(isDark ? 100 : 92);
        alpha = 0.22;
      } else {
        // Adaptive Auto (Apple & Spotify Pro DSP Grade)
        // High contrast expands blur radius to smooth out high-frequency visual edges
        baseBlur = Math.round(24 + contrast * 70);
        
        // Dark covers boost saturation to illuminate frosted glass, bright covers balance out
        saturate = isDark ? Math.round(160 + (1 - avgLum) * 50) : Math.round(130 + contrast * 30);
        
        // Bright covers get gently dimmed for crisp text legibility; dark covers get slight lift
        brightness = isDark ? Math.round(102 + (0.4 - avgLum) * 30) : Math.round(86 - (avgLum - 0.5) * 25);
        
        alpha = isHighContrast ? 0.38 : (isDark ? 0.28 : 0.45);
      }

      // Apply intensity multiplier
      const finalBlur = Math.max(12, Math.min(80, Math.round(baseBlur * intensityMultiplier)));
      const finalSaturate = Math.max(100, Math.min(250, Math.round(saturate)));
      const finalBrightness = Math.max(70, Math.min(130, Math.round(brightness)));

      const toHex = (c: number) => c.toString(16).padStart(2, '0');
      const domHex = `#${toHex(domR)}${toHex(domG)}${toHex(domB)}`;
      const secHex = `#${toHex(secR)}${toHex(secG)}${toHex(secB)}`;

      const metrics: DynamicArtworkMetrics = {
        avgLuminance: +avgLum.toFixed(3),
        contrastRatio: +contrast.toFixed(3),
        dominantRgb: [domR, domG, domB],
        accentRgb: [secR, secG, secB],
        dominantHex: domHex,
        accentHex: secHex,
        isDark,
        isHighContrast,
        blurRadiusPx: finalBlur,
        saturatePercent: finalSaturate,
        brightnessPercent: finalBrightness,
        overlayAlpha: +alpha.toFixed(2),
        glassBackdropCss: `blur(${finalBlur}px) saturate(${finalSaturate}%) brightness(${finalBrightness}%)`,
      };

      this.analysisCache.set(cacheKey, metrics);
      this.applyCssVariables(metrics);
      return metrics;
    } catch (e) {
      console.warn('[DynamicBlurEngine] Artwork analysis fallback:', e);
      this.applyCssVariables(DEFAULT_METRICS);
      return DEFAULT_METRICS;
    }
  }

  /**
   * Injects computed dynamic CSS variables into document root.
   */
  public applyCssVariables(metrics: DynamicArtworkMetrics): void {
    if (typeof document === 'undefined') return;

    const root = document.documentElement;
    const [r, g, b] = metrics.dominantRgb;
    const [ar, ag, ab] = metrics.accentRgb;

    root.style.setProperty('--dynamic-blur-radius', `${metrics.blurRadiusPx}px`);
    root.style.setProperty('--dynamic-blur-saturate', `${metrics.saturatePercent}%`);
    root.style.setProperty('--dynamic-blur-brightness', `${metrics.brightnessPercent}%`);
    root.style.setProperty('--dynamic-backdrop-filter', metrics.glassBackdropCss);
    
    root.style.setProperty('--dynamic-artwork-rgb', `${r}, ${g}, ${b}`);
    root.style.setProperty('--dynamic-artwork-accent-rgb', `${ar}, ${ag}, ${ab}`);
    root.style.setProperty('--dynamic-artwork-glow', `rgba(${r}, ${g}, ${b}, 0.45)`);
    root.style.setProperty('--dynamic-glass-bg', `rgba(${r}, ${g}, ${b}, ${metrics.overlayAlpha})`);
    root.style.setProperty('--dynamic-glass-border', `rgba(${Math.min(255, r + 40)}, ${Math.min(255, g + 40)}, ${Math.min(255, b + 40)}, 0.18)`);
    root.style.setProperty('--dynamic-card-bg', metrics.isDark ? `rgba(10, 14, 25, 0.72)` : `rgba(20, 24, 38, 0.82)`);
    root.style.setProperty('--dynamic-luminance', metrics.avgLuminance.toString());
    root.style.setProperty('--dynamic-contrast', metrics.contrastRatio.toString());
  }
}

export const dynamicBlurEngine = new DynamicBlurEngine();
