import { motion, AnimatePresence } from 'framer-motion';
import type { DrugInteraction } from '@/types/medical';

interface AlertBannerProps {
  interactions: DrugInteraction[];
}

export function AlertBanner({ interactions }: AlertBannerProps) {
  const dangerous = interactions.filter((i) => i.severity === 'dangerous');
  if (dangerous.length === 0) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: -60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: -60, opacity: 0 }}
        transition={{ duration: 0.3, ease: [0.2, 0, 0, 1] }}
        className="alert-banner rounded-lg px-4 py-3 flex items-center gap-3"
      >
        <motion.div
          animate={{ scale: [1, 1.2, 1] }}
          transition={{ repeat: Infinity, duration: 1.5 }}
          className="h-3 w-3 rounded-full bg-destructive shadow-[0_0_12px_rgba(239,68,68,0.6)] shrink-0"
        />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-destructive">
            CRITICAL: {dangerous.map((d) => `${d.drug.toUpperCase()} + ${d.interactsWith.toUpperCase()} INTERACTION`).join(' | ')}
          </p>
          <p className="text-xs text-destructive/80 mt-0.5">
            {dangerous[0].description}
          </p>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
