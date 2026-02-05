import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Check, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface PhaseSelectorProps {
  phases: string[];
  value: string;
  onChange: (value: string) => void;
  onAdd: (name: string) => Promise<boolean>;
  isLoading?: boolean;
}

export function PhaseSelector({
  phases,
  value,
  onChange,
  onAdd,
  isLoading,
}: PhaseSelectorProps) {
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [newName, setNewName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleAdd = async () => {
    if (!newName.trim()) return;
    setIsSubmitting(true);
    const success = await onAdd(newName.trim());
    if (success) {
      onChange(newName.trim());
      setNewName('');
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
          {phases.map((phase) => {
            const isSelected = value === phase;
            return (
              <motion.button
                key={phase}
                type="button"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                onClick={() => onChange(isSelected ? '' : phase)}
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
                <span>{phase}</span>
              </motion.button>
            );
          })}
        </AnimatePresence>

        {/* Add New Button */}
        <motion.button
          type="button"
          onClick={() => {
            setNewName('');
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
          <span>Add Phase</span>
        </motion.button>
      </div>

      {/* Add Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Construction Phase</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <Input
              placeholder="e.g., Roofing, Finishing, Interiors..."
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
              autoFocus
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowAddDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleAdd} disabled={!newName.trim() || isSubmitting}>
                {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Add'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}