// ============================================================================
// Icon Engine Utility — PhotoCard Builder
// Pure TypeScript module with no React/Next.js dependencies (except types).
// Handles Base64 3D icon loading, placement, collision avoidance, and rendering.
// ============================================================================

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** A rectangular area, typically used for text-region collision avoidance. */
export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Positioning metadata for a placed icon (normalized coordinates). */
export interface IconPlacement {
  iconKey: string;
  x: number; // 0-1 normalized position
  y: number; // 0-1 normalized position
  rotation: number; // degrees
  scale: number; // 0.5-1.5
  opacity: number; // 0-1
  zIndex: number;
}

/** A fully resolved icon ready for canvas rendering. */
export interface PlacedIcon extends IconPlacement {
  dataUri: string; // the actual base64 data URI
  width: number; // rendered pixel width
  height: number; // rendered pixel height
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/** Return a random float between `min` (inclusive) and `max` (exclusive). */
function randFloat(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

/** Return a random integer between `min` (inclusive) and `max` (inclusive). */
function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/** Clamp a value between min and max. */
function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Load a single image from a data URI string.
 * Shared by drawIconOnCanvas and preloadIcons — defined once here.
 */
function loadImage(dataUri: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (_err) =>
      reject(new Error(`Failed to load image from data URI (prefix: ${dataUri.slice(0, 40)}...)`));
    img.src = dataUri;
  });
}

/** Shuffle an array in-place (Fisher-Yates). */
function shuffleArray<T>(array: T[]): T[] {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

/** Check whether an icon key belongs to the 3dicons family. */
function is3dIconKey(key: string): boolean {
  return key.startsWith('3dicons-');
}

/** Check whether an icon key belongs to the undraw family. */
function isUndrawIconKey(key: string): boolean {
  return key.startsWith('undraw_');
}

/** Check whether an icon key is a muktibeg logo. */
function isMuktibegLogoKey(key: string): boolean {
  return key.startsWith('muktibeg-logo');
}

/** Determine rendered size for an icon based on its type. */
function getIconRenderSize(iconKey: string): { width: number; height: number } {
  if (is3dIconKey(iconKey)) {
    const size = randInt(48, 80);
    return { width: size, height: size };
  }
  if (isUndrawIconKey(iconKey)) {
    const w = randInt(40, 64);
    const h = randInt(40, 64);
    return { width: w, height: h };
  }
  // Default / muktibeg-logo or unknown
  const size = randInt(40, 64);
  return { width: size, height: size };
}

// ---------------------------------------------------------------------------
// Collision Avoidance
// ---------------------------------------------------------------------------

/**
 * Check if an icon rectangle overlaps with any of the given areas.
 *
 * @param icon     The icon bounding rectangle (pixel coords).
 * @param areas    Array of rectangular areas to avoid.
 * @param padding  Extra padding around each area (default 20px).
 * @returns `true` if the icon overlaps any area.
 */
export function isOverlapping(
  icon: { x: number; y: number; width: number; height: number },
  areas: Rect[],
  padding: number = 20,
): boolean {
  const ix1 = icon.x;
  const iy1 = icon.y;
  const ix2 = icon.x + icon.width;
  const iy2 = icon.y + icon.height;

  for (const area of areas) {
    const ax1 = area.x - padding;
    const ay1 = area.y - padding;
    const ax2 = area.x + area.width + padding;
    const ay2 = area.y + area.height + padding;

    // Axis-aligned bounding-box overlap test
    if (ix1 < ax2 && ix2 > ax1 && iy1 < ay2 && iy2 > ay1) {
      return true;
    }
  }

  return false;
}

/**
 * Try to find a position for `attemptRect` that doesn't overlap with any
 * of the `textAreas`. Up to 50 random attempts are made.
 *
 * @param attemptRect   The rect representing the icon (width/height are used).
 * @param textAreas     Areas to avoid.
 * @param canvasWidth   Canvas width in pixels.
 * @param canvasHeight  Canvas height in pixels.
 * @param padding       Padding around text areas (default 20px).
 * @returns A valid `{ x, y }` or `null` if all attempts failed.
 */
export function findNonOverlappingPosition(
  attemptRect: Rect,
  textAreas: Rect[],
  canvasWidth: number,
  canvasHeight: number,
  padding: number = 20,
): { x: number; y: number } | null {
  const maxAttempts = 50;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const x = randFloat(0, canvasWidth - attemptRect.width);
    const y = randFloat(0, canvasHeight - attemptRect.height);

    const candidate = { x, y, width: attemptRect.width, height: attemptRect.height };

    if (!isOverlapping(candidate, textAreas, padding)) {
      return { x, y };
    }
  }

  return null;
}

// ---------------------------------------------------------------------------
// Icon Store (Singleton Pattern)
// ---------------------------------------------------------------------------

