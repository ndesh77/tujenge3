import { useState } from 'react';
import { motion } from 'framer-motion';
import { Pencil, Trash2, Check, X } from 'lucide-react';
import { ExtractedLineItem } from '@/types/expense';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { formatCurrency } from '@/data/mockExpenses';

interface ScannedItemRowProps {
  item: ExtractedLineItem;
  categories: string[];
  onUpdate: (id: string, updates: Partial<ExtractedLineItem>) => void;
  onDelete: (id: string) => void;
  index: number;
}

export function ScannedItemRow({ item, categories, onUpdate, onDelete, index }: ScannedItemRowProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState(item);

  const handleSave = () => {
    const quantity = parseFloat(String(editData.quantity)) || 1;
    const unitPrice = parseFloat(String(editData.unitPrice)) || 0;
    onUpdate(item.id, {
      ...editData,
      quantity,
      unitPrice,
      amount: quantity * unitPrice,
    });
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditData(item);
    setIsEditing(false);
  };

  if (isEditing) {
    return (
      <motion.div
        layout
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="p-4 rounded-lg border border-primary/30 bg-primary/5 space-y-3"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2">
            <Input
              value={editData.description}
              onChange={(e) => setEditData({ ...editData, description: e.target.value })}
              placeholder="Description"
              className="text-sm"
            />
          </div>
          <div className="flex gap-2">
            <Input
              type="number"
              value={editData.quantity}
              onChange={(e) => setEditData({ ...editData, quantity: parseFloat(e.target.value) || 0 })}
              placeholder="Qty"
              className="text-sm w-20"
              min="0"
              step="0.01"
            />
            <Input
              type="number"
              value={editData.unitPrice}
              onChange={(e) => setEditData({ ...editData, unitPrice: parseFloat(e.target.value) || 0 })}
              placeholder="Unit Price"
              className="text-sm flex-1"
              min="0"
              step="0.01"
            />
          </div>
          <Select
            value={editData.category}
            onValueChange={(value) => setEditData({ ...editData, category: value })}
          >
            <SelectTrigger className="text-sm">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              {categories.map((cat) => (
                <SelectItem key={cat} value={cat}>{cat}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={handleCancel}>
            <X className="h-4 w-4 mr-1" />
            Cancel
          </Button>
          <Button size="sm" onClick={handleSave}>
            <Check className="h-4 w-4 mr-1" />
            Save
          </Button>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.05 }}
      className="p-3 rounded-lg border border-border bg-card hover:bg-muted/30 transition-colors group"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <p className="font-medium text-foreground truncate">{item.description}</p>
          <div className="flex flex-wrap items-center gap-2 mt-1 text-sm text-muted-foreground">
            <span>{item.quantity} × {formatCurrency(item.unitPrice)}</span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-muted">{item.category}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-semibold text-foreground whitespace-nowrap">
            {formatCurrency(item.amount)}
          </span>
          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => setIsEditing(true)}
            >
              <Pencil className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-destructive hover:text-destructive"
              onClick={() => onDelete(item.id)}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
