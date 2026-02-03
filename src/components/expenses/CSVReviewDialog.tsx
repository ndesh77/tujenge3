import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  CheckCircle2, 
  Plus, 
  FileSpreadsheet, 
  Calendar, 
  Building2, 
  Loader2,
  AlertTriangle
} from 'lucide-react';
import { ExtractedLineItem } from '@/types/expense';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScannedItemRow } from './ScannedItemRow';
import { formatCurrency } from '@/data/mockExpenses';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';

interface CSVReviewDialogProps {
  isOpen: boolean;
  onClose: () => void;
  importedItems: ExtractedLineItem[];
  defaultSupplier: string;
  defaultDate: string;
  categories: string[];
  phases: string[];
  defaultPhase: string;
  onSubmit: (items: Array<{
    description: string;
    supplier: string;
    quantity: number;
    unitPrice: number;
    amount: number;
    date: string;
    category: string;
    phase: string;
  }>) => Promise<void>;
}

export function CSVReviewDialog({
  isOpen,
  onClose,
  importedItems,
  defaultSupplier,
  defaultDate,
  categories,
  phases,
  defaultPhase,
  onSubmit,
}: CSVReviewDialogProps) {
  const [items, setItems] = useState<ExtractedLineItem[]>(importedItems);
  const [supplier, setSupplier] = useState(defaultSupplier);
  const [date, setDate] = useState(defaultDate);
  const [phase, setPhase] = useState(defaultPhase);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newItem, setNewItem] = useState({
    description: '',
    quantity: '1',
    unitPrice: '',
    category: categories[0] || 'Other',
  });

  // Update state when importedItems changes
  useEffect(() => {
    if (importedItems.length > 0) {
      setItems(importedItems);
      setSupplier(defaultSupplier);
      setDate(defaultDate);
    }
  }, [importedItems, defaultSupplier, defaultDate]);

  const handleUpdateItem = (id: string, updates: Partial<ExtractedLineItem>) => {
    setItems(prev => prev.map(item => 
      item.id === id ? { ...item, ...updates } : item
    ));
  };

  const handleDeleteItem = (id: string) => {
    setItems(prev => prev.filter(item => item.id !== id));
  };

  const handleAddItem = () => {
    const quantity = parseFloat(newItem.quantity) || 1;
    const unitPrice = parseFloat(newItem.unitPrice) || 0;
    
    const item: ExtractedLineItem = {
      id: `new-${Date.now()}`,
      description: newItem.description,
      quantity,
      unitPrice,
      amount: quantity * unitPrice,
      category: newItem.category,
    };
    
    setItems(prev => [...prev, item]);
    setNewItem({
      description: '',
      quantity: '1',
      unitPrice: '',
      category: categories[0] || 'Other',
    });
    setShowAddForm(false);
  };

  const handleSubmit = async () => {
    if (items.length === 0) return;
    
    setIsSubmitting(true);
    try {
      const expenseItems = items.map(item => ({
        description: item.description,
        supplier: supplier || 'CSV Import',
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        amount: item.amount,
        date,
        category: item.category,
        phase,
      }));
      
      await onSubmit(expenseItems);
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const totalAmount = items.reduce((sum, item) => sum + item.amount, 0);
  const hasInvalidItems = items.some(item => item.amount === 0);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-primary" />
            Review CSV Import
            <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary">
              {items.length} items
            </span>
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-hidden flex flex-col gap-4">
          {/* Header Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <Label className="text-xs text-muted-foreground flex items-center gap-1">
                <Building2 className="h-3 w-3" />
                Supplier
              </Label>
              <Input
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                placeholder="Supplier name"
                className="mt-1 h-9"
              />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                Date
              </Label>
              <Input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1 h-9"
              />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">Phase</Label>
              <Select value={phase} onValueChange={setPhase}>
                <SelectTrigger className="mt-1 h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {phases.map((p) => (
                    <SelectItem key={p} value={p}>{p}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Warning for items with zero amounts */}
          {hasInvalidItems && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-warning/10 border border-warning/20 text-warning">
              <AlertTriangle className="h-4 w-4 flex-shrink-0" />
              <p className="text-sm">Some items have zero amounts. Please review and update.</p>
            </div>
          )}

          {/* Items List */}
          <div className="flex-1 min-h-0">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-medium text-sm text-foreground">
                Imported Items ({items.length})
              </h4>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowAddForm(true)}
                className="h-8"
              >
                <Plus className="h-3.5 w-3.5 mr-1" />
                Add Item
              </Button>
            </div>

            <ScrollArea className="h-[200px] pr-4">
              <div className="space-y-2">
                <AnimatePresence mode="popLayout">
                  {items.map((item, index) => (
                    <ScannedItemRow
                      key={item.id}
                      item={item}
                      categories={categories}
                      onUpdate={handleUpdateItem}
                      onDelete={handleDeleteItem}
                      index={index}
                    />
                  ))}
                </AnimatePresence>

                {items.length === 0 && !showAddForm && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-center py-8 text-muted-foreground"
                  >
                    <FileSpreadsheet className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">No items to import. Add items manually.</p>
                  </motion.div>
                )}

                {/* Add Item Form */}
                <AnimatePresence>
                  {showAddForm && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="p-4 rounded-lg border border-dashed border-primary/30 bg-primary/5 space-y-3"
                    >
                      <Input
                        value={newItem.description}
                        onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
                        placeholder="Item description"
                        autoFocus
                      />
                      <div className="grid grid-cols-3 gap-2">
                        <Input
                          type="number"
                          value={newItem.quantity}
                          onChange={(e) => setNewItem({ ...newItem, quantity: e.target.value })}
                          placeholder="Qty"
                          min="0"
                          step="0.01"
                        />
                        <Input
                          type="number"
                          value={newItem.unitPrice}
                          onChange={(e) => setNewItem({ ...newItem, unitPrice: e.target.value })}
                          placeholder="Unit Price"
                          min="0"
                          step="0.01"
                        />
                        <Select
                          value={newItem.category}
                          onValueChange={(value) => setNewItem({ ...newItem, category: value })}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {categories.map((cat) => (
                              <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="flex justify-end gap-2">
                        <Button variant="ghost" size="sm" onClick={() => setShowAddForm(false)}>
                          Cancel
                        </Button>
                        <Button size="sm" onClick={handleAddItem} disabled={!newItem.description}>
                          Add
                        </Button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </ScrollArea>
          </div>

          {/* Total Summary */}
          <div className="p-4 rounded-lg bg-muted/50 border border-border">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-sm text-muted-foreground">Total Amount</span>
                <p className="text-xs text-muted-foreground">
                  {items.length} item{items.length !== 1 ? 's' : ''} will be added
                </p>
              </div>
              <span className="text-2xl font-bold text-primary">
                {formatCurrency(totalAmount)}
              </span>
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button 
            onClick={handleSubmit} 
            disabled={items.length === 0 || isSubmitting}
            className="gap-2"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Adding...
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                Add {items.length} Expense{items.length !== 1 ? 's' : ''}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
