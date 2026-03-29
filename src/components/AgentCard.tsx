import { motion } from 'framer-motion';
import type { ReactNode } from 'react';
import type { AgentStatus } from '@/types/medical';
import { StatusIndicator } from './StatusIndicator';

interface AgentCardProps {
  step: number;
  title: string;
  subtitle: string;
  status: AgentStatus;
  children: ReactNode;
}

export function AgentCard({ step, title, subtitle, status, children }: AgentCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.2, 0, 0, 1], delay: step * 0.1 }}
      className="surface-card rounded-xl flex flex-col min-w-0"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-border/50">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center justify-center h-6 w-6 rounded-md bg-primary/10 text-primary text-xs font-semibold shrink-0">
            {step}
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-foreground truncate">{title}</h3>
            <p className="text-xs text-muted-foreground truncate">{subtitle}</p>
          </div>
        </div>
        <StatusIndicator status={status} label={status} />
      </div>

      {/* Content */}
      <div className="flex-1 p-5 overflow-auto">
        {status === 'thinking' ? (
          <div className="space-y-3">
            <div className="shimmer h-4 rounded w-3/4" />
            <div className="shimmer h-4 rounded w-1/2" />
            <div className="shimmer h-4 rounded w-5/6" />
            <div className="shimmer h-4 rounded w-2/3" />
          </div>
        ) : (
          children
        )}
      </div>
    </motion.div>
  );
}
