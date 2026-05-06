// ============================================================================
// Layout Engine Utility — PhotoCard Builder
// Pure TypeScript module with no React/Next.js dependencies.
// Handles canvas-based card rendering with a layered approach.
// Layer order: Background → Gradient → Shapes → Icons → Text
// ============================================================================

import type { RGB, Palette, ThemeColors } from './colorEngine';
import type { PlacedIcon, Rect } from './iconEngine';
import {
  rgbToString,
  rgbToRgba,
  createGradientCSS,
  autoTextColor,
  getThemeColors,
  createGradientColors,
  getShapeColors,
} from './colorEngine';
import { generateIconPlacements, drawIconOnCanvas, getIconStore } from './iconEngine';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** Card layout orientation. */
export type CardLayout = 'vertical' | 'horizontal';

/** Pixel dimensions for a card. */
export type CardSize = { width: number; height: number };

/** Data payload for a single quiz-style card. */
export interface CardData {
  id: string;
  question: string;
  options?: Array<{ option: string; answer: boolean }>;
  explanation?: string;
  topic?: string;
  subtopic?: string;
  university?: string;
  year?: string;
  tag?: string;
}

/** Configuration that controls how a card is rendered. */
export interface CardConfig {
  layout: CardLayout;
  theme: 'light' | 'dark';
  palette: Palette;
  brand: string;         // e.g. "MUKTIBEG"
  showAnswer: boolean;   // whether to highlight correct answer
  iconCount: number;     // 3-4
}

/** Result of rendering a card to canvas. */
export interface CardRenderResult {
  canvas: HTMLCanvasElement;
  dataUrl: string;       // base64 PNG data URL
  filename: string;      // suggested filename
}

/** Computed layout regions for text elements on the card. */
export interface TextLayout {
  questionArea: Rect;     // area occupied by question text
  optionAreas: Rect[];    // areas for each option
  topicArea: Rect;        // area for topic badge
  brandArea: Rect;        // area for brand text
  footerArea: Rect;       // area for footer
}

// ---------------------------------------------------------------------------
// Size Constants
// ---------------------------------------------------------------------------

/** Standard pixel dimensions for each card layout. */
export const CARD_SIZES: Record<CardLayout, CardSize> = {
  vertical: { width: 1080, height: 1080 },
  horizontal: { width: 1200, height: 628 },
};

// ---------------------------------------------------------------------------
// Internal Helpers
// ---------------------------------------------------------------------------

