import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LucideIcon, ChevronDown, ChevronUp } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StatCardWithDetailsProps {
  title: string;
  value: string;
  subtitle?: string;
  icon: LucideIcon;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  delay?: number;
  details?: {
    label: string;
    value: string;
    subValue?: string;
  }[];
  accentColor?: 'blue' | 'purple' | 'green' | 'orange';
}

export function StatCardWithDetails({ 
  title, 
  value, 
  subtitle, 
  icon: Icon, 
  trend, 
  delay = 0,
  details,
  accentColor = 'blue'
}: StatCardWithDetailsProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const hasDetails = details && details.length > 0;

  const gradientStyles = {
    blue: 'linear-gradient(135deg, hsl(220 85% 50%) 0%, hsl(210 90% 65%) 100%)',
    purple: 'linear-gradient(135deg, hsl(270 70% 55%) 0%, hsl(265 70% 65%) 100%)',
    green: 'linear-gradient(135deg, hsl(160 60% 45%) 0%, hsl(160 55% 35%) 100%)',
    orange: 'linear-gradient(135deg, hsl(38 92% 50%) 0%, hsl(38 85% 40%) 100%)',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      className={cn(
        "stat-card group relative overflow-hidden transition-all duration-300",
        hasDetails && "cursor-pointer hover:shadow-lg"
      )}
      onClick={() => hasDetails && setIsExpanded(!isExpanded)}
    >
      {/* Decorative gradient corner */}
      <div 
        className="absolute -top-10 -right-10 w-24 h-24 rounded-full opacity-10" 
        style={{ background: gradientStyles[accentColor] }} 
      />
      
      <div className="flex items-start justify-between relative z-10">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{title}</p>
          <p className="mt-1.5 text-xl font-bold tracking-tight text-foreground truncate">{value}</p>
          {subtitle && (
            <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>
          )}
          {trend && (
            <div className={cn(
              "mt-1.5 inline-flex items-center gap-1 text-xs font-medium",
              trend.isPositive ? 'text-success' : 'text-destructive'
            )}>
              <span>{trend.isPositive ? '↑' : '↓'}</span>
              <span>{Math.abs(trend.value)}%</span>
            </div>
          )}
        </div>
        <div className="flex flex-col items-end gap-2">
          <div 
            className="flex h-10 w-10 items-center justify-center rounded-xl text-white transition-all duration-300 group-hover:scale-110"
            style={{ background: gradientStyles[accentColor] }}
          >
            <Icon className="h-5 w-5" />
          </div>
          {hasDetails && (
            <motion.div 
              animate={{ rotate: isExpanded ? 180 : 0 }}
              className="text-muted-foreground"
            >
              <ChevronDown className="h-4 w-4" />
            </motion.div>
          )}
        </div>
      </div>

      {/* Expandable Details */}
      <AnimatePresence>
        {isExpanded && details && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="pt-4 mt-4 border-t border-border space-y-2">
              {details.map((detail, idx) => (
                <div key={idx} className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">{detail.label}</span>
                  <div className="text-right">
                    <span className="text-sm font-semibold text-foreground">{detail.value}</span>
                    {detail.subValue && (
                      <span className="text-xs text-muted-foreground ml-1">({detail.subValue})</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
