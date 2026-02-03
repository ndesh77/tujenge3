import { useState } from 'react';
import { motion } from 'framer-motion';
import { ShoppingBag } from 'lucide-react';
import { Expense } from '@/types/expense';
import { RecentExpenseCard } from './RecentExpenseCard';
import { EditExpenseDialog } from './EditExpenseDialog';

interface RecentPurchasesListProps {
  expenses: Expense[];
  title?: string;
  maxItems?: number;
  showActions?: boolean;
  onUpdateExpense?: (id: string, updates: Partial<Expense>) => Promise<void>;
  onDeleteExpense?: (id: string) => Promise<void>;
}

export function RecentPurchasesList({ 
  expenses, 
  title = "Recent Purchases",
  maxItems = 5,
  showActions = false,
  onUpdateExpense,
  onDeleteExpense
}: RecentPurchasesListProps) {
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  
  const recentExpenses = expenses.slice(0, maxItems);

  if (recentExpenses.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card-elevated p-8 text-center"
      >
        <div className="h-12 w-12 rounded-xl bg-muted/50 flex items-center justify-center mx-auto mb-3">
          <ShoppingBag className="h-6 w-6 text-muted-foreground" />
        </div>
        <p className="text-muted-foreground">No expenses recorded yet</p>
        <p className="text-sm text-muted-foreground/70 mt-1">Add your first expense above</p>
      </motion.div>
    );
  }

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <div className="flex items-center gap-2 mb-4">
          <ShoppingBag className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-semibold text-foreground">{title}</h2>
          <span className="text-sm text-muted-foreground">({expenses.length} total)</span>
        </div>
        
        <div className="grid gap-3 sm:grid-cols-2">
          {recentExpenses.map((expense, index) => (
            <RecentExpenseCard
              key={expense.id}
              expense={expense}
              index={index}
              showActions={showActions}
              onEdit={setEditingExpense}
              onDelete={onDeleteExpense}
            />
          ))}
        </div>
      </motion.div>

      {/* Edit Dialog */}
      <EditExpenseDialog
        expense={editingExpense}
        open={!!editingExpense}
        onOpenChange={(open) => !open && setEditingExpense(null)}
        onSave={onUpdateExpense || (async () => {})}
      />
    </>
  );
}
