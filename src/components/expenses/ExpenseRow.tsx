import { motion } from 'framer-motion';
import { Building2, Calendar, MoreHorizontal, Image as ImageIcon } from 'lucide-react';
import { Expense } from '@/types/expense';
import { CategoryBadge } from './CategoryBadge';
import { formatCurrency, formatDate } from '@/data/mockExpenses';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';

interface ExpenseRowProps {
  expense: Expense;
  index: number;
  onEdit?: (expense: Expense) => void;
  onDelete?: (id: string) => void;
  onViewReceipt?: (receiptUrl: string) => void;
}

export function ExpenseRow({ expense, index, onEdit, onDelete, onViewReceipt }: ExpenseRowProps) {
  const statusStyles = {
    pending: 'bg-warning/10 text-warning border-warning/20',
    approved: 'bg-success/10 text-success border-success/20',
    rejected: 'bg-destructive/10 text-destructive border-destructive/20',
  };

  const hasReceipt = !!expense.receiptUrl;

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
      className="expense-row border-b border-border/50 last:border-0"
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-3 mb-1">
          <h4 className="font-medium text-foreground truncate">{expense.description}</h4>
          <CategoryBadge category={expense.category} />
          {hasReceipt && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-primary/10 text-primary text-xs">
              <ImageIcon className="h-3 w-3" />
            </span>
          )}
        </div>
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Building2 className="h-3.5 w-3.5" />
            {expense.supplier}
          </span>
          <span className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5" />
            {formatDate(expense.date)}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="text-right">
          <p className="font-semibold text-foreground tabular-nums">
            {formatCurrency(expense.amount)}
          </p>
          <p className="text-xs text-muted-foreground">
            {expense.quantity} × {formatCurrency(expense.unitPrice)}
          </p>
        </div>

        <span className={`px-2.5 py-1 text-xs font-medium rounded-full border capitalize ${statusStyles[expense.status]}`}>
          {expense.status}
        </span>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {hasReceipt && (
              <DropdownMenuItem onClick={() => onViewReceipt?.(expense.receiptUrl!)}>
                View Receipt
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onClick={() => onEdit?.(expense)}>
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem 
              className="text-destructive"
              onClick={() => onDelete?.(expense.id)}
            >
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </motion.div>
  );
}