class IconStore {
  private icons: Map<string, string>;
  private loaded: boolean;
  /** Cache of pre-decoded HTMLImageElement objects keyed by data URI. */
  private imageCache: Map<string, HTMLImageElement>;

  constructor() {
    this.icons = new Map();
    this.loaded = false;
    this.imageCache = new Map();
  }

  /**
   * Load all icons from the index (a flat `Record<string, string>` where
   * keys are icon identifiers and values are base64 data URIs).
   */
  loadFromIndex(index: Record<string, string>): void {
    this.icons.clear();
    this.imageCache.clear();

    for (const [key, dataUri] of Object.entries(index)) {
      this.icons.set(key, dataUri);
    }

    this.loaded = true;
  }

  /** Return the data URI for a given icon key, or `undefined` if not found. */
  getIcon(key: string): string | undefined {
    return this.icons.get(key);
  }

  /** Return `count` randomly selected data URIs from the full set. */
  getRandomIcons(count: number): string[] {
    const keys = shuffleArray(Array.from(this.icons.keys()));
    return keys.slice(0, count).map((k) => this.icons.get(k)!);
  }

  /** Return `count` randomly selected 3dicon data URIs. */
  getRandom3dIcons(count: number): string[] {
    const keys = shuffleArray(this.get3dIconKeys());
    return keys.slice(0, count).map((k) => this.icons.get(k)!);
  }

  /** Return `count` randomly selected undraw icon data URIs. */
  getRandomUndrawIcons(count: number): string[] {
    const keys = shuffleArray(this.getUndrawIconKeys());
    return keys.slice(0, count).map((k) => this.icons.get(k)!);
  }

  /** Return all available icon keys. */
  getIconKeys(): string[] {
    return Array.from(this.icons.keys());
  }

  /** Return only 3dicon keys. */
  get3dIconKeys(): string[] {
    return Array.from(this.icons.keys()).filter(is3dIconKey);
  }

  /** Return only undraw icon keys. */
  getUndrawIconKeys(): string[] {
    return Array.from(this.icons.keys()).filter(isUndrawIconKey);
  }

  /** Return only muktibeg-logo keys. */
  getLogoIconKeys(): string[] {
    return Array.from(this.icons.keys()).filter(isMuktibegLogoKey);
  }

  /** Whether the store has been loaded. */
  isLoaded(): boolean {
    return this.loaded;
  }

  /** Get the total number of icons in the store. */
  get size(): number {
    return this.icons.size;
  }

  /** Get a cached HTMLImageElement for a data URI, if previously preloaded. */
  getCachedImage(dataUri: string): HTMLImageElement | undefined {
    return this.imageCache.get(dataUri);
  }

  /** Add an image to the cache. */
  cacheImage(dataUri: string, img: HTMLImageElement): void {
    this.imageCache.set(dataUri, img);
  }

  /** Clear all stored icons and cached images. */
  clear(): void {
    this.icons.clear();
    this.imageCache.clear();
    this.loaded = false;
  }
}

/** Lazily-instantiated singleton IconStore. */
let _iconStore: IconStore | null = null;

export function getIconStore(): IconStore {
  if (!_iconStore) {
    _iconStore = new IconStore();
  }
  return _iconStore;
}

/** Convenience alias — the shared IconStore singleton. */
export const iconStore: IconStore = new Proxy({} as IconStore, {
  get(_target, prop, receiver) {
    const store = getIconStore();
    const value = Reflect.get(store, prop, receiver);
    if (typeof value === 'function') {
      return value.bind(store);
    }
    return value;
  },
});

// ---------------------------------------------------------------------------
// Placement Generation
// ---------------------------------------------------------------------------

/**
 * Generate icon placements that do not overlap with the given text areas.
 *
 * @param count        Number of icons to place (typically 3-4).
 * @param canvasWidth  Canvas width in pixels.
 * @param canvasHeight Canvas height in pixels.
 * @param textAreas    Rectangular regions where text lives (icons avoid these).
 * @returns An array of `PlacedIcon` objects ready for rendering.
 */
