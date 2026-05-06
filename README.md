# PhotoCard Builder — Muktibeg

Professional bulk photo card generator for Facebook. Create stunning MCQ cards with dynamic themes, palettes, and 3D floating icons.

## Overview

PhotoCard Builder is a Next.js 16 web application that reads structured MCQ data from Cloudflare R2 storage, lets users select entries via an interactive sidebar UI, and generates high-quality photo card images in bulk using Canvas-based rendering.

## Features

- **Bulk Card Generation** — Generate 100+ cards with async batch processing
- **Dynamic Theme Engine** — Light/Dark themes with 6 curated color palettes
- **RGB Palette System** — Monochrome, Analogous, Complementary, Triadic, and Random modes
- **Base64 3D Floating Icons** — 37 pre-encoded icons with randomized position, rotation, and scale
- **Canvas Rendering** — 5-layer rendering pipeline: Background → Gradient → Shapes → Icons → Text
- **Two Layout Options** — Vertical (1080×1080) and Horizontal (1200×628)
- **Collapsible Sidebar** — Smooth animation with icon-only collapsed state
- **Smart Contrast** — Auto-adjusts text and icon colors for readability (WCAG 2.0)
- **Cloud Integration** — Cloudflare R2 for data source and output storage
- **Live Preview** — Grid-based preview with click-to-enlarge modal
- **Batch Export** — PNG export to R2 with auto-naming

## Tech Stack

- **Framework**: Next.js 16 with App Router
- **Language**: TypeScript 5
- **Styling**: Tailwind CSS 4 + shadcn/ui
- **State Management**: Zustand
- **Animation**: Framer Motion
- **Rendering**: HTML5 Canvas API
- **Cloud Storage**: Cloudflare R2 (S3-compatible)
- **SDK**: @aws-sdk/client-s3

## Project Structure

```
/PhotoCard Builder
├── src/
│   ├── app/
│   │   ├── page.tsx                    # Main application page
│   │   ├── layout.tsx                  # Root layout with metadata
│   │   └── api/r2/
│   │       ├── files/route.ts          # List R2 data files
│   │       ├── data/route.ts           # Fetch JSON data from R2
│   │       ├── icons/route.ts          # Fetch base64 icon index
│   │       ├── backgrounds/route.ts    # Fetch SVG backgrounds
│   │       └── upload/route.ts         # Upload generated PNGs to R2
│   ├── components/
│   │   ├── photocard/
│   │   │   ├── Sidebar.tsx             # Collapsible sidebar with file/card selection
│   │   │   ├── ControlBar.tsx          # Theme, palette, layout controls
│   │   │   ├── CardGrid.tsx            # Grid preview of generated cards
│   │   │   ├── PreviewModal.tsx        # Enlarged card preview with actions
│   │   │   ├── GenerationProgress.tsx  # Batch generation progress bar
│   │   │   └── PalettePreview.tsx      # Visual palette color dots
│   │   └── ui/                         # shadcn/ui components
│   ├── utils/
│   │   ├── colorEngine.ts             # Color palette generation & contrast system
│   │   ├── iconEngine.ts             # Base64 icon management & placement
│   │   ├── layoutEngine.ts           # Canvas rendering with 5-layer pipeline
│   │   └── store.ts                   # Zustand global state store
│   └── lib/
│       └── r2.ts                      # S3 client configuration
├── .env                                # R2 credentials (not hardcoded)
├── data_upload/                        # Local data staging (empty, uses R2)
├── photo_builders/                     # Local output staging (empty, uses R2)
└── README.md
```

## Setup Instructions

### Prerequisites

- Node.js 18+ and bun
- Cloudflare R2 account with buckets configured

### Installation

```bash
# Clone or extract the project
cd photocard-builder

# Install dependencies
bun install

# Configure environment variables
cp .env.example .env
# Edit .env with your R2 credentials
```

### Environment Configuration

Create a `.env` file with the following variables:

```env
# Cloudflare R2 Configuration
R2_ACCESS_KEY_ID=your_access_key_id
R2_SECRET_ACCESS_KEY=your_secret_access_key
R2_ENDPOINT=https://your-account-id.r2.cloudflarestorage.com
R2_BUCKET_DATA=newpractice
R2_BUCKET_RESOLVED=resolved-bucket
```

**Important**: Never hardcode credentials. All R2 access is through environment variables.

### Running the Project

```bash
# Development server
bun run dev

# Lint check
bun run lint

# Build for production
bun run build
```

The app runs on `http://localhost:3000`.

## How Base64 Icons Are Handled

The icon system follows a zero-runtime-file-access approach:

