import { motion } from 'framer-motion';
import { Label } from '@/components/ui/label';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MaterialsSubcategoryProps {
  value: string;
  onChange: (value: string) => void;
  subcategories: string[];
}

export function MaterialsSubcategory({ value, onChange, subcategories }: MaterialsSubcategoryProps) {
  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.2 }}
      className="card-elevated p-6 border-l-4 border-l-primary"
    >
      <Label className="text-sm font-medium text-foreground mb-4 block">
        Material Type
      </Label>

      <div className="flex flex-wrap gap-2">
        {subcategories.map((subcategory) => {
          const isSelected = value === subcategory;
          return (
            <button
              key={subcategory}
              type="button"
              onClick={() => onChange(subcategory)}
              className={cn(
                "flex items-center gap-2 px-3 py-2 rounded-lg border-2 transition-all duration-200",
                "text-sm font-medium whitespace-nowrap",
                isSelected
                  ? "border-primary bg-primary/15 text-primary shadow-sm"
                  : "border-border bg-card text-foreground hover:border-primary/50 hover:bg-muted/50"
              )}
            >
              <div
                className={cn(
                  "h-3.5 w-3.5 rounded-sm border-2 flex items-center justify-center transition-all",
                  isSelected
                    ? "border-primary bg-primary"
                    : "border-muted-foreground/40 bg-transparent"
                )}
              >
                {isSelected && <Check className="h-2.5 w-2.5 text-primary-foreground" />}
              </div>
              <span>{subcategory}</span>
            </button>
          );
        })}
      </div>
    </motion.div>
  );
}
