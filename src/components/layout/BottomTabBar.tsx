import { motion } from 'framer-motion';
import { LayoutDashboard, Zap, Settings, Images } from 'lucide-react';
import { cn } from '@/lib/utils';

export type TabType = 'dashboard' | 'quick' | 'gallery' | 'settings';

interface BottomTabBarProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
}

export function BottomTabBar({ activeTab, onTabChange }: BottomTabBarProps) {
  const tabs = [
    { id: 'quick' as TabType, label: 'Add', icon: Zap },
    { id: 'dashboard' as TabType, label: 'Dashboard', icon: LayoutDashboard },
    { id: 'gallery' as TabType, label: 'Gallery', icon: Images },
    { id: 'settings' as TabType, label: 'Settings', icon: Settings },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 safe-area-pb">
      {/* Deep shadow for depth */}
      <div className="absolute inset-x-0 -top-6 h-6 bg-gradient-to-t from-black/20 to-transparent pointer-events-none" />
      
      {/* Black background with enhanced shadow */}
      <div 
        className="absolute inset-0 bg-gradient-to-t from-gray-900 to-gray-800 backdrop-blur-lg border-t border-white/10"
        style={{ boxShadow: '0 -4px 30px rgba(0, 0, 0, 0.35)' }}
      />
      
      <nav className="relative flex items-center justify-around h-18 max-w-lg mx-auto px-6 py-2">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;

          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={cn(
                'relative flex flex-col items-center justify-center gap-1 px-5 py-3 rounded-2xl transition-all duration-200',
                isActive 
                  ? 'text-white' 
                  : 'text-gray-400 hover:text-gray-200'
              )}
            >
              {isActive && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute inset-0 bg-gradient-to-r from-primary to-secondary rounded-2xl opacity-90"
                  transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}
                />
              )}
              <motion.div
                animate={isActive ? { 
                  scale: [1, 1.2, 1],
                } : { scale: 1 }}
                transition={{ 
                  duration: 0.4, 
                  ease: "easeInOut",
                  times: [0, 0.5, 1]
                }}
                className="relative z-10"
              >
                <Icon className="h-6 w-6" />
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
