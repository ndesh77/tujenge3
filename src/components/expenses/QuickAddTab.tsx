import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Expense, ExtractedLineItem, OCRResult } from '@/types/expense';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { 
  Plus, Minus, Upload, Loader2, Check, 
  ScanLine, ChevronDown, ChevronUp, Trash2, Calendar, PenLine,
  ThumbsUp, ThumbsDown, Camera
} from 'lucide-react';
import { toast } from 'sonner';
import { formatCurrency } from '@/data/mockExpenses';
import { useCustomCategories } from '@/hooks/useCustomCategories';
import { useCustomPhases } from '@/hooks/useCustomPhases';
import { useCustomSuppliers } from '@/hooks/useCustomSuppliers';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { MultiImageScanner } from './MultiImageScanner';
import { CSVImporter } from './CSVImporter';
import { ClipboardPasteImporter } from './ClipboardPasteImporter';
import { ReceiptReviewDialog } from './ReceiptReviewDialog';
import { CSVReviewDialog } from './CSVReviewDialog';
import { SupplierSelector } from './SupplierSelector';
import { ExpenseItemSelector } from './ExpenseItemSelector';
import { PhaseSelector } from './PhaseSelector';
import { cn } from '@/lib/utils';

// Map of category names to their parent categories for display
const CATEGORY_PARENT_MAP: Record<string, string> = {
  'Cement': 'Materials',
  'Labor': 'Labor',
};

interface QuickAddTabProps {
  onAdd: (expense: Omit<Expense, 'id' | 'createdAt'>) => Promise<Expense | null>;
  expenses?: Expense[];
}

