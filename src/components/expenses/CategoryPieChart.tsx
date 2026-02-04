import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { ExpenseCategory } from '@/types/expense';
import { PieChart as PieChartIcon } from 'lucide-react';

interface CategoryPieChartProps {
  data: Record<ExpenseCategory, number>;
}

const CHART_COLORS = [
  'hsl(220, 85%, 50%)',   // Blue
  'hsl(270, 70%, 55%)',   // Purple
  'hsl(210, 90%, 65%)',   // Light Blue
  'hsl(265, 70%, 65%)',   // Light Purple
  'hsl(200, 80%, 55%)',   // Cyan
  'hsl(280, 60%, 50%)',   // Violet
  'hsl(190, 75%, 50%)',   // Teal
  'hsl(240, 70%, 60%)',   // Indigo
];

export function CategoryPieChart({ data }: CategoryPieChartProps) {
  const chartData = useMemo(() => {
    const total = Object.values(data).reduce((sum, val) => sum + val, 0);
    return Object.entries(data)
      .filter(([_, amount]) => amount > 0)
      .map(([category, amount], index) => ({
        name: category,
        value: amount,
        percentage: total > 0 ? ((amount / total) * 100).toFixed(1) : 0,
        fill: CHART_COLORS[index % CHART_COLORS.length],
      }))
      .sort((a, b) => b.value - a.value);
  }, [data]);

  const formatAmount = (value: number) => {
    if (value >= 1000000) return `KES ${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `KES ${(value / 1000).toFixed(0)}K`;
    return `KES ${value}`;
  };

  if (chartData.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.4 }}
        className="card-elevated p-6"
      >
        <div className="flex items-center gap-2 mb-4">
          <PieChartIcon className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold text-foreground">Category Distribution</h3>
        </div>
        <div className="h-[280px] flex items-center justify-center text-muted-foreground">
          No expense data yet
        </div>
      </motion.div>
    );
  }

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-card border border-border rounded-lg p-3 shadow-lg">
          <p className="font-medium text-foreground">{data.name}</p>
          <p className="text-sm text-muted-foreground">{formatAmount(data.value)}</p>
          <p className="text-xs text-primary font-medium">{data.percentage}% of total</p>
        </div>
      );
    }
    return null;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.4 }}
      className="card-elevated p-6"
    >
      <div className="flex items-center gap-2 mb-4">
        <PieChartIcon className="h-5 w-5 text-primary" />
        <h3 className="text-lg font-semibold text-foreground">Category Distribution</h3>
      </div>
      
      <div className="h-[280px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              cx="50%"
              cy="45%"
              innerRadius={50}
              outerRadius={85}
              paddingAngle={3}
              dataKey="value"
              stroke="hsl(var(--background))"
              strokeWidth={2}
            >
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.fill} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
            <Legend 
              verticalAlign="bottom" 
              height={60}
              formatter={(value: string) => (
                <span className="text-xs text-muted-foreground">{value}</span>
              )}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
}