/** Clamp a value between min and max. */
function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Return a random float between `min` (inclusive) and `max` (exclusive). */
function randFloat(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

/** Return a random integer between `min` (inclusive) and `max` (inclusive). */
function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Load an HTMLImageElement from a data URI or URL string.
 * Returns a promise that resolves with the loaded image.
 */
function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${src.slice(0, 60)}...`));
    img.src = src;
  });
}

/**
 * Draw a rounded rectangle path on the canvas context.
 * Does NOT fill or stroke — caller must do that.
 */
function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.arcTo(x + width, y, x + width, y + r, r);
  ctx.lineTo(x + width, y + height - r);
  ctx.arcTo(x + width, y + height, x + width - r, y + height, r);
  ctx.lineTo(x + r, y + height);
  ctx.arcTo(x, y + height, x, y + height - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

// ---------------------------------------------------------------------------
// 3. Text Layout Calculation
// ---------------------------------------------------------------------------

/**
 * Calculate the bounding rectangles for each text region on the card.
 *
 * Layout differs between vertical and horizontal orientations:
 *
 * **Vertical** (1080×1080):
 * - Brand: top-left, y=60
 * - Topic badge: below brand, y=120
 * - Question: large area, y=180–450
 * - Options: 4 rows starting y=480, each ~70px tall
 * - Footer: bottom area, y=1020
 *
 * **Horizontal** (1200×628):
 * - Brand: top-left, y=40
 * - Topic badge: below brand, y=90
 * - Question: y=140–340
 * - Options: 2×2 grid, y=360–580
 * - Footer: bottom area, y=600
 *
 * @param config  The card configuration.
 * @param data    The card data.
 * @returns Computed `TextLayout` with pixel-accurate bounding rects.
 */
export function calculateTextLayout(config: CardConfig, data: CardData): TextLayout {
  const size = CARD_SIZES[config.layout];
  const padding = 60; // horizontal margin from card edges
  const contentWidth = size.width - padding * 2;

  if (config.layout === 'vertical') {
    // --- Vertical 1080×1080 ---
    const brandArea: Rect = {
      x: padding,
      y: 60,
      width: Math.min(contentWidth, 300),
      height: 40,
    };

    const topicArea: Rect = {
      x: padding,
      y: 120,
      width: Math.min(contentWidth, 250),
      height: 36,
    };

    const questionArea: Rect = {
      x: padding,
      y: 180,
      width: contentWidth,
      height: 270, // y=180 to y=450
    };

    const options = data.options ?? [];
    const optionHeight = 70;
    const optionGap = 12;
    const optionAreas: Rect[] = options.map((_, i) => ({
      x: padding,
      y: 480 + i * (optionHeight + optionGap),
      width: contentWidth,
      height: optionHeight,
    }));

    const footerArea: Rect = {
      x: padding,
      y: 1020,
      width: contentWidth,
      height: 40,
    };

    return { questionArea, optionAreas, topicArea, brandArea, footerArea };
  }

  // --- Horizontal 1200×628 ---
  const brandArea: Rect = {
    x: padding,
    y: 40,
    width: Math.min(contentWidth, 280),
    height: 36,
  };

  const topicArea: Rect = {
    x: padding,
    y: 90,
    width: Math.min(contentWidth, 240),
    height: 32,
  };

  const questionArea: Rect = {
    x: padding,
    y: 140,
    width: contentWidth,
    height: 200, // y=140 to y=340
  };

  const options = data.options ?? [];
  const optionWidth = (contentWidth - 20) / 2; // 2 columns with 20px gap
  const optionHeight = 100;
  const optionGap = 16;
  const optionAreas: Rect[] = options.map((_, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    return {
      x: padding + col * (optionWidth + 20),
      y: 360 + row * (optionHeight + optionGap),
      width: optionWidth,
      height: optionHeight,
    };
  });

  const footerArea: Rect = {
    x: padding,
    y: 600,
    width: contentWidth,
    height: 20,
  };

  return { questionArea, optionAreas, topicArea, brandArea, footerArea };
}

// ---------------------------------------------------------------------------
// 4. Auto-sizing Text
// ---------------------------------------------------------------------------

/**
 * Automatically determine the best font size and word-wrap lines for text
 * so it fits within the given `maxWidth`.
 *
 * Algorithm:
 * 1. Start at `maxFontSize` and measure the text width.
 * 2. If the text exceeds `maxWidth`, shrink the font size one pixel at a time.
 * 3. Once single-line text fits, or when we reach `minFontSize`, switch to
 *    word-wrapping across multiple lines.
 * 4. Returns the final fontSize and the array of wrapped lines.
 *
 * @param ctx          Canvas 2D context (used for text measurement).
 * @param text         The raw text string to render.
 * @param maxWidth     Maximum allowed width in pixels.
 * @param maxFontSize  Largest font size to try.
 * @param minFontSize  Smallest font size to allow.
 * @param fontFamily   Font family string (e.g. "'Inter', sans-serif").
 * @returns Object with the resolved `fontSize` and `lines` array.
 */
export function autoSizeText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxFontSize: number,
  minFontSize: number,
  fontFamily: string,
): { fontSize: number; lines: string[] } {
  // Try decreasing font sizes from max to min
  for (let size = maxFontSize; size >= minFontSize; size--) {
    ctx.font = `700 ${size}px ${fontFamily}`;
    const metrics = ctx.measureText(text);

    if (metrics.width <= maxWidth) {
      // Text fits on a single line at this size
      return { fontSize: size, lines: [text] };
    }
  }

  // Text doesn't fit on a single line even at minFontSize — word-wrap
  const fontSize = minFontSize;
  ctx.font = `700 ${fontSize}px ${fontFamily}`;

  const words = text.split(/\s+/);
  const lines: string[] = [];
  let currentLine = '';

  for (const word of words) {
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    const testWidth = ctx.measureText(testLine).width;

    if (testWidth <= maxWidth) {
      currentLine = testLine;
    } else {
      if (currentLine) {
        lines.push(currentLine);
      }
      currentLine = word;
    }
  }

  if (currentLine) {
    lines.push(currentLine);
  }

  return { fontSize, lines };
}

// ---------------------------------------------------------------------------
// 5. Background Rendering
// ---------------------------------------------------------------------------

/**
 * Render the card background with a solid fill and a gradient overlay.
 *
 * Steps:
 * 1. Fill the entire canvas with the palette's background color.
 * 2. Apply a gradient overlay using `createGradientColors` from colorEngine.
 *    The gradient runs from top-left to bottom-right at 145 degrees with
 *    low opacity so it subtly enriches the background.
 *
 * @param ctx     Canvas 2D rendering context.
 * @param config  Card configuration (provides palette and theme).
 * @param size    The pixel dimensions of the canvas.
 */
export function renderBackground(
  ctx: CanvasRenderingContext2D,
  config: CardConfig,
  size: CardSize,
): void {
  const themeColors = getThemeColors(config.theme, config.palette);

  // Step 1: Solid fill
  ctx.fillStyle = rgbToString(themeColors.background);
  ctx.fillRect(0, 0, size.width, size.height);

  // Step 2: Gradient overlay at 145 degrees
  const { start, mid, end } = createGradientColors(config.palette, 145);

  // Convert 145-degree angle to start/end coordinates
  const angleRad = (145 * Math.PI) / 180;
  const cx = size.width / 2;
  const cy = size.height / 2;
  const diagonal = Math.sqrt(size.width * size.width + size.height * size.height) / 2;

  const x0 = cx - Math.cos(angleRad) * diagonal;
  const y0 = cy - Math.sin(angleRad) * diagonal;
  const x1 = cx + Math.cos(angleRad) * diagonal;
  const y1 = cy + Math.sin(angleRad) * diagonal;

  const gradient = ctx.createLinearGradient(x0, y0, x1, y1);
  gradient.addColorStop(0, rgbToRgba(start, 0.15));
  gradient.addColorStop(0.5, rgbToRgba(mid, 0.1));
  gradient.addColorStop(1, rgbToRgba(end, 0.15));

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size.width, size.height);
}

// ---------------------------------------------------------------------------
// 6. SVG Background Overlay
// ---------------------------------------------------------------------------

/**
 * Render an SVG watermark/background overlay on the canvas.
 *
 * The SVG is loaded as an Image from a data URI, drawn at full canvas size,
 * and composited at a very low opacity (0.05–0.1) so it appears as a subtle
 * brand watermark in the background.
 *
 * @param ctx           Canvas 2D rendering context.
 * @param svgDataUri    The SVG as a data URI string (e.g. "data:image/svg+xml,...").
 * @param size          The pixel dimensions of the canvas.
 * @returns Promise that resolves when the overlay has been drawn.
 */
export async function renderSvgBackground(
  ctx: CanvasRenderingContext2D,
  svgDataUri: string,
  size: CardSize,
): Promise<void> {
  try {
    const img = await loadImage(svgDataUri);

    ctx.save();
    ctx.globalAlpha = randFloat(0.05, 0.1); // subtle opacity
    ctx.drawImage(img, 0, 0, size.width, size.height);
    ctx.restore();
  } catch {
    // Silently skip SVG overlay if image fails to load — non-critical
    console.warn('renderSvgBackground: failed to load SVG overlay, skipping.');
  }
}

// ---------------------------------------------------------------------------
// 7. Bubbly Shapes Rendering
// ---------------------------------------------------------------------------

/**
 * Render decorative bubbly (circular/oval) shapes scattered around the card.
 *
 * Shapes are semi-transparent (opacity 0.08–0.15), derived from palette colors
 * via `getShapeColors`, and positioned to avoid the center text area.
 * Some shapes include a subtle blur effect for depth.
 *
 * @param ctx     Canvas 2D rendering context.
 * @param config  Card configuration (provides palette).
 * @param size    The pixel dimensions of the canvas.
 * @param count   Number of shapes to generate (default: 5–8 random).
 */
export function renderBubblyShapes(
  ctx: CanvasRenderingContext2D,
  config: CardConfig,
  size: CardSize,
  count?: number,
): void {
  const shapeCount = count ?? randInt(5, 8);
  const colors = getShapeColors(config.palette, shapeCount);
  const themeColors = getThemeColors(config.theme, config.palette);

  // Define a "safe zone" in the center where text typically lives
  // Shapes should primarily appear near the edges
  const centerX = size.width / 2;
  const centerY = size.height / 2;
  const safeRadiusX = size.width * 0.25;
  const safeRadiusY = size.height * 0.3;

  for (let i = 0; i < shapeCount; i++) {
    const color = colors[i];
    const radiusX = randFloat(50, 200);
    const radiusY = randFloat(50, 200);
    const opacity = randFloat(0.08, 0.15);

    // Position: bias toward edges by picking random position and nudging
    // away from center if too close
    let x = randFloat(radiusX, size.width - radiusX);
    let y = randFloat(radiusY, size.height - radiusY);

    // If the shape center is within the "safe zone", push it toward the
    // nearest edge
    const dxFromCenter = x - centerX;
    const dyFromCenter = y - centerY;
    const normalizedDistX = Math.abs(dxFromCenter) / safeRadiusX;
    const normalizedDistY = Math.abs(dyFromCenter) / safeRadiusY;

    if (normalizedDistX < 1 && normalizedDistY < 1) {
      // Push toward nearest edge
      if (Math.abs(dxFromCenter) > Math.abs(dyFromCenter)) {
        x = dxFromCenter > 0
          ? size.width - randFloat(0, radiusX * 1.5)
          : randFloat(0, radiusX * 1.5);
      } else {
        y = dyFromCenter > 0
          ? size.height - randFloat(0, radiusY * 1.5)
          : randFloat(0, radiusY * 1.5);
      }
    }

    // Determine if this shape should have a blur effect (~30% chance)
    const applyBlur = Math.random() < 0.3;

    ctx.save();

    if (applyBlur) {
      ctx.filter = 'blur(20px)';
    }

    ctx.globalAlpha = opacity;
    ctx.fillStyle = rgbToString(color);

    // Draw ellipse
    ctx.beginPath();
    ctx.ellipse(x, y, radiusX, radiusY, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

// ---------------------------------------------------------------------------
// 8. Text Rendering
// ---------------------------------------------------------------------------

/**
 * Render all text elements onto the card canvas.
 *
 * Elements rendered (in order):
 * - **Brand**: Small, uppercase, semi-transparent text at top-left.
 * - **Topic badge**: Rounded rectangle background with topic text.
 * - **Question**: Large, bold, auto-sized text in the main text color.
 * - **Options**: A/B/C/D prefixed, with rounded rect backgrounds.
 *   If `showAnswer` is true, the correct answer is highlighted with the accent color.
 * - **Footer**: Small text with series info (university, year, tag).
 *
 * Font choices (all use `'Inter', sans-serif`):
 * - Brand: weight 700
 * - Question: weight 700
 * - Options: weight 500
 * - Footer: weight 400
 *
 * @param ctx     Canvas 2D rendering context.
 * @param config  Card configuration.
 * @param data    Card data (question, options, topic, etc.).
 * @param layout  Pre-computed text layout areas.
 */
export function renderText(
  ctx: CanvasRenderingContext2D,
  config: CardConfig,
  data: CardData,
  layout: TextLayout,
): void {
  const themeColors = getThemeColors(config.theme, config.palette);
  const fontFamily = "'Inter', sans-serif";
  const padding = 60;

  // -----------------------------------------------------------------------
  // Brand
  // -----------------------------------------------------------------------
  ctx.save();
  ctx.font = `700 18px ${fontFamily}`;
  ctx.fillStyle = rgbToRgba(themeColors.brandText, 0.6);
  ctx.textBaseline = 'top';
  ctx.fillText(config.brand.toUpperCase(), layout.brandArea.x, layout.brandArea.y);
  ctx.restore();

  // -----------------------------------------------------------------------
  // Topic Badge
  // -----------------------------------------------------------------------
  if (data.topic) {
    ctx.save();
    const topicText = data.subtopic ? `${data.topic} · ${data.subtopic}` : data.topic;
    ctx.font = `500 14px ${fontFamily}`;
    const topicMetrics = ctx.measureText(topicText);
    const badgePaddingH = 16;
    const badgePaddingV = 8;
    const badgeWidth = topicMetrics.width + badgePaddingH * 2;
    const badgeHeight = 28;
    const badgeX = layout.topicArea.x;
    const badgeY = layout.topicArea.y;

    // Badge background
    roundedRectPath(ctx, badgeX, badgeY, badgeWidth, badgeHeight, badgeHeight / 2);
    ctx.fillStyle = rgbToRgba(themeColors.primary, 0.15);
    ctx.fill();

    // Badge text
    ctx.fillStyle = rgbToString(themeColors.primary);
    ctx.textBaseline = 'middle';
    ctx.fillText(topicText, badgeX + badgePaddingH, badgeY + badgeHeight / 2);
    ctx.restore();
  }

  // -----------------------------------------------------------------------
  // Question
  // -----------------------------------------------------------------------
  ctx.save();
  const maxQuestionFont = config.layout === 'vertical' ? 36 : 28;
  const minQuestionFont = 18;
  const { fontSize: qFontSize, lines: qLines } = autoSizeText(
    ctx,
    data.question,
    layout.questionArea.width,
    maxQuestionFont,
    minQuestionFont,
    fontFamily,
  );

  ctx.font = `700 ${qFontSize}px ${fontFamily}`;
  ctx.fillStyle = rgbToString(themeColors.text);
  ctx.textBaseline = 'top';

  const lineHeight = qFontSize * 1.4;
  for (let i = 0; i < qLines.length; i++) {
    ctx.fillText(qLines[i], layout.questionArea.x, layout.questionArea.y + i * lineHeight);
  }
  ctx.restore();

  // -----------------------------------------------------------------------
  // Options
  // -----------------------------------------------------------------------
  const options = data.options ?? [];
  const optionLabels = ['A', 'B', 'C', 'D'];

  for (let i = 0; i < options.length; i++) {
    const opt = options[i];
    const area = layout.optionAreas[i];
    if (!area) continue;

    const isCorrect = opt.answer && config.showAnswer;

    ctx.save();

    // Option background
    roundedRectPath(ctx, area.x, area.y, area.width, area.height, 12);

    if (isCorrect) {
      ctx.fillStyle = rgbToRgba(themeColors.accent, 0.2);
      ctx.fill();

      // Accent border for correct answer
      ctx.strokeStyle = rgbToString(themeColors.accent);
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      ctx.fillStyle = rgbToRgba(themeColors.surfaceAlt, 0.6);
      ctx.fill();
    }

    // Option label circle (A/B/C/D)
    const labelSize = 36;
    const labelX = area.x + 16;
    const labelY = area.y + (area.height - labelSize) / 2;

    roundedRectPath(ctx, labelX, labelY, labelSize, labelSize, labelSize / 2);
    ctx.fillStyle = isCorrect
      ? rgbToRgba(themeColors.accent, 0.3)
      : rgbToRgba(themeColors.primary, 0.15);
    ctx.fill();

    // Label letter
    ctx.font = `700 16px ${fontFamily}`;
    ctx.fillStyle = isCorrect
      ? rgbToString(themeColors.accent)
      : rgbToString(themeColors.primary);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillText(optionLabels[i] || '', labelX + labelSize / 2, labelY + labelSize / 2);

    // Option text
    ctx.font = `500 16px ${fontFamily}`;
    ctx.fillStyle = isCorrect
      ? rgbToString(themeColors.accent)
      : rgbToString(themeColors.text);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    const textStartX = labelX + labelSize + 14;
    const maxTextWidth = area.width - (textStartX - area.x) - 16;

    // Auto-size option text to fit
    const { lines: optLines } = autoSizeText(
      ctx,
      opt.option,
      maxTextWidth,
      16,
      12,
      fontFamily,
    );

    const optLineHeight = 20;
    const textBlockHeight = optLines.length * optLineHeight;
    const textStartY = area.y + (area.height - textBlockHeight) / 2 + optLineHeight / 2;

    for (let j = 0; j < optLines.length; j++) {
      ctx.fillText(optLines[j], textStartX, textStartY + j * optLineHeight);
    }

    ctx.restore();
  }

  // -----------------------------------------------------------------------
  // Footer
  // -----------------------------------------------------------------------
  ctx.save();
  const footerParts: string[] = [];
  if (data.university) footerParts.push(data.university);
  if (data.year) footerParts.push(data.year);
  if (data.tag) footerParts.push(data.tag);

  if (footerParts.length > 0) {
    const footerText = footerParts.join('  ·  ');
    ctx.font = `400 13px ${fontFamily}`;
    ctx.fillStyle = rgbToRgba(themeColors.textMuted, 0.7);
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillText(footerText, layout.footerArea.x, layout.footerArea.y);
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// 9. Main Render Function
// ---------------------------------------------------------------------------

/**
 * Render a single photo card to an HTMLCanvasElement.
 *
 * Executes rendering layers in order:
 * 1. **Background** — solid fill + gradient overlay
 * 2. **SVG overlay** — optional brand watermark (if `svgBackgroundDataUri` provided)
 * 3. **Bubbly shapes** — decorative semi-transparent ellipses
 * 4. **Icons** — placed via `iconEngine` with collision avoidance against text areas
 * 5. **Text** — brand, topic badge, question, options, footer
 *
 * After rendering, the canvas is converted to a base64 PNG data URL.
 *
 * @param data                  Card content data.
 * @param config                Card rendering configuration.
 * @param iconData              Record of icon key → base64 data URI (fed to icon store).
 * @param svgBackgroundDataUri  Optional SVG data URI for a brand watermark.
 * @returns Promise resolving to `{ canvas, dataUrl, filename }`.
 */
export async function renderCard(
  data: CardData,
  config: CardConfig,
  iconData: Record<string, string>,
  svgBackgroundDataUri?: string,
): Promise<CardRenderResult> {
  const size = CARD_SIZES[config.layout];

  // Create canvas
  const canvas = document.createElement('canvas');
  canvas.width = size.width;
  canvas.height = size.height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('renderCard: could not acquire 2D context from canvas.');
  }

  // Load icons into the store
  const store = getIconStore();
  store.loadFromIndex(iconData);

  // Compute text layout (needed for both text rendering and icon collision avoidance)
  const layout = calculateTextLayout(config, data);

  // ---- Layer 1: Background + Gradient ----
  renderBackground(ctx, config, size);

  // ---- Layer 2: SVG Background Overlay ----
  if (svgBackgroundDataUri) {
    await renderSvgBackground(ctx, svgBackgroundDataUri, size);
  }

  // ---- Layer 3: Bubbly Shapes ----
  renderBubblyShapes(ctx, config, size);

  // ---- Layer 4: Icons ----
  const textAreas: Rect[] = [
    layout.questionArea,
    layout.topicArea,
    layout.brandArea,
    layout.footerArea,
    ...layout.optionAreas,
  ];

  const placedIcons: PlacedIcon[] = generateIconPlacements(
    config.iconCount,
    size.width,
    size.height,
    textAreas,
  );

  // Draw icons (async due to image loading)
  for (const icon of placedIcons) {
    await drawIconOnCanvas(ctx, icon);
  }

  // ---- Layer 5: Text ----
  renderText(ctx, config, data, layout);

  // ---- Export ----
  const dataUrl = canvas.toDataURL('image/png');

  // Generate filename: {theme}_{paletteName}_{layout}_{id}.png
  const sanitizedPaletteName = config.palette.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');
  const filename = `${config.theme}_${sanitizedPaletteName}_${config.layout}_${data.id}.png`;

  return { canvas, dataUrl, filename };
}

// ---------------------------------------------------------------------------
// 10. Batch Rendering
// ---------------------------------------------------------------------------

/** Number of cards to render per non-blocking batch. */
const BATCH_SIZE = 5;

/**
 * Render multiple cards in non-blocking batches.
 *
 * Cards are processed `BATCH_SIZE` at a time. After each batch, the function
 * yields control back to the browser via a `setTimeout(0)` / `requestAnimationFrame`
 * call, keeping the UI responsive. The optional `onProgress` callback is invoked
 * after each batch completes.
 *
 * @param items                 Array of `{ data, config }` pairs to render.
 * @param iconData              Record of icon key → base64 data URI.
 * @param svgBackgroundDataUri  Optional SVG data URI for brand watermark.
 * @param onProgress            Optional callback `(completed, total) => void`.
 * @returns Promise resolving to an array of `CardRenderResult` objects.
 */
export async function renderBatch(
  items: Array<{ data: CardData; config: CardConfig }>,
  iconData: Record<string, string>,
  svgBackgroundDataUri?: string,
  onProgress?: (completed: number, total: number) => void,
): Promise<CardRenderResult[]> {
  const total = items.length;
  const results: CardRenderResult[] = [];

  for (let batchStart = 0; batchStart < total; batchStart += BATCH_SIZE) {
    const batchEnd = Math.min(batchStart + BATCH_SIZE, total);
    const batchItems = items.slice(batchStart, batchEnd);

    // Render all cards in the current batch concurrently
    const batchResults = await Promise.all(
      batchItems.map((item) =>
        renderCard(item.data, item.config, iconData, svgBackgroundDataUri),
      ),
    );

    results.push(...batchResults);

    // Report progress
    if (onProgress) {
      onProgress(batchEnd, total);
    }

    // Yield to the event loop between batches to keep UI responsive
    if (batchEnd < total) {
      await new Promise<void>((resolve) => {
        if (typeof requestAnimationFrame === 'function') {
          requestAnimationFrame(() => resolve());
        } else {
          setTimeout(() => resolve(), 0);
        }
      });
    }
  }

  return results;
}
