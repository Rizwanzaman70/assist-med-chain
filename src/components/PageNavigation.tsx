/**
 * Page Navigation - Tab-based navigation between agents
 * Shows one agent at a time with navigation tabs
 */

import { Activity, Shield, FileText, Play, Stethoscope } from 'lucide-react';
import { Button } from './ui/button';

export type AgentPage = 'intel' | 'hypothesis' | 'safety' | 'scribe' | 'action';

interface PageNavigationProps {
  currentPage: AgentPage;
  onChangePage: (page: AgentPage) => void;
  agentStatuses: Record<AgentPage, 'idle' | 'thinking' | 'complete' | 'error'>;
}

const PAGES = [
  { id: 'intel' as AgentPage, label: 'Patient Intel', icon: Activity },
  { id: 'hypothesis' as AgentPage, label: 'Hypothesis Engine', icon: Stethoscope },
  { id: 'safety' as AgentPage, label: 'Safety Guardian', icon: Shield },
  { id: 'scribe' as AgentPage, label: 'Ambient Scribe', icon: FileText },
  { id: 'action' as AgentPage, label: 'Action Agent', icon: Play },
];

export function PageNavigation({ currentPage, onChangePage, agentStatuses }: PageNavigationProps) {
  return (
    <div className="border-b bg-background">
      <div className="flex items-center gap-2 px-4 py-2 overflow-x-auto">
        {PAGES.map((page) => {
          const Icon = page.icon;
          const status = agentStatuses[page.id];
          const isActive = currentPage === page.id;

          return (
            <Button
              key={page.id}
              variant={isActive ? 'default' : 'ghost'}
              size="sm"
              onClick={() => onChangePage(page.id)}
              className="relative"
            >
              <Icon className="w-4 h-4 mr-2" />
              {page.label}
              
              {/* Status Indicator */}
              {status !== 'idle' && (
                <span className={`ml-2 w-2 h-2 rounded-full ${
                  status === 'thinking' ? 'bg-blue-500 animate-pulse' :
                  status === 'complete' ? 'bg-green-500' :
                  status === 'error' ? 'bg-red-500' : ''
                }`} />
              )}
            </Button>
          );
        })}
      </div>
    </div>
  );
}
