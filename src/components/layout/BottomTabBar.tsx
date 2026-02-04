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
      {/* Subtle top shadow for depth */}
      <div className="absolute inset-x-0 -top-3 h-3 bg-gradient-to-t from-black/10 to-transparent pointer-events-none" />
      
      {/* Softer colored background */}
      <div className="absolute inset-0 bg-gradient-to-t from-primary/80 to-primary/65 backdrop-blur-lg border-t border-primary-foreground/10" />
      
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
                  : 'text-primary-foreground/50 hover:text-primary-foreground/80'
              )}
            >
              {isActive && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute inset-0 bg-primary-foreground/15 rounded-xl"
                  transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}
                />
              )}
              <motion.div
                animate={isActive ? { 
                  scale: [1, 1.15, 1],
                } : { scale: 1 }}
                transition={{ 
                  duration: 0.4, 
                  ease: "easeInOut",
                  times: [0, 0.5, 1]
                }}
                className="relative z-10"
              >
                <Icon className="h-5 w-5" />
              </motion.div>
              <span className={cn(
                'text-xs font-medium relative z-10',
                isActive && 'font-semibold'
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
