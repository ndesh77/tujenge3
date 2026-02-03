import { Expense, ExpenseStats } from '@/types/expense';

export const mockExpenses: Expense[] = [
  {
    id: '1',
    description: 'Cement bags - Grade 42.5',
    supplier: 'ABC Hardware Ltd',
    amount: 42500,
    quantity: 50,
    unitPrice: 850,
    date: '2025-01-30',
    category: 'Materials',
    phase: 'Foundation',
    status: 'approved',
    createdAt: '2025-01-30T09:00:00Z',
  },
  {
    id: '2',
    description: 'Steel reinforcement bars',
    supplier: 'MetalWorks Inc',
    amount: 125000,
    quantity: 100,
    unitPrice: 1250,
    date: '2025-01-29',
    category: 'Materials',
    phase: 'Foundation',
    status: 'approved',
    createdAt: '2025-01-29T14:30:00Z',
  },
  {
    id: '3',
    description: 'Excavator rental - 3 days',
    supplier: 'Heavy Equipment Rentals',
    amount: 75000,
    quantity: 3,
    unitPrice: 25000,
    date: '2025-01-28',
    category: 'Equipment',
    phase: 'Site Clearance',
    status: 'pending',
    createdAt: '2025-01-28T08:00:00Z',
  },
  {
    id: '4',
    description: 'Electrical wiring installation',
    supplier: 'Spark Electric Co',
    amount: 35000,
    quantity: 1,
    unitPrice: 35000,
    date: '2025-01-27',
    category: 'Services',
    phase: 'Finishing',
    status: 'approved',
    createdAt: '2025-01-27T16:45:00Z',
  },
  {
    id: '5',
    description: 'Construction crew wages - Week 4',
    supplier: 'BuildForce Agency',
    amount: 180000,
    quantity: 12,
    unitPrice: 15000,
    date: '2025-01-26',
    category: 'Labor',
    phase: 'Walling',
    status: 'approved',
    createdAt: '2025-01-26T17:00:00Z',
  },
  {
    id: '6',
    description: 'Gravel delivery - 20 tons',
    supplier: 'QuarryMasters',
    amount: 28000,
    quantity: 20,
    unitPrice: 1400,
    date: '2025-01-25',
    category: 'Transport',
    phase: 'Foundation',
    status: 'pending',
    createdAt: '2025-01-25T10:15:00Z',
  },
  {
    id: '7',
    description: 'Plumbing fixtures set',
    supplier: 'WaterWorks Supply',
    amount: 45000,
    quantity: 15,
    unitPrice: 3000,
    date: '2025-01-24',
    category: 'Materials',
    phase: 'Interiors',
    status: 'approved',
    createdAt: '2025-01-24T11:30:00Z',
  },
  {
    id: '8',
    description: 'Safety equipment and gear',
    supplier: 'SafetyFirst Store',
    amount: 18500,
    quantity: 25,
    unitPrice: 740,
    date: '2025-01-23',
    category: 'Other',
    phase: 'Preparation',
    status: 'approved',
    createdAt: '2025-01-23T09:45:00Z',
  },
];

export const calculateStats = (expenses: Expense[]): ExpenseStats => {
  const categoryBreakdown: Record<string, number> = {
    Materials: 0,
    Labor: 0,
    Equipment: 0,
    Transport: 0,
    Services: 0,
    Other: 0,
  };

  let totalAmount = 0;
  let pendingCount = 0;
  let pendingAmount = 0;

  expenses.forEach((expense) => {
    totalAmount += expense.amount;
    categoryBreakdown[expense.category] += expense.amount;
    
    if (expense.status === 'pending') {
      pendingCount++;
      pendingAmount += expense.amount;
    }
  });

  return {
    totalExpenses: expenses.length,
    totalAmount,
    pendingCount,
    pendingAmount,
    categoryBreakdown: categoryBreakdown as Record<any, number>,
  };
};

export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('en-KE', {
    style: 'currency',
    currency: 'KES',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
};

export const formatDate = (dateString: string): string => {
  return new Date(dateString).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};
