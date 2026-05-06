'use client';

import { useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  FileText,
  Layers,
  Settings,
  Loader2,
  CheckSquare,
  Square,
  Sparkles,
} from 'lucide-react';
import { usePhotoCardStore } from '@/utils/store';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';

// ---------------------------------------------------------------------------
// Tag badge color mapping
// ---------------------------------------------------------------------------

function tagColor(tag?: string): string {
  if (!tag) return 'bg-muted text-muted-foreground';
  const t = tag.toLowerCase();
  if (t.includes('math')) return 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300';
  if (t.includes('non_math') || t.includes('non-math')) return 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300';
  if (t.includes('hq') || t.includes('high')) return 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300';
  return 'bg-muted text-muted-foreground';
}

// ---------------------------------------------------------------------------
// Sidebar Component
// ---------------------------------------------------------------------------

export function Sidebar() {
  const {
    sidebarCollapsed,
    toggleSidebar,
    availableFiles,
    selectedFileKey,
    fileData,
    isLoadingFiles,
    isLoadingData,
    selectedCardIds,
    isGenerating,
    fetchFiles,
    selectFile,
    toggleCardSelection,
    selectAllCards,
    deselectAllCards,
    startGeneration,
  } = usePhotoCardStore();

  // Fetch files on mount
  useEffect(() => {
    fetchFiles();
  }, [fetchFiles]);

  // Derived counts
  const totalCards = useMemo(
    () => fileData?.decks.reduce((acc, d) => acc + d.cards.length, 0) ?? 0,
    [fileData],
  );

  const selectedCount = selectedCardIds.size;

  // ---------------------------------------------------------------------------
  // Collapsed sidebar (icon-only)
  // ---------------------------------------------------------------------------
  if (sidebarCollapsed) {
    return (
      <motion.aside
        initial={{ width: 64 }}
        animate={{ width: 64 }}
        transition={{ duration: 0.3, ease: 'easeInOut' }}
        className="flex h-full flex-col items-center border-r bg-card py-4 gap-3"
      >
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={toggleSidebar}
          aria-label="Expand sidebar"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
        <Separator className="w-8" />
        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground">
          <FileText className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground">
          <Layers className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground">
          <Settings className="h-4 w-4" />
        </Button>
      </motion.aside>
    );
  }

  // ---------------------------------------------------------------------------
  // Expanded sidebar
  // ---------------------------------------------------------------------------
  return (
    <motion.aside
      initial={{ width: 320 }}
      animate={{ width: 320 }}
      transition={{ duration: 0.3, ease: 'easeInOut' }}
      className="flex h-full flex-col border-r bg-card"
    >
      {/* ---- Header ---- */}
      <div className="flex items-center justify-between px-4 pt-4 pb-2">
        <div>
          <h1 className="text-lg font-bold tracking-tight">PhotoCard Builder</h1>
          <p className="text-xs text-muted-foreground">Bulk Card Generator</p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 shrink-0"
          onClick={toggleSidebar}
          aria-label="Collapse sidebar"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
      </div>

      <Separator className="mx-4" />

      {/* ---- File Selector ---- */}
      <div className="px-4 py-3">
        <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
          Source File
        </label>
        {isLoadingFiles ? (
          <Skeleton className="h-9 w-full" />
        ) : (
          <Select
            value={selectedFileKey ?? ''}
            onValueChange={(v) => selectFile(v)}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Choose a file..." />
            </SelectTrigger>
            <SelectContent>
              {availableFiles.map((f) => (
                <SelectItem key={f.key} value={f.key}>
                  {f.label}
                </SelectItem>
              ))}
              {availableFiles.length === 0 && (
                <div className="px-2 py-4 text-center text-xs text-muted-foreground">
                  No files available
                </div>
              )}
            </SelectContent>
          </Select>
        )}

        {/* Loading indicator */}
        {isLoadingData && (
          <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="h-3 w-3 animate-spin" />
            Loading data...
          </div>
        )}

        {/* File info */}
        {fileData && !isLoadingData && (
          <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground">
            <span>{fileData.decks.length} deck{fileData.decks.length !== 1 ? 's' : ''}</span>
            <span>&middot;</span>
            <span>{totalCards} card{totalCards !== 1 ? 's' : ''}</span>
          </div>
        )}
      </div>

      <Separator className="mx-4" />

      {/* ---- Card List ---- */}
      <ScrollArea className="flex-1 px-4 py-2 max-h-[calc(100vh-400px)]">
        {fileData && !isLoadingData ? (
          <div className="space-y-3 pb-2">
            {fileData.decks.map((deck) => (
              <div key={deck.id}>
                <h3 className="mb-1 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  {deck.title}
                </h3>
                <div className="space-y-0.5">
                  {deck.cards.map((card) => {
                    const isSelected = selectedCardIds.has(card.id);
                    return (
                      <motion.button
                        key={card.id}
                        type="button"
                        className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-muted/60 ${
                          isSelected ? 'bg-muted/40' : ''
                        }`}
                        onClick={() => toggleCardSelection(card.id)}
                        whileHover={{ x: 2 }}
                        transition={{ duration: 0.15 }}
                      >
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={() => toggleCardSelection(card.id)}
                          onClick={(e) => e.stopPropagation()}
                          className="shrink-0"
                        />
                        <span className="flex-1 truncate text-sm">
                          {card.question.length > 60
                            ? card.question.slice(0, 60) + '...'
                            : card.question}
                        </span>
                        {card.tag && (
                          <Badge
                            variant="secondary"
                            className={`ml-auto shrink-0 text-[10px] px-1.5 py-0 ${tagColor(card.tag)}`}
                          >
                            {card.tag}
                          </Badge>
                        )}
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        ) : !isLoadingData ? (
          <div className="flex flex-col items-center justify-center py-8 text-center text-muted-foreground">
            <FileText className="mb-2 h-8 w-8 opacity-40" />
            <p className="text-xs">Select a file to view cards</p>
          </div>
        ) : null}
      </ScrollArea>

      <Separator className="mx-4" />

      {/* ---- Bulk Actions (sticky bottom) ---- */}
      <div className="px-4 py-3 space-y-2">
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="flex-1 text-xs"
            onClick={selectAllCards}
            disabled={!fileData || isGenerating}
          >
            <CheckSquare className="mr-1 h-3 w-3" />
            Select All
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="flex-1 text-xs"
            onClick={deselectAllCards}
            disabled={selectedCount === 0 || isGenerating}
          >
            <Square className="mr-1 h-3 w-3" />
            Deselect All
          </Button>
        </div>
        <p className="text-center text-xs text-muted-foreground">
          {selectedCount} card{selectedCount !== 1 ? 's' : ''} selected
        </p>
      </div>

      {/* ---- Generate Button (sticky bottom) ---- */}
      <div className="px-4 pb-4">
        <Button
          className="w-full bg-gradient-to-r from-rose-500 via-pink-500 to-orange-500 text-white shadow-lg hover:opacity-90 transition-opacity"
          size="lg"
          disabled={selectedCount === 0 || isGenerating}
          onClick={startGeneration}
        >
          {isGenerating ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Sparkles className="mr-2 h-4 w-4" />
              Generate {selectedCount > 0 ? selectedCount : ''} Card{selectedCount !== 1 ? 's' : ''}
            </>
          )}
        </Button>
      </div>
    </motion.aside>
  );
}
