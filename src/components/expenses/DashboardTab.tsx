import { useState, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import { ScriptureCarousel } from '@/components/scripture/ScriptureCarousel';
import { 
  Wallet, 
  TrendingUp, 
  FileText,
  Loader2,
  BarChart3,
  PieChart,
  Table,
  Eye,
  ThumbsUp,
  ThumbsDown,
  Target
} from 'lucide-react';
import { StatCardWithDetails } from './StatCardWithDetails';
import { MonthlyTrendChart } from './MonthlyTrendChart';
import { CategoryPieChart } from './CategoryPieChart';
import { PhasePieChart } from './PhasePieChart';
import { CategoryBreakdownChart } from './CategoryBreakdownChart';
import { PhaseBreakdownChart } from './PhaseBreakdownChart';
import { DateRangePresets } from './DateRangePresets';
import { FilterChips } from './FilterChips';
import { CompactFilters } from './CompactFilters';
import { ExpenseDataTable } from './ExpenseDataTable';
import { EditExpenseDialog } from './EditExpenseDialog';
import { ExportButton } from './ExportButton';
import { formatCurrency } from '@/data/mockExpenses';
import { Expense, ExpenseStats, ExpenseCategory, ConstructionPhase } from '@/types/expense';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

interface DashboardTabProps {
  expenses: Expense[];
  stats: ExpenseStats;
  loading: boolean;
  onUpdateExpense: (id: string, updates: Partial<Expense>) => Promise<void>;
  onDeleteExpense: (id: string) => Promise<void>;
}

export function DashboardTab({ expenses, stats, loading, onUpdateExpense, onDeleteExpense }: DashboardTabProps) {
  // Filter state
  const [selectedCategories, setSelectedCategories] = useState<ExpenseCategory[]>([]);
  const [selectedPhases, setSelectedPhases] = useState<ConstructionPhase[]>([]);
  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [amountMin, setAmountMin] = useState('');
  const [amountMax, setAmountMax] = useState('');
  
  const [activePreset, setActivePreset] = useState<string>('All Time');
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null);
  const [viewMode, setViewMode] = useState<'combined' | 'charts'>('combined');

  // Filter logic
  const filteredExpenses = useMemo(() => {
    return expenses.filter((expense) => {
      // Search filter
      if (search) {
        const searchLower = search.toLowerCase();
        const matchesSearch = 
          expense.description.toLowerCase().includes(searchLower) ||
          expense.supplier.toLowerCase().includes(searchLower);
        if (!matchesSearch) return false;
      }

      // Category filter (multi-select)
      if (selectedCategories.length > 0 && !selectedCategories.includes(expense.category)) {
        return false;
      }

      // Phase filter (multi-select)
      if (selectedPhases.length > 0 && expense.phase && !selectedPhases.includes(expense.phase)) {
        return false;
      }

      // Date range filter
      if (dateFrom) {
        const fromDate = new Date(dateFrom);
        const expenseDate = new Date(expense.date);
        if (expenseDate < fromDate) return false;
      }

      if (dateTo) {
        const toDate = new Date(dateTo);
        const expenseDate = new Date(expense.date);
        if (expenseDate > toDate) return false;
      }

      // Amount range filter
      if (amountMin) {
        const minAmount = parseFloat(amountMin);
        if (!isNaN(minAmount) && expense.amount < minAmount) return false;
      }

      if (amountMax) {
        const maxAmount = parseFloat(amountMax);
        if (!isNaN(maxAmount) && expense.amount > maxAmount) return false;
      }

      return true;
    });
  }, [expenses, search, selectedCategories, selectedPhases, dateFrom, dateTo, amountMin, amountMax]);

  // Stats from filtered expenses
  const filteredStats = useMemo(() => {
    const categoryBreakdown: Record<ExpenseCategory, number> = {} as Record<ExpenseCategory, number>;
    const phaseBreakdown: Record<ConstructionPhase, number> = {} as Record<ConstructionPhase, number>;

    let totalAmount = 0;
    let pendingCount = 0;
    let pendingAmount = 0;

    filteredExpenses.forEach((expense) => {
      totalAmount += expense.amount;
      
      if (!categoryBreakdown[expense.category]) {
        categoryBreakdown[expense.category] = 0;
      }
      categoryBreakdown[expense.category] += expense.amount;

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
  
  const now = new Date();
  const thisMonthExpenses = filteredExpenses.filter((exp) => {
    const expDate = new Date(exp.date);
    return expDate.getMonth() === now.getMonth() && expDate.getFullYear() === now.getFullYear();
  });
  const thisMonthTotal = thisMonthExpenses.reduce((sum, exp) => sum + exp.amount, 0);

  const lastMonthExpenses = expenses.filter((exp) => {
    const expDate = new Date(exp.date);
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1);
    return expDate.getMonth() === lastMonth.getMonth() && expDate.getFullYear() === lastMonth.getFullYear();
  });
  const lastMonthTotal = lastMonthExpenses.reduce((sum, exp) => sum + exp.amount, 0);
  
  const monthlyTrend = lastMonthTotal > 0 
    ? Math.round(((thisMonthTotal - lastMonthTotal) / lastMonthTotal) * 100)
    : 0;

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

  // Budget match tracking
  const budgetMatchStats = useMemo(() => {
    const matched = filteredExpenses.filter(e => e.matchesBudget === true).length;
    const unmatched = filteredExpenses.filter(e => e.matchesBudget === false).length;
    const total = matched + unmatched;
    const matchRate = total > 0 ? Math.round((matched / total) * 100) : 0;
    return { matched, unmatched, total, matchRate };
  }, [filteredExpenses]);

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

  const hasFilters = selectedCategories.length > 0 || selectedPhases.length > 0 || 
    dateFrom !== '' || dateTo !== '' || amountMin !== '' || amountMax !== '' || search !== '';

  const handleDatePresetSelect = useCallback((from: string, to: string, label: string) => {
    setDateFrom(from);
    setDateTo(to);
    setActivePreset(label);
  }, []);

  const handleCategoryToggle = useCallback((category: ExpenseCategory) => {
    setSelectedCategories(prev => 
      prev.includes(category) 
        ? prev.filter(c => c !== category)
        : [...prev, category]
    );
  }, []);

  const handlePhaseToggle = useCallback((phase: ConstructionPhase) => {
    setSelectedPhases(prev => 
      prev.includes(phase) 
        ? prev.filter(p => p !== phase)
        : [...prev, phase]
    );
  }, []);

  const clearAllFilters = useCallback(() => {
    setSelectedCategories([]);
    setSelectedPhases([]);
    setSearch('');
    setDateFrom('');
    setDateTo('');
    setAmountMin('');
    setAmountMax('');
    setActivePreset('All Time');
  }, []);

  return (
    <div className="pb-24 space-y-6">
      {/* Scripture Banner */}
      <ScriptureCarousel variant="banner" />

      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-start justify-between"
      >
        <div>
          <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            Track your project expenses
            {hasFilters && <span className="text-primary ml-1 font-medium">(Filtered)</span>}
          </p>
        </div>
        <ExportButton expenses={filteredExpenses} disabled={loading} />
      </motion.div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCardWithDetails
          title="Total Expenses"
          value={formatCurrency(filteredStats.totalAmount)}
          subtitle={`${filteredStats.totalExpenses} transactions`}
          icon={Wallet}
          delay={0}
          accentColor="blue"
          details={expenseAnalytics}
        />
        <StatCardWithDetails
          title="This Month"
          value={formatCurrency(thisMonthTotal)}
          subtitle={format(now, 'MMMM yyyy')}
          icon={TrendingUp}
          delay={0.1}
          accentColor="purple"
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
        <StatCardWithDetails
          title="Budget Match"
          value={budgetMatchStats.total > 0 ? `${budgetMatchStats.matchRate}%` : '—'}
          subtitle={budgetMatchStats.total > 0 
            ? `${budgetMatchStats.matched} Yes · ${budgetMatchStats.unmatched} No`
            : 'No data yet'}
          icon={Target}
          delay={0.3}
          accentColor="blue"
          details={[
            { label: 'Matched', value: `${budgetMatchStats.matched}` },
            { label: 'Unmatched', value: `${budgetMatchStats.unmatched}` },
            { label: 'Match Rate', value: `${budgetMatchStats.matchRate}%` },
            { label: 'Not Set', value: `${filteredExpenses.length - budgetMatchStats.total}` },
          ]}
        />
      </div>

      {/* View Mode Toggle */}
      <div className="flex items-center gap-2">
        <Button
          variant={viewMode === 'combined' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setViewMode('combined')}
          className="gap-2"
        >
          <Table className="h-4 w-4" />
          Table + Charts
        </Button>
        <Button
          variant={viewMode === 'charts' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setViewMode('charts')}
          className="gap-2"
        >
          <Eye className="h-4 w-4" />
          Charts Only
        </Button>
      </div>

      {/* Date Range Presets - Moved above stats for quick filtering */}
      <DateRangePresets 
        onSelect={handleDatePresetSelect}
        activePreset={activePreset}
      />

      {/* Combined View: Stats → Table → Filters → Charts */}
      {viewMode === 'combined' && (
        <>
          {/* Data Table First */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            {loading ? (
              <div className="card-elevated p-8 flex items-center justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            ) : (
              <ExpenseDataTable 
                expenses={filteredExpenses}
                onRowClick={setSelectedExpense}
              />
            )}
          </motion.div>

          {/* Filters Section Below Table */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="card-elevated p-4 space-y-4"
          >
            <div className="flex items-center gap-2 mb-2">
              <BarChart3 className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium text-foreground">Filter & Refine</span>
            </div>
            <CompactFilters
              search={search}
              dateFrom={dateFrom}
              dateTo={dateTo}
              amountMin={amountMin}
              amountMax={amountMax}
              onSearchChange={setSearch}
              onDateFromChange={(v) => { setDateFrom(v); setActivePreset(''); }}
              onDateToChange={(v) => { setDateTo(v); setActivePreset(''); }}
              onAmountMinChange={setAmountMin}
              onAmountMaxChange={setAmountMax}
              onClearDates={() => { setDateFrom(''); setDateTo(''); setActivePreset('All Time'); }}
              onClearAmounts={() => { setAmountMin(''); setAmountMax(''); }}
            />
            
            <FilterChips
              selectedCategories={selectedCategories}
              selectedPhases={selectedPhases}
              onCategoryToggle={handleCategoryToggle}
              onPhaseToggle={handlePhaseToggle}
              onClearAll={clearAllFilters}
            />
          </motion.div>

          {/* Charts Below Filters */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="space-y-6"
          >
            <div className="flex items-center gap-2">
              <PieChart className="h-5 w-5 text-primary" />
              <h2 className="text-lg font-semibold text-foreground">Visual Analytics</h2>
            </div>

            {/* Pie Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <CategoryPieChart data={filteredStats.categoryBreakdown} />
              <PhasePieChart data={filteredStats.phaseBreakdown} />
            </div>

            {/* Monthly Trend */}
            <MonthlyTrendChart expenses={filteredExpenses} />
          </motion.div>
        </>
      )}

      {/* Charts Only View */}
      {viewMode === 'charts' && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="space-y-6"
        >
          <div className="flex items-center gap-2">
            <PieChart className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-semibold text-foreground">Analytics & Trends</h2>
          </div>

          {/* Monthly Trend */}
          <MonthlyTrendChart expenses={filteredExpenses} />

          {/* Pie Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <CategoryPieChart data={filteredStats.categoryBreakdown} />
            <PhasePieChart data={filteredStats.phaseBreakdown} />
          </div>

          {/* Bar Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <CategoryBreakdownChart data={filteredStats.categoryBreakdown} />
            <PhaseBreakdownChart data={filteredStats.phaseBreakdown} />
          </div>
        </motion.div>
      )}

      {/* Edit Dialog */}
      <EditExpenseDialog
        expense={selectedExpense}
        open={!!selectedExpense}
        onOpenChange={(open) => !open && setSelectedExpense(null)}
        onSave={onUpdateExpense}
      />
    </div>
  );
}
