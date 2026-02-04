import { useState } from 'react';
import { motion } from 'framer-motion';
import { Expense, OCRResult, ExtractedLineItem } from '@/types/expense';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Camera, FileText, Sparkles, FileSpreadsheet } from 'lucide-react';
import { MultiImageScanner } from './MultiImageScanner';
import { ReceiptReviewDialog } from './ReceiptReviewDialog';
import { CSVImporter } from './CSVImporter';
import { CSVReviewDialog } from './CSVReviewDialog';
import { ClipboardPasteImporter } from './ClipboardPasteImporter';
import { InlineAddSelect } from './InlineAddSelect';
import { RecentPurchasesList } from './RecentPurchasesList';
import { toast } from 'sonner';
import { formatCurrency } from '@/data/mockExpenses';
import { useCustomCategories } from '@/hooks/useCustomCategories';
import { useCustomPhases } from '@/hooks/useCustomPhases';

interface AddExpenseTabProps {
  onAdd: (expense: Omit<Expense, 'id' | 'createdAt'>) => Promise<Expense | null>;
  expenses?: Expense[];
}

export function AddExpenseTab({ onAdd, expenses = [] }: AddExpenseTabProps) {
  const { categoryNames, addCategory, isLoading: categoriesLoading } = useCustomCategories();
  const { phaseNames, addPhase, isLoading: phasesLoading } = useCustomPhases();

  const [formData, setFormData] = useState({
    description: '',
    supplier: '',
    quantity: '',
    unitPrice: '',
    date: new Date().toISOString().split('T')[0],
    category: '',
    phase: '',
    receiptUrl: undefined as string | undefined,
  });
  const [isPrefilled, setIsPrefilled] = useState(false);
  
  // Multi-item review state (for receipt scanner)
  const [showReviewDialog, setShowReviewDialog] = useState(false);
  const [scanResult, setScanResult] = useState<OCRResult['data'] | null>(null);
  const [scanReceiptUrl, setScanReceiptUrl] = useState<string | undefined>();
  const [scanPreviewUrl, setScanPreviewUrl] = useState<string | undefined>();
  const [pendingRescanFile, setPendingRescanFile] = useState<File | null>(null);
  
  // CSV import state
  const [showCSVReviewDialog, setShowCSVReviewDialog] = useState(false);
  const [csvItems, setCsvItems] = useState<ExtractedLineItem[]>([]);
  const [csvSupplier, setCsvSupplier] = useState('');
  const [csvDate, setCsvDate] = useState('');

  // Set defaults once data loads
  const defaultCategory = categoryNames[0] || 'Materials';
  const defaultPhase = phaseNames[2] || 'Foundation';

  const handleScanComplete = (data: OCRResult['data'], receiptUrl?: string, previewUrl?: string) => {
    // Check if we have multiple items or a single item
    if (data.items && data.items.length > 0) {
      // Multi-item mode - show review dialog
      setScanResult(data);
      setScanReceiptUrl(receiptUrl);
      setScanPreviewUrl(previewUrl);
      setShowReviewDialog(true);
    } else {
      // Legacy single item mode - prefill form
      const item = data.items?.[0];
      if (item) {
        const matchedCategory = categoryNames.find(
          c => c.toLowerCase() === item.category.toLowerCase()
        ) || defaultCategory;

        setFormData({
          description: item.description,
          supplier: data.supplier,
          quantity: item.quantity.toString(),
          unitPrice: item.unitPrice.toString(),
          date: data.date,
          category: matchedCategory,
          phase: formData.phase || defaultPhase,
          receiptUrl: receiptUrl,
        });
        setIsPrefilled(true);
        toast.success('Receipt scanned!', { description: `Detected: ${item.description}` });
      }
    }
  };

  const handleCSVImportComplete = (items: ExtractedLineItem[], supplier: string, date: string) => {
    setCsvItems(items);
    setCsvSupplier(supplier);
    setCsvDate(date);
    setShowCSVReviewDialog(true);
  };

  const handleCSVSubmit = async (items: Array<{
    description: string;
    supplier: string;
    quantity: number;
    unitPrice: number;
    amount: number;
    date: string;
    category: string;
    phase: string;
  }>) => {
    let successCount = 0;
    
    for (const item of items) {
      const result = await onAdd({
        description: item.description,
        supplier: item.supplier,
        amount: item.amount,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        date: item.date,
        category: item.category,
        phase: item.phase,
        status: 'approved',
      });
      
      if (result) {
        successCount++;
      }
    }
    
    if (successCount > 0) {
      toast.success(`Added ${successCount} expense${successCount > 1 ? 's' : ''} from CSV!`);
    }
    
    // Reset CSV state
    setCsvItems([]);
    setCsvSupplier('');
    setCsvDate('');
    setShowCSVReviewDialog(false);
  };

  const handleMultiItemSubmit = async (items: Array<{
    description: string;
    supplier: string;
    quantity: number;
    unitPrice: number;
    amount: number;
    date: string;
    category: string;
    phase: string;
    receiptUrl?: string;
  }>) => {
    let successCount = 0;
    
    for (const item of items) {
      const result = await onAdd({
        description: item.description,
        supplier: item.supplier,
        amount: item.amount,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        date: item.date,
        category: item.category,
        phase: item.phase,
        status: 'approved',
        receiptUrl: item.receiptUrl,
      });
      
      if (result) {
        successCount++;
      }
    }
    
    if (successCount > 0) {
      toast.success(`Added ${successCount} expense${successCount > 1 ? 's' : ''}!`, {
        description: `From scanned receipt`,
      });
    }
    
    // Reset scan state
    setScanResult(null);
    setScanReceiptUrl(undefined);
    setScanPreviewUrl(undefined);
    setPendingRescanFile(null);
    setShowReviewDialog(false);
  };

  const handleRescan = () => {
    // Close review dialog and trigger scanner again
    setShowReviewDialog(false);
    setScanResult(null);
    // Keep the preview URL to show what we're rescanning
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const quantity = parseFloat(formData.quantity) || 0;
    const unitPrice = parseFloat(formData.unitPrice) || 0;
    
    const result = await onAdd({
      description: formData.description,
      supplier: formData.supplier || 'Not specified',
      amount: quantity * unitPrice,
      quantity,
      unitPrice,
      date: formData.date,
      category: formData.category || defaultCategory,
      phase: formData.phase || defaultPhase,
      status: 'approved',
      receiptUrl: formData.receiptUrl,
    });

    if (result) {
      toast.success('Expense added!', {
        description: `${formatCurrency(result.amount)} - ${result.description}`,
      });
      // Reset form
      setFormData({
        description: '',
        supplier: '',
        quantity: '',
        unitPrice: '',
        date: new Date().toISOString().split('T')[0],
        category: '',
        phase: '',
        receiptUrl: undefined,
      });
      setIsPrefilled(false);
    }
  };

  const calculatedAmount = (parseFloat(formData.quantity) || 0) * (parseFloat(formData.unitPrice) || 0);

  const isLoading = categoriesLoading || phasesLoading;

  return (
    <div className="pb-24">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6"
      >
        <h1 className="text-2xl font-bold text-foreground">Record Expense</h1>
        <p className="text-muted-foreground mt-1">Scan a receipt or enter manually</p>
      </motion.div>

      {/* Quick Scan & CSV Import Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="card-elevated p-6 mb-6"
      >
        <div className="flex items-center gap-3 mb-4">
          <div className="h-10 w-10 rounded-xl bg-action/10 flex items-center justify-center">
            <Camera className="h-5 w-5 text-action" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Quick Import</h3>
            <p className="text-sm text-muted-foreground">Scan receipts or import from CSV</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <MultiImageScanner onScanComplete={handleScanComplete} />
          <CSVImporter onImportComplete={handleCSVImportComplete} />
          <ClipboardPasteImporter onImportComplete={handleCSVImportComplete} />
        </div>
      </motion.div>

      {/* Manual Entry Form */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="card-elevated p-6"
      >
        <div className="flex items-center gap-3 mb-6">
          <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <FileText className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground flex items-center gap-2">
              Manual Entry
              {isPrefilled && (
                <span className="inline-flex items-center gap-1 text-xs font-normal bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                  <Sparkles className="h-3 w-3" />
                  AI Pre-filled
                </span>
              )}
            </h3>
            <p className="text-sm text-muted-foreground">Enter expense details</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Date - First field */}
          <div>
            <Label htmlFor="date" className="text-sm font-medium">Purchase Date</Label>
            <Input
              id="date"
              type="date"
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              className="mt-1.5"
              required
            />
          </div>

          {/* Description */}
          <div>
            <Label htmlFor="description" className="text-sm font-medium">Item Description</Label>
            <Input
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="e.g., Cement bags - Grade 42.5"
              className="mt-1.5"
              required
            />
          </div>

          {/* Supplier - Optional */}
          <div>
            <Label htmlFor="supplier" className="text-sm font-medium">
              Supplier Name <span className="text-muted-foreground font-normal">(optional)</span>
            </Label>
            <Input
              id="supplier"
              value={formData.supplier}
              onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
              placeholder="e.g., ABC Hardware Ltd"
              className="mt-1.5"
            />
          </div>

          {/* Quantity & Unit Price - Side by side */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="quantity" className="text-sm font-medium">Quantity</Label>
              <Input
                id="quantity"
                type="number"
                min="0"
                step="0.01"
                value={formData.quantity}
                onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                placeholder="50"
                className="mt-1.5"
                required
              />
            </div>
            <div>
              <Label htmlFor="unitPrice" className="text-sm font-medium">Unit Price (KES)</Label>
              <Input
                id="unitPrice"
                type="number"
                min="0"
                step="0.01"
                value={formData.unitPrice}
                onChange={(e) => setFormData({ ...formData, unitPrice: e.target.value })}
                placeholder="850"
                className="mt-1.5"
                required
              />
            </div>
          </div>

          {/* Phase & Category - Stacked for better readability */}
          <div className="space-y-4 pt-2 border-t border-border/50">
            <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">Classification</p>
            <InlineAddSelect
              label="Construction Phase"
              value={formData.phase || defaultPhase}
              options={phaseNames}
              onValueChange={(value) => setFormData({ ...formData, phase: value })}
              onAddNew={addPhase}
              placeholder="Select phase"
              isLoading={isLoading}
            />
            <InlineAddSelect
              label="Expense Category"
              value={formData.category || defaultCategory}
              options={categoryNames}
              onValueChange={(value) => setFormData({ ...formData, category: value })}
              onAddNew={addCategory}
              placeholder="Select category"
              isLoading={isLoading}
            />
          </div>

          {/* Calculated Amount */}
          <div className="p-4 rounded-lg bg-muted/50 border border-border">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Total Amount</span>
              <span className="text-2xl font-bold text-primary">
                KES {calculatedAmount.toLocaleString()}
              </span>
            </div>
          </div>

          <Button type="submit" className="w-full btn-primary" disabled={isLoading}>
            Add Expense
          </Button>
        </form>
      </motion.div>

      {/* Recent Purchases */}
      <div className="mt-6">
        <RecentPurchasesList 
          expenses={expenses} 
          maxItems={4}
          showActions={false}
        />
      </div>

      {/* Multi-Item Review Dialog (Receipt Scanner) */}
      <ReceiptReviewDialog
        isOpen={showReviewDialog}
        onClose={() => setShowReviewDialog(false)}
        scanResult={scanResult}
        receiptUrl={scanReceiptUrl}
        previewUrl={scanPreviewUrl}
        categories={categoryNames}
        phases={phaseNames}
        defaultPhase={defaultPhase}
        onSubmit={handleMultiItemSubmit}
        onRescan={handleRescan}
      />

      {/* CSV Review Dialog */}
      <CSVReviewDialog
        isOpen={showCSVReviewDialog}
        onClose={() => setShowCSVReviewDialog(false)}
        importedItems={csvItems}
        defaultSupplier={csvSupplier}
        defaultDate={csvDate}
        categories={categoryNames}
        phases={phaseNames}
        defaultPhase={defaultPhase}
        onSubmit={handleCSVSubmit}
      />
    </div>
  );
}
