import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Receipt, Eye, Calendar, DollarSign, X } from 'lucide-react';
import { format } from 'date-fns';
import { Expense } from '@/types/expense';
import { formatCurrency } from '@/data/mockExpenses';
import { cn } from '@/lib/utils';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface ReceiptGalleryProps {
  receipts: Expense[];
}

export function ReceiptGallery({ receipts }: ReceiptGalleryProps) {
  const [selectedReceipt, setSelectedReceipt] = useState<Expense | null>(null);

  if (receipts.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card-elevated p-12 text-center"
      >
        <Receipt className="h-16 w-16 mx-auto text-muted-foreground/30 mb-4" />
        <h3 className="text-lg font-semibold text-foreground mb-2">No Receipts Yet</h3>
        <p className="text-muted-foreground">
          Upload receipts when adding expenses to see them here
        </p>
      </motion.div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {receipts.map((expense, index) => (
          <motion.div
            key={expense.id}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.05 }}
            className="group relative aspect-[3/4] rounded-xl overflow-hidden border border-border bg-card cursor-pointer"
            onClick={() => setSelectedReceipt(expense)}
          >
            {/* Receipt Image */}
            <img
              src={expense.receiptUrl}
              alt={expense.description}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
            
            {/* Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
            
            {/* Info Overlay */}
            <div className="absolute bottom-0 left-0 right-0 p-3 translate-y-full group-hover:translate-y-0 transition-transform duration-200">
              <p className="text-white text-sm font-medium truncate">
                {expense.description}
              </p>
              <p className="text-white/80 text-xs mt-1">
                {formatCurrency(expense.amount)}
              </p>
            </div>

            {/* View Icon */}
            <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <div className="p-2 rounded-full bg-white/20 backdrop-blur-sm">
                <Eye className="h-4 w-4 text-white" />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Receipt Preview Dialog */}
      <Dialog open={!!selectedReceipt} onOpenChange={() => setSelectedReceipt(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-hidden">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Receipt className="h-5 w-5 text-primary" />
              Receipt Details
            </DialogTitle>
          </DialogHeader>
          
          {selectedReceipt && (
            <div className="grid md:grid-cols-2 gap-6 max-h-[70vh] overflow-auto">
              {/* Image */}
              <div className="relative aspect-[3/4] rounded-xl overflow-hidden bg-muted">
                <img
                  src={selectedReceipt.receiptUrl}
                  alt={selectedReceipt.description}
                  className="w-full h-full object-contain"
                />
              </div>
              
              {/* Details */}
              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-semibold text-foreground">
                    {selectedReceipt.description}
                  </h3>
                  <p className="text-muted-foreground">{selectedReceipt.supplier}</p>
                </div>
                
                <div className="space-y-3">
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                    <DollarSign className="h-5 w-5 text-primary" />
                    <div>
                      <p className="text-sm text-muted-foreground">Amount</p>
                      <p className="font-semibold">{formatCurrency(selectedReceipt.amount)}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                    <Calendar className="h-5 w-5 text-primary" />
                    <div>
                      <p className="text-sm text-muted-foreground">Date</p>
                      <p className="font-semibold">
                        {format(new Date(selectedReceipt.date), 'PPP')}
                      </p>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 rounded-lg bg-muted/50">
                      <p className="text-xs text-muted-foreground">Category</p>
                      <p className="font-medium text-sm">{selectedReceipt.category}</p>
                    </div>
                    <div className="p-3 rounded-lg bg-muted/50">
                      <p className="text-xs text-muted-foreground">Phase</p>
                      <p className="font-medium text-sm">{selectedReceipt.phase || 'N/A'}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
