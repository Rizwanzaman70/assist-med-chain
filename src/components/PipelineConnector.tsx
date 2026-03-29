import { motion } from 'framer-motion';

interface PipelineConnectorProps {
  active: boolean;
}

export function PipelineConnector({ active }: PipelineConnectorProps) {
  return (
    <div className="flex items-center justify-center w-8 shrink-0 self-stretch">
      <svg className="h-full w-8" preserveAspectRatio="none">
        <motion.line
          x1="4"
          y1="50%"
          x2="28"
          y2="50%"
          stroke={active ? 'hsl(171, 66%, 50%)' : 'hsl(215, 20%, 20%)'}
          strokeWidth="2"
          strokeDasharray="4 4"
          initial={{ strokeDashoffset: 20 }}
          animate={active ? { strokeDashoffset: 0 } : {}}
          transition={active ? { repeat: Infinity, duration: 1, ease: 'linear' } : {}}
        />
      </svg>
    </div>
  );
}
