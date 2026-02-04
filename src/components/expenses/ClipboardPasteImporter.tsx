import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ClipboardPaste, FileSpreadsheet, Loader2, AlertCircle, CheckCircle2, X } from 'lucide-react';
import { ExtractedLineItem } from '@/types/expense';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog';
import { toast } from 'sonner';

interface ClipboardPasteImporterProps {
  onImportComplete: (items: ExtractedLineItem[], supplier: string, date: string) => void;
}

interface ParsedRow {
  description: string;
  quantity: number;
  unitPrice: number;
  amount: number;
}

// Category keywords for auto-detection
const CATEGORY_KEYWORDS: Record<string, string[]> = {
  Materials: ["cement", "sand", "gravel", "aggregate", "concrete", "brick", "block", "tile", "lumber", "wood", "plywood", "drywall", "steel", "rebar", "pipe", "wire", "cable", "insulation", "roofing", "shingle", "paint", "adhesive", "sealant", "mortar", "nail", "screw", "bolt"],
  Labor: ["labor", "wage", "salary", "worker", "contractor", "manpower", "installation", "service charge", "workmanship"],
  Equipment: ["tool", "drill", "saw", "hammer", "machine", "generator", "mixer", "scaffolding", "ladder", "wheelbarrow", "compressor", "pump", "crane", "excavator", "rental"],
  Transport: ["delivery", "transport", "freight", "shipping", "fuel", "petrol", "diesel", "truck", "lorry", "haulage"],
  Services: ["inspection", "permit", "license", "survey", "architect", "engineer", "consultant", "design", "testing"],
  Utilities: ["electricity", "water", "gas", "bill", "meter", "connection"],
};

function detectCategory(description: string): string {
  const lowerDesc = description.toLowerCase();
  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    if (keywords.some(kw => lowerDesc.includes(kw))) {
      return category;
    }
  }
  return "Other";
}

function parseClipboardData(text: string): ParsedRow[] {
  const rows: ParsedRow[] = [];
  const lines = text.trim().split('\n');
  
  for (const line of lines) {
    if (!line.trim()) continue;
    
    // Try tab-separated first (Excel/Sheets paste)
    let cells = line.split('\t');
    
    // If no tabs, try comma-separated
    if (cells.length === 1) {
      cells = line.split(',').map(c => c.trim());
    }
    
    // If still single cell, try multiple spaces
    if (cells.length === 1) {
      cells = line.split(/\s{2,}/).map(c => c.trim());
    }
    
    // Skip header rows (common header keywords)
    const firstCell = cells[0]?.toLowerCase() || '';
    if (firstCell.includes('description') || firstCell.includes('item') || 
        firstCell.includes('product') || firstCell === 'qty' || firstCell === 'quantity') {
      continue;
    }
    
    // Parse based on number of columns
    if (cells.length >= 2) {
      const description = cells[0]?.trim() || '';
      if (!description || description.length < 2) continue;
      
      // Try to find numeric values
      const numericCells = cells.slice(1).map(c => {
        // Remove currency symbols and parse
        const cleaned = c.replace(/[KES,\$€£\s]/gi, '').trim();
        return parseFloat(cleaned) || 0;
      }).filter(n => n > 0);
      
      let quantity = 1;
      let unitPrice = 0;
      let amount = 0;
      
      if (numericCells.length >= 3) {
        // Format: Description | Quantity | Unit Price | Amount
        quantity = numericCells[0] || 1;
        unitPrice = numericCells[1] || 0;
        amount = numericCells[2] || quantity * unitPrice;
      } else if (numericCells.length === 2) {
        // Could be: Qty + UnitPrice OR Qty + Amount OR UnitPrice + Amount
        // Assume Qty + UnitPrice if first is small integer
        if (numericCells[0] <= 100 && Number.isInteger(numericCells[0])) {
          quantity = numericCells[0];
          unitPrice = numericCells[1];
          amount = quantity * unitPrice;
        } else {
          // Assume UnitPrice + Amount (single item)
          unitPrice = numericCells[0];
          amount = numericCells[1];
          quantity = amount / unitPrice || 1;
        }
      } else if (numericCells.length === 1) {
        // Only amount provided
        amount = numericCells[0];
        unitPrice = amount;
        quantity = 1;
      }
      
      if (amount > 0 || unitPrice > 0) {
        rows.push({
          description,
          quantity: Math.round(quantity * 100) / 100,
          unitPrice: Math.round(unitPrice * 100) / 100,
          amount: Math.round((amount || quantity * unitPrice) * 100) / 100,
        });
      }
    }
  }
  
  return rows;
}

