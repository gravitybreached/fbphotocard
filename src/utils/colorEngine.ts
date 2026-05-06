// ============================================================================
// Color Engine Utility — PhotoCard Builder
// Pure TypeScript module with no React/Next.js dependencies.
// Generates dynamic color palettes and ensures readability.
// ============================================================================

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type PaletteMode = 'monochrome' | 'analogous' | 'complementary' | 'triadic' | 'random';
export type ThemeMode = 'light' | 'dark';

export interface RGB {
  r: number;
  g: number;
  b: number;
}

export interface HSL {
  h: number;
  s: number;
  l: number;
}

export interface Palette {
  id: string;
  name: string;
  mode: PaletteMode;
  primary: RGB;
  secondary: RGB;
  tertiary: RGB;
  background: RGB;
  text: RGB;
  accent: RGB;
}

export interface ThemeColors {
  background: RGB;
  surface: RGB;
  surfaceAlt: RGB;
  text: RGB;
  textMuted: RGB;
  primary: RGB;
  secondary: RGB;
  tertiary: RGB;
  accent: RGB;
  overlay: RGB;
  cardBg: RGB;
  brandText: RGB;
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function clampRgb(rgb: RGB): RGB {
  return {
    r: clamp(Math.round(rgb.r), 0, 255),
    g: clamp(Math.round(rgb.g), 0, 255),
    b: clamp(Math.round(rgb.b), 0, 255),
  };
}

function clampHsl(hsl: HSL): HSL {
  return {
    h: clamp(hsl.h, 0, 360),
    s: clamp(hsl.s, 0, 100),
    l: clamp(hsl.l, 0, 100),
  };
}

/** Simple deterministic-ish id generator for palettes */
function paletteId(mode: PaletteMode, hue: number, suffix?: number): string {
  const h = Math.round(hue);
  const s = suffix != null ? `-${suffix}` : '';
  return `${mode}-${h}${s}`;
}

// ---------------------------------------------------------------------------
// Color Conversion Functions
// ---------------------------------------------------------------------------

/**
 * Convert RGB to HSL.
 * H in [0, 360], S in [0, 100], L in [0, 100].
 */
export function rgbToHsl(rgb: RGB): HSL {
  const r = clamp(rgb.r, 0, 255) / 255;
  const g = clamp(rgb.g, 0, 255) / 255;
  const b = clamp(rgb.b, 0, 255) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;

  if (max === min) {
    // Achromatic
    return { h: 0, s: 0, l: l * 100 };
  }

  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

  let h = 0;
  switch (max) {
    case r:
      h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
      break;
    case g:
      h = ((b - r) / d + 2) / 6;
      break;
    case b:
      h = ((r - g) / d + 4) / 6;
      break;
  }

  return clampHsl({ h: h * 360, s: s * 100, l: l * 100 });
}

/**
 * Convert HSL to RGB.
 * H in [0, 360], S in [0, 100], L in [0, 100].
 */
export function hslToRgb(hsl: HSL): RGB {
  const h = clamp(hsl.h, 0, 360) / 360;
  const s = clamp(hsl.s, 0, 100) / 100;
  const l = clamp(hsl.l, 0, 100) / 100;

  if (s === 0) {
    const v = Math.round(l * 255);
    return { r: v, g: v, b: v };
  }

  const hue2rgb = (p: number, q: number, t: number): number => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };

  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;

  return clampRgb({
    r: hue2rgb(p, q, h + 1 / 3) * 255,
    g: hue2rgb(p, q, h) * 255,
    b: hue2rgb(p, q, h - 1 / 3) * 255,
  });
}

/**
 * Convert RGB to hexadecimal string (e.g. "#1a2b3c").
 */
export function rgbToHex(rgb: RGB): string {
  const c = clampRgb(rgb);
  const toHex = (n: number) => n.toString(16).padStart(2, '0');
  return `#${toHex(c.r)}${toHex(c.g)}${toHex(c.b)}`;
}

/**
 * Convert hexadecimal string to RGB.
 * Supports 3-digit (#abc) and 6-digit (#aabbcc) formats, with or without #.
 */
