import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Plus, Sparkles } from 'lucide-react';
import { Expense, ExpenseCategory, OCRResult } from '@/types/expense';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface AddExpenseDialogProps {
  onAdd: (expense: Omit<Expense, 'id' | 'createdAt'>) => void;
  prefillData?: OCRResult['data'] | null;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const categories: ExpenseCategory[] = [
  'Materials',
  'Labor',
  'Equipment',
  'Transport',
  'Services',
  'Other',
];

export function AddExpenseDialog({ onAdd, prefillData, open, onOpenChange }: AddExpenseDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [formData, setFormData] = useState({
    description: '',
    supplier: '',
    quantity: '',
    unitPrice: '',
    date: new Date().toISOString().split('T')[0],
    category: 'Materials' as ExpenseCategory,
  });

  const dialogOpen = open ?? isOpen;
  const setDialogOpen = onOpenChange ?? setIsOpen;

  // Handle prefill data
  useEffect(() => {
    if (prefillData) {
      setFormData({
        description: prefillData.description,
        supplier: prefillData.supplier,
        quantity: prefillData.quantity.toString(),
        unitPrice: prefillData.unitPrice.toString(),
        date: prefillData.date,
        category: prefillData.category,
      });
    }
  }, [prefillData]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const quantity = parseFloat(formData.quantity) || 0;
    const unitPrice = parseFloat(formData.unitPrice) || 0;
    
    onAdd({
      description: formData.description,
      supplier: formData.supplier,
      amount: quantity * unitPrice,
      quantity,
      unitPrice,
      date: formData.date,
      category: formData.category,
      status: 'pending',
    });

    // Reset form
    setFormData({
      description: '',
      supplier: '',
      quantity: '',
      unitPrice: '',
      date: new Date().toISOString().split('T')[0],
      category: 'Materials',
    });
    setDialogOpen(false);
  };

  const calculatedAmount = (parseFloat(formData.quantity) || 0) * (parseFloat(formData.unitPrice) || 0);

  return (
    <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <Plus className="h-4 w-4" />
          Add Manually
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Add New Expense
            {prefillData && (
              <span className="inline-flex items-center gap-1 text-xs font-normal bg-primary/10 text-primary px-2 py-1 rounded-full">
                <Sparkles className="h-3 w-3" />
                AI Pre-filled
              </span>
            )}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <Label htmlFor="description">Description</Label>
              <Input
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="e.g., Cement bags - Grade 42.5"
                required
              />
            </div>

            <div className="col-span-2">
              <Label htmlFor="supplier">Supplier</Label>
              <Input
                id="supplier"
                value={formData.supplier}
                onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
                placeholder="e.g., ABC Hardware Ltd"
                required
              />
            </div>

            <div>
              <Label htmlFor="quantity">Quantity</Label>
              <Input
                id="quantity"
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
              <Label htmlFor="unitPrice">Unit Price (KES)</Label>
              <Input
                id="unitPrice"
                type="number"
                min="0"
                step="0.01"
                value={formData.unitPrice}
                onChange={(e) => setFormData({ ...formData, unitPrice: e.target.value })}
                placeholder="850"
                required
              />
            </div>

            <div>
              <Label htmlFor="date">Date</Label>
              <Input
                id="date"
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                required
              />
            </div>

            <div>
              <Label htmlFor="category">Category</Label>
              <Select
                value={formData.category}
                onValueChange={(value: ExpenseCategory) => setFormData({ ...formData, category: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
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
            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" className="btn-primary">
              Add Expense
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
