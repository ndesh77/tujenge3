import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Check, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

// Parent categories for classification
export const PARENT_CATEGORIES = ['Materials', 'Labor', 'Transportation', 'Services', 'Other'];

// Default expense items with their parent categories
export const DEFAULT_EXPENSE_ITEMS: Array<{ name: string; parentCategory: string }> = [
  { name: 'Cement', parentCategory: 'Materials' },
  { name: 'Tank', parentCategory: 'Materials' },
  { name: 'Labor', parentCategory: 'Labor' },
];

interface ExpenseItemSelectorProps {
  items: string[];
  value: string;
  onChange: (value: string) => void;
  onAddItem: (name: string) => Promise<boolean>;
  isLoading?: boolean;
  /** Map of item name -> parent category for display */
  itemCategories?: Record<string, string>;
}

export function ExpenseItemSelector({
  items,
  value,
  onChange,
  onAddItem,
  isLoading,
  itemCategories = {},
}: ExpenseItemSelectorProps) {
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [newItemCategory, setNewItemCategory] = useState('Materials');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleAdd = async () => {
    if (!newItemName.trim()) return;
    setIsSubmitting(true);
    const success = await onAddItem(newItemName.trim());
    if (success) {
      onChange(newItemName.trim());
      setNewItemName('');
      setNewItemCategory('Materials');
      setShowAddDialog(false);
    }
    setIsSubmitting(false);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-4">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <AnimatePresence mode="popLayout">
          {items.map((item) => {
            const isSelected = value === item;
            const parentCat = itemCategories[item];
            return (
              <motion.button
                key={item}
                type="button"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                onClick={() => onChange(isSelected ? '' : item)}
                className={cn(
                  "flex items-center gap-2 px-3 py-2.5 rounded-xl border-2 transition-all duration-200",
                  "text-sm font-medium whitespace-nowrap",
                  isSelected
                    ? "border-primary bg-primary/10 text-primary shadow-sm"
                    : "border-border bg-card text-foreground hover:border-primary/50 hover:bg-muted/50"
                )}
              >
                <div
                  className={cn(
                    "h-4 w-4 rounded border-2 flex items-center justify-center transition-all",
                    isSelected
                      ? "border-primary bg-primary"
                      : "border-muted-foreground/40 bg-transparent"
                  )}
                >
                  {isSelected && <Check className="h-3 w-3 text-primary-foreground" />}
                </div>
                <span>{item}</span>
                {parentCat && (
                  <span className="text-xs text-muted-foreground">({parentCat})</span>
                )}
              </motion.button>
            );
          })}
        </AnimatePresence>

        {/* Add New Button */}
        <motion.button
          type="button"
          onClick={() => {
            setNewItemName('');
            setNewItemCategory('Materials');
            setShowAddDialog(true);
          }}
          className={cn(
            "flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 border-dashed transition-all duration-200",
            "text-sm font-medium whitespace-nowrap",
            "border-primary/30 text-primary hover:border-primary hover:bg-primary/5"
          )}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          <Plus className="h-4 w-4" />
          <span>Add Item</span>
        </motion.button>
      </div>

      {/* Add Item Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Expense Item</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div>
              <Label className="text-sm font-medium mb-1.5 block">Item Name</Label>
              <Input
                placeholder="e.g., Sand, Paint, Nails..."
                value={newItemName}
                onChange={(e) => setNewItemName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
                autoFocus
              />
            </div>
            <div>
              <Label className="text-sm font-medium mb-1.5 block">Category</Label>
              <Select value={newItemCategory} onValueChange={setNewItemCategory}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PARENT_CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground mt-1">
                Choose a category or add a custom one later
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowAddDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleAdd} disabled={!newItemName.trim() || isSubmitting}>
                {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Add'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}