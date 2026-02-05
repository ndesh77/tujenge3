import { Navigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { BottomTabBar, TabType } from '@/components/layout/BottomTabBar';
import { DashboardTab } from '@/components/expenses/DashboardTab';
import { AddExpenseTab } from '@/components/expenses/AddExpenseTab';
import { QuickAddTab } from '@/components/expenses/QuickAddTab';
import { GalleryTab } from '@/components/gallery/GalleryTab';
import { ExpenseChat } from '@/components/chat/ExpenseChat';
import { SettingsTab } from '@/components/settings/SettingsTab';
import { useExpenses } from '@/hooks/useExpenses';
import { useAuth } from '@/contexts/AuthContext';
import { useState } from 'react';

// Developer email for accessing the Add Expense tab
const DEVELOPER_EMAIL = 'josephndegwandegwa8085@gmail.com';

const Index = () => {
  const { user, loading: authLoading } = useAuth();
  const { expenses, stats, loading: expensesLoading, addExpense, updateExpense, deleteExpense } = useExpenses();
  const [activeTab, setActiveTab] = useState<TabType | 'add'>('quick');

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  const isDeveloper = user.email === DEVELOPER_EMAIL;

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container px-4 py-6">
        {activeTab === 'dashboard' && (
          <DashboardTab 
            expenses={expenses} 
            stats={stats} 
            loading={expensesLoading}
            onUpdateExpense={updateExpense}
            onDeleteExpense={deleteExpense}
          />
        )}
        {activeTab === 'add' && isDeveloper && (
          <AddExpenseTab onAdd={addExpense} expenses={expenses} />
        )}
        {activeTab === 'quick' && (
          <QuickAddTab onAdd={addExpense} />
        )}
        {activeTab === 'expenses' && (
          <DashboardTab 
            expenses={expenses} 
            stats={stats} 
            loading={expensesLoading}
            onUpdateExpense={updateExpense}
            onDeleteExpense={deleteExpense}
          />
        )}
        {activeTab === 'gallery' && (
          <GalleryTab />
        )}
        {activeTab === 'chat' && (
          <ExpenseChat />
        )}
        {activeTab === 'settings' && (
          <SettingsTab />
        )}
      </main>

      <BottomTabBar 
        activeTab={activeTab === 'add' ? 'dashboard' : activeTab} 
        onTabChange={setActiveTab} 
      />
    </div>
  );
};

export default Index;