import { useState, useMemo, useCallback } from 'react';
import { Expense, ExpenseCategory, ConstructionPhase } from '@/types/expense';
import { ExpenseFiltersState } from '@/components/expenses/ExpenseFilters';

export function useExpenseFilters(expenses: Expense[]) {
  const [filters, setFilters] = useState<ExpenseFiltersState>({
    category: 'all',
    phase: 'all',
    dateFrom: '',
    dateTo: '',
    search: '',
    amountMin: '',
    amountMax: '',
  });

  const filteredExpenses = useMemo(() => {
    return expenses.filter((expense) => {
      // Search filter
      if (filters.search) {
        const searchLower = filters.search.toLowerCase();
        const matchesSearch = 
          expense.description.toLowerCase().includes(searchLower) ||
          expense.supplier.toLowerCase().includes(searchLower);
        if (!matchesSearch) return false;
      }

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

      // Amount range filter
      if (filters.amountMin) {
        const minAmount = parseFloat(filters.amountMin);
        if (!isNaN(minAmount) && expense.amount < minAmount) {
          return false;
        }
      }

      if (filters.amountMax) {
        const maxAmount = parseFloat(filters.amountMax);
        if (!isNaN(maxAmount) && expense.amount > maxAmount) {
          return false;
        }
      }

      return true;
    });
  }, [expenses, filters]);

  const filteredStats = useMemo(() => {
    // Build dynamic category breakdown from actual expenses
    const categoryBreakdown: Record<ExpenseCategory, number> = {};
    const phaseBreakdown: Record<ConstructionPhase, number> = {};

    let totalAmount = 0;
    let pendingCount = 0;
    let pendingAmount = 0;

    filteredExpenses.forEach((expense) => {
      totalAmount += expense.amount;
      
      // Category breakdown - dynamic
      if (!categoryBreakdown[expense.category]) {
        categoryBreakdown[expense.category] = 0;
      }
      categoryBreakdown[expense.category] += expense.amount;

      // Phase breakdown - dynamic
      if (expense.phase) {
        if (!phaseBreakdown[expense.phase]) {
          phaseBreakdown[expense.phase] = 0;
        }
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
