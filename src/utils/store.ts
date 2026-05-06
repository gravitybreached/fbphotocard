// ============================================================================
// PhotoCard Store — Zustand State Management
// Central store for the PhotoCard Builder application.
// ============================================================================

import { create } from 'zustand';
import type { Palette, PaletteMode, ThemeMode } from './colorEngine';
import type { CardLayout, CardData, CardConfig } from './layoutEngine';
import { renderCard, renderBatch } from './layoutEngine';
import { generatePalette, CURATED_PALETTES } from './colorEngine';
import { iconStore } from './iconEngine';

// ---------------------------------------------------------------------------
// Supporting Types
// ---------------------------------------------------------------------------

export interface R2File {
  key: string;
  label: string;
  size: number;
  lastModified?: string;
}

export interface FileData {
  decks: Deck[];
}

export interface Deck {
  id: number;
  title: string;
  accessibility: string;
  cards: CardData[];
}

export interface GeneratedCard {
  id: string;
  dataUrl: string; // PNG data URL
  filename: string;
  cardData: CardData;
}

// ---------------------------------------------------------------------------
// Store Interface
// ---------------------------------------------------------------------------

interface PhotoCardStore {
  // --- Data State ---
  availableFiles: R2File[];
  selectedFileKey: string | null;
  fileData: FileData | null;
  isLoadingFiles: boolean;
  isLoadingData: boolean;

  // --- Card Selection ---
  selectedCardIds: Set<string>;
  selectAll: boolean;

  // --- Configuration ---
  layout: CardLayout;
  theme: ThemeMode;
  palette: Palette | null;
  paletteMode: PaletteMode;
  brand: string;
  showAnswer: boolean;
  iconCount: number;

  // --- Icons ---
  iconIndex: Record<string, string> | null;
  svgBackgrounds: { light: string; dark: string } | null;

  // --- Generation ---
  isGenerating: boolean;
  generationProgress: { completed: number; total: number };
  generatedCards: GeneratedCard[];

  // --- UI ---
  sidebarCollapsed: boolean;
  previewCardId: string | null;
  activeTab: 'cards' | 'preview' | 'settings';

  // --- Actions ---
  fetchFiles: () => Promise<void>;
  selectFile: (key: string) => Promise<void>;
  toggleCardSelection: (cardId: string) => void;
  selectAllCards: () => void;
  deselectAllCards: () => void;
  setLayout: (layout: CardLayout) => void;
  setTheme: (theme: ThemeMode) => void;
  setPalette: (palette: Palette) => void;
  setPaletteMode: (mode: PaletteMode) => void;
  setBrand: (brand: string) => void;
  setShowAnswer: (show: boolean) => void;
  setIconCount: (count: number) => void;
  toggleSidebar: () => void;
  setPreviewCard: (cardId: string | null) => void;
  setActiveTab: (tab: 'cards' | 'preview' | 'settings') => void;
  fetchIcons: () => Promise<void>;
  fetchBackgrounds: () => Promise<void>;
  randomizePalette: () => void;
  startGeneration: () => Promise<void>;
  resetGeneration: () => void;
}

// ---------------------------------------------------------------------------
// Store Implementation
// ---------------------------------------------------------------------------

