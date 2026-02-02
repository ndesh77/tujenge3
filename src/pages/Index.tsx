import { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Wallet, 
  TrendingUp, 
  Clock, 
  FileText,
  ArrowUpRight 
} from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { StatCard } from '@/components/expenses/StatCard';
import { ExpenseList } from '@/components/expenses/ExpenseList';
import { ReceiptScanner } from '@/components/expenses/ReceiptScanner';
import { AddExpenseDialog } from '@/components/expenses/AddExpenseDialog';
import { CategoryChart } from '@/components/expenses/CategoryChart';
import { mockExpenses, calculateStats, formatCurrency } from '@/data/mockExpenses';
import { Expense, OCRResult } from '@/types/expense';
import { toast } from 'sonner';

const Index = () => {
  const [expenses, setExpenses] = useState<Expense[]>(mockExpenses);
  const [prefillData, setPrefillData] = useState<OCRResult['data'] | null>(null);
  const [showAddDialog, setShowAddDialog] = useState(false);

  const stats = calculateStats(expenses);

  const handleScanComplete = (data: OCRResult['data']) => {
    setPrefillData(data);
    setShowAddDialog(true);
    toast.success('Receipt scanned successfully!', {
      description: `Detected: ${data.description}`,
    });
  };

  const handleAddExpense = (expense: Omit<Expense, 'id' | 'createdAt'>) => {
    const newExpense: Expense = {
      ...expense,
      id: Date.now().toString(),
      createdAt: new Date().toISOString(),
    };
    setExpenses([newExpense, ...expenses]);
    setPrefillData(null);
    toast.success('Expense added!', {
      description: `${formatCurrency(newExpense.amount)} - ${newExpense.description}`,
    });
  };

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
            trend={{ value: 12, isPositive: false }}
            delay={0}
          />
          <StatCard
            title="This Month"
            value={formatCurrency(stats.totalAmount * 0.35)}
            subtitle="Jan 2025"
            icon={TrendingUp}
            trend={{ value: 8, isPositive: true }}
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
            title="Receipts Scanned"
            value="24"
            subtitle="This month"
            icon={FileText}
            trend={{ value: 45, isPositive: true }}
            delay={0.3}
          />
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Expense List - 2 columns */}
          <div className="lg:col-span-2">
            <ExpenseList expenses={expenses} />
          </div>

          {/* Sidebar - 1 column */}
          <div className="space-y-6">
            <CategoryChart data={stats.categoryBreakdown} />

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
          </div>
        </div>
      </main>
    </div>
  );
};

export default Index;
