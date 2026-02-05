import { useState } from 'react';
import { Download, FileText, FileSpreadsheet, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Expense } from '@/types/expense';
import { toast } from 'sonner';
import { format } from 'date-fns';

interface ExportButtonProps {
  expenses: Expense[];
  disabled?: boolean;
}

export function ExportButton({ expenses, disabled }: ExportButtonProps) {
  const [isExporting, setIsExporting] = useState(false);

  const formatCurrency = (amount: number) => {
    return `KES ${amount.toLocaleString()}`;
  };

  const exportToCSV = () => {
    if (expenses.length === 0) {
      toast.error('No expenses to export');
      return;
    }

    setIsExporting(true);
    
    try {
      const headers = ['Date', 'Description', 'Supplier', 'Category', 'Phase', 'Quantity', 'Unit Price', 'Amount', 'Status'];
      const rows = expenses.map(exp => [
        format(new Date(exp.date), 'yyyy-MM-dd'),
        `"${exp.description.replace(/"/g, '""')}"`,
        `"${exp.supplier.replace(/"/g, '""')}"`,
        exp.category,
        exp.phase || '',
        exp.quantity,
        exp.unitPrice,
        exp.amount,
        exp.status,
      ]);

      const csvContent = [
        headers.join(','),
        ...rows.map(row => row.join(','))
      ].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      
      link.setAttribute('href', url);
      link.setAttribute('download', `expenses_${format(new Date(), 'yyyy-MM-dd')}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      toast.success(`Exported ${expenses.length} expenses to CSV`);
    } catch (error) {
      toast.error('Failed to export CSV');
      console.error('CSV export error:', error);
    } finally {
      setIsExporting(false);
    }
  };

  const exportToPDF = () => {
    if (expenses.length === 0) {
      toast.error('No expenses to export');
      return;
    }

    setIsExporting(true);
    
    try {
      // Calculate totals
      const totalAmount = expenses.reduce((sum, exp) => sum + exp.amount, 0);
      const categoryTotals: Record<string, number> = {};
      expenses.forEach(exp => {
        categoryTotals[exp.category] = (categoryTotals[exp.category] || 0) + exp.amount;
      });

      // Create a printable HTML document
      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Expense Report - ${format(new Date(), 'yyyy-MM-dd')}</title>
          <style>
            body { font-family: 'Inter', Arial, sans-serif; margin: 40px; color: #1a1a2e; }
            h1 { color: #3b82f6; margin-bottom: 5px; }
            .subtitle { color: #6b7280; margin-bottom: 30px; }
            .summary { background: linear-gradient(135deg, #3b82f6, #8b5cf6); color: white; padding: 20px; border-radius: 12px; margin-bottom: 30px; }
            .summary h2 { margin: 0 0 10px 0; font-size: 14px; opacity: 0.9; }
            .summary .amount { font-size: 28px; font-weight: 700; }
            .categories { display: flex; gap: 15px; flex-wrap: wrap; margin-bottom: 30px; }
            .category-card { background: #f8fafc; padding: 15px; border-radius: 8px; min-width: 120px; border: 1px solid #e2e8f0; }
            .category-card .name { font-size: 12px; color: #6b7280; margin-bottom: 5px; }
            .category-card .value { font-size: 16px; font-weight: 600; color: #1e293b; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th { background: #f1f5f9; color: #475569; font-weight: 600; text-align: left; padding: 12px; border-bottom: 2px solid #e2e8f0; }
            td { padding: 12px; border-bottom: 1px solid #e2e8f0; }
            tr:nth-child(even) { background: #fafafa; }
            .amount-cell { text-align: right; font-weight: 500; color: #1e293b; }
            .footer { margin-top: 40px; text-align: center; color: #9ca3af; font-size: 12px; }
            @media print { body { margin: 20px; } }
          </style>
        </head>
        <body>
          <h1>Expense Report</h1>
          <p class="subtitle">Generated on ${format(new Date(), 'MMMM d, yyyy')}</p>
          
          <div class="summary">
            <h2>TOTAL EXPENSES</h2>
            <div class="amount">${formatCurrency(totalAmount)}</div>
            <p style="margin: 10px 0 0 0; opacity: 0.9;">${expenses.length} transactions</p>
          </div>
          
          <h3 style="color: #475569; margin-bottom: 15px;">Category Breakdown</h3>
          <div class="categories">
            ${Object.entries(categoryTotals)
              .sort((a, b) => b[1] - a[1])
              .map(([cat, amount]) => `
                <div class="category-card">
                  <div class="name">${cat}</div>
                  <div class="value">${formatCurrency(amount)}</div>
                </div>
              `).join('')}
          </div>
          
          <h3 style="color: #475569; margin-bottom: 10px;">Transaction Details</h3>
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Description</th>
                <th>Category</th>
                <th>Phase</th>
                <th style="text-align: right;">Amount</th>
              </tr>
            </thead>
            <tbody>
              ${expenses.map(exp => `
                <tr>
                  <td>${format(new Date(exp.date), 'MMM d, yyyy')}</td>
                  <td>${exp.description}</td>
                  <td>${exp.category}</td>
                  <td>${exp.phase || '-'}</td>
                  <td class="amount-cell">${formatCurrency(exp.amount)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          
          <div class="footer">
            <p>Generated by Housebuilder Costing</p>
          </div>
        </body>
        </html>
      `;

      // Open print dialog
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(htmlContent);
        printWindow.document.close();
        printWindow.focus();
        setTimeout(() => {
          printWindow.print();
        }, 250);
        toast.success('PDF report ready for printing');
      } else {
        toast.error('Please allow popups to export PDF');
      }
    } catch (error) {
      toast.error('Failed to export PDF');
      console.error('PDF export error:', error);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button 
          variant="outline" 
          size="sm" 
          disabled={disabled || isExporting}
          className="gap-2"
        >
          {isExporting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Download className="h-4 w-4" />
          )}
          Export
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={exportToCSV} className="gap-2">
          <FileSpreadsheet className="h-4 w-4" />
          Export as CSV
        </DropdownMenuItem>
        <DropdownMenuItem onClick={exportToPDF} className="gap-2">
          <FileText className="h-4 w-4" />
          Export as PDF
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
