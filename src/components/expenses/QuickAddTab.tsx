import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Expense, ExtractedLineItem, OCRResult } from '@/types/expense';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { 
  Camera, Plus, Minus, Upload, Loader2, Check, FileSpreadsheet, 
  ScanLine, ClipboardList, ChevronDown, ChevronUp, Trash2, Calendar
} from 'lucide-react';
import { toast } from 'sonner';
import { formatCurrency } from '@/data/mockExpenses';
import { useCustomCategories } from '@/hooks/useCustomCategories';
import { useCustomPhases } from '@/hooks/useCustomPhases';
import { useCustomSuppliers } from '@/hooks/useCustomSuppliers';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { AddCustomOptionDialog } from './AddCustomOptionDialog';
import { MultiImageScanner } from './MultiImageScanner';
import { CSVImporter } from './CSVImporter';
import { ClipboardPasteImporter } from './ClipboardPasteImporter';
import { ReceiptReviewDialog } from './ReceiptReviewDialog';
import { CSVReviewDialog } from './CSVReviewDialog';
import { cn } from '@/lib/utils';

// Reusable horizontal checkbox selector component
interface CheckboxSelectorProps {
  options: string[];
  value: string;
  onChange: (value: string) => void;
  isLoading?: boolean;
}

function CheckboxSelector({ options, value, onChange, isLoading }: CheckboxSelectorProps) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-4">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => {
        const isSelected = value === option;
        return (
          <button
            key={option}
            type="button"
            onClick={() => onChange(option)}
            className={cn(
              "flex items-center gap-2 px-3 py-2 rounded-lg border-2 transition-all duration-200",
              "text-sm font-medium whitespace-nowrap",
              isSelected
                ? "border-primary bg-primary/10 text-primary shadow-sm"
                : "border-border bg-card text-foreground hover:border-primary/50 hover:bg-muted/50"
            )}
          >
            <div
              className={cn(
                "h-4 w-4 rounded border-2 flex items-center justify-center transition-all",
                isSelected
                  ? "border-primary bg-primary"
                  : "border-muted-foreground/40 bg-transparent"
              )}
            >
              {isSelected && <Check className="h-3 w-3 text-primary-foreground" />}
            </div>
            <span>{option}</span>
          </button>
        );
      })}
    </div>
  );
}

interface QuickAddTabProps {
  onAdd: (expense: Omit<Expense, 'id' | 'createdAt'>) => Promise<Expense | null>;
  expenses?: Expense[];
}

