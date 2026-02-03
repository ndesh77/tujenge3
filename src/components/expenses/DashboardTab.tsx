import { motion } from 'framer-motion';
import { 
  Wallet, 
  TrendingUp, 
  Clock, 
  FileText,
  Loader2 
} from 'lucide-react';
import { StatCard } from './StatCard';
import { ExpenseList } from './ExpenseList';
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

  const hasFilters = filters.category !== 'all' || filters.phase !== 'all' || filters.dateFrom !== '' || filters.dateTo !== '';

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

      {/* Filters */}
      <ExpenseFilters filters={filters} onFiltersChange={updateFilters} />

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-4 mb-6">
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
          title="Pending"
          value={formatCurrency(filteredStats.pendingAmount)}
          subtitle={`${filteredStats.pendingCount} items`}
          icon={Clock}
          delay={0.2}
        />
        <StatCard
          title="Categories"
          value={Object.values(filteredStats.categoryBreakdown).filter(v => v > 0).length.toString()}
          subtitle="Active"
          icon={FileText}
          delay={0.3}
        />
      </div>

      {/* Charts */}
      <div className="space-y-6 mb-6">
        <MonthlyTrendChart expenses={filteredExpenses} />
        <CategoryBreakdownChart data={filteredStats.categoryBreakdown} />
        <PhaseBreakdownChart data={filteredStats.phaseBreakdown} />
      </div>

      {/* Recent Expenses */}
      {loading ? (
        <div className="card-elevated p-8 flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : (
        <ExpenseList 
          expenses={filteredExpenses}
          onUpdateExpense={onUpdateExpense}
          onDeleteExpense={onDeleteExpense}
        />
      )}
    </div>
  );
}
