import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { 
  Wallet, 
  TrendingUp, 
  FileText,
  Loader2,
  BarChart3,
  Receipt,
  Calendar
} from 'lucide-react';
import { StatCardWithDetails } from './StatCardWithDetails';
import { RecentPurchasesList } from './RecentPurchasesList';
import { MonthlyTrendChart } from './MonthlyTrendChart';
import { CategoryBreakdownChart } from './CategoryBreakdownChart';
import { PhaseBreakdownChart } from './PhaseBreakdownChart';
import { ExpenseFilters } from './ExpenseFilters';
import { DateRangePresets } from './DateRangePresets';
import { ExpenseDataTable } from './ExpenseDataTable';
import { EditExpenseDialog } from './EditExpenseDialog';
import { useExpenseFilters } from '@/hooks/useExpenseFilters';
import { formatCurrency } from '@/data/mockExpenses';
import { Expense, ExpenseStats } from '@/types/expense';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { format, subDays } from 'date-fns';

interface DashboardTabProps {
  expenses: Expense[];
  stats: ExpenseStats;
  loading: boolean;
  onUpdateExpense: (id: string, updates: Partial<Expense>) => Promise<void>;
  onDeleteExpense: (id: string) => Promise<void>;
}

export function DashboardTab({ expenses, stats, loading, onUpdateExpense, onDeleteExpense }: DashboardTabProps) {
  const { filters, filteredExpenses, filteredStats, updateFilters } = useExpenseFilters(expenses);
  const [activePreset, setActivePreset] = useState<string>('All Time');
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null);
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  
  const now = new Date();
  const thisMonthExpenses = filteredExpenses.filter((exp) => {
    const expDate = new Date(exp.date);
    return expDate.getMonth() === now.getMonth() && expDate.getFullYear() === now.getFullYear();
  });
  const thisMonthTotal = thisMonthExpenses.reduce((sum, exp) => sum + exp.amount, 0);

  // Calculate last month for comparison
  const lastMonthExpenses = expenses.filter((exp) => {
    const expDate = new Date(exp.date);
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1);
    return expDate.getMonth() === lastMonth.getMonth() && expDate.getFullYear() === lastMonth.getFullYear();
  });
  const lastMonthTotal = lastMonthExpenses.reduce((sum, exp) => sum + exp.amount, 0);
  
  const monthlyTrend = lastMonthTotal > 0 
    ? Math.round(((thisMonthTotal - lastMonthTotal) / lastMonthTotal) * 100)
    : 0;

  // Top categories for stat card details
  const topCategories = useMemo(() => {
    const entries = Object.entries(filteredStats.categoryBreakdown)
      .filter(([_, amount]) => amount > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
    
    const total = filteredStats.totalAmount || 1;
    return entries.map(([label, amount]) => ({
      label,
      value: formatCurrency(amount),
      subValue: `${Math.round((amount / total) * 100)}%`
    }));
  }, [filteredStats]);

  // Top phases for stat card details
  const topPhases = useMemo(() => {
    const entries = Object.entries(filteredStats.phaseBreakdown)
      .filter(([_, amount]) => amount > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
    
    const total = filteredStats.totalAmount || 1;
    return entries.map(([label, amount]) => ({
      label,
      value: formatCurrency(amount),
      subValue: `${Math.round((amount / total) * 100)}%`
    }));
  }, [filteredStats]);

  // Average expense details
  const expenseAnalytics = useMemo(() => {
    if (filteredExpenses.length === 0) return [];
    
    const avg = filteredStats.totalAmount / filteredExpenses.length;
    const max = Math.max(...filteredExpenses.map(e => e.amount));
    const min = Math.min(...filteredExpenses.map(e => e.amount));
    
    return [
      { label: 'Average', value: formatCurrency(avg) },
      { label: 'Highest', value: formatCurrency(max) },
      { label: 'Lowest', value: formatCurrency(min) },
      { label: 'Pending', value: `${filteredStats.pendingCount} items` },
    ];
  }, [filteredExpenses, filteredStats]);

  const hasFilters = filters.category !== 'all' || filters.phase !== 'all' || filters.dateFrom !== '' || filters.dateTo !== '' || filters.amountMin !== '' || filters.amountMax !== '';

  const handleDatePresetSelect = (from: string, to: string, label: string) => {
    updateFilters({ ...filters, dateFrom: from, dateTo: to });
    setActivePreset(label);
  };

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
          Track and analyze your project expenses
          {hasFilters && <span className="text-primary ml-1 font-medium">(Filtered)</span>}
        </p>
      </motion.div>

      {/* Stats Grid - Interactive Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <StatCardWithDetails
          title="Total Expenses"
          value={formatCurrency(filteredStats.totalAmount)}
          subtitle={`${filteredStats.totalExpenses} transactions`}
          icon={Wallet}
          delay={0}
          accentColor="gold"
          details={expenseAnalytics}
        />
        <StatCardWithDetails
          title="This Month"
          value={formatCurrency(thisMonthTotal)}
          subtitle={format(now, 'MMMM yyyy')}
          icon={TrendingUp}
          delay={0.1}
          accentColor="blue"
          trend={monthlyTrend !== 0 ? { value: Math.abs(monthlyTrend), isPositive: monthlyTrend < 0 } : undefined}
          details={[
            { label: 'Transactions', value: `${thisMonthExpenses.length}` },
            { label: 'Last Month', value: formatCurrency(lastMonthTotal) },
            { label: 'Difference', value: formatCurrency(Math.abs(thisMonthTotal - lastMonthTotal)) },
          ]}
        />
        <StatCardWithDetails
          title="Categories"
          value={Object.values(filteredStats.categoryBreakdown).filter(v => v > 0).length.toString()}
          subtitle="Active categories"
          icon={FileText}
          delay={0.2}
          accentColor="green"
          details={topCategories}
        />
      </div>

      {/* Date Range Presets */}
      <DateRangePresets 
        onSelect={handleDatePresetSelect}
        activePreset={activePreset}
      />

      {/* Filters */}
      <ExpenseFilters filters={filters} onFiltersChange={(f) => {
        updateFilters(f);
        setActivePreset('');
      }} />

      {/* View Mode Tabs */}
      <Tabs value={viewMode} onValueChange={(v) => setViewMode(v as 'cards' | 'table')} className="mb-6">
        <TabsList className="grid w-full max-w-[300px] grid-cols-2">
          <TabsTrigger value="cards" className="flex items-center gap-2">
            <Receipt className="h-4 w-4" />
            Cards
          </TabsTrigger>
          <TabsTrigger value="table" className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            Table
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Expenses View */}
      <div className="mb-6">
        {loading ? (
          <div className="card-elevated p-8 flex items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : viewMode === 'cards' ? (
          <RecentPurchasesList 
            expenses={filteredExpenses}
            title="Expenses"
            maxItems={8}
            showActions={true}
            onUpdateExpense={onUpdateExpense}
            onDeleteExpense={onDeleteExpense}
          />
        ) : (
          <ExpenseDataTable 
            expenses={filteredExpenses}
            onRowClick={setSelectedExpense}
          />
        )}
      </div>

      {/* Charts Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="mb-4"
      >
        <div className="flex items-center gap-2 mb-4">
          <BarChart3 className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-semibold text-foreground">Analytics & Trends</h2>
        </div>
      </motion.div>

      <div className="space-y-6">
        <MonthlyTrendChart expenses={filteredExpenses} />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <CategoryBreakdownChart data={filteredStats.categoryBreakdown} />
          <PhaseBreakdownChart data={filteredStats.phaseBreakdown} />
        </div>
      </div>

      {/* Edit Dialog for Table Row Click */}
      <EditExpenseDialog
        expense={selectedExpense}
        open={!!selectedExpense}
        onOpenChange={(open) => !open && setSelectedExpense(null)}
        onSave={onUpdateExpense}
      />
    </div>
  );
}
