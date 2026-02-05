import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Check, Edit2, Trash2, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface PhaseItem {
  id: string;
  name: string;
  is_default: boolean;
}

interface PhaseSelectorProps {
  phases: string[];
  value: string;
  onChange: (value: string) => void;
  onAdd: (name: string) => Promise<boolean>;
  onUpdate?: (id: string, name: string) => Promise<boolean>;
  onDelete?: (id: string) => Promise<boolean>;
  isLoading?: boolean;
  /** Full phase objects for edit/delete */
  phaseObjects?: PhaseItem[];
}

export function PhaseSelector({
  phases,
  value,
  onChange,
  onAdd,
  onUpdate,
  onDelete,
  isLoading,
  phaseObjects = [],
}: PhaseSelectorProps) {
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [editingPhase, setEditingPhase] = useState<PhaseItem | null>(null);
  const [deletingPhase, setDeletingPhase] = useState<PhaseItem | null>(null);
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

  const handleEdit = async () => {
    if (!editingPhase || !newName.trim() || !onUpdate) return;
    setIsSubmitting(true);
    const success = await onUpdate(editingPhase.id, newName.trim());
    if (success) {
      if (value === editingPhase.name) onChange(newName.trim());
      setEditingPhase(null);
      setNewName('');
      setShowEditDialog(false);
    }
    setIsSubmitting(false);
  };

  const handleDelete = async () => {
    if (!deletingPhase || !onDelete) return;
    setIsSubmitting(true);
    const success = await onDelete(deletingPhase.id);
    if (success) {
      if (value === deletingPhase.name) onChange('');
      setDeletingPhase(null);
      setShowDeleteDialog(false);
    }
    setIsSubmitting(false);
  };

  const openEditDialog = (phase: PhaseItem, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingPhase(phase);
    setNewName(phase.name);
    setShowEditDialog(true);
  };

  const openDeleteDialog = (phase: PhaseItem, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeletingPhase(phase);
    setShowDeleteDialog(true);
  };

  const findPhaseObj = (name: string) => phaseObjects.find(p => p.name === name);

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
            const phaseObj = findPhaseObj(phase);
            return (
              <motion.div
                key={phase}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="relative group"
              >
                <button
                  type="button"
                  onClick={() => onChange(isSelected ? '' : phase)}
                  className={cn(
                    "flex items-center gap-2 px-3 py-2.5 rounded-xl border-2 transition-all duration-200",
                    "text-sm font-medium whitespace-nowrap",
                    phaseObj && (onUpdate || onDelete) ? "pr-16 group-hover:pr-16" : "",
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
                </button>

                {/* Edit/Delete buttons */}
                {phaseObj && (onUpdate || onDelete) && (
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    {onUpdate && (
                      <button
                        type="button"
                        onClick={(e) => openEditDialog(phaseObj, e)}
                        className="p-1.5 rounded-md hover:bg-muted transition-colors"
                        title="Edit phase"
                      >
                        <Edit2 className="h-3.5 w-3.5 text-muted-foreground" />
                      </button>
                    )}
                    {onDelete && (
                      <button
                        type="button"
                        onClick={(e) => openDeleteDialog(phaseObj, e)}
                        className="p-1.5 rounded-md hover:bg-destructive/10 transition-colors"
                        title="Delete phase"
                      >
                        <Trash2 className="h-3.5 w-3.5 text-destructive" />
                      </button>
                    )}
                  </div>
                )}
              </motion.div>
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

      {/* Edit Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Construction Phase</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <Input
              placeholder="Enter phase name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleEdit()}
              autoFocus
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowEditDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleEdit} disabled={!newName.trim() || isSubmitting}>
                {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Save'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Construction Phase</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{deletingPhase?.name}"? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={isSubmitting}
            >
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
