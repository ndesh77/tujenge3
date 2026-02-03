import { motion } from 'framer-motion';
import { Calendar, Building2, Pencil, Trash2 } from 'lucide-react';
import { Expense } from '@/types/expense';
import { formatCurrency, formatDate } from '@/data/mockExpenses';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface RecentExpenseCardProps {
  expense: Expense;
  index: number;
  onEdit?: (expense: Expense) => void;
  onDelete?: (id: string) => void;
  showActions?: boolean;
}

export function RecentExpenseCard({ 
  expense, 
  index, 
  onEdit, 
  onDelete,
  showActions = false 
}: RecentExpenseCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
      className="p-4 rounded-xl border border-border bg-card hover:shadow-md transition-shadow"
    >
      {/* Header: Date and Amount */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Calendar className="h-4 w-4" />
          <span>{formatDate(expense.date)}</span>
        </div>
        <span className="text-lg font-bold text-primary tabular-nums">
          {formatCurrency(expense.amount)}
        </span>
      </div>

      {/* Description */}
      <h4 className="font-semibold text-foreground mb-2 line-clamp-2">
        {expense.description}
      </h4>

      {/* Supplier */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-3">
        <Building2 className="h-4 w-4" />
        <span className="truncate">{expense.supplier}</span>
      </div>

      {/* Quantity info */}
      <p className="text-xs text-muted-foreground mb-3">
        {expense.quantity} × {formatCurrency(expense.unitPrice)}
      </p>

      {/* Category and Phase badges */}
      <div className="flex flex-wrap gap-2 mb-3">
        <Badge variant="secondary" className="text-xs">
          {expense.category}
        </Badge>
        <Badge variant="outline" className="text-xs">
          {expense.phase}
        </Badge>
      </div>

      {/* Actions */}
      {showActions && (
        <div className="flex items-center gap-2 pt-3 border-t border-border/50">
          <Button
            variant="ghost"
            size="sm"
            className="flex-1 h-8 text-xs"
            onClick={() => onEdit?.(expense)}
          >
            <Pencil className="h-3.5 w-3.5 mr-1.5" />
            Edit
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="flex-1 h-8 text-xs text-destructive hover:text-destructive"
            onClick={() => onDelete?.(expense.id)}
          >
            <Trash2 className="h-3.5 w-3.5 mr-1.5" />
            Delete
          </Button>
        </div>
      )}
    </motion.div>
  );
}
