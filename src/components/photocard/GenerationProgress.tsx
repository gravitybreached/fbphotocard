'use client';

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { usePhotoCardStore } from '@/utils/store';
import { Button } from '@/components/ui/button';

// ---------------------------------------------------------------------------
// GenerationProgress Component
// ---------------------------------------------------------------------------

export function GenerationProgress() {
  const {
    generationProgress,
    isGenerating,
    resetGeneration,
  } = usePhotoCardStore();

  const { completed, total } = generationProgress;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

  // Rough time estimate: ~0.5s per card remaining
  const estimatedSeconds = useMemo(() => {
    const remaining = total - completed;
    return Math.ceil(remaining * 0.5);
  }, [completed, total]);

  const estimatedLabel = useMemo(() => {
    if (estimatedSeconds < 60) return `~${estimatedSeconds}s remaining`;
    const mins = Math.floor(estimatedSeconds / 60);
    const secs = estimatedSeconds % 60;
    return `~${mins}m ${secs}s remaining`;
  }, [estimatedSeconds]);

  if (!isGenerating && completed === 0) return null;

  return (
    <div className="w-full border-b bg-card/80 backdrop-blur-sm">
      {/* Progress bar */}
      <div className="relative h-1.5 w-full bg-muted overflow-hidden">
        <motion.div
          className="absolute inset-y-0 left-0 bg-gradient-to-r from-rose-500 via-pink-500 to-orange-500"
          initial={{ width: 0 }}
          animate={{ width: `${percent}%` }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
        />
      </div>

      {/* Info row */}
      <div className="flex items-center justify-between px-4 py-2">
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium">
            Generating card {completed} of {total}...
          </span>
          <span className="text-xs text-muted-foreground">
            {percent}% &middot; {estimatedLabel}
          </span>
        </div>

        <Button
          variant="ghost"
          size="sm"
          className="h-7 text-xs text-muted-foreground hover:text-destructive"
          onClick={resetGeneration}
          aria-label="Cancel generation"
        >
          <X className="mr-1 h-3 w-3" />
          Cancel
        </Button>
      </div>
    </div>
  );
}