export function ClipboardPasteImporter({ onImportComplete }: ClipboardPasteImporterProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [pastedText, setPastedText] = useState('');
  const [parsedRows, setParsedRows] = useState<ParsedRow[]>([]);
  const [isParsing, setIsParsing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const text = e.clipboardData.getData('text');
    setPastedText(text);
    parseText(text);
  };

  const handleTextChange = (text: string) => {
    setPastedText(text);
    if (text.trim()) {
      parseText(text);
    } else {
      setParsedRows([]);
      setError(null);
    }
  };

  const parseText = (text: string) => {
    setIsParsing(true);
    setError(null);
    
    try {
      const rows = parseClipboardData(text);
      if (rows.length === 0) {
        setError('No valid expense data found. Make sure your data includes description and amount columns.');
      }
      setParsedRows(rows);
    } catch (err) {
      setError('Failed to parse pasted data. Please check the format.');
      setParsedRows([]);
    } finally {
      setIsParsing(false);
    }
  };

  const handleImport = () => {
    if (parsedRows.length === 0) {
      toast.error('No items to import');
      return;
    }

    const items: ExtractedLineItem[] = parsedRows.map((row, index) => ({
      id: `paste-${Date.now()}-${index}`,
      description: row.description,
      quantity: row.quantity,
      unitPrice: row.unitPrice,
      amount: row.amount,
      category: detectCategory(row.description),
    }));

    const today = new Date().toISOString().split('T')[0];
    onImportComplete(items, 'Pasted Data', today);
    
    // Reset and close
    setPastedText('');
    setParsedRows([]);
    setError(null);
    setIsOpen(false);
    
    toast.success(`Parsed ${items.length} item${items.length > 1 ? 's' : ''} from clipboard`);
  };

  const totalAmount = parsedRows.reduce((sum, row) => sum + row.amount, 0);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {
      setIsOpen(open);
      if (!open) {
        setPastedText('');
        setParsedRows([]);
        setError(null);
      }
    }}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <ClipboardPaste className="h-4 w-4" />
          Paste Table
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl max-h-[85vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-primary" />
            Paste from Spreadsheet
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-4 py-4">
          {/* Input area */}
          <div className="space-y-2">
            <Label htmlFor="paste-area">
              Paste data from Excel, Google Sheets, or any table
            </Label>
            <Textarea
              id="paste-area"
              placeholder={`Paste your table data here...

Example formats:
Item Name    Qty    Unit Price    Amount
Cement       10     850           8500
Sand         5      1200          6000

Or comma-separated:
Cement, 10, 850, 8500
Sand, 5, 1200, 6000`}
              value={pastedText}
              onChange={(e) => handleTextChange(e.target.value)}
              onPaste={handlePaste}
              className="min-h-[120px] font-mono text-sm"
            />
            <p className="text-xs text-muted-foreground">
              Supports: Tab-separated (Excel/Sheets), comma-separated, or space-separated columns
            </p>
          </div>

          {/* Status */}
          <AnimatePresence mode="wait">
            {isParsing && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex items-center gap-2 text-muted-foreground"
              >
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Parsing...</span>
              </motion.div>
            )}

            {error && !isParsing && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex items-center gap-2 text-destructive text-sm"
              >
                <AlertCircle className="h-4 w-4" />
                <span>{error}</span>
              </motion.div>
            )}

            {parsedRows.length > 0 && !isParsing && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-3"
              >
                <div className="flex items-center gap-2 text-success text-sm">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Found {parsedRows.length} item{parsedRows.length > 1 ? 's' : ''}</span>
                </div>

                {/* Preview table */}
                <div className="border rounded-lg overflow-hidden">
                  <div className="max-h-[200px] overflow-y-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-muted/50 sticky top-0">
                        <tr>
                          <th className="text-left p-2 font-medium">Description</th>
                          <th className="text-right p-2 font-medium">Qty</th>
                          <th className="text-right p-2 font-medium">Unit</th>
                          <th className="text-right p-2 font-medium">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {parsedRows.map((row, idx) => (
                          <tr key={idx} className="border-t border-border/50">
                            <td className="p-2 truncate max-w-[200px]">{row.description}</td>
                            <td className="p-2 text-right tabular-nums">{row.quantity}</td>
                            <td className="p-2 text-right tabular-nums">{row.unitPrice.toLocaleString()}</td>
                            <td className="p-2 text-right tabular-nums font-medium">{row.amount.toLocaleString()}</td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="bg-muted/30 border-t">
                        <tr>
                          <td colSpan={3} className="p-2 text-right font-medium">Total:</td>
                          <td className="p-2 text-right font-bold tabular-nums">
                            KES {totalAmount.toLocaleString()}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <DialogFooter className="flex-shrink-0 border-t pt-4">
          <Button variant="outline" onClick={() => setIsOpen(false)}>
            Cancel
          </Button>
          <Button 
            onClick={handleImport} 
            disabled={parsedRows.length === 0 || isParsing}
            className="gap-2"
          >
            <ClipboardPaste className="h-4 w-4" />
            Import {parsedRows.length} Item{parsedRows.length !== 1 ? 's' : ''}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}