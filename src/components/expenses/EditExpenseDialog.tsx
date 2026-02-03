import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Pencil, Image as ImageIcon } from 'lucide-react';
import { Expense } from '@/types/expense';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { InlineAddSelect } from './InlineAddSelect';
import { useCustomCategories } from '@/hooks/useCustomCategories';
import { useCustomPhases } from '@/hooks/useCustomPhases';
import { getReceiptUrl } from '@/lib/receiptStorage';

interface EditExpenseDialogProps {
  expense: Expense | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (id: string, updates: Partial<Expense>) => Promise<void>;
}

export function EditExpenseDialog({ expense, open, onOpenChange, onSave }: EditExpenseDialogProps) {
  const { categoryNames, addCategory, isLoading: categoriesLoading } = useCustomCategories();
  const { phaseNames, addPhase, isLoading: phasesLoading } = useCustomPhases();
  
  const [formData, setFormData] = useState({
    description: '',
    supplier: '',
    quantity: '',
    unitPrice: '',
    date: '',
    category: '',
    phase: '',
    status: 'pending' as Expense['status'],
  });
  const [receiptPreviewUrl, setReceiptPreviewUrl] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Initialize form when expense changes
  useEffect(() => {
    if (expense) {
      setFormData({
        description: expense.description,
        supplier: expense.supplier,
        quantity: expense.quantity.toString(),
        unitPrice: expense.unitPrice.toString(),
        date: expense.date,
        category: expense.category,
        phase: expense.phase,
        status: expense.status,
      });
      
      // Load receipt preview if exists
      if (expense.receiptUrl) {
        getReceiptUrl(expense.receiptUrl).then(url => {
          setReceiptPreviewUrl(url);
        });
      } else {
        setReceiptPreviewUrl(null);
      }
    }
  }, [expense]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expense) return;
    
    setIsSaving(true);
    try {
      const quantity = parseFloat(formData.quantity) || 0;
      const unitPrice = parseFloat(formData.unitPrice) || 0;
      
      await onSave(expense.id, {
        description: formData.description,
        supplier: formData.supplier,
        amount: quantity * unitPrice,
        quantity,
        unitPrice,
        date: formData.date,
        category: formData.category,
        phase: formData.phase,
        status: formData.status,
      });
      
      onOpenChange(false);
    } finally {
      setIsSaving(false);
    }
  };

  const calculatedAmount = (parseFloat(formData.quantity) || 0) * (parseFloat(formData.unitPrice) || 0);
  const isLoading = categoriesLoading || phasesLoading;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Pencil className="h-5 w-5 text-primary" />
            Edit Expense
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Receipt Preview */}
          {receiptPreviewUrl && (
            <div className="relative overflow-hidden rounded-lg border border-border">
              <img
                src={receiptPreviewUrl}
                alt="Receipt"
                className="w-full h-32 object-cover"
              />
              <div className="absolute bottom-2 left-2 flex items-center gap-1 bg-background/80 backdrop-blur-sm px-2 py-1 rounded text-xs text-muted-foreground">
                <ImageIcon className="h-3 w-3" />
                Receipt attached
              </div>
            </div>
          )}

          <div>
            <Label htmlFor="edit-description">Description</Label>
            <Input
              id="edit-description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="e.g., Cement bags - Grade 42.5"
              required
            />
          </div>

          <div>
            <Label htmlFor="edit-supplier">Supplier</Label>
            <Input
              id="edit-supplier"
              value={formData.supplier}
              onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
              placeholder="e.g., ABC Hardware Ltd"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="edit-quantity">Quantity</Label>
              <Input
                id="edit-quantity"
                type="number"
                min="0"
                step="0.01"
                value={formData.quantity}
                onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                placeholder="50"
                required
              />
            </div>
            <div>
              <Label htmlFor="edit-unitPrice">Unit Price (KES)</Label>
              <Input
                id="edit-unitPrice"
                type="number"
                min="0"
                step="0.01"
                value={formData.unitPrice}
                onChange={(e) => setFormData({ ...formData, unitPrice: e.target.value })}
                placeholder="850"
                required
              />
            </div>
          </div>

          <div>
            <Label htmlFor="edit-date">Date</Label>
            <Input
              id="edit-date"
              type="date"
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <InlineAddSelect
              label="Construction Phase"
              value={formData.phase}
              options={phaseNames}
              onValueChange={(value) => setFormData({ ...formData, phase: value })}
              onAddNew={addPhase}
              placeholder="Select phase"
              isLoading={isLoading}
            />
            <InlineAddSelect
              label="Category"
              value={formData.category}
              options={categoryNames}
              onValueChange={(value) => setFormData({ ...formData, category: value })}
              onAddNew={addCategory}
              placeholder="Select category"
              isLoading={isLoading}
            />
          </div>

          <div>
            <Label htmlFor="edit-status">Status</Label>
            <select
              id="edit-status"
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value as Expense['status'] })}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          {/* Calculated Amount */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-4 rounded-lg bg-muted/50 border border-border"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Total Amount</span>
              <span className="text-2xl font-bold text-primary">
                KES {calculatedAmount.toLocaleString()}
              </span>
            </div>
          </motion.div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" className="btn-primary" disabled={isSaving || isLoading}>
              {isSaving ? 'Saving...' : 'Save Changes'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
