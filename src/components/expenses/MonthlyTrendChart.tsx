import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { TrendingUp } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Expense } from '@/types/expense';

interface MonthlyTrendChartProps {
  expenses: Expense[];
}

export function MonthlyTrendChart({ expenses }: MonthlyTrendChartProps) {
  const chartData = useMemo(() => {
    const monthlyData: Record<string, number> = {};
    
    // Start from January 2026 and show up to current month or beyond
    const startDate = new Date(2026, 0, 1); // January 1st, 2026
    const now = new Date();
    const endDate = now > startDate ? now : new Date(2026, 11, 1); // At least show through Dec 2026
    
    // Calculate months to show (from Jan 2026 to current month)
    let currentDate = new Date(startDate);
    while (currentDate <= endDate) {
      const key = currentDate.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
      monthlyData[key] = 0;
      currentDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1);
    }

    expenses.forEach((expense) => {
      const date = new Date(expense.date);
      const key = date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
      if (monthlyData[key] !== undefined) {
        monthlyData[key] += expense.amount;
      }
    });

    return Object.entries(monthlyData).map(([month, amount]) => ({
      month,
      amount,
    }));
  }, [expenses]);

  const formatAmount = (value: number) => {
    if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `${(value / 1000).toFixed(0)}K`;
    return value.toString();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.3 }}
      className="card-elevated p-6"
    >
      <div className="flex items-center gap-2 mb-4">
        <TrendingUp className="h-5 w-5 text-primary" />
        <h3 className="text-lg font-semibold text-foreground">Spending Trend</h3>
      </div>
      
      <div className="h-[200px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(var(--gold))" stopOpacity={0.4} />
                <stop offset="50%" stopColor="hsl(var(--crimson))" stopOpacity={0.2} />
                <stop offset="95%" stopColor="hsl(var(--crimson))" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="strokeGradient" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="hsl(var(--gold))" />
                <stop offset="100%" stopColor="hsl(var(--crimson))" />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis 
              dataKey="month" 
              tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }}
              axisLine={{ stroke: 'hsl(var(--border))' }}
            />
            <YAxis 
              tickFormatter={formatAmount}
              tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }}
              axisLine={{ stroke: 'hsl(var(--border))' }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'hsl(var(--card))',
                border: '1px solid hsl(var(--border))',
                borderRadius: '8px',
              }}
              formatter={(value: number) => [`KES ${value.toLocaleString()}`, 'Amount']}
            />
            <Area
              type="monotone"
              dataKey="amount"
              stroke="url(#strokeGradient)"
              strokeWidth={3}
              fillOpacity={1}
              fill="url(#colorAmount)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
}
