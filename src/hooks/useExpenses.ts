import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Expense, ExpenseCategory, ExpenseStats, ConstructionPhase } from '@/types/expense';
import { toast } from 'sonner';

export function useExpenses() {
  const { user } = useAuth();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<ExpenseStats>({
    totalExpenses: 0,
    totalAmount: 0,
    pendingCount: 0,
    pendingAmount: 0,
    categoryBreakdown: {
      Materials: 0,
      Labor: 0,
      Equipment: 0,
      Transport: 0,
      Services: 0,
      Other: 0,
    },
  });

  const calculateStats = useCallback((expenseList: Expense[]): ExpenseStats => {
    const categoryBreakdown: Record<ExpenseCategory, number> = {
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

    expenseList.forEach((expense) => {
      totalAmount += expense.amount;
      const category = expense.category as ExpenseCategory;
      if (categoryBreakdown[category] !== undefined) {
        categoryBreakdown[category] += expense.amount;
      }
      
      if (expense.status === 'pending') {
        pendingCount++;
        pendingAmount += expense.amount;
      }
    });

    return {
      totalExpenses: expenseList.length,
      totalAmount,
      pendingCount,
      pendingAmount,
      categoryBreakdown,
    };
  }, []);

  const fetchExpenses = useCallback(async () => {
    if (!user) {
      setExpenses([]);
      setStats(calculateStats([]));
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('expenses')
        .select('*')
        .order('date', { ascending: false });

      if (error) throw error;

      const formattedExpenses: Expense[] = (data || []).map((item) => ({
        id: item.id,
        description: item.description,
        supplier: item.supplier,
        amount: Number(item.amount),
        quantity: Number(item.quantity),
        unitPrice: Number(item.unit_price),
        date: item.date,
        category: item.category as ExpenseCategory,
        phase: ((item as any).phase || 'Foundation') as ConstructionPhase,
        status: item.status as 'pending' | 'approved' | 'rejected',
        receiptUrl: item.receipt_url || undefined,
        matchesBudget: (item as any).matches_budget ?? null,
        createdAt: item.created_at,
      }));

      setExpenses(formattedExpenses);
      setStats(calculateStats(formattedExpenses));
    } catch (error) {
      console.error('Error fetching expenses:', error);
      toast.error('Failed to load expenses');
    } finally {
      setLoading(false);
    }
  }, [user, calculateStats]);

  useEffect(() => {
    fetchExpenses();
  }, [fetchExpenses]);

  const addExpense = async (expense: Omit<Expense, 'id' | 'createdAt'>) => {
    if (!user) {
      toast.error('Please sign in to add expenses');
      return null;
    }

    try {
      const { data, error } = await supabase
        .from('expenses')
        .insert({
          user_id: user.id,
          description: expense.description,
          supplier: expense.supplier,
          amount: expense.amount,
          quantity: expense.quantity,
          unit_price: expense.unitPrice,
          date: expense.date,
          category: expense.category,
          status: expense.status,
          receipt_url: expense.receiptUrl,
          matches_budget: expense.matchesBudget ?? null,
        } as any)
        .select()
        .single();

      if (error) throw error;

      const newExpense: Expense = {
        id: data.id,
        description: data.description,
        supplier: data.supplier,
        amount: Number(data.amount),
        quantity: Number(data.quantity),
        unitPrice: Number(data.unit_price),
        date: data.date,
        category: data.category as ExpenseCategory,
        phase: expense.phase || 'Foundation',
        status: data.status as 'pending' | 'approved' | 'rejected',
        receiptUrl: data.receipt_url || undefined,
        matchesBudget: (data as any).matches_budget ?? null,
        createdAt: data.created_at,
      };

      setExpenses((prev) => [newExpense, ...prev]);
      setStats(calculateStats([newExpense, ...expenses]));
      
      return newExpense;
    } catch (error) {
      console.error('Error adding expense:', error);
      toast.error('Failed to add expense');
      return null;
    }
  };

  const updateExpense = async (id: string, updates: Partial<Expense>) => {
    try {
      const { error } = await supabase
        .from('expenses')
        .update({
          description: updates.description,
          supplier: updates.supplier,
          amount: updates.amount,
          quantity: updates.quantity,
          unit_price: updates.unitPrice,
          date: updates.date,
          category: updates.category,
          phase: updates.phase,
          status: updates.status,
          receipt_url: updates.receiptUrl,
        })
        .eq('id', id);

      if (error) throw error;

      setExpenses((prev) =>
        prev.map((exp) => (exp.id === id ? { ...exp, ...updates } : exp))
      );
      toast.success('Expense updated');
    } catch (error) {
      console.error('Error updating expense:', error);
      toast.error('Failed to update expense');
    }
  };

  const deleteExpense = async (id: string) => {
    try {
      const { error } = await supabase.from('expenses').delete().eq('id', id);

      if (error) throw error;

      const updated = expenses.filter((exp) => exp.id !== id);
      setExpenses(updated);
      setStats(calculateStats(updated));
      toast.success('Expense deleted');
    } catch (error) {
      console.error('Error deleting expense:', error);
      toast.error('Failed to delete expense');
    }
  };

  return {
    expenses,
    stats,
    loading,
    addExpense,
    updateExpense,
    deleteExpense,
    refetch: fetchExpenses,
  };
}
