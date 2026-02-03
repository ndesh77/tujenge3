import { useState } from 'react';
import { motion } from 'framer-motion';
import { Expense } from '@/types/expense';
import { ExpenseRow } from './ExpenseRow';
import { EditExpenseDialog } from './EditExpenseDialog';
import { ReceiptPreviewDialog } from './ReceiptPreviewDialog';

interface ExpenseListProps {
  expenses: Expense[];
  onUpdateExpense?: (id: string, updates: Partial<Expense>) => Promise<void>;
  onDeleteExpense?: (id: string) => Promise<void>;
}

export function ExpenseList({ expenses, onUpdateExpense, onDeleteExpense }: ExpenseListProps) {
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [viewingReceiptUrl, setViewingReceiptUrl] = useState<string | null>(null);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.2 }}
      className="card-elevated"
    >
      {/* Header */}
      <div className="p-6 border-b border-border">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Recent Expenses</h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            {expenses.length} expenses found
          </p>
        </div>
      </div>

      {/* List */}
      <div className="divide-y divide-border/50">
        {expenses.length > 0 ? (
          expenses.map((expense, index) => (
            <ExpenseRow 
              key={expense.id} 
              expense={expense} 
              index={index}
              onEdit={setEditingExpense}
              onDelete={onDeleteExpense}
              onViewReceipt={setViewingReceiptUrl}
            />
          ))
        ) : (
          <div className="p-12 text-center">
            <p className="text-muted-foreground">No expenses found matching your filters.</p>
          </div>
        )}
      </div>

      {/* Edit Dialog */}
      <EditExpenseDialog
        expense={editingExpense}
        open={!!editingExpense}
        onOpenChange={(open) => !open && setEditingExpense(null)}
        onSave={onUpdateExpense || (async () => {})}
      />

      {/* Receipt Preview Dialog */}
      <ReceiptPreviewDialog
        receiptPath={viewingReceiptUrl}
        open={!!viewingReceiptUrl}
        onOpenChange={(open) => !open && setViewingReceiptUrl(null)}
      />
    </motion.div>
  );
}
