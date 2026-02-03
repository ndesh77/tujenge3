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
import { formatCurrency } from '@/data/mockExpenses';
import { Expense, ExpenseStats } from '@/types/expense';

interface DashboardTabProps {
  expenses: Expense[];
  stats: ExpenseStats;
  loading: boolean;
}

export function DashboardTab({ expenses, stats, loading }: DashboardTabProps) {
  const now = new Date();
  const thisMonthExpenses = expenses.filter((exp) => {
    const expDate = new Date(exp.date);
    return expDate.getMonth() === now.getMonth() && expDate.getFullYear() === now.getFullYear();
  });
  const thisMonthTotal = thisMonthExpenses.reduce((sum, exp) => sum + exp.amount, 0);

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
        </p>
      </motion.div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <StatCard
          title="Total Expenses"
          value={formatCurrency(stats.totalAmount)}
          subtitle={`${stats.totalExpenses} items`}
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
          value={formatCurrency(stats.pendingAmount)}
          subtitle={`${stats.pendingCount} items`}
          icon={Clock}
          delay={0.2}
        />
        <StatCard
          title="Categories"
          value={Object.values(stats.categoryBreakdown).filter(v => v > 0).length.toString()}
          subtitle="Active"
          icon={FileText}
          delay={0.3}
        />
      </div>

      {/* Charts */}
      <div className="space-y-6 mb-6">
        <MonthlyTrendChart expenses={expenses} />
        <CategoryBreakdownChart data={stats.categoryBreakdown} />
      </div>

      {/* Recent Expenses */}
      {loading ? (
        <div className="card-elevated p-8 flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : (
        <ExpenseList expenses={expenses} />
      )}
    </div>
  );
}
