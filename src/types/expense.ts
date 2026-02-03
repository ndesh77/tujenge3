export interface Expense {
  id: string;
  description: string;
  supplier: string;
  amount: number;
  quantity: number;
  unitPrice: number;
  date: string;
  category: string; // Dynamic - user-defined categories
  phase: string;    // Dynamic - user-defined phases
  status: ExpenseStatus;
  receiptUrl?: string;
  createdAt: string;
}

// Default categories - for reference only, actual categories come from database
export const DEFAULT_EXPENSE_CATEGORIES = [
  'Materials',
  'Labor',
  'Equipment',
  'Transport',
  'Services',
  'Utilities',
  'Other',
];

// Default phases - for reference only, actual phases come from database
export const DEFAULT_CONSTRUCTION_PHASES = [
  'Preparation',
  'Site Clearance',
  'Foundation',
  'Walling',
  'Roofing',
  'Finishing',
  'Interiors',
];

// Keep for backwards compatibility in filters
export type ExpenseCategory = string;
export type ConstructionPhase = string;

export const CONSTRUCTION_PHASES = DEFAULT_CONSTRUCTION_PHASES;
export const EXPENSE_CATEGORIES = DEFAULT_EXPENSE_CATEGORIES;

export type ExpenseStatus = 'pending' | 'approved' | 'rejected';

// Single item extracted from receipt
export interface ExtractedLineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  amount: number;
  category: ExpenseCategory;
}

// Full OCR result with multiple items
export interface OCRResult {
  success: boolean;
  data: {
    supplier: string;
    date: string;
    totalAmount: number;
    items: ExtractedLineItem[];
    confidence: number;
    rawText: string;
  };
}

// Legacy single-item format for backwards compatibility
export interface LegacyOCRData {
  description: string;
  supplier: string;
  amount: number;
  quantity: number;
  unitPrice: number;
  date: string;
  category: ExpenseCategory;
  confidence: number;
  rawText: string;
}

export interface ExpenseStats {
  totalExpenses: number;
  totalAmount: number;
  pendingCount: number;
  pendingAmount: number;
  categoryBreakdown: Record<ExpenseCategory, number>;
}