1. **Source**: Icons are stored in R2 as a single `base64_index.json` file containing all 37 icons as data URIs
2. **Loading**: On app mount, `fetchIcons()` loads the entire index into memory via the Zustand store
3. **Caching**: The `IconStore` singleton caches all decoded `HTMLImageElement` objects to avoid re-decoding
4. **Rendering**: Icons are used directly as `<img src="data:image/png;base64,..." />` or drawn via `ctx.drawImage()` on Canvas
5. **No file paths**: Icons are NEVER loaded via file paths or external URLs at runtime
6. **Performance**: Preloaded once, reused across all cards — no repeated decoding

### Icon Types

| Type | Count | Format | Usage |
|------|-------|--------|-------|
| 3D Icons | 16 | PNG (data URI) | Floating decorative elements |
| Unraw SVGs | 18 | SVG (data URI) | Illustration accents |
| Logos | 3 | SVG (data URI) | Brand watermark backgrounds |

### Icon Placement Algorithm

1. Random selection of 3-4 icons per card
2. Random position, rotation (-15° to +15°), scale (0.6-1.0), opacity (0.7-1.0)
3. **Collision avoidance**: Text areas (question, options, topic, brand, footer) are defined as Rect objects
4. Up to 50 attempts to find non-overlapping positions with 20px padding
5. Icons are rendered at zIndex below text

## How the Palette System Works

### Color Generation Modes

| Mode | Description |
|------|-------------|
| **Monochrome** | Variations of a single hue with different saturation and lightness |
| **Analogous** | Hues within ±30° of the base for harmonious feel |
| **Complementary** | Base hue + opposite (180°) for contrast |
| **Triadic** | Three hues evenly spaced at 120° intervals |
| **Random** | Random curated palette with pleasant, tested colors |

### Smart Contrast (WCAG 2.0)

- `getLuminance()` — Calculates relative luminance per WCAG 2.0
- `ensureContrast()` — Adjusts text color to meet minimum 4.5:1 contrast ratio
- `autoTextColor()` — Automatically selects white or black text for any background
- `autoAccentColor()` — Generates a readable accent color that contrasts with the background

### Theme Colors

Each theme (light/dark) derives 12 coordinated colors from a palette:
- Background, Surface, SurfaceAlt
- Text, TextMuted, BrandText
- Primary, Secondary, Tertiary, Accent
- Overlay, CardBg

All text colors are guaranteed to meet WCAG 2.0 AA contrast ratio (≥4.5:1).

## Rendering Pipeline

Cards are rendered in 5 layers on an HTML5 Canvas:

1. **Background** — Solid fill from palette + 145° gradient overlay
2. **SVG Overlay** — Muktibeg brand watermark at 5-10% opacity (theme-aware light/dark)
3. **Bubbly Shapes** — 5-8 semi-transparent ellipses positioned near edges
4. **Icons** — 3-4 base64 3D icons with randomized placement and collision avoidance
5. **Text** — Brand, topic badge, question (auto-sized), options (A/B/C/D), footer

### Output Sizes

| Layout | Dimensions | Aspect Ratio |
|--------|-----------|-------------|
| Vertical | 1080 × 1080 | 1:1 |
| Horizontal | 1200 × 628 | ~1.91:1 |

### File Naming

Generated files follow the pattern:
```
{theme}_{palette-name}_{layout}_{card-id}.png
```
Example: `dark_violet-dream_vertical_c_d0c73cc69c4047bd.png`

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/r2/files` | GET | List JSON files from R2 data_upload/ |
| `/api/r2/data?key=...` | GET | Fetch parsed JSON data for a specific file |
| `/api/r2/icons` | GET | Fetch base64 icon index (37 icons) |
| `/api/r2/backgrounds` | GET | Fetch light/dark SVG backgrounds |
| `/api/r2/upload` | POST | Upload generated PNG to R2 photo_builders/ |

## Performance

- **Batch Processing**: Cards rendered in batches of 5 with `requestAnimationFrame` yielding between batches
- **Non-blocking UI**: Progress updates during generation keep the interface responsive
- **Icon Caching**: All icons decoded once and reused via `HTMLImageElement` cache
- **Efficient Rendering**: Single canvas per card, no DOM manipulation during generation
- **R2 Upload**: Fire-and-forget uploads run in parallel with generation

## Dependencies

Key dependencies:
- `next` 16 — React framework
- `react` 19 — UI library
- `zustand` — State management
- `framer-motion` — Animations
- `@aws-sdk/client-s3` — R2/S3 client
- `lucide-react` — Icons
- `@radix-ui/*` — Headless UI primitives (via shadcn/ui)

## License

Proprietary — Muktibeg
