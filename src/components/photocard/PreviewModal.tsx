'use client';

import { useCallback, useMemo } from 'react';
import {
  Download,
  Copy,
  CloudUpload,
  ChevronLeft,
  ChevronRight,
  X,
  Loader2,
} from 'lucide-react';
import { usePhotoCardStore, type GeneratedCard } from '@/utils/store';
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';

// ---------------------------------------------------------------------------
// PreviewModal Component
// ---------------------------------------------------------------------------

export function PreviewModal() {
  const {
    previewCardId,
    generatedCards,
    setPreviewCard,
  } = usePhotoCardStore();

  const isOpen = previewCardId !== null;

  // Find the current card and its index
  const currentCard: GeneratedCard | undefined = useMemo(
    () => generatedCards.find((c) => c.id === previewCardId),
    [generatedCards, previewCardId],
  );

  const currentIndex = useMemo(
    () => generatedCards.findIndex((c) => c.id === previewCardId),
    [generatedCards, previewCardId],
  );

  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex < generatedCards.length - 1;

  // ---- Navigation ----
  const goToPrev = useCallback(() => {
    if (hasPrev) {
      setPreviewCard(generatedCards[currentIndex - 1].id);
    }
  }, [hasPrev, currentIndex, generatedCards, setPreviewCard]);

  const goToNext = useCallback(() => {
    if (hasNext) {
      setPreviewCard(generatedCards[currentIndex + 1].id);
    }
  }, [hasNext, currentIndex, generatedCards, setPreviewCard]);

  const handleClose = useCallback(() => {
    setPreviewCard(null);
  }, [setPreviewCard]);

  // ---- Actions ----
  const handleDownload = useCallback(async () => {
    if (!currentCard) return;
    try {
      const link = document.createElement('a');
      link.href = currentCard.dataUrl;
      link.download = currentCard.filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success('Download started');
    } catch {
      toast.error('Download failed');
    }
  }, [currentCard]);

  const handleCopyToClipboard = useCallback(async () => {
    if (!currentCard) return;
    try {
      const res = await fetch(currentCard.dataUrl);
      const blob = await res.blob();
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': blob }),
      ]);
      toast.success('Copied to clipboard');
    } catch {
      toast.error('Failed to copy to clipboard');
    }
  }, [currentCard]);

  const handleUploadToR2 = useCallback(async () => {
    if (!currentCard) return;
    try {
      const base64Match = currentCard.dataUrl.match(/^data:image\/png;base64,(.+)$/);
      if (!base64Match?.[1]) {
        toast.error('Invalid image data');
        return;
      }

      const res = await fetch('/api/r2/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filename: currentCard.filename,
          imageData: base64Match[1],
        }),
      });

      if (!res.ok) throw new Error('Upload failed');

      toast.success('Uploaded to R2');
    } catch {
      toast.error('Failed to upload to R2');
    }
  }, [currentCard]);

  // ---- Keyboard navigation ----
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'ArrowLeft') goToPrev();
      else if (e.key === 'ArrowRight') goToNext();
      else if (e.key === 'Escape') handleClose();
    },
    [goToPrev, goToNext, handleClose],
  );

  if (!currentCard) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent
        className="max-w-3xl p-0 gap-0 overflow-hidden"
        onKeyDown={handleKeyDown}
      >
        {/* Accessible title */}
        <DialogTitle className="sr-only">
          Card Preview — {currentCard.cardData.question?.slice(0, 60)}
        </DialogTitle>

        {/* Close button */}
        <Button
          variant="ghost"
          size="icon"
          className="absolute right-3 top-3 z-10 h-8 w-8 rounded-full bg-black/40 text-white hover:bg-black/60"
          onClick={handleClose}
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </Button>

        {/* Navigation arrows */}
        {hasPrev && (
          <Button
            variant="ghost"
            size="icon"
            className="absolute left-3 top-1/2 -translate-y-1/2 z-10 h-9 w-9 rounded-full bg-black/40 text-white hover:bg-black/60"
            onClick={goToPrev}
            aria-label="Previous card"
          >
            <ChevronLeft className="h-5 w-5" />
          </Button>
        )}
        {hasNext && (
          <Button
            variant="ghost"
            size="icon"
            className="absolute right-3 top-1/2 -translate-y-1/2 z-10 h-9 w-9 rounded-full bg-black/40 text-white hover:bg-black/60"
            onClick={goToNext}
            aria-label="Next card"
          >
            <ChevronRight className="h-5 w-5" />
          </Button>
        )}

        {/* Full-size card image */}
        <div className="flex items-center justify-center bg-muted/30 p-4">
          <img
            src={currentCard.dataUrl}
            alt={currentCard.cardData.question ?? 'Card preview'}
            className="max-h-[60vh] rounded-lg object-contain shadow-lg"
          />
        </div>

        {/* Card info + actions */}
        <div className="p-4 space-y-3">
          {/* Question */}
          <div>
            <p className="text-sm font-medium leading-relaxed">
              {currentCard.cardData.question}
            </p>
          </div>

          {/* Options */}
          {currentCard.cardData.options && currentCard.cardData.options.length > 0 && (
            <div className="space-y-1">
              {currentCard.cardData.options.map((opt, i) => (
                <div
                  key={i}
                  className={`text-xs px-2 py-1 rounded ${
                    opt.answer
                      ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                      : 'text-muted-foreground'
                  }`}
                >
                  {String.fromCharCode(65 + i)}. {opt.option}
                </div>
              ))}
            </div>
          )}

          {/* Topic badges */}
          <div className="flex flex-wrap gap-1.5">
            {currentCard.cardData.topic && (
              <Badge variant="secondary" className="text-xs">
                {currentCard.cardData.topic}
              </Badge>
            )}
            {currentCard.cardData.subtopic && (
              <Badge variant="outline" className="text-xs">
                {currentCard.cardData.subtopic}
              </Badge>
            )}
            {currentCard.cardData.tag && (
              <Badge variant="outline" className="text-xs">
                {currentCard.cardData.tag}
              </Badge>
            )}
          </div>

          <Separator />

          {/* Action buttons */}
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="text-xs"
              onClick={handleDownload}
            >
              <Download className="mr-1.5 h-3.5 w-3.5" />
              Download
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="text-xs"
              onClick={handleCopyToClipboard}
            >
              <Copy className="mr-1.5 h-3.5 w-3.5" />
              Copy
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="text-xs"
              onClick={handleUploadToR2}
            >
              <CloudUpload className="mr-1.5 h-3.5 w-3.5" />
              Upload to R2
            </Button>

            <span className="ml-auto text-[11px] text-muted-foreground">
              {currentIndex + 1} / {generatedCards.length}
            </span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
