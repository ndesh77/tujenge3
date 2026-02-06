import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Upload, 
  FileSpreadsheet, 
  CheckCircle2, 
  AlertCircle,
  Loader2,
  Download,
  Info
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ExtractedLineItem } from '@/types/expense';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { toast } from 'sonner';

interface CSVImporterProps {
  onImportComplete: (items: ExtractedLineItem[], supplier: string, date: string) => void;
}

type ImportState = 'idle' | 'parsing' | 'complete' | 'error';

interface ParsedCSVRow {
  description: string;
  quantity: number;
  unitPrice: number;
  amount: number;
  category: string;
  supplier?: string;
  date?: string;
}

export function CSVImporter({ onImportComplete }: CSVImporterProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [importState, setImportState] = useState<ImportState>('idle');
  const [isDragging, setIsDragging] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [parsedData, setParsedData] = useState<ParsedCSVRow[] | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const parseCSV = (content: string): ParsedCSVRow[] => {
    const lines = content.trim().split('\n');
    if (lines.length < 2) {
      throw new Error('CSV file must have a header row and at least one data row');
    }

    // Parse header - be flexible with column names
    const header = lines[0].toLowerCase().split(',').map(h => h.trim().replace(/"/g, ''));
    
    // Find column indices (flexible matching)
    const findColumn = (names: string[]): number => {
      for (const name of names) {
        const idx = header.findIndex(h => h.includes(name));
        if (idx !== -1) return idx;
      }
      return -1;
    };

    const descIdx = findColumn(['description', 'item', 'name', 'product']);
    const qtyIdx = findColumn(['quantity', 'qty', 'count']);
    const priceIdx = findColumn(['unit price', 'unitprice', 'price', 'unit_price', 'rate']);
    const amountIdx = findColumn(['amount', 'total', 'subtotal', 'sum']);
    const categoryIdx = findColumn(['category', 'type', 'cat']);
    const supplierIdx = findColumn(['supplier', 'vendor', 'store', 'merchant']);
    const dateIdx = findColumn(['date', 'purchase date', 'transaction date']);

    if (descIdx === -1) {
      throw new Error('CSV must have a description/item column');
    }

    const rows: ParsedCSVRow[] = [];
    
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      // Handle quoted fields with commas
      const values: string[] = [];
      let current = '';
      let inQuotes = false;
      
      for (const char of line) {
        if (char === '"') {
          inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
          values.push(current.trim());
          current = '';
        } else {
          current += char;
        }
      }
      values.push(current.trim());

      const getValue = (idx: number): string => {
        return idx !== -1 && idx < values.length ? values[idx].replace(/"/g, '').trim() : '';
      };

      const getNumber = (idx: number): number => {
        const val = getValue(idx).replace(/[^0-9.-]/g, '');
        return parseFloat(val) || 0;
      };

      const description = getValue(descIdx);
      if (!description) continue;

      const quantity = qtyIdx !== -1 ? getNumber(qtyIdx) : 1;
      let unitPrice = priceIdx !== -1 ? getNumber(priceIdx) : 0;
      let amount = amountIdx !== -1 ? getNumber(amountIdx) : 0;

      // Calculate missing values
      if (amount === 0 && unitPrice > 0) {
        amount = quantity * unitPrice;
      } else if (unitPrice === 0 && amount > 0 && quantity > 0) {
        unitPrice = amount / quantity;
      }

      rows.push({
        description,
        quantity,
        unitPrice,
        amount,
        category: getValue(categoryIdx) || 'Other',
        supplier: getValue(supplierIdx) || undefined,
        date: getValue(dateIdx) || undefined,
      });
    }

    return rows;
  };

  const handleFileSelect = async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.csv')) {
      toast.error('Please upload a CSV file');
      return;
    }

    setImportState('parsing');
    setErrorMessage(null);

    try {
      const content = await file.text();
      const parsed = parseCSV(content);
      
      if (parsed.length === 0) {
        throw new Error('No valid data rows found in CSV');
      }

      setParsedData(parsed);
      setImportState('complete');

      // Convert to ExtractedLineItem format
      const items: ExtractedLineItem[] = parsed.map((row, index) => ({
        id: `csv-${Date.now()}-${index}`,
        description: row.description,
        quantity: row.quantity,
        unitPrice: row.unitPrice,
        amount: row.amount,
        category: row.category,
      }));

      // Use first row's supplier/date or defaults
      const supplier = parsed.find(r => r.supplier)?.supplier || 'CSV Import';
      const date = parsed.find(r => r.date)?.date || new Date().toISOString().split('T')[0];

      setTimeout(() => {
        onImportComplete(items, supplier, date);
        setIsOpen(false);
        toast.success(`Imported ${items.length} items from CSV`);
      }, 500);

    } catch (error) {
      console.error('CSV parse error:', error);
      setImportState('error');
      setErrorMessage(error instanceof Error ? error.message : 'Failed to parse CSV');
      toast.error('Import failed', { 
        description: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  };

  const resetState = () => {
    setImportState('idle');
    setParsedData(null);
    setErrorMessage(null);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFileSelect(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFileSelect(file);
  };

  const downloadTemplate = () => {
    const template = `Description,Quantity,Unit Price,Amount,Category,Supplier,Date
"Cement Bags",50,850,42500,Materials,ABC Hardware,2026-01-15
"PVC Pipes 2 inch",20,350,7000,Materials,ABC Hardware,2026-01-15
"Labor - Mason",8,1500,12000,Labor,John Contractor,2026-01-16`;
    
    const blob = new Blob([template], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'expense_import_template.csv';
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Template downloaded');
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {
      setIsOpen(open);
      if (!open) resetState();
    }}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5 text-xs">
          <Upload className="h-3.5 w-3.5" />
          Upload Tables
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-primary" />
            Upload Tables
          </DialogTitle>
          <p className="text-xs text-muted-foreground mt-1">
            Import data from PDFs, Excel (.xls/.xlsx) or CSV files
          </p>
        </DialogHeader>

        <input
          ref={fileInputRef}
          type="file"
          accept=".csv"
          className="hidden"
          onChange={handleFileChange}
        />

        <div className="mt-4">
          <AnimatePresence mode="wait">
            {importState === 'idle' && (
              <motion.div
                key="idle"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-4"
              >
                {/* Template download */}
                <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/50 border border-border">
                  <Info className="h-5 w-5 text-muted-foreground shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-sm text-foreground font-medium">CSV Format</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Your CSV should have columns: Description, Quantity, Unit Price, Amount, Category (optional), Supplier (optional), Date (optional)
                    </p>
                    <Button 
                      variant="link" 
                      size="sm" 
                      className="h-auto p-0 mt-2"
                      onClick={downloadTemplate}
                    >
                      <Download className="h-3.5 w-3.5 mr-1" />
                      Download Template
                    </Button>
                  </div>
                </div>

                {/* Upload zone */}
                <div
                  className={`upload-zone cursor-pointer ${isDragging ? 'active' : ''}`}
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <div className="flex flex-col items-center gap-3 py-6">
                    <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10">
                      <Upload className="h-7 w-7 text-primary" />
                    </div>
                    <div className="text-center">
                      <p className="font-semibold text-foreground">Drop CSV file here</p>
                      <p className="text-sm text-muted-foreground mt-1">
                        or click to browse
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {importState === 'parsing' && (
              <motion.div
                key="parsing"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center justify-center py-12"
              >
                <Loader2 className="h-10 w-10 text-primary animate-spin" />
                <p className="mt-4 font-medium text-foreground">Parsing CSV...</p>
                <p className="mt-1 text-sm text-muted-foreground">Reading expense data</p>
              </motion.div>
            )}

            {importState === 'complete' && (
              <motion.div
                key="complete"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center justify-center py-12"
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', bounce: 0.5 }}
                >
                  <CheckCircle2 className="h-12 w-12 text-success" />
                </motion.div>
                <p className="mt-4 font-medium text-foreground">Import Complete!</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {parsedData?.length || 0} items ready for review
                </p>
              </motion.div>
            )}

            {importState === 'error' && (
              <motion.div
                key="error"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center justify-center py-12"
              >
                <AlertCircle className="h-12 w-12 text-destructive" />
                <p className="mt-4 font-medium text-foreground">Import Failed</p>
                <p className="mt-1 text-sm text-muted-foreground text-center max-w-xs">
                  {errorMessage}
                </p>
                <Button variant="outline" className="mt-4" onClick={resetState}>
                  Try Again
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </DialogContent>
    </Dialog>
  );
}