export function QuickAddTab({ onAdd, expenses = [] }: QuickAddTabProps) {
  const { user } = useAuth();
  const { categories, categoryNames, addCategory, updateCategory, deleteCategory, isLoading: categoriesLoading } = useCustomCategories();
  const { phases, phaseNames, addPhase, updatePhase, deletePhase, isLoading: phasesLoading } = useCustomPhases();
  const { suppliers, supplierNames, addSupplier, updateSupplier, deleteSupplier, isLoading: suppliersLoading } = useCustomSuppliers();

  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    description: '',
    category: '',
    phase: '',
    supplier: '',
    amount: 0,
    notes: '',
    matchesBudget: null as boolean | null,
  });

  const [showOptionalSection, setShowOptionalSection] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  // Import state
  const [showReviewDialog, setShowReviewDialog] = useState(false);
  const [scanResult, setScanResult] = useState<OCRResult['data'] | null>(null);
  const [scanReceiptUrl, setScanReceiptUrl] = useState<string | undefined>();
  const [scanPreviewUrl, setScanPreviewUrl] = useState<string | undefined>();
  const [showCSVReviewDialog, setShowCSVReviewDialog] = useState(false);
  const [csvItems, setCsvItems] = useState<ExtractedLineItem[]>([]);
  const [csvSupplier, setCsvSupplier] = useState('');
  const [csvDate, setCsvDate] = useState('');

  // Build category-to-parent mapping from all categories
  const [categoryParentMap, setCategoryParentMap] = useState<Record<string, string>>(CATEGORY_PARENT_MAP);

  const isLoading = categoriesLoading || phasesLoading || suppliersLoading;
  const defaultPhase = phaseNames[0] || 'Preparation';

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 200);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleAmountChange = (delta: number) => {
    setFormData(prev => ({ ...prev, amount: Math.max(0, prev.amount + delta) }));
  };

  const handleScanComplete = (data: OCRResult['data'], receiptUrl?: string, previewUrl?: string) => {
    if (data.items && data.items.length > 0) {
      setScanResult(data);
      setScanReceiptUrl(receiptUrl);
      setScanPreviewUrl(previewUrl);
      setShowReviewDialog(true);
    }
  };

  const handleCSVImportComplete = (items: ExtractedLineItem[], supplier: string, date: string) => {
    setCsvItems(items);
    setCsvSupplier(supplier);
    setCsvDate(date);
    setShowCSVReviewDialog(true);
  };

  const handleMultiItemSubmit = async (items: Array<{
    description: string; supplier: string; quantity: number; unitPrice: number;
    amount: number; date: string; category: string; phase: string; receiptUrl?: string;
  }>) => {
    let successCount = 0;
    for (const item of items) {
      const result = await onAdd({
        description: item.description, supplier: item.supplier, amount: item.amount,
        quantity: item.quantity, unitPrice: item.unitPrice, date: item.date,
        category: item.category, phase: item.phase, status: 'approved', receiptUrl: item.receiptUrl,
      });
      if (result) successCount++;
    }
    if (successCount > 0) toast.success(`Added ${successCount} expense${successCount > 1 ? 's' : ''}!`);
    setScanResult(null);
    setScanReceiptUrl(undefined);
    setScanPreviewUrl(undefined);
    setShowReviewDialog(false);
  };

  const handleCSVSubmit = async (items: Array<{
    description: string; supplier: string; quantity: number; unitPrice: number;
    amount: number; date: string; category: string; phase: string;
  }>) => {
    let successCount = 0;
    for (const item of items) {
      const result = await onAdd({
        description: item.description, supplier: item.supplier, amount: item.amount,
        quantity: item.quantity, unitPrice: item.unitPrice, date: item.date,
        category: item.category, phase: item.phase, status: 'approved',
      });
      if (result) successCount++;
    }
    if (successCount > 0) toast.success(`Added ${successCount} expense${successCount > 1 ? 's' : ''} from import!`);
    setCsvItems([]);
    setCsvSupplier('');
    setCsvDate('');
    setShowCSVReviewDialog(false);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!formData.category) { toast.error('Please select an expense item'); return; }
    if (formData.amount <= 0) { toast.error('Please enter a valid amount'); return; }

    setIsUploading(true);
    try {
      const result = await onAdd({
        description: formData.description || formData.category,
        supplier: formData.supplier || 'Not specified',
        amount: formData.amount, quantity: 1, unitPrice: formData.amount,
        date: formData.date, category: formData.category,
        phase: formData.phase || defaultPhase, status: 'pending',
        matchesBudget: formData.matchesBudget,
      });

      if (result) {
        toast.success('Expense recorded!', { description: `${formatCurrency(result.amount)} - ${result.description}` });
        setFormData({
          date: new Date().toISOString().split('T')[0], description: '', category: '',
          phase: '', supplier: '', amount: 0, notes: '', matchesBudget: null,
        });
        setShowOptionalSection(false);
      }
    } catch (error) {
      console.error('Error adding expense:', error);
      toast.error('Failed to add expense');
    } finally {
      setIsUploading(false);
    }
  };

  const handleAddCategory = async (name: string): Promise<boolean> => {
    const success = await addCategory(name);
    if (success) {
      setFormData(prev => ({ ...prev, category: name }));
    }
    return success;
  };

  return (
    <div className="pb-32">
      {/* Header with Add Expense Button */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between mb-6"
      >
        <div>
          <h1 className="text-2xl font-bold text-foreground">Add Expense</h1>
          <p className="text-muted-foreground mt-1">Record, import, or scan expenses</p>
        </div>
        <AnimatePresence>
          {!isScrolled && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <Button 
                onClick={() => handleSubmit()} 
                className="px-5 gap-2 bg-primary text-primary-foreground hover:bg-primary/90 shadow-md"
                disabled={isLoading || isUploading}
              >
                {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                Add Expense
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* ═══════════════════════════════════════════ */}
      {/* SECTION 1: Quick Import (Upload Tables + Scan Receipts) */}
      {/* ═══════════════════════════════════════════ */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="card-elevated p-5 mb-4">
        <div className="flex items-center gap-2 mb-4">
          <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
            <Upload className="h-4 w-4 text-primary" />
          </div>
          <div>
            <h3 className="text-base font-bold text-foreground">Quick Import</h3>
            <p className="text-xs text-muted-foreground">Upload tables or scan receipt images</p>
          </div>
        </div>
        
        <div className="grid grid-cols-1 gap-3">
          {/* Upload Tables Row */}
          <div className="flex items-center gap-3 p-3 rounded-xl bg-muted/30 border border-border/50">
            <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
              <Upload className="h-4 w-4 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground">Upload Tables</p>
              <p className="text-xs text-muted-foreground">PDF, Excel (.xls/.xlsx), CSV files</p>
            </div>
            <div className="flex gap-2 shrink-0">
              <CSVImporter onImportComplete={handleCSVImportComplete} />
              <ClipboardPasteImporter onImportComplete={handleCSVImportComplete} />
            </div>
          </div>

          {/* Scan Receipts Row */}
          <div className="flex items-center gap-3 p-3 rounded-xl bg-muted/30 border border-border/50">
            <div className="h-9 w-9 rounded-lg bg-action/10 flex items-center justify-center shrink-0">
              <Camera className="h-4 w-4 text-action" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground">Scan Receipts</p>
              <p className="text-xs text-muted-foreground">Take photo or upload receipt images</p>
            </div>
            <div className="shrink-0">
              <MultiImageScanner onScanComplete={handleScanComplete} />
            </div>
          </div>
        </div>
      </motion.div>

      {/* ═══════════════════════════════════════════ */}
      {/* SECTION 2: Manual Entry Form */}
      {/* ═══════════════════════════════════════════ */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="card-elevated p-5 mb-4">
        <div className="flex items-center gap-2 mb-5">
          <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
            <PenLine className="h-4 w-4 text-primary" />
          </div>
          <div>
            <h3 className="text-base font-bold text-foreground">Manual Entry</h3>
            <p className="text-xs text-muted-foreground">Fill in expense details by hand</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* 1. Date (required) */}
          <div>
            <Label htmlFor="date" className="text-sm font-bold text-foreground mb-2 flex items-center gap-2">
              <Calendar className="h-4 w-4 text-primary" />
              Purchase Date <span className="text-destructive">*</span>
            </Label>
            <Input
              id="date" type="date" value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              className="w-full bg-background border-2 border-input focus:border-primary text-foreground font-medium"
              required
            />
          </div>

          {/* 2. Expense Item (required) */}
          <div>
            <Label className="text-sm font-bold text-foreground mb-2 block">
              Expense Item <span className="text-destructive">*</span>
            </Label>
            <ExpenseItemSelector
              items={categoryNames}
              value={formData.category}
              onChange={(value) => setFormData({ ...formData, category: value })}
              onAddItem={handleAddCategory}
              onUpdateItem={updateCategory}
              onDeleteItem={deleteCategory}
              isLoading={categoriesLoading}
              itemCategories={categoryParentMap}
              categoryObjects={categories}
            />
            {formData.category && (
              <Input
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder={`Describe ${formData.category} details (optional)...`}
                className="mt-3 bg-background border-2 border-input focus:border-primary"
              />
            )}
          </div>

          {/* 3. Amount (required) */}
          <div>
            <Label className="text-sm font-bold text-foreground mb-2 block">
              Amount (KES) <span className="text-destructive">*</span>
            </Label>
            <div className="flex items-center gap-3">
              <Button type="button" variant="outline" size="icon" onClick={() => handleAmountChange(-100)} className="h-12 w-12 rounded-xl border-2">
                <Minus className="h-5 w-5" />
              </Button>
              <Input
                type="number" min="0" step="1" value={formData.amount || ''}
                onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })}
                placeholder="0"
                className="flex-1 text-center text-2xl font-bold h-12 bg-background border-2 border-input focus:border-primary"
              />
              <Button type="button" variant="outline" size="icon" onClick={() => handleAmountChange(100)} className="h-12 w-12 rounded-xl border-2">
                <Plus className="h-5 w-5" />
              </Button>
            </div>
            <p className="text-xs text-muted-foreground text-center mt-1.5">Tap +/- to adjust by 100</p>
          </div>

          {/* 4. Supplier (optional) */}
          <div>
            <Label className="text-sm font-bold text-foreground mb-2 flex items-center gap-2">
              Supplier
              <span className="text-xs font-normal text-muted-foreground">(optional)</span>
            </Label>
            <SupplierSelector
              suppliers={suppliers}
              value={formData.supplier}
              onChange={(value) => setFormData({ ...formData, supplier: value })}
              onAdd={addSupplier}
              onUpdate={updateSupplier}
              onDelete={deleteSupplier}
              isLoading={suppliersLoading}
            />
          </div>

          {/* 5. Budget Match (optional) */}
          <div>
            <Label className="text-sm font-bold text-foreground mb-2 flex items-center gap-2">
              Matches Budget Estimate?
              <span className="text-xs font-normal text-muted-foreground">(optional)</span>
            </Label>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setFormData({ ...formData, matchesBudget: formData.matchesBudget === true ? null : true })}
                className={cn(
                  "flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 transition-all duration-200 text-sm font-medium",
                  formData.matchesBudget === true
                    ? "border-green-500 bg-green-500/10 text-green-600 dark:text-green-400 shadow-sm"
                    : "border-border bg-card text-foreground hover:border-green-500/50"
                )}
              >
                <ThumbsUp className="h-4 w-4" />
                Yes
              </button>
              <button
                type="button"
                onClick={() => setFormData({ ...formData, matchesBudget: formData.matchesBudget === false ? null : false })}
                className={cn(
                  "flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 transition-all duration-200 text-sm font-medium",
                  formData.matchesBudget === false
                    ? "border-red-500 bg-red-500/10 text-red-600 dark:text-red-400 shadow-sm"
                    : "border-border bg-card text-foreground hover:border-red-500/50"
                )}
              >
                <ThumbsDown className="h-4 w-4" />
                No
              </button>
            </div>
            <p className="text-xs text-muted-foreground mt-1">Does this cost match your planned budget?</p>
          </div>

          {/* 6. Construction Phase (optional) */}
          <div>
            <Label className="text-sm font-bold text-foreground mb-2 flex items-center gap-2">
              Construction Phase
              <span className="text-xs font-normal text-muted-foreground">(optional)</span>
            </Label>
            <PhaseSelector
              phases={phaseNames}
              value={formData.phase}
              onChange={(value) => setFormData({ ...formData, phase: value })}
              onAdd={addPhase}
              onUpdate={updatePhase}
              onDelete={deletePhase}
              isLoading={phasesLoading}
              phaseObjects={phases}
            />
          </div>

          {/* 7. Additional Details (optional, toggleable) */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <Label className="text-sm font-bold text-foreground flex items-center gap-1">
                Additional Details
                <span className="text-xs font-normal text-muted-foreground">(optional)</span>
              </Label>
              {showOptionalSection ? (
                <Button type="button" variant="ghost" size="sm" onClick={() => { setShowOptionalSection(false); setFormData({ ...formData, notes: '' }); }} className="text-destructive h-7 text-xs">
                  <Trash2 className="h-3 w-3 mr-1" />Remove
                </Button>
              ) : (
                <Button type="button" variant="ghost" size="sm" onClick={() => setShowOptionalSection(true)} className="text-primary h-7 text-xs">
                  <Plus className="h-3 w-3 mr-1" />Add
                </Button>
              )}
            </div>
            <AnimatePresence>
              {showOptionalSection && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                  <Textarea
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    placeholder="Add any extra details here..."
                    className="w-full bg-background border-2 border-input focus:border-primary min-h-[60px]"
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </form>
      </motion.div>

      {/* Sticky Submit - Bottom when scrolled (orange/gold action color) */}
      <AnimatePresence>
        {isScrolled && (
          <motion.div
            initial={{ opacity: 0, y: 100 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 100 }}
            className="fixed bottom-20 left-0 right-0 p-4 bg-background/95 backdrop-blur-sm border-t border-border z-40"
          >
            <Button onClick={() => handleSubmit()} className="w-full btn-primary h-14 text-lg font-semibold" disabled={isLoading || isUploading}>
              {isUploading ? (
                <><Loader2 className="h-5 w-5 animate-spin mr-2" />Adding...</>
              ) : (
                <><Plus className="h-5 w-5 mr-2" />Add Expense</>
              )}
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dialogs */}
      <ReceiptReviewDialog
        isOpen={showReviewDialog} onClose={() => setShowReviewDialog(false)}
        scanResult={scanResult} receiptUrl={scanReceiptUrl} previewUrl={scanPreviewUrl}
        categories={categoryNames} phases={phaseNames} defaultPhase={defaultPhase}
        onSubmit={handleMultiItemSubmit} onRescan={() => setShowReviewDialog(false)}
      />
      <CSVReviewDialog
        isOpen={showCSVReviewDialog} onClose={() => setShowCSVReviewDialog(false)}
        importedItems={csvItems} defaultSupplier={csvSupplier} defaultDate={csvDate}
        categories={categoryNames} phases={phaseNames} defaultPhase={defaultPhase}
        onSubmit={handleCSVSubmit}
      />
    </div>
  );
}
