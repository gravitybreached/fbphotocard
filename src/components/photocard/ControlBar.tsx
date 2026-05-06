'use client';

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Sun,
  Moon,
  RectangleHorizontal,
  RectangleVertical,
  Shuffle,
  Palette,
} from 'lucide-react';
import { usePhotoCardStore } from '@/utils/store';
import type { PaletteMode } from '@/utils/colorEngine';
import { CURATED_PALETTES, rgbToHex } from '@/utils/colorEngine';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  ToggleGroup,
  ToggleGroupItem,
} from '@/components/ui/toggle-group';
import { PalettePreview } from './PalettePreview';

// ---------------------------------------------------------------------------
// Palette mode labels
// ---------------------------------------------------------------------------

const PALETTE_MODES: { value: PaletteMode; label: string }[] = [
  { value: 'monochrome', label: 'Mono' },
  { value: 'analogous', label: 'Analog' },
  { value: 'complementary', label: 'Complement' },
  { value: 'triadic', label: 'Triadic' },
  { value: 'random', label: 'Random' },
];

// ---------------------------------------------------------------------------
// ControlBar Component
// ---------------------------------------------------------------------------

export function ControlBar() {
  const {
    layout,
    theme,
    palette,
    paletteMode,
    brand,
    showAnswer,
    iconCount,
    setLayout,
    setTheme,
    setPalette,
    setPaletteMode,
    setBrand,
    setShowAnswer,
    setIconCount,
    randomizePalette,
  } = usePhotoCardStore();

  // Combine curated + optionally the current generated palette
  const paletteOptions = useMemo(() => {
    const options = [...CURATED_PALETTES];
    if (palette && !CURATED_PALETTES.find((p) => p.id === palette.id)) {
      options.unshift(palette);
    }
    return options;
  }, [palette]);

  return (
    <TooltipProvider delayDuration={200}>
      <div className="flex flex-wrap items-center gap-3 border-b bg-card px-4 py-2.5">
        {/* ---- Layout Toggle ---- */}
        <div className="flex items-center gap-1">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant={layout === 'vertical' ? 'default' : 'ghost'}
                size="icon"
                className="h-8 w-8"
                onClick={() => setLayout('vertical')}
                aria-label="Vertical layout (1080x1080)"
              >
                <RectangleVertical className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>1080 &times; 1080</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant={layout === 'horizontal' ? 'default' : 'ghost'}
                size="icon"
                className="h-8 w-8"
                onClick={() => setLayout('horizontal')}
                aria-label="Horizontal layout (1200x628)"
              >
                <RectangleHorizontal className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>1200 &times; 628</TooltipContent>
          </Tooltip>
        </div>

        <Separator orientation="vertical" className="h-6" />

        {/* ---- Theme Toggle ---- */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
              aria-label="Toggle theme"
            >
              <motion.div
                key={theme}
                initial={{ rotate: -90, opacity: 0 }}
                animate={{ rotate: 0, opacity: 1 }}
                transition={{ duration: 0.25 }}
              >
                {theme === 'light' ? (
                  <Sun className="h-4 w-4" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}
              </motion.div>
            </Button>
          </TooltipTrigger>
          <TooltipContent>{theme === 'light' ? 'Switch to dark' : 'Switch to light'}</TooltipContent>
        </Tooltip>

        <Separator orientation="vertical" className="h-6" />

        {/* ---- Palette Selector ---- */}
        <div className="flex items-center gap-2">
          <Palette className="h-4 w-4 text-muted-foreground" />
          <Select
            value={palette?.id ?? ''}
            onValueChange={(id) => {
              const found = paletteOptions.find((p) => p.id === id);
              if (found) setPalette(found);
            }}
          >
            <SelectTrigger className="h-8 w-[160px] text-xs">
              <SelectValue placeholder="Choose palette" />
            </SelectTrigger>
            <SelectContent>
              {paletteOptions.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  <div className="flex items-center gap-2">
                    <div className="flex gap-0.5">
                      {[p.primary, p.secondary, p.tertiary, p.accent].map((c, i) => (
                        <span
                          key={i}
                          className="inline-block h-2.5 w-2.5 rounded-full border border-white/20"
                          style={{ backgroundColor: rgbToHex(c) }}
                        />
                      ))}
                    </div>
                    <span>{p.name}</span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Palette preview */}
          {palette && (
            <PalettePreview palette={palette} active size="sm" />
          )}

          {/* Randomize button */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={randomizePalette}
                aria-label="Randomize palette"
              >
                <Shuffle className="h-3.5 w-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Randomize</TooltipContent>
          </Tooltip>
        </div>

        <Separator orientation="vertical" className="h-6" />

        {/* ---- Palette Mode Selector ---- */}
        <ToggleGroup
          type="single"
          value={paletteMode}
          onValueChange={(val) => {
            if (val) setPaletteMode(val as PaletteMode);
          }}
          className="h-8"
        >
          {PALETTE_MODES.map((m) => (
            <ToggleGroupItem
              key={m.value}
              value={m.value}
              className="h-7 px-2 text-[11px]"
              aria-label={m.label}
            >
              {m.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>

        <Separator orientation="vertical" className="h-6" />

        {/* ---- Show Answer Toggle ---- */}
        <div className="flex items-center gap-1.5">
          <Label htmlFor="show-answer" className="text-xs text-muted-foreground cursor-pointer">
            Answer
          </Label>
          <Switch
            id="show-answer"
            checked={showAnswer}
            onCheckedChange={setShowAnswer}
            className="scale-75"
          />
        </div>

        <Separator orientation="vertical" className="h-6" />

        {/* ---- Icon Count ---- */}
        <div className="flex items-center gap-1.5">
          <Label className="text-xs text-muted-foreground">Icons</Label>
          <Select
            value={String(iconCount)}
            onValueChange={(v) => setIconCount(Number(v))}
          >
            <SelectTrigger className="h-7 w-[52px] text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="3">3</SelectItem>
              <SelectItem value="4">4</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Separator orientation="vertical" className="h-6" />

        {/* ---- Brand Input ---- */}
        <div className="flex items-center gap-1.5">
          <Label className="text-xs text-muted-foreground">Brand</Label>
          <Input
            className="h-7 w-[110px] text-xs px-2"
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            placeholder="MUKTIBEG"
          />
        </div>
      </div>
    </TooltipProvider>
  );
}
