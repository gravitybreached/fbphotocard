'use client';

import { motion } from 'framer-motion';
import { ImageOff, Sparkles } from 'lucide-react';
import { usePhotoCardStore } from '@/utils/store';
import { Skeleton } from '@/components/ui/skeleton';
import { GenerationProgress } from './GenerationProgress';

// ---------------------------------------------------------------------------
// CardGrid Component
// ---------------------------------------------------------------------------

export function CardGrid() {
  const {
    generatedCards,
    isGenerating,
    generationProgress,
    setPreviewCard,
  } = usePhotoCardStore();

  const isEmpty = generatedCards.length === 0 && !isGenerating;

  // ---------------------------------------------------------------------------
  // Empty state
  // ---------------------------------------------------------------------------
  if (isEmpty) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <motion.div
          className="flex flex-col items-center gap-4 text-center"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <motion.div
            animate={{
              y: [0, -8, 0],
            }}
            transition={{
              duration: 3,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          >
            <ImageOff className="h-16 w-16 text-muted-foreground/30" />
          </motion.div>
          <div>
            <p className="text-lg font-medium text-muted-foreground">
              No cards generated yet
            </p>
            <p className="mt-1 text-sm text-muted-foreground/70">
              Select cards and generate to see previews
            </p>
          </div>
          <Sparkles className="h-5 w-5 text-muted-foreground/20" />
        </motion.div>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // Grid + Loading state
  // ---------------------------------------------------------------------------
  return (
    <div className="flex-1 overflow-hidden flex flex-col">
      {/* Generation progress bar at top */}
      {isGenerating && <GenerationProgress />}

      {/* Card grid */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {/* Generated cards */}
          {generatedCards.map((card, idx) => (
            <motion.div
              key={card.id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3, delay: idx * 0.03 }}
              className="group cursor-pointer"
              onClick={() => setPreviewCard(card.id)}
            >
              <div className="relative overflow-hidden rounded-lg border bg-card shadow-sm transition-all duration-200 group-hover:shadow-lg group-hover:scale-[1.02]">
                {/* Card thumbnail */}
                <div className="aspect-square w-full overflow-hidden">
                  <img
                    src={card.dataUrl}
                    alt={card.cardData.question?.slice(0, 40) ?? `Card ${card.id}`}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                </div>

                {/* Overlay with question snippet */}
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent p-2 pt-8">
                  <p className="text-[11px] font-medium text-white truncate">
                    {card.cardData.question?.length > 50
                      ? card.cardData.question.slice(0, 50) + '...'
                      : card.cardData.question}
                  </p>
                  {card.cardData.topic && (
                    <p className="text-[10px] text-white/70 truncate">
                      {card.cardData.topic}
                    </p>
                  )}
                </div>
              </div>
            </motion.div>
          ))}

          {/* Skeleton placeholders during generation */}
          {isGenerating &&
            Array.from({
              length: generationProgress.total - generationProgress.completed,
            }).map((_, i) => (
              <div key={`skeleton-${i}`} className="space-y-2">
                <Skeleton className="aspect-square w-full rounded-lg" />
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