export function QuickAddTab({ onAdd, expenses = [] }: QuickAddTabProps) {
  const { user } = useAuth();
  const { categoryNames, addCategory, isLoading: categoriesLoading } = useCustomCategories();
  const { phaseNames, addPhase, isLoading: phasesLoading } = useCustomPhases();
  const { suppliers, addSupplier, isLoading: suppliersLoading } = useCustomSuppliers();

  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    description: '',
    category: '',
    phase: '',
    supplier: '',
    amount: 0,
    notes: '',
    receiptFile: null as File | null,
  });

  const [showPhaseSection, setShowPhaseSection] = useState(true);
  const [showNotesSection, setShowNotesSection] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [showAddPhase, setShowAddPhase] = useState(false);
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

  const isLoading = categoriesLoading || phasesLoading || suppliersLoading;
  const defaultPhase = phaseNames[0] || 'Preparation';

  // Track scroll for sticky button
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 200);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleAmountChange = (delta: number) => {
    setFormData(prev => ({
      ...prev,
      amount: Math.max(0, prev.amount + delta)
    }));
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
      if (result) successCount++;
    }
    if (successCount > 0) {
      toast.success(`Added ${successCount} expense${successCount > 1 ? 's' : ''}!`);
    }
    setScanResult(null);
    setScanReceiptUrl(undefined);
    setScanPreviewUrl(undefined);
    setShowReviewDialog(false);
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
      if (result) successCount++;
    }
    if (successCount > 0) {
      toast.success(`Added ${successCount} expense${successCount > 1 ? 's' : ''} from import!`);
    }
    setCsvItems([]);
    setCsvSupplier('');
    setCsvDate('');
    setShowCSVReviewDialog(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.category) {
      toast.error('Please select a category');
      return;
    }

    if (formData.amount <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    setIsUploading(true);

    try {
      const result = await onAdd({
        description: formData.description || formData.category,
        supplier: formData.supplier || suppliers[0]?.name || 'Not specified',
        amount: formData.amount,
        quantity: 1,
        unitPrice: formData.amount,
        date: formData.date,
        category: formData.category,
        phase: formData.phase || defaultPhase,
        status: 'pending',
      });

      if (result) {
        toast.success('Expense recorded!', {
          description: `${formatCurrency(result.amount)} - ${result.description}`,
        });

        setFormData({
          date: new Date().toISOString().split('T')[0],
          description: '',
          category: '',
          phase: '',
          supplier: '',
          amount: 0,
          notes: '',
          receiptFile: null,
        });
      }
    } catch (error) {
      console.error('Error adding expense:', error);
      toast.error('Failed to add expense');
    } finally {
      setIsUploading(false);
    }
  };

  const handleAddCategory = async (name: string) => {
    await addCategory(name);
    setFormData({ ...formData, category: name });
    setShowAddCategory(false);
  };

  const handleAddPhase = async (name: string) => {
    await addPhase(name);
    setFormData({ ...formData, phase: name });
    setShowAddPhase(false);
  };

  return (
    <div className="pb-32">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6"
      >
        <h1 className="text-2xl font-bold text-foreground">Add Expense</h1>
        <p className="text-muted-foreground mt-1">Record expenses manually or import from files</p>
      </motion.div>

      {/* Import Options */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="card-elevated p-5 mb-6"
      >
        <h3 className="text-base font-bold text-foreground mb-4 flex items-center gap-2">
          <FileSpreadsheet className="h-5 w-5 text-primary" />
          Import Expenses
        </h3>
        <p className="text-sm text-muted-foreground mb-4">
          Import from CSV, Excel, PDF, or scan receipts with AI
        </p>
        <div className="flex flex-wrap gap-3">
          <MultiImageScanner onScanComplete={handleScanComplete} />
          <CSVImporter onImportComplete={handleCSVImportComplete} />
          <ClipboardPasteImporter onImportComplete={handleCSVImportComplete} />
        </div>
      </motion.div>

      {/* Manual Entry Form */}
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Sticky Submit Button - Top */}
        <AnimatePresence>
          {!isScrolled && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex justify-end"
            >
              <Button
                type="submit"
                className="btn-primary px-6"
                disabled={isLoading || isUploading}
              >
                {isUploading ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Plus className="h-4 w-4 mr-2" />
                )}
                Add Expense
              </Button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Date */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="card-elevated p-5"
        >
          <Label htmlFor="date" className="text-base font-bold text-foreground mb-3 block flex items-center gap-2">
            <Calendar className="h-5 w-5 text-primary" />
            Purchase Date
          </Label>
          <Input
            id="date"
            type="date"
            value={formData.date}
            onChange={(e) => setFormData({ ...formData, date: e.target.value })}
            className="w-full bg-background border-2 border-input focus:border-primary text-foreground font-medium"
            required
          />
        </motion.div>

        {/* Item Description */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="card-elevated p-5"
        >
          <Label htmlFor="description" className="text-base font-bold text-foreground mb-3 block">
            Item Details
          </Label>
          <Input
            id="description"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            placeholder="e.g., Cement bags, steel bars, paint..."
            className="w-full bg-background border-2 border-input focus:border-primary"
          />
        </motion.div>

        {/* Category Selection */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="card-elevated p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <Label className="text-base font-bold text-foreground">Expense Category</Label>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setShowAddCategory(true)}
              className="text-primary h-8"
            >
              <Plus className="h-4 w-4 mr-1" />
              Add New
            </Button>
          </div>
          <CheckboxSelector
            options={categoryNames}
            value={formData.category}
            onChange={(value) => setFormData({ ...formData, category: value })}
            isLoading={isLoading}
          />
        </motion.div>

        {/* Amount with +/- buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="card-elevated p-5"
        >
          <Label className="text-base font-bold text-foreground mb-3 block">
            Amount (KES)
          </Label>
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => handleAmountChange(-100)}
              className="h-12 w-12 rounded-xl border-2"
            >
              <Minus className="h-5 w-5" />
            </Button>
            <Input
              type="number"
              min="0"
              step="1"
              value={formData.amount || ''}
              onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })}
              placeholder="0"
              className="flex-1 text-center text-2xl font-bold h-12 bg-background border-2 border-input focus:border-primary"
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => handleAmountChange(100)}
              className="h-12 w-12 rounded-xl border-2"
            >
              <Plus className="h-5 w-5" />
            </Button>
          </div>
          <p className="text-sm text-muted-foreground text-center mt-2">
            Tap +/- to adjust by 100
          </p>
        </motion.div>

        {/* Optional Notes */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="card-elevated p-5"
        >
          <div className="flex items-center justify-between mb-3">
            <Label className="text-base font-bold text-foreground flex items-center gap-2">
              Additional Notes
              <span className="text-xs font-normal text-muted-foreground">(optional)</span>
            </Label>
            {showNotesSection ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setShowNotesSection(false);
                  setFormData({ ...formData, notes: '' });
                }}
                className="text-destructive h-8"
              >
                <Trash2 className="h-4 w-4 mr-1" />
                Remove
              </Button>
            ) : (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowNotesSection(true)}
                className="text-primary h-8"
              >
                <Plus className="h-4 w-4 mr-1" />
                Add
              </Button>
            )}
          </div>
          <AnimatePresence>
            {showNotesSection && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
              >
                <Textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Add any extra details here..."
                  className="w-full bg-background border-2 border-input focus:border-primary min-h-[80px]"
                />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Construction Phase - Optional */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="card-elevated p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <Label className="text-base font-bold text-foreground flex items-center gap-2">
              Construction Phase
              <span className="text-xs font-normal text-muted-foreground">(optional)</span>
            </Label>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowAddPhase(true)}
                className="text-primary h-8"
              >
                <Plus className="h-4 w-4 mr-1" />
                Add New
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowPhaseSection(!showPhaseSection)}
                className="h-8"
              >
                {showPhaseSection ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>
          <AnimatePresence>
            {showPhaseSection && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
              >
                <CheckboxSelector
                  options={phaseNames}
                  value={formData.phase}
                  onChange={(value) => setFormData({ ...formData, phase: value })}
                  isLoading={isLoading}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </form>

      {/* Sticky Submit Button - Bottom when scrolled */}
      <AnimatePresence>
        {isScrolled && (
          <motion.div
            initial={{ opacity: 0, y: 100 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 100 }}
            className="fixed bottom-20 left-0 right-0 p-4 bg-background/95 backdrop-blur-sm border-t border-border z-40"
          >
            <Button
              type="submit"
              onClick={handleSubmit}
              className="w-full btn-primary h-14 text-lg font-semibold"
              disabled={isLoading || isUploading}
            >
              {isUploading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin mr-2" />
                  Adding...
                </>
              ) : (
                <>
                  <Plus className="h-5 w-5 mr-2" />
                  Add Expense
                </>
              )}
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add Custom Category Dialog */}
      <AddCustomOptionDialog
        isOpen={showAddCategory}
        onClose={() => setShowAddCategory(false)}
        onAdd={handleAddCategory}
        title="Add Category"
        placeholder="Enter category name"
      />

      {/* Add Custom Phase Dialog */}
      <AddCustomOptionDialog
        isOpen={showAddPhase}
        onClose={() => setShowAddPhase(false)}
        onAdd={handleAddPhase}
        title="Add Phase"
        placeholder="Enter phase name"
      />

      {/* Receipt Review Dialog */}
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
        onRescan={() => setShowReviewDialog(false)}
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
