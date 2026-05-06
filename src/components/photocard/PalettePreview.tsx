'use client';

import { motion } from 'framer-motion';
import type { Palette } from '@/utils/colorEngine';
import { rgbToHex } from '@/utils/colorEngine';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface PalettePreviewProps {
  palette: Palette;
  active?: boolean;
  onClick?: () => void;
  size?: 'sm' | 'md';
}

const PALETTE_KEYS: (keyof Pick<Palette, 'primary' | 'secondary' | 'tertiary' | 'background' | 'accent'>)[] = [
  'primary',
  'secondary',
  'tertiary',
  'background',
  'accent',
];

export function PalettePreview({
  palette,
  active = false,
  onClick,
  size = 'sm',
}: PalettePreviewProps) {
  const dotSize = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';
  const ringClass = active
    ? 'ring-2 ring-primary ring-offset-2 ring-offset-background'
    : '';

  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip>
        <TooltipTrigger asChild>
          <motion.button
            type="button"
            onClick={onClick}
            className={`flex items-center gap-1 rounded-full p-1 transition-colors hover:bg-muted/50 ${ringClass}`}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            {PALETTE_KEYS.map((key) => {
              const color = palette[key];
              return (
                <span
                  key={key}
                  className={`${dotSize} rounded-full border border-white/20 shadow-sm`}
                  style={{ backgroundColor: rgbToHex(color) }}
                />
              );
            })}
          </motion.button>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="text-xs">
          {palette.name}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
