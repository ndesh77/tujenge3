import { motion } from 'framer-motion';
import { Calendar, CalendarDays } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { format, subDays, startOfWeek, startOfMonth, startOfYear, endOfWeek, endOfMonth } from 'date-fns';

interface DateRangePresetsProps {
  onSelect: (from: string, to: string, label: string) => void;
  activePreset?: string;
}

const presets = [
  { 
    label: 'Today', 
    getRange: () => {
      const today = format(new Date(), 'yyyy-MM-dd');
      return { from: today, to: today };
    }
  },
  { 
    label: 'This Week', 
    getRange: () => ({
      from: format(startOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd'),
      to: format(endOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd'),
    })
  },
  { 
    label: 'This Month', 
    getRange: () => ({
      from: format(startOfMonth(new Date()), 'yyyy-MM-dd'),
      to: format(endOfMonth(new Date()), 'yyyy-MM-dd'),
    })
  },
  { 
    label: 'Last 30 Days', 
    getRange: () => ({
      from: format(subDays(new Date(), 30), 'yyyy-MM-dd'),
      to: format(new Date(), 'yyyy-MM-dd'),
    })
  },
  { 
    label: 'Last 90 Days', 
    getRange: () => ({
      from: format(subDays(new Date(), 90), 'yyyy-MM-dd'),
      to: format(new Date(), 'yyyy-MM-dd'),
    })
  },
  { 
    label: 'This Year', 
    getRange: () => ({
      from: format(startOfYear(new Date()), 'yyyy-MM-dd'),
      to: format(new Date(), 'yyyy-MM-dd'),
    })
  },
  { 
    label: 'All Time', 
    getRange: () => ({
      from: '',
      to: '',
    })
  },
];

export function DateRangePresets({ onSelect, activePreset }: DateRangePresetsProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="mb-4"
    >
      <div className="flex items-center gap-2 mb-3">
        <CalendarDays className="h-4 w-4 text-primary" />
        <span className="text-sm font-medium text-foreground">Quick Filters</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {presets.map((preset) => {
          const isActive = activePreset === preset.label;
          return (
            <Button
              key={preset.label}
              variant="outline"
              size="sm"
              onClick={() => {
                const range = preset.getRange();
                onSelect(range.from, range.to, preset.label);
              }}
              className={cn(
                "h-8 text-xs font-medium rounded-full transition-all",
                isActive 
                  ? "bg-primary text-primary-foreground border-primary hover:bg-primary/90" 
                  : "hover:border-primary/50"
              )}
            >
              {preset.label}
            </Button>
          );
        })}
      </div>
    </motion.div>
  );
}
