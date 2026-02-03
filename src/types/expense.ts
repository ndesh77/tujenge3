export interface Expense {
  id: string;
  description: string;
  supplier: string;
  amount: number;
  quantity: number;
  unitPrice: number;
  date: string;
  category: ExpenseCategory;
  phase: ConstructionPhase;
  status: ExpenseStatus;
  receiptUrl?: string;
  createdAt: string;
}

export type ExpenseCategory = 
  | 'Materials'
  | 'Labor'
  | 'Equipment'
  | 'Transport'
  | 'Services'
  | 'Other';

export type ConstructionPhase = 
  | 'Preparation'
  | 'Site Clearance'
  | 'Foundation'
  | 'Walling'
  | 'Roofing'
  | 'Finishing'
  | 'Interiors';

export const CONSTRUCTION_PHASES: ConstructionPhase[] = [
  'Preparation',
  'Site Clearance',
  'Foundation',
  'Walling',
  'Roofing',
  'Finishing',
  'Interiors',
];

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Materials',
  'Labor',
  'Equipment',
  'Transport',
  'Services',
  'Other',
];

export type ExpenseStatus = 'pending' | 'approved' | 'rejected';

export interface OCRResult {
  success: boolean;
  data: {
    description: string;
    supplier: string;
    amount: number;
    quantity: number;
    unitPrice: number;
    date: string;
    category: ExpenseCategory;
    confidence: number;
    rawText: string;
  };
}

export interface ExpenseStats {
  totalExpenses: number;
  totalAmount: number;
  pendingCount: number;
  pendingAmount: number;
  categoryBreakdown: Record<ExpenseCategory, number>;
}
