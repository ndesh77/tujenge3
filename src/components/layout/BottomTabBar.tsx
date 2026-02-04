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
    <div className="fixed bottom-0 left-0 right-0 z-50 safe-area-pb">
      {/* Colored background with gradient */}
      <div className="absolute inset-0 bg-gradient-to-t from-primary/95 to-primary/85 backdrop-blur-lg" />
      <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-transparent to-primary/10" />
      
      <nav className="relative flex items-center justify-around h-16 max-w-lg mx-auto px-4">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;

          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={cn(
                'relative flex flex-col items-center justify-center gap-1 px-6 py-2 rounded-xl transition-all duration-200',
                isActive 
                  ? 'text-primary-foreground' 
                  : 'text-primary-foreground/60 hover:text-primary-foreground/90'
              )}
            >
              {isActive && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute inset-0 bg-primary-foreground/20 rounded-xl shadow-lg"
                  transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}
                />
              )}
              <Icon className={cn(
                'h-5 w-5 relative z-10 transition-transform',
                isActive && 'scale-110'
              )} />
              <span className={cn(
                'text-xs font-semibold relative z-10',
                isActive && 'font-bold'
              )}>
                {tab.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
