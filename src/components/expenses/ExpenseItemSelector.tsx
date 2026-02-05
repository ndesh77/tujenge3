import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Check, Edit2, Trash2, Loader2 } from 'lucide-react';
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

// Parent categories for classification
export const PARENT_CATEGORIES = ['Materials', 'Labor'];

// Default expense items with their parent categories
export const DEFAULT_EXPENSE_ITEMS: Array<{ name: string; parentCategory: string }> = [
  { name: 'Cement', parentCategory: 'Materials' },
  { name: 'Labor', parentCategory: 'Labor' },
];

interface CategoryItem {
  id: string;
  name: string;
  is_default: boolean;
}

interface ExpenseItemSelectorProps {
  items: string[];
  value: string;
  onChange: (value: string) => void;
  onAddItem: (name: string) => Promise<boolean>;
  onUpdateItem?: (id: string, name: string) => Promise<boolean>;
  onDeleteItem?: (id: string) => Promise<boolean>;
  isLoading?: boolean;
  /** Map of item name -> parent category for display */
  itemCategories?: Record<string, string>;
  /** Full category objects for edit/delete */
  categoryObjects?: CategoryItem[];
}

export function ExpenseItemSelector({
  items,
  value,
  onChange,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  isLoading,
  itemCategories = {},
  categoryObjects = [],
}: ExpenseItemSelectorProps) {
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [editingItem, setEditingItem] = useState<CategoryItem | null>(null);
  const [deletingItem, setDeletingItem] = useState<CategoryItem | null>(null);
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

  const handleEdit = async () => {
    if (!editingItem || !newItemName.trim() || !onUpdateItem) return;
    setIsSubmitting(true);
    const success = await onUpdateItem(editingItem.id, newItemName.trim());
    if (success) {
      if (value === editingItem.name) onChange(newItemName.trim());
      setEditingItem(null);
      setNewItemName('');
      setShowEditDialog(false);
    }
    setIsSubmitting(false);
  };

  const handleDelete = async () => {
    if (!deletingItem || !onDeleteItem) return;
    setIsSubmitting(true);
    const success = await onDeleteItem(deletingItem.id);
    if (success) {
      if (value === deletingItem.name) onChange('');
      setDeletingItem(null);
      setShowDeleteDialog(false);
    }
    setIsSubmitting(false);
  };

  const openEditDialog = (item: CategoryItem, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingItem(item);
    setNewItemName(item.name);
    setShowEditDialog(true);
  };

  const openDeleteDialog = (item: CategoryItem, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeletingItem(item);
    setShowDeleteDialog(true);
  };

  const findCategoryObj = (name: string) => categoryObjects.find(c => c.name === name);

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
            const catObj = findCategoryObj(item);
            return (
              <motion.div
                key={item}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="relative group"
              >
                <button
                  type="button"
                  onClick={() => onChange(isSelected ? '' : item)}
                  className={cn(
                    "flex items-center gap-2 px-3 py-2.5 rounded-xl border-2 transition-all duration-200",
                    "text-sm font-medium whitespace-nowrap",
                    catObj && (onUpdateItem || onDeleteItem) ? "pr-16 group-hover:pr-16" : "",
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
                </button>

                {/* Edit/Delete buttons */}
                {catObj && (onUpdateItem || onDeleteItem) && (
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    {onUpdateItem && (
                      <button
                        type="button"
                        onClick={(e) => openEditDialog(catObj, e)}
                        className="p-1.5 rounded-md hover:bg-muted transition-colors"
                        title="Edit item"
                      >
                        <Edit2 className="h-3.5 w-3.5 text-muted-foreground" />
                      </button>
                    )}
                    {onDeleteItem && (
                      <button
                        type="button"
                        onClick={(e) => openDeleteDialog(catObj, e)}
                        className="p-1.5 rounded-md hover:bg-destructive/10 transition-colors"
                        title="Delete item"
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
                Choose a category or type a custom one when adding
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

      {/* Edit Item Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Expense Item</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <Input
              placeholder="Enter item name"
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleEdit()}
              autoFocus
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowEditDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleEdit} disabled={!newItemName.trim() || isSubmitting}>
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
            <AlertDialogTitle>Delete Expense Item</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{deletingItem?.name}"? This action cannot be undone.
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