export function hexToRgb(hex: string): RGB {
  let cleaned = hex.replace(/^#/, '');
  if (cleaned.length === 3) {
    cleaned = cleaned
      .split('')
      .map((ch) => ch + ch)
      .join('');
  }
  const num = parseInt(cleaned, 16);
  return clampRgb({
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  });
}

/**
 * Convert RGB to CSS string `rgb(r, g, b)`.
 */
export function rgbToString(rgb: RGB): string {
  const c = clampRgb(rgb);
  return `rgb(${c.r}, ${c.g}, ${c.b})`;
}

/**
 * Convert RGB to CSS string `rgba(r, g, b, alpha)`.
 */
export function rgbToRgba(rgb: RGB, alpha: number): string {
  const c = clampRgb(rgb);
  const a = clamp(alpha, 0, 1);
  return `rgba(${c.r}, ${c.g}, ${c.b}, ${a})`;
}

// ---------------------------------------------------------------------------
// Palette Generation
// ---------------------------------------------------------------------------

const PALETTE_NAMES: Record<PaletteMode, string[]> = {
  monochrome: ['Silver Mist', 'Graphite', 'Charcoal Dream', 'Pearl Whisper', 'Slate Elegance'],
  analogous: ['Meadow Walk', 'Autumn Harvest', 'Tropical Lagoon', 'Warm Ember', 'Cool Breeze'],
  complementary: ['Sea & Sun', 'Berry & Lime', 'Flame & Ice', 'Dusk & Dawn', 'Candy Pop'],
  triadic: ['Carnival', 'Prism Light', 'Color Wheel', 'Festival', 'Kaleidoscope'],
  random: ['Serendipity', 'Happy Accident', 'Lucky Charm', 'Wild Card', 'Surprise'],
};

function pickName(mode: PaletteMode, index: number): string {
  const names = PALETTE_NAMES[mode];
  return names[index % names.length];
}

function hslColor(h: number, s: number, l: number): RGB {
  return hslToRgb({ h, s, l });
}

/**
 * Generate a complete palette for the given mode.
 *
 * @param mode   The palette generation mode.
 * @param baseHue Optional base hue [0-360]. Auto-picked if omitted.
 */
export function generatePalette(mode: PaletteMode, baseHue?: number): Palette {
  const hue = baseHue != null ? clamp(baseHue, 0, 360) : Math.random() * 360;
  const name = pickName(mode, Math.round(hue) % 5);

  let primary: RGB;
  let secondary: RGB;
  let tertiary: RGB;
  let accent: RGB;

  switch (mode) {
    case 'monochrome': {
      primary = hslColor(hue, 70, 55);
      secondary = hslColor(hue, 40, 70);
      tertiary = hslColor(hue, 55, 40);
      accent = hslColor(hue, 80, 65);
      break;
    }
    case 'analogous': {
      primary = hslColor(hue, 70, 55);
      secondary = hslColor((hue + 30) % 360, 60, 55);
      tertiary = hslColor((hue + 330) % 360, 60, 50);
      accent = hslColor((hue + 15) % 360, 75, 60);
      break;
    }
    case 'complementary': {
      primary = hslColor(hue, 70, 55);
      secondary = hslColor((hue + 180) % 360, 65, 55);
      tertiary = hslColor(hue, 45, 70);
      accent = hslColor((hue + 180) % 360, 80, 60);
      break;
    }
    case 'triadic': {
      primary = hslColor(hue, 70, 55);
      secondary = hslColor((hue + 120) % 360, 65, 50);
      tertiary = hslColor((hue + 240) % 360, 65, 50);
      accent = hslColor((hue + 60) % 360, 75, 60);
      break;
    }
    case 'random': {
      const h1 = Math.random() * 360;
      const h2 = (h1 + 60 + Math.random() * 120) % 360;
      const h3 = (h1 + 180 + Math.random() * 60) % 360;
      primary = hslColor(h1, 55 + Math.random() * 30, 45 + Math.random() * 20);
      secondary = hslColor(h2, 50 + Math.random() * 30, 45 + Math.random() * 20);
      tertiary = hslColor(h3, 50 + Math.random() * 30, 40 + Math.random() * 25);
      accent = hslColor((h1 + 90) % 360, 70 + Math.random() * 20, 55 + Math.random() * 15);
      break;
    }
  }

  // Background: soft muted version of primary
  const background = hslColor(hue, 15, 95);
  // Text color auto-chosen for contrast
  const text = autoTextColor(background);

  return {
    id: paletteId(mode, hue),
    name,
    mode,
    primary: clampRgb(primary),
    secondary: clampRgb(secondary),
    tertiary: clampRgb(tertiary),
    background: clampRgb(background),
    text: clampRgb(text),
    accent: clampRgb(accent),
  };
}

/**
 * Generate multiple unique palettes.
 *
 * @param count Number of palettes to generate.
 * @param mode  Optional fixed mode. If omitted, modes are rotated.
 */
export function generateMultiplePalettes(count: number, mode?: PaletteMode): Palette[] {
  const modes: PaletteMode[] = ['monochrome', 'analogous', 'complementary', 'triadic', 'random'];
  const palettes: Palette[] = [];
  const usedHues = new Set<number>();

  for (let i = 0; i < count; i++) {
    const m = mode ?? modes[i % modes.length];
    // Spread hues evenly to keep palettes distinct
    let hue = (i * (360 / count) + Math.random() * 30) % 360;
    // Avoid duplicate hues (within 10°)
    let attempts = 0;
    while (usedHues.has(Math.round(hue / 10)) && attempts < 20) {
      hue = (hue + 37) % 360; // golden-angle-ish offset
      attempts++;
    }
    usedHues.add(Math.round(hue / 10));

    const palette = generatePalette(m, hue);
    palette.id = paletteId(m, hue, i);
    palette.name = pickName(m, i);
    palettes.push(palette);
  }

  return palettes;
}

// ---------------------------------------------------------------------------
// Smart Contrast
// ---------------------------------------------------------------------------

/**
 * Calculate relative luminance per WCAG 2.0.
 * Returns value in [0, 1].
 */
export function getLuminance(rgb: RGB): number {
  const c = clampRgb(rgb);
  const [rs, gs, bs] = [c.r, c.g, c.b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

/**
 * Calculate the contrast ratio between two colors per WCAG 2.0.
 * Returns value >= 1.
 */
export function getContrastRatio(color1: RGB, color2: RGB): number {
  const l1 = getLuminance(color1);
  const l2 = getLuminance(color2);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Adjust textColor to ensure it meets at least `minRatio` contrast against bgColor.
 * Default minimum ratio is 4.5:1 (WCAG AA for normal text).
 *
 * Strategy: If contrast is insufficient, push the text color toward black or white
 * (whichever gives higher contrast) in small steps until the ratio is met.
 */
export function ensureContrast(textColor: RGB, bgColor: RGB, minRatio: number = 4.5): RGB {
  if (getContrastRatio(textColor, bgColor) >= minRatio) {
    return clampRgb(textColor);
  }

  const bgLum = getLuminance(bgColor);
  // If background is light, push text toward black; otherwise toward white.
  const target: RGB = bgLum > 0.5 ? { r: 0, g: 0, b: 0 } : { r: 255, g: 255, b: 255 };

  let adjusted = { ...clampRgb(textColor) };
  for (let i = 1; i <= 50; i++) {
    const t = i / 50;
    adjusted = {
      r: Math.round(textColor.r + (target.r - textColor.r) * t),
      g: Math.round(textColor.g + (target.g - textColor.g) * t),
      b: Math.round(textColor.b + (target.b - textColor.b) * t),
    };
    if (getContrastRatio(adjusted, bgColor) >= minRatio) {
      return clampRgb(adjusted);
    }
  }

  // Fallback: return pure target
  return clampRgb(target);
}

/**
 * Return white or black depending on which has better contrast against bgColor.
 */
export function autoTextColor(bgColor: RGB): RGB {
  const white: RGB = { r: 255, g: 255, b: 255 };
  const black: RGB = { r: 0, g: 0, b: 0 };
  const bgLum = getLuminance(bgColor);
  return bgLum > 0.5 ? black : white;
}

/**
 * Return an accent color that is both derived from the palette primary
 * and guaranteed readable against the background.
 */
export function autoAccentColor(bgColor: RGB): RGB {
  const hsl = rgbToHsl(bgColor);
  // Shift hue by ~180° and boost saturation
  const accentHue = (hsl.h + 180) % 360;
  const accent: RGB = hslToRgb({ h: accentHue, s: 75, l: 55 });
  return ensureContrast(accent, bgColor, 4.5);
}

// ---------------------------------------------------------------------------
// Theme-aware Colors
// ---------------------------------------------------------------------------

/**
 * Derive a full set of theme-aware colors from a Palette.
 * Ensures all text colors meet at least 4.5:1 contrast against their backgrounds.
 */
export function getThemeColors(theme: ThemeMode, palette: Palette): ThemeColors {
  const isDark = theme === 'dark';

  // --- Background family ---
  const background = isDark
    ? hslToRgb({ h: rgbToHsl(palette.background).h, s: 12, l: 10 })
    : hslToRgb({ h: rgbToHsl(palette.background).h, s: 15, l: 97 });

  const surface = isDark
    ? hslToRgb({ h: rgbToHsl(palette.background).h, s: 12, l: 15 })
    : hslToRgb({ h: rgbToHsl(palette.background).h, s: 12, l: 100 });

  const surfaceAlt = isDark
    ? hslToRgb({ h: rgbToHsl(palette.background).h, s: 10, l: 20 })
    : hslToRgb({ h: rgbToHsl(palette.background).h, s: 14, l: 93 });

  const cardBg = isDark
    ? hslToRgb({ h: rgbToHsl(palette.background).h, s: 12, l: 17 })
    : hslToRgb({ h: rgbToHsl(palette.background).h, s: 10, l: 99 });

  // --- Text colors ---
  const text = autoTextColor(background);
  const textMuted = isDark
    ? hslToRgb({ h: rgbToHsl(palette.background).h, s: 8, l: 60 })
    : hslToRgb({ h: rgbToHsl(palette.background).h, s: 8, l: 40 });

  // --- Brand text (primary color but guaranteed readable) ---
  const brandText = ensureContrast(palette.primary, background, 4.5);

  // --- Overlay ---
  const overlay = isDark ? { r: 0, g: 0, b: 0 } : { r: 255, g: 255, b: 255 };

  // --- Ensure contrast on all text-like colors ---
  return {
    background: clampRgb(background),
    surface: clampRgb(surface),
    surfaceAlt: clampRgb(surfaceAlt),
    text: ensureContrast(text, background, 4.5),
    textMuted: ensureContrast(textMuted, background, 4.5),
    primary: ensureContrast(palette.primary, background, 3), // large text / decorative
    secondary: ensureContrast(palette.secondary, background, 3),
    tertiary: ensureContrast(palette.tertiary, background, 3),
    accent: ensureContrast(palette.accent, background, 4.5),
    overlay: clampRgb(overlay),
    cardBg: clampRgb(cardBg),
    brandText: clampRgb(brandText),
  };
}

// ---------------------------------------------------------------------------
// Gradient Generation
// ---------------------------------------------------------------------------

/**
 * Return three RGB colors for a smooth gradient derived from the palette.
 */
export function createGradientColors(
  palette: Palette,
  _angle?: number,
): { start: RGB; mid: RGB; end: RGB } {
  const pHsl = rgbToHsl(palette.primary);
  const sHsl = rgbToHsl(palette.secondary);

  const start = hslToRgb({ h: pHsl.h, s: pHsl.s, l: clamp(pHsl.l + 10, 20, 85) });
  const mid = hslToRgb({
    h: (pHsl.h + sHsl.h) / 2,
    s: (pHsl.s + sHsl.s) / 2,
    l: clamp((pHsl.l + sHsl.l) / 2, 20, 80),
  });
  const end = hslToRgb({ h: sHsl.h, s: sHsl.s, l: clamp(sHsl.l + 10, 20, 85) });

  return { start: clampRgb(start), mid: clampRgb(mid), end: clampRgb(end) };
}

/**
 * Return a CSS linear-gradient string from the palette.
 */
export function createGradientCSS(palette: Palette, angle: number = 145): string {
  const { start, mid, end } = createGradientColors(palette, angle);
  return `linear-gradient(${angle}deg, ${rgbToString(start)}, ${rgbToString(mid)}, ${rgbToString(end)})`;
}

// ---------------------------------------------------------------------------
// Bubbly Shape Colors
// ---------------------------------------------------------------------------

/**
 * Generate `count` semi-transparent colors for decorative bubbly shapes,
 * derived from the palette colors.
 */
export function getShapeColors(palette: Palette, count: number): RGB[] {
  const sources: RGB[] = [palette.primary, palette.secondary, palette.tertiary, palette.accent];
  const colors: RGB[] = [];

  for (let i = 0; i < count; i++) {
    const src = sources[i % sources.length];
    const srcHsl = rgbToHsl(src);

    // Vary the hue slightly for variety
    const hueShift = (i - count / 2) * 8;
    // Vary lightness for depth
    const lightnessShift = (i % 3 === 0 ? 10 : i % 3 === 1 ? -5 : 5);

    const color = hslToRgb({
      h: (srcHsl.h + hueShift + 360) % 360,
      s: clamp(srcHsl.s - 15, 20, 90), // slightly desaturated for softness
      l: clamp(srcHsl.l + lightnessShift, 30, 80),
    });

    colors.push(clampRgb(color));
  }

  return colors;
}

// ---------------------------------------------------------------------------
// Predefined Curated Palettes
// ---------------------------------------------------------------------------

function curatedPalette(
  id: string,
  name: string,
  mode: PaletteMode,
  primaryH: number,
  primaryS: number,
  primaryL: number,
  secondaryH: number,
  secondaryS: number,
  secondaryL: number,
  tertiaryH: number,
  tertiaryS: number,
  tertiaryL: number,
  accentH: number,
  accentS: number,
  accentL: number,
): Palette {
  const primary = hslToRgb({ h: primaryH, s: primaryS, l: primaryL });
  const secondary = hslToRgb({ h: secondaryH, s: secondaryS, l: secondaryL });
  const tertiary = hslToRgb({ h: tertiaryH, s: tertiaryS, l: tertiaryL });
  const accent = hslToRgb({ h: accentH, s: accentS, l: accentL });
  const background = hslToRgb({ h: primaryH, s: 15, l: 95 });
  const text = autoTextColor(background);

  return {
    id,
    name,
    mode,
    primary: clampRgb(primary),
    secondary: clampRgb(secondary),
    tertiary: clampRgb(tertiary),
    background: clampRgb(background),
    text: clampRgb(text),
    accent: clampRgb(accent),
  };
}

export const CURATED_PALETTES: Palette[] = [
  // 1. Violet Dream
  curatedPalette(
    'curated-violet-dream', 'Violet Dream', 'analogous',
    270, 70, 55,  300, 60, 50,  240, 55, 45,  285, 80, 65,
  ),
  // 2. Ocean Breeze
  curatedPalette(
    'curated-ocean-breeze', 'Ocean Breeze', 'analogous',
    195, 65, 50,  210, 70, 55,  175, 55, 45,  200, 75, 60,
  ),
  // 3. Sunset Glow
  curatedPalette(
    'curated-sunset-glow', 'Sunset Glow', 'complementary',
    20, 80, 55,  200, 65, 50,  40, 70, 60,  10, 85, 50,
  ),
  // 4. Forest Mist
  curatedPalette(
    'curated-forest-mist', 'Forest Mist', 'analogous',
    140, 50, 40,  160, 45, 50,  120, 40, 35,  150, 60, 55,
  ),
  // 5. Cherry Blossom
  curatedPalette(
    'curated-cherry-blossom', 'Cherry Blossom', 'monochrome',
    340, 65, 65,  340, 45, 78,  340, 55, 50,  340, 75, 72,
  ),
  // 6. Golden Hour
  curatedPalette(
    'curated-golden-hour', 'Golden Hour', 'complementary',
    42, 85, 55,  222, 60, 50,  55, 75, 65,  30, 90, 50,
  ),
  // 7. Arctic Aurora
  curatedPalette(
    'curated-arctic-aurora', 'Arctic Aurora', 'triadic',
    160, 60, 50,  280, 55, 55,  40, 65, 50,  190, 70, 60,
  ),
  // 8. Desert Rose
  curatedPalette(
    'curated-desert-rose', 'Desert Rose', 'analogous',
    10, 55, 55,  25, 50, 60,  350, 45, 50,  15, 65, 45,
  ),
  // 9. Midnight Jazz
  curatedPalette(
    'curated-midnight-jazz', 'Midnight Jazz', 'monochrome',
    250, 40, 30,  250, 30, 50,  250, 50, 20,  260, 60, 55,
  ),
  // 10. Coral Reef
  curatedPalette(
    'curated-coral-reef', 'Coral Reef', 'triadic',
    5, 70, 60,  125, 55, 45,  245, 50, 55,  15, 80, 65,
  ),
];
