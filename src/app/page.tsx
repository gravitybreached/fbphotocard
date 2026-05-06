'use client';

import { useEffect } from 'react';
import { usePhotoCardStore } from '@/utils/store';
import { Sidebar } from '@/components/photocard/Sidebar';
import { ControlBar } from '@/components/photocard/ControlBar';
import { CardGrid } from '@/components/photocard/CardGrid';
import { PreviewModal } from '@/components/photocard/PreviewModal';
import { GenerationProgress } from '@/components/photocard/GenerationProgress';
import { motion, AnimatePresence } from 'framer-motion';

export default function Home() {
  const {
    sidebarCollapsed,
    isGenerating,
    fetchFiles,
    fetchIcons,
    fetchBackgrounds,
  } = usePhotoCardStore();

  // Load initial data on mount
  useEffect(() => {
    fetchFiles();
    fetchIcons();
    fetchBackgrounds();
  }, [fetchFiles, fetchIcons, fetchBackgrounds]);

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* ─── Sidebar ─── */}
      <Sidebar />

      {/* ─── Main Content ─── */}
      <motion.div
        className="flex-1 flex flex-col min-w-0 overflow-hidden"
        layout
        transition={{ duration: 0.3, ease: 'easeInOut' }}
      >
        {/* ─── Control Bar ─── */}
        <ControlBar />

        {/* ─── Generation Progress ─── */}
        <AnimatePresence>
          {isGenerating && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="overflow-hidden"
            >
              <GenerationProgress />
            </motion.div>
          )}
        </AnimatePresence>

        {/* ─── Card Grid ─── */}
        <div className="flex-1 overflow-y-auto">
          <CardGrid />
        </div>
      </motion.div>

      {/* ─── Preview Modal ─── */}
      <PreviewModal />
    </div>
  );
}
