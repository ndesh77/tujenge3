import { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Wallet, 
  TrendingUp, 
  FileText,
  Loader2 
} from 'lucide-react';
import { StatCard } from './StatCard';
import { RecentPurchasesList } from './RecentPurchasesList';
import { MonthlyTrendChart } from './MonthlyTrendChart';
import { CategoryBreakdownChart } from './CategoryBreakdownChart';
import { PhaseBreakdownChart } from './PhaseBreakdownChart';
import { ExpenseFilters } from './ExpenseFilters';
import { useExpenseFilters } from '@/hooks/useExpenseFilters';
import { formatCurrency } from '@/data/mockExpenses';
import { Expense, ExpenseStats } from '@/types/expense';

interface DashboardTabProps {
  expenses: Expense[];
  stats: ExpenseStats;
  loading: boolean;
  onUpdateExpense: (id: string, updates: Partial<Expense>) => Promise<void>;
  onDeleteExpense: (id: string) => Promise<void>;
}

export function DashboardTab({ expenses, stats, loading, onUpdateExpense, onDeleteExpense }: DashboardTabProps) {
  const { filters, filteredExpenses, filteredStats, updateFilters } = useExpenseFilters(expenses);
  
  const now = new Date();
  const thisMonthExpenses = filteredExpenses.filter((exp) => {
    const expDate = new Date(exp.date);
    return expDate.getMonth() === now.getMonth() && expDate.getFullYear() === now.getFullYear();
  });
  const thisMonthTotal = thisMonthExpenses.reduce((sum, exp) => sum + exp.amount, 0);

  const hasFilters = filters.category !== 'all' || filters.phase !== 'all' || filters.dateFrom !== '' || filters.dateTo !== '' || filters.amountMin !== '' || filters.amountMax !== '';

  return (
    <div className="pb-24">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6"
      >
        <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
        <p className="text-muted-foreground mt-1">
          Track and manage your project expenses
          {hasFilters && <span className="text-primary ml-1">(Filtered)</span>}
        </p>
      </motion.div>

      {/* Stats Grid */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <StatCard
          title="Total Expenses"
          value={formatCurrency(filteredStats.totalAmount)}
          subtitle={`${filteredStats.totalExpenses} items`}
          icon={Wallet}
          delay={0}
        />
        <StatCard
          title="This Month"
          value={formatCurrency(thisMonthTotal)}
          subtitle={now.toLocaleDateString('en-US', { month: 'short' })}
          icon={TrendingUp}
          delay={0.1}
        />
        <StatCard
          title="Categories"
          value={Object.values(filteredStats.categoryBreakdown).filter(v => v > 0).length.toString()}
          subtitle="Active"
          icon={FileText}
          delay={0.2}
        />
      </div>

      {/* Recent Expenses - First */}
      <div className="mb-6">
        {loading ? (
          <div className="card-elevated p-8 flex items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : (
          <RecentPurchasesList 
            expenses={filteredExpenses}
            title="Recent Expenses"
            maxItems={6}
            showActions={true}
            onUpdateExpense={onUpdateExpense}
            onDeleteExpense={onDeleteExpense}
          />
        )}
      </div>

      {/* Filters - Second */}
      <ExpenseFilters filters={filters} onFiltersChange={updateFilters} />

      {/* Charts - Last */}
      <div className="space-y-6 mt-6">
        <MonthlyTrendChart expenses={filteredExpenses} />
        <CategoryBreakdownChart data={filteredStats.categoryBreakdown} />
        <PhaseBreakdownChart data={filteredStats.phaseBreakdown} />
      </div>
    </div>
  );
}
