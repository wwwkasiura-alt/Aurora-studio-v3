/**
 * Aurora Studio - 15 Studio Mastering Equalizer Presets
 * Calibrated across all 10 frequency bands: 32Hz, 64Hz, 125Hz, 250Hz, 500Hz, 1kHz, 2kHz, 4kHz, 8kHz, 16kHz
 */

export interface EQPresetDefinition {
  id: string;
  name: string;
  category: 'Acoustic & Classical' | 'Electronic & Bass' | 'Rock & Metal' | 'Urban & Pop' | 'Reference & Specialty';
  description: string;
  targetGenre: string;
  bands: [number, number, number, number, number, number, number, number, number, number];
  color: string;
}

export const STUDIO_EQ_PRESETS: EQPresetDefinition[] = [
  // 1. Flat
  {
    id: 'flat',
    name: 'Reference Flat',
    category: 'Reference & Specialty',
    description: 'Uncolored, bit-perfect linear frequency transfer for studio monitoring and unadulterated mastering.',
    targetGenre: 'Audiophile Monitoring / Neutral',
    bands: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    color: '#94a3b8',
  },
  // 2. Bass Boost
  {
    id: 'bass_boost',
    name: 'Club Bass Boost',
    category: 'Electronic & Bass',
    description: 'Heavy low-end expansion targeting sub-bass and kick drums while leaving vocal clarity untouched.',
    targetGenre: 'EDM / Trap / Drum & Bass',
    bands: [6.5, 5.0, 3.5, 1.5, 0, 0, 0, 1.0, 2.0, 2.5],
    color: '#3b82f6',
  },
  // 3. Treble Boost
  {
    id: 'treble_boost',
    name: 'Air & Sparkle (Treble)',
    category: 'Reference & Specialty',
    description: 'Elevates cymbal shimmer, acoustic pick attack, and breathy vocal air frequencies without sibilance.',
    targetGenre: 'Acoustic / Ambient / Lo-Fi',
    bands: [-1.0, -0.5, 0, 0, 0.5, 1.5, 3.0, 4.5, 6.0, 6.5],
    color: '#06b6d4',
  },
  // 4. Vocal Master
  {
    id: 'vocal',
    name: 'Vocal Presence & Clarity',
    category: 'Urban & Pop',
    description: 'Suppresses low-end chest rumble and amplifies speech intelligibility around 1kHz–4kHz.',
    targetGenre: 'Pop / Podcasts / Acoustic Vocals',
    bands: [-3.0, -2.0, -1.0, 1.0, 3.0, 4.0, 3.5, 2.0, 1.0, 0],
    color: '#ec4899',
  },
  // 5. Electronic / EDM
  {
    id: 'electronic',
    name: 'Punchy Electronic',
    category: 'Electronic & Bass',
    description: 'V-shaped dynamic curve optimized for synthesizer harmonics, heavy sidechains, and deep drops.',
    targetGenre: 'House / Techno / Synthwave',
    bands: [5.0, 4.0, 1.5, -1.0, -1.5, 0, 2.0, 3.5, 4.5, 5.0],
    color: '#8b5cf6',
  },
  // 6. Rock & Metal
  {
    id: 'rock',
    name: 'Hard Rock & Metal',
    category: 'Rock & Metal',
    description: 'Tightens bass guitar, sculpts rhythm guitars with a slight mid-scoop, and adds aggressive snare bite.',
    targetGenre: 'Rock / Alternative / Heavy Metal',
    bands: [4.0, 3.0, 1.5, -1.0, -2.0, 0.5, 2.5, 4.0, 4.5, 4.0],
    color: '#ef4444',
  },
  // 7. Classical / Symphony
  {
    id: 'classical',
    name: 'Concert Hall Symphony',
    category: 'Acoustic & Classical',
    description: 'Preserves delicate orchestral dynamics, woodwind textures, and natural hall acoustic reverberation.',
    targetGenre: 'Classical / Instrumental / Film Scores',
    bands: [2.5, 2.0, 1.0, 0, 0, 0, 0.5, 1.5, 2.5, 3.0],
    color: '#eab308',
  },
  // 8. Jazz & Warmth
  {
    id: 'jazz',
    name: 'Warm Vintage Jazz',
    category: 'Acoustic & Classical',
    description: 'Smooth vintage analog curve with velvety double-bass warmth and mellow brass horn resonance.',
    targetGenre: 'Jazz / Soul / Blues',
    bands: [3.0, 3.5, 2.0, 1.0, 1.5, 1.0, 1.5, 2.0, 2.0, 1.5],
    color: '#f97316',
  },
  // 9. Hip-Hop / 808
  {
    id: 'hiphop',
    name: '808 Urban Hip-Hop',
    category: 'Urban & Pop',
    description: 'Extreme sub-bass slam calibrated for tuned 808s paired with crisp hi-hat tick transients.',
    targetGenre: 'Hip-Hop / Rap / Trap / R&B',
    bands: [6.0, 5.5, 3.0, 0, -1.5, 0, 1.5, 3.0, 4.5, 4.0],
    color: '#10b981',
  },
  // 10. R&B & Soul
  {
    id: 'rnb',
    name: 'Silky R&B & Neo-Soul',
    category: 'Urban & Pop',
    description: 'Rich low mid-range body with silk top-end air for smooth modern contemporary soul productions.',
    targetGenre: 'R&B / Neo-Soul / Chillhop',
    bands: [4.5, 4.0, 2.0, 0.5, 0, 0.5, 2.0, 3.0, 4.0, 3.5],
    color: '#a855f7',
  },
  // 11. Acoustic & Folk
  {
    id: 'acoustic',
    name: 'Pure Acoustic & Folk',
    category: 'Acoustic & Classical',
    description: 'Crisp string detail, fingerpicking transients, and natural wooden soundboard resonance.',
    targetGenre: 'Folk / Indie / Singer-Songwriter',
    bands: [1.0, 1.5, 1.0, 0, 1.0, 2.0, 3.0, 3.5, 4.0, 3.5],
    color: '#84cc16',
  },
  // 12. Reggae & Dub
  {
    id: 'reggae',
    name: 'Deep Dub & Reggae',
    category: 'Electronic & Bass',
    description: 'Massive sub-40Hz bass weight with scooped mids and warm, rolled-off tape delay highs.',
    targetGenre: 'Reggae / Dub / Roots',
    bands: [7.0, 6.0, 2.5, -1.0, -2.0, -1.0, 0.5, 1.5, 2.0, 1.5],
    color: '#14b8a6',
  },
  // 13. Podcast & Spoken Word
  {
    id: 'spoken_word',
    name: 'Broadcast Spoken Word',
    category: 'Reference & Specialty',
    description: 'High-pass filter rumble rejection, de-essed highs, and amplified vocal presence for maximum speech intelligibility.',
    targetGenre: 'Podcasts / Audiobooks / Radio',
    bands: [-5.0, -3.0, -1.0, 1.5, 4.0, 4.5, 3.0, 0, -2.0, -3.0],
    color: '#64748b',
  },
  // 14. Audiophile V-Shape
  {
    id: 'audiophile_v',
    name: 'Excited Audiophile V-Curve',
    category: 'Reference & Specialty',
    description: 'Engaging, lively dynamic curve delivering visceral slam and breathtaking micro-detail.',
    targetGenre: 'High-Res Audio / Dynamic Headphones',
    bands: [5.0, 3.5, 1.5, -1.5, -2.5, -1.0, 1.5, 3.5, 5.0, 6.0],
    color: '#38bdf8',
  },
  // 15. Night Listening (Late Night Mode)
  {
    id: 'night_mode',
    name: 'Late Night Audiophile',
    category: 'Reference & Specialty',
    description: 'Tamed low bass spikes and soft highs allowing comfortable listening at low master volumes.',
    targetGenre: 'Late Night / Low-Volume Listening',
    bands: [-3.0, -2.0, 0, 1.0, 2.0, 2.0, 1.5, 0.5, -1.0, -2.5],
    color: '#6366f1',
  },
];
