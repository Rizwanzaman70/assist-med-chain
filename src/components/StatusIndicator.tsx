import { motion } from 'framer-motion';
import type { AgentStatus } from '@/types/medical';

interface StatusIndicatorProps {
  status: AgentStatus;
  label?: string;
}

export function StatusIndicator({ status, label }: StatusIndicatorProps) {
  return (
    <div className="flex items-center gap-2">
      {status === 'idle' && (
        <div className="h-2 w-2 rounded-full bg-muted-foreground/40" />
      )}
      {status === 'thinking' && (
        <motion.div
          animate={{ opacity: [0.4, 1, 0.4] }}
          transition={{ repeat: Infinity, duration: 1.5, ease: 'easeInOut' }}
          className="h-2 w-2 rounded-full bg-primary shadow-[0_0_8px_rgba(45,212,191,0.6)]"
        />
      )}
      {status === 'complete' && (
        <div className="h-2 w-2 rounded-full bg-primary" />
      )}
      {status === 'error' && (
        <div className="h-2 w-2 rounded-full bg-destructive" />
      )}
      {label && (
        <span className="text-xs text-muted-foreground capitalize">{label || status}</span>
      )}
    </div>
  );
}
