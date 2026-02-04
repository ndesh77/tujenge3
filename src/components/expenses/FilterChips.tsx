import { motion } from 'framer-motion';
import { X, Filter } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ExpenseCategory, ConstructionPhase } from '@/types/expense';
import { useCustomCategories } from '@/hooks/useCustomCategories';
import { useCustomPhases } from '@/hooks/useCustomPhases';
import { cn } from '@/lib/utils';

interface FilterChipsProps {
  selectedCategories: ExpenseCategory[];
  selectedPhases: ConstructionPhase[];
  onCategoryToggle: (category: ExpenseCategory) => void;
  onPhaseToggle: (phase: ConstructionPhase) => void;
  onClearAll: () => void;
}

export function FilterChips({
  selectedCategories,
  selectedPhases,
  onCategoryToggle,
  onPhaseToggle,
  onClearAll,
}: FilterChipsProps) {
  const { categoryNames } = useCustomCategories();
  const { phaseNames } = useCustomPhases();

  const hasActiveFilters = selectedCategories.length > 0 || selectedPhases.length > 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4"
    >
      {/* Active Filters Summary */}
      {hasActiveFilters && (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-medium text-muted-foreground">Active:</span>
          {selectedCategories.map((cat) => (
            <Badge
              key={cat}
              variant="secondary"
              className="bg-primary/20 text-primary hover:bg-primary/30 cursor-pointer gap-1 pr-1"
              onClick={() => onCategoryToggle(cat)}
            >
              {cat}
              <X className="h-3 w-3" />
            </Badge>
          ))}
          {selectedPhases.map((phase) => (
            <Badge
              key={phase}
              variant="secondary"
              className="bg-accent/50 text-accent-foreground hover:bg-accent/70 cursor-pointer gap-1 pr-1"
              onClick={() => onPhaseToggle(phase)}
            >
              {phase}
              <X className="h-3 w-3" />
            </Badge>
          ))}
          <Button
            variant="ghost"
            size="sm"
            onClick={onClearAll}
            className="h-6 px-2 text-xs text-muted-foreground hover:text-destructive"
          >
            Clear all
          </Button>
        </div>
      )}

      {/* Category Chips */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <Filter className="h-3.5 w-3.5 text-primary" />
          <span className="text-xs font-semibold text-foreground uppercase tracking-wide">Categories</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {categoryNames.map((category) => {
            const isSelected = selectedCategories.includes(category);
            return (
              <motion.button
                key={category}
                whileTap={{ scale: 0.95 }}
                onClick={() => onCategoryToggle(category)}
                className={cn(
                  "px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200",
                  "border hover:shadow-sm",
                  isSelected
                    ? "bg-primary text-primary-foreground border-primary shadow-md"
                    : "bg-card text-muted-foreground border-border hover:border-primary/50 hover:text-foreground"
                )}
              >
                {category}
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Phase Chips */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <Filter className="h-3.5 w-3.5 text-accent-foreground" />
          <span className="text-xs font-semibold text-foreground uppercase tracking-wide">Phases</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {phaseNames.map((phase) => {
            const isSelected = selectedPhases.includes(phase);
            return (
              <motion.button
                key={phase}
                whileTap={{ scale: 0.95 }}
                onClick={() => onPhaseToggle(phase)}
                className={cn(
                  "px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200",
                  "border hover:shadow-sm",
                  isSelected
                    ? "bg-accent text-accent-foreground border-accent shadow-md"
                    : "bg-card text-muted-foreground border-border hover:border-accent/50 hover:text-foreground"
                )}
              >
                {phase}
              </motion.button>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}