export function generateIconPlacements(
  count: number,
  canvasWidth: number,
  canvasHeight: number,
  textAreas: Rect[],
): PlacedIcon[] {
  const store = getIconStore();

  if (!store.isLoaded() || store.size === 0) {
    return [];
  }

  const placedIcons: PlacedIcon[] = [];
  const iconKeys = store.getIconKeys();

  if (iconKeys.length === 0) {
    return [];
  }

  // Shuffle keys so we pick randomly
  const shuffledKeys = shuffleArray([...iconKeys]);

  // Track placed icon rects for inter-icon collision avoidance
  const occupiedRects: Rect[] = [...textAreas];

  for (let i = 0; i < count && i < shuffledKeys.length; i++) {
    const iconKey = shuffledKeys[i];
    const dataUri = store.getIcon(iconKey);
    if (!dataUri) continue;

    const { width, height } = getIconRenderSize(iconKey);
    const rotation = randFloat(-15, 15);
    const scale = randFloat(0.6, 1.0);
    const opacity = randFloat(0.7, 1.0);

    // Scale the effective bounding box for collision detection
    const scaledW = width * scale;
    const scaledH = height * scale;

    const position = findNonOverlappingPosition(
      { x: 0, y: 0, width: scaledW, height: scaledH },
      occupiedRects,
      canvasWidth,
      canvasHeight,
      20,
    );

    if (!position) {
      // Could not find a non-overlapping position — skip this icon
      continue;
    }

    // Record the placed rect so subsequent icons don't overlap either
    occupiedRects.push({
      x: position.x,
      y: position.y,
      width: scaledW,
      height: scaledH,
    });

    // Convert pixel position to normalized [0,1] coordinates
    const nx = clamp(position.x / canvasWidth, 0, 1);
    const ny = clamp(position.y / canvasHeight, 0, 1);

    placedIcons.push({
      iconKey,
      x: nx,
      y: ny,
      rotation,
      scale,
      opacity,
      zIndex: i + 1, // lower than text (text will typically be higher)
      dataUri,
      width,
      height,
    });
  }

  return placedIcons;
}

// ---------------------------------------------------------------------------
// Canvas Rendering Helper
// ---------------------------------------------------------------------------

/**
 * Draw a `PlacedIcon` onto a 2D canvas context.
 * Handles image loading, transforms (translate, rotate, scale), and opacity.
 *
 * @param ctx   The canvas 2D rendering context.
 * @param icon  The placed icon to draw.
 */
export async function drawIconOnCanvas(
  ctx: CanvasRenderingContext2D,
  icon: PlacedIcon,
): Promise<void> {
  const img = await loadImage(icon.dataUri);

  const drawX = icon.x * ctx.canvas.width;
  const drawY = icon.y * ctx.canvas.height;
  const drawW = icon.width * icon.scale;
  const drawH = icon.height * icon.scale;

  ctx.save();

  // Move origin to the icon center for rotation
  ctx.translate(drawX + drawW / 2, drawY + drawH / 2);
  ctx.rotate((icon.rotation * Math.PI) / 180);
  ctx.globalAlpha = clamp(icon.opacity, 0, 1);

  // Draw centered (offset by half dimensions)
  ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);

  ctx.restore();
}

// ---------------------------------------------------------------------------
// Preloading
// ---------------------------------------------------------------------------

/**
 * Preload icon images into memory as `HTMLImageElement` objects.
 * Results are cached so re-decoding is avoided on subsequent calls.
 *
 * @param dataUris  Array of base64 data URI strings.
 * @returns A promise that resolves to an array of loaded `HTMLImageElement`s.
 */
export async function preloadIcons(dataUris: string[]): Promise<HTMLImageElement[]> {
  const store = getIconStore();

  const images = await Promise.all(
    dataUris.map(async (uri) => {
      // Return cached image if available
      const cached = store.getCachedImage(uri);
      if (cached) return cached;

      // Otherwise load and cache
      const img = await loadImage(uri);
      store.cacheImage(uri, img);
      return img;
    }),
  );

  return images;
}

// ---------------------------------------------------------------------------
// Icon Selection for Card
// ---------------------------------------------------------------------------

/**
 * Select a balanced set of icons for a photo card:
 * 2-3 random 3dicons and optionally 1 undraw icon.
 *
 * @param store   The icon store to pick from.
 * @param count   Optional total count override (default: 3-4).
 * @returns An object with separate arrays for 3dicon data URIs and an optional undraw URI.
 */
export function selectIconsForCard(
  store: IconStore,
  count?: number,
): { icons3d: string[]; iconUndraw?: string } {
  const total = count ?? randInt(3, 4);

  const keys3d = store.get3dIconKeys();
  const keysUndraw = store.getUndrawIconKeys();

  // Decide how many 3dicons vs undraw
  let num3d: number;
  let includeUndraw: boolean;

  if (keysUndraw.length === 0) {
    // No undraw icons available — use only 3dicons
    num3d = total;
    includeUndraw = false;
  } else if (total <= 2) {
    num3d = total;
    includeUndraw = false;
  } else {
    // With 3+ total, allocate 1 slot for undraw ~50% of the time
    includeUndraw = Math.random() > 0.5;
    num3d = includeUndraw ? total - 1 : total;
  }

  // Clamp num3d to available keys
  num3d = Math.min(num3d, keys3d.length);

  const shuffled3d = shuffleArray([...keys3d]);
  const icons3d = shuffled3d.slice(0, num3d).map((k) => store.getIcon(k)!).filter(Boolean);

  let iconUndraw: string | undefined;
  if (includeUndraw && keysUndraw.length > 0) {
    const randomUndrawKey = keysUndraw[Math.floor(Math.random() * keysUndraw.length)];
    iconUndraw = store.getIcon(randomUndrawKey);
  }

  return { icons3d, iconUndraw };
}