export const usePhotoCardStore = create<PhotoCardStore>()((set, get) => ({
  // --- Data State ---
  availableFiles: [],
  selectedFileKey: null,
  fileData: null,
  isLoadingFiles: false,
  isLoadingData: false,

  // --- Card Selection ---
  selectedCardIds: new Set<string>(),
  selectAll: false,

  // --- Configuration ---
  layout: 'vertical',
  theme: 'light',
  palette: null,
  paletteMode: 'analogous',
  brand: 'MUKTIBEG',
  showAnswer: false,
  iconCount: 4,

  // --- Icons ---
  iconIndex: null,
  svgBackgrounds: null,

  // --- Generation ---
  isGenerating: false,
  generationProgress: { completed: 0, total: 0 },
  generatedCards: [],

  // --- UI ---
  sidebarCollapsed: false,
  previewCardId: null,
  activeTab: 'cards',

  // =========================================================================
  // Actions
  // =========================================================================

  // --- Fetch available R2 files ---
  fetchFiles: async () => {
    set({ isLoadingFiles: true });
    try {
      const res = await fetch('/api/r2/files');
      if (!res.ok) throw new Error(`Failed to fetch files: ${res.status}`);
      const json = await res.json();
      set({ availableFiles: json.files ?? [], isLoadingFiles: false });
    } catch (error) {
      console.error('fetchFiles error:', error);
      set({ isLoadingFiles: false });
    }
  },

  // --- Select a file and load its data ---
  selectFile: async (key: string) => {
    set({ isLoadingData: true, selectedFileKey: key });
    try {
      const res = await fetch(`/api/r2/data?key=${encodeURIComponent(key)}`);
      if (!res.ok) throw new Error(`Failed to fetch data: ${res.status}`);
      const json = await res.json();
      set({
        fileData: json.data ?? null,
        isLoadingData: false,
        // Reset card selection when file changes
        selectedCardIds: new Set<string>(),
        selectAll: false,
      });
    } catch (error) {
      console.error('selectFile error:', error);
      set({ isLoadingData: false });
    }
  },

  // --- Toggle a card in/out of the selection ---
  toggleCardSelection: (cardId: string) => {
    const { selectedCardIds, fileData } = get();
    const next = new Set(selectedCardIds);

    if (next.has(cardId)) {
      next.delete(cardId);
    } else {
      next.add(cardId);
    }

    // Determine whether all cards are now selected
    const allCardIds = fileData?.decks.flatMap((d) => d.cards.map((c) => c.id)) ?? [];
    const isAllSelected = allCardIds.length > 0 && allCardIds.every((id) => next.has(id));

    set({ selectedCardIds: next, selectAll: isAllSelected });
  },

  // --- Select all cards across all decks ---
  selectAllCards: () => {
    const { fileData } = get();
    const allCardIds = fileData?.decks.flatMap((d) => d.cards.map((c) => c.id)) ?? [];
    set({ selectedCardIds: new Set(allCardIds), selectAll: true });
  },

  // --- Deselect all cards ---
  deselectAllCards: () => {
    set({ selectedCardIds: new Set<string>(), selectAll: false });
  },

  // --- Simple setters ---
  setLayout: (layout: CardLayout) => set({ layout }),
  setTheme: (theme: ThemeMode) => set({ theme }),
  setPalette: (palette: Palette) => set({ palette }),
  setPaletteMode: (mode: PaletteMode) => set({ paletteMode: mode }),
  setBrand: (brand: string) => set({ brand }),
  setShowAnswer: (show: boolean) => set({ showAnswer: show }),
  setIconCount: (count: number) => set({ iconCount: count }),
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setPreviewCard: (cardId: string | null) => set({ previewCardId: cardId }),
  setActiveTab: (tab: 'cards' | 'preview' | 'settings') => set({ activeTab: tab }),

  // --- Fetch icon index from R2 ---
  fetchIcons: async () => {
    try {
      const res = await fetch('/api/r2/icons');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const index: Record<string, string> = json.data ?? {};

      if (Object.keys(index).length === 0) {
        console.warn('fetchIcons: icon index loaded but is empty — check R2 key path.');
      }

      set({ iconIndex: index });

      // Also load into the singleton icon store for canvas rendering
      iconStore.loadFromIndex(index);
    } catch (error) {
      console.error('fetchIcons error — cards will render without icons:', error);
    }
  },

  // --- Fetch SVG background overlays ---
  fetchBackgrounds: async () => {
    try {
      const res = await fetch('/api/r2/backgrounds');
      if (!res.ok) {
        // Non-fatal: backgrounds are decorative. Log and continue.
        console.warn(`fetchBackgrounds: HTTP ${res.status} — backgrounds will be skipped.`);
        return;
      }
      const json = await res.json();
      set({ svgBackgrounds: json.backgrounds ?? null });
    } catch (error) {
      // Non-fatal: network error or R2 key missing — app works without backgrounds
      console.warn('fetchBackgrounds: failed, backgrounds will be disabled.', error);
    }
  },

  // --- Generate a new random palette ---
  randomizePalette: () => {
    const { paletteMode } = get();
    const palette = generatePalette(paletteMode);
    set({ palette });
  },

  // --- Start batch card generation ---
  startGeneration: async () => {
    const state = get();

    if (state.isGenerating) return;
    if (!state.fileData) return;

    // Ensure we have a palette — generate one if missing
    let palette = state.palette;
    if (!palette) {
      palette = generatePalette(state.paletteMode);
      set({ palette });
    }

    // Collect all selected cards from all decks
    const allCards: CardData[] = state.fileData.decks.flatMap((d) => d.cards);
    const selectedCards = allCards.filter((c) => state.selectedCardIds.has(c.id));

    if (selectedCards.length === 0) return;

    // Build the CardConfig from current store state
    const config: CardConfig = {
      layout: state.layout,
      theme: state.theme,
      palette,
      brand: state.brand,
      showAnswer: state.showAnswer,
      iconCount: state.iconCount,
    };

    // Prepare icon data (pass full index to renderBatch)
    const iconData = state.iconIndex ?? {};

    // Prepare SVG background data URI based on current theme
    const svgBg = state.svgBackgrounds
      ? state.theme === 'dark'
        ? state.svgBackgrounds.dark
        : state.svgBackgrounds.light
      : undefined;

    set({
      isGenerating: true,
      generationProgress: { completed: 0, total: selectedCards.length },
      generatedCards: [],
    });

    try {
      // Build render items
      const items = selectedCards.map((cardData) => ({
        data: cardData,
        config,
      }));

      // Render in batches with progress updates
      const results = await renderBatch(
        items,
        iconData,
        svgBg,
        (completed, total) => {
          set({ generationProgress: { completed, total } });
        },
      );

      // Convert render results to GeneratedCard[], uploading each to R2
      const generatedCards: GeneratedCard[] = [];

      for (const result of results) {
        // Match by exact id segment: filename ends with `_${id}.png`
        const cardData = selectedCards.find((c) => result.filename.endsWith(`_${c.id}.png`));

        generatedCards.push({
          id: cardData?.id ?? result.filename,
          dataUrl: result.dataUrl,
          filename: result.filename,
          cardData: cardData ?? {
            id: result.filename,
            question: '',
          },
        });

        // Upload to R2 in the background (non-blocking)
        try {
          // Extract base64 data from data URL
          const base64Match = result.dataUrl.match(/^data:image\/png;base64,(.+)$/);
          if (base64Match?.[1]) {
            fetch('/api/r2/upload', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                filename: result.filename,
                imageData: base64Match[1],
              }),
            }).catch((err) => {
              console.warn(`Failed to upload ${result.filename}:`, err);
            });
          }
        } catch (uploadError) {
          console.warn(`Upload error for ${result.filename}:`, uploadError);
        }
      }

      set({
        generatedCards,
        isGenerating: false,
        generationProgress: {
          completed: selectedCards.length,
          total: selectedCards.length,
        },
      });
    } catch (error) {
      console.error('startGeneration error:', error);
      set({ isGenerating: false });
    }
  },

  // --- Clear generation results ---
  resetGeneration: () => {
    set({
      generatedCards: [],
      generationProgress: { completed: 0, total: 0 },
    });
  },
}));
