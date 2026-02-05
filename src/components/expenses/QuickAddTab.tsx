import { useState } from 'react';
import { motion } from 'framer-motion';
import { Expense } from '@/types/expense';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Camera, Plus, Upload, Loader2, Check } from 'lucide-react';
import { toast } from 'sonner';
import { formatCurrency } from '@/data/mockExpenses';
import { useCustomCategories } from '@/hooks/useCustomCategories';
import { useCustomPhases } from '@/hooks/useCustomPhases';
import { useCustomSuppliers } from '@/hooks/useCustomSuppliers';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { AddCustomOptionDialog } from './AddCustomOptionDialog';
import { MaterialsSubcategory } from './MaterialsSubcategory';
import { SupplierSelector } from './SupplierSelector';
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
              "flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 transition-all duration-200",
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
}

// Default material subcategories
const MATERIAL_SUBCATEGORIES = [
  'Cement',
  'Steel',
  'Nails',
  'Sand',
  'Timber',
  'Blocks',
  'Paint',
  'Pipes',
  'Wiring',
  'Other',
];

export function QuickAddTab({ onAdd }: QuickAddTabProps) {
  const { user } = useAuth();
  const { categoryNames, addCategory, isLoading: categoriesLoading } = useCustomCategories();
  const { phaseNames, addPhase, isLoading: phasesLoading } = useCustomPhases();
  const { 
    suppliers, 
    addSupplier, 
    updateSupplier, 
    deleteSupplier, 
    isLoading: suppliersLoading 
  } = useCustomSuppliers();

  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    category: '',
    phase: '',
    supplier: '',
    materialSubcategory: '',
    amount: '',
    receiptFile: null as File | null,
  });

  const [isUploading, setIsUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [showAddPhase, setShowAddPhase] = useState(false);

  const isLoading = categoriesLoading || phasesLoading || suppliersLoading;
  const isMaterialsSelected = formData.category === 'Materials';

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFormData({ ...formData, receiptFile: file });
      // Create preview URL
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    }
  };

  const uploadReceipt = async (file: File): Promise<string | null> => {
    if (!user) return null;

    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('receipts')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      // Get signed URL
      const { data: signedData, error: signedError } = await supabase.storage
        .from('receipts')
        .createSignedUrl(fileName, 60 * 60 * 24 * 365); // 1 year

      if (signedError) throw signedError;

      return signedData.signedUrl;
    } catch (error) {
      console.error('Error uploading receipt:', error);
      return null;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.category) {
      toast.error('Please select a category');
      return;
    }

    if (!formData.phase) {
      toast.error('Please select a construction phase');
      return;
    }

    const amount = parseFloat(formData.amount) || 0;
    if (amount <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    setIsUploading(true);

    try {
      let receiptUrl: string | undefined;

      // Upload receipt if provided
      if (formData.receiptFile) {
        const url = await uploadReceipt(formData.receiptFile);
        if (url) {
          receiptUrl = url;
        }
      }

      // Build description
      let description = formData.category;
      if (isMaterialsSelected && formData.materialSubcategory) {
        description = `${formData.materialSubcategory} (Materials)`;
      }

      const result = await onAdd({
        description,
        supplier: formData.supplier || 'Not specified',
        amount,
        quantity: 1,
        unitPrice: amount,
        date: formData.date,
        category: formData.category,
        phase: formData.phase,
        status: 'pending', // Pending for later processing
        receiptUrl,
      });

      if (result) {
        toast.success('Expense recorded!', {
          description: `${formatCurrency(result.amount)} - ${description}`,
        });

        // Reset form
        setFormData({
          date: new Date().toISOString().split('T')[0],
          category: '',
          phase: '',
          supplier: '',
          materialSubcategory: '',
          amount: '',
          receiptFile: null,
        });
        setPreviewUrl(null);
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
    <div className="pb-24">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6"
      >
        <h1 className="text-2xl font-bold text-foreground">Quick Add</h1>
        <p className="text-muted-foreground mt-1">Fast expense entry with receipt upload</p>
      </motion.div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Date */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="card-elevated p-6"
        >
          <Label htmlFor="date" className="text-sm font-medium mb-3 block">
            Purchase Date
          </Label>
          <Input
            id="date"
            type="date"
            value={formData.date}
            onChange={(e) => setFormData({ ...formData, date: e.target.value })}
            className="w-full"
            required
          />
        </motion.div>

        {/* Category Selection */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="card-elevated p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <Label className="text-sm font-medium">Expense Category</Label>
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
            onChange={(value) => setFormData({ ...formData, category: value, materialSubcategory: '' })}
            isLoading={isLoading}
          />
        </motion.div>

        {/* Materials Subcategory - Only show when Materials is selected */}
        {isMaterialsSelected && (
          <MaterialsSubcategory
            value={formData.materialSubcategory}
            onChange={(value) => setFormData({ ...formData, materialSubcategory: value })}
            subcategories={MATERIAL_SUBCATEGORIES}
          />
        )}

        {/* Phase Selection */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="card-elevated p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <Label className="text-sm font-medium">Construction Phase</Label>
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
          </div>

          <CheckboxSelector
            options={phaseNames}
            value={formData.phase}
            onChange={(value) => setFormData({ ...formData, phase: value })}
            isLoading={isLoading}
          />
        </motion.div>

        {/* Supplier Selection */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.22 }}
          className="card-elevated p-6"
        >
          <Label className="text-sm font-medium mb-4 block">
            Supplier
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
        </motion.div>

        {/* Amount */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="card-elevated p-6"
        >
          <Label htmlFor="amount" className="text-sm font-medium mb-3 block">
            Amount (KES)
          </Label>
          <Input
            id="amount"
            type="number"
            min="0"
            step="0.01"
            value={formData.amount}
            onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
            placeholder="Enter amount"
            className="w-full text-lg"
            required
          />
        </motion.div>

        {/* Receipt Upload */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="card-elevated p-6"
        >
          <Label className="text-sm font-medium mb-3 block">
            Receipt / Document
          </Label>

          <div className="space-y-4">
            {/* Upload Button */}
            <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-border rounded-xl cursor-pointer hover:border-primary/50 hover:bg-muted/30 transition-colors">
              <div className="flex flex-col items-center justify-center pt-5 pb-6">
                {previewUrl ? (
                  <div className="relative">
                    <img
                      src={previewUrl}
                      alt="Receipt preview"
                      className="h-20 w-auto rounded-lg object-cover"
                    />
                    <div className="absolute -top-2 -right-2 bg-primary text-primary-foreground rounded-full p-1">
                      <Camera className="h-3 w-3" />
                    </div>
                  </div>
                ) : (
                  <>
                    <Upload className="h-8 w-8 text-muted-foreground mb-2" />
                    <p className="text-sm text-muted-foreground">
                      Tap to upload receipt
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      JPG, PNG, PDF up to 10MB
                    </p>
                  </>
                )}
              </div>
              <input
                type="file"
                accept="image/*,.pdf"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            {/* Camera capture for mobile */}
            <label className="flex items-center justify-center gap-2 w-full py-3 border border-border rounded-xl cursor-pointer hover:border-primary/50 hover:bg-muted/30 transition-colors">
              <Camera className="h-5 w-5 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">Take Photo</span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>
        </motion.div>

        {/* Submit Button */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
        >
          <Button
            type="submit"
            className="w-full btn-primary h-14 text-lg"
            disabled={isLoading || isUploading}
          >
            {isUploading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin mr-2" />
                Uploading...
              </>
            ) : (
              'Submit Expense'
            )}
          </Button>
        </motion.div>
      </form>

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
    </div>
  );
}
