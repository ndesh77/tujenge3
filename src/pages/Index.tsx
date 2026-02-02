import { Navigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Wallet, 
  TrendingUp, 
  Clock, 
  FileText,
  ArrowUpRight,
  Loader2 
} from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { StatCard } from '@/components/expenses/StatCard';
import { ExpenseList } from '@/components/expenses/ExpenseList';
import { ReceiptScanner } from '@/components/expenses/ReceiptScanner';
import { AddExpenseDialog } from '@/components/expenses/AddExpenseDialog';
import { MonthlyTrendChart } from '@/components/expenses/MonthlyTrendChart';
import { CategoryBreakdownChart } from '@/components/expenses/CategoryBreakdownChart';
import { useExpenses } from '@/hooks/useExpenses';
import { useAuth } from '@/contexts/AuthContext';
import { formatCurrency } from '@/data/mockExpenses';
import { Expense, OCRResult } from '@/types/expense';
import { toast } from 'sonner';
import { useState } from 'react';

const Index = () => {
  const { user, loading: authLoading } = useAuth();
  const { expenses, stats, loading: expensesLoading, addExpense } = useExpenses();
  const [prefillData, setPrefillData] = useState<OCRResult['data'] | null>(null);
  const [showAddDialog, setShowAddDialog] = useState(false);

  // Show loading while checking auth
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // Redirect to auth if not logged in
  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  const handleScanComplete = (data: OCRResult['data']) => {
    setPrefillData(data);
    setShowAddDialog(true);
    toast.success('Receipt scanned successfully!', {
      description: `Detected: ${data.description}`,
    });
  };

  const handleAddExpense = async (expense: Omit<Expense, 'id' | 'createdAt'>) => {
    const result = await addExpense(expense);
    if (result) {
      setPrefillData(null);
      toast.success('Expense added!', {
        description: `${formatCurrency(result.amount)} - ${result.description}`,
      });
    }
  };

  // Calculate this month's spending
  const now = new Date();
  const thisMonthExpenses = expenses.filter((exp) => {
    const expDate = new Date(exp.date);
    return expDate.getMonth() === now.getMonth() && expDate.getFullYear() === now.getFullYear();
  });
  const thisMonthTotal = thisMonthExpenses.reduce((sum, exp) => sum + exp.amount, 0);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container px-4 py-8">
        {/* Page Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="mb-8"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
              <p className="text-muted-foreground mt-1">
                Track and manage your project expenses
              </p>
            </div>
            <div className="flex items-center gap-3">
              <AddExpenseDialog 
                onAdd={handleAddExpense} 
                prefillData={prefillData}
                open={showAddDialog}
                onOpenChange={(open) => {
                  setShowAddDialog(open);
                  if (!open) setPrefillData(null);
                }}
              />
              <ReceiptScanner onScanComplete={handleScanComplete} />
            </div>
          </div>
        </motion.div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard
            title="Total Expenses"
            value={formatCurrency(stats.totalAmount)}
            subtitle={`${stats.totalExpenses} transactions`}
            icon={Wallet}
            delay={0}
          />
          <StatCard
            title="This Month"
            value={formatCurrency(thisMonthTotal)}
            subtitle={now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
            icon={TrendingUp}
            delay={0.1}
          />
          <StatCard
            title="Pending Approval"
            value={formatCurrency(stats.pendingAmount)}
            subtitle={`${stats.pendingCount} expenses`}
            icon={Clock}
            delay={0.2}
          />
          <StatCard
            title="Categories"
            value={Object.values(stats.categoryBreakdown).filter(v => v > 0).length.toString()}
            subtitle="Active categories"
            icon={FileText}
            delay={0.3}
          />
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <MonthlyTrendChart expenses={expenses} />
          <CategoryBreakdownChart data={stats.categoryBreakdown} />
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Expense List - 2 columns */}
          <div className="lg:col-span-2">
            {expensesLoading ? (
              <div className="card-elevated p-8 flex items-center justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            ) : (
              <ExpenseList expenses={expenses} />
            )}
          </div>

          {/* Sidebar - 1 column */}
          <div className="space-y-6">
            {/* Quick Actions */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.4 }}
              className="card-elevated p-6"
            >
              <h3 className="text-lg font-semibold text-foreground mb-4">
                Quick Actions
              </h3>
              <div className="space-y-2">
                <button className="w-full flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-colors text-left">
                  <span className="text-sm font-medium text-foreground">Export Report</span>
                  <ArrowUpRight className="h-4 w-4 text-muted-foreground" />
                </button>
                <button className="w-full flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-colors text-left">
                  <span className="text-sm font-medium text-foreground">View Analytics</span>
                  <ArrowUpRight className="h-4 w-4 text-muted-foreground" />
                </button>
                <button className="w-full flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-colors text-left">
                  <span className="text-sm font-medium text-foreground">Manage Categories</span>
                  <ArrowUpRight className="h-4 w-4 text-muted-foreground" />
                </button>
              </div>
            </motion.div>

            {/* Getting Started */}
            {expenses.length === 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.5 }}
                className="card-elevated p-6 border-dashed border-2 border-primary/20"
              >
                <h3 className="text-lg font-semibold text-foreground mb-2">
                  Getting Started
                </h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Add your first expense by scanning a receipt or entering it manually.
                </p>
                <div className="flex flex-col gap-2">
                  <button 
                    onClick={() => setShowAddDialog(true)}
                    className="text-sm text-primary hover:underline text-left"
                  >
                    → Add expense manually
                  </button>
                  <span className="text-sm text-muted-foreground">
                    → Or scan a receipt with AI
                  </span>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default Index;
