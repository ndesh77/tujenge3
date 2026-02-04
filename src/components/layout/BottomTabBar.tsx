import { motion } from 'framer-motion';
import { LayoutDashboard, PlusCircle, Settings, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';

export type TabType = 'dashboard' | 'add' | 'quick' | 'settings';

interface BottomTabBarProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
}

export function BottomTabBar({ activeTab, onTabChange }: BottomTabBarProps) {
  const tabs = [
    { id: 'add' as TabType, label: 'Record', icon: PlusCircle },
    { id: 'quick' as TabType, label: 'Quick', icon: Zap },
    { id: 'dashboard' as TabType, label: 'Dashboard', icon: LayoutDashboard },
    { id: 'settings' as TabType, label: 'Settings', icon: Settings },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-card/95 backdrop-blur-lg border-t border-border safe-area-pb">
      <nav className="flex items-center justify-around h-16 max-w-lg mx-auto px-4">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;

          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={cn(
                'relative flex flex-col items-center justify-center gap-1 px-6 py-2 rounded-xl transition-colors',
                isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {isActive && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute inset-0 bg-primary/10 rounded-xl"
                  transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}
                />
              )}
              <Icon className={cn('h-5 w-5 relative z-10', isActive && 'text-primary')} />
              <span className={cn('text-xs font-medium relative z-10', isActive && 'text-primary')}>
                {tab.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
