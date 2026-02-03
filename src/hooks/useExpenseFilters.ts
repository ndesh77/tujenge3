import { useState, useMemo, useCallback } from 'react';
import { Expense, ExpenseCategory, ConstructionPhase } from '@/types/expense';
import { ExpenseFiltersState } from '@/components/expenses/ExpenseFilters';

export function useExpenseFilters(expenses: Expense[]) {
  const [filters, setFilters] = useState<ExpenseFiltersState>({
    category: 'all',
    phase: 'all',
    dateFrom: '',
    dateTo: '',
  });

  const filteredExpenses = useMemo(() => {
    return expenses.filter((expense) => {
      // Category filter
      if (filters.category !== 'all' && expense.category !== filters.category) {
        return false;
      }

      // Phase filter
      if (filters.phase !== 'all' && expense.phase !== filters.phase) {
        return false;
      }

      // Date range filter
      if (filters.dateFrom) {
        const fromDate = new Date(filters.dateFrom);
        const expenseDate = new Date(expense.date);
        if (expenseDate < fromDate) {
          return false;
        }
      }

      if (filters.dateTo) {
        const toDate = new Date(filters.dateTo);
        const expenseDate = new Date(expense.date);
        if (expenseDate > toDate) {
          return false;
        }
      }

      return true;
    });
  }, [expenses, filters]);

  const filteredStats = useMemo(() => {
    const categoryBreakdown: Record<ExpenseCategory, number> = {
      Materials: 0,
      Labor: 0,
      Equipment: 0,
      Transport: 0,
      Services: 0,
      Other: 0,
    };

    const phaseBreakdown: Record<ConstructionPhase, number> = {
      'Preparation': 0,
      'Site Clearance': 0,
      'Foundation': 0,
      'Walling': 0,
      'Roofing': 0,
      'Finishing': 0,
      'Interiors': 0,
    };

    let totalAmount = 0;
    let pendingCount = 0;
    let pendingAmount = 0;

    filteredExpenses.forEach((expense) => {
      totalAmount += expense.amount;
      
      // Category breakdown
      if (categoryBreakdown[expense.category] !== undefined) {
        categoryBreakdown[expense.category] += expense.amount;
      }

      // Phase breakdown
      if (phaseBreakdown[expense.phase] !== undefined) {
        phaseBreakdown[expense.phase] += expense.amount;
      }

      if (expense.status === 'pending') {
        pendingCount++;
        pendingAmount += expense.amount;
      }
    });

    return {
      totalExpenses: filteredExpenses.length,
      totalAmount,
      pendingCount,
      pendingAmount,
      categoryBreakdown,
      phaseBreakdown,
    };
  }, [filteredExpenses]);

  const updateFilters = useCallback((newFilters: ExpenseFiltersState) => {
    setFilters(newFilters);
  }, []);

  return {
    filters,
    filteredExpenses,
    filteredStats,
    updateFilters,
  };
}
