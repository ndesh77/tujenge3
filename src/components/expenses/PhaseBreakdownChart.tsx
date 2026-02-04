import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { ConstructionPhase, CONSTRUCTION_PHASES } from '@/types/expense';
import { HardHat } from 'lucide-react';

interface PhaseBreakdownChartProps {
  data: Record<ConstructionPhase, number>;
}

const CHART_COLORS = [
  'hsl(220, 85%, 50%)',   // Blue
  'hsl(270, 70%, 55%)',   // Purple
  'hsl(210, 90%, 65%)',   // Light Blue
  'hsl(265, 70%, 65%)',   // Light Purple
  'hsl(200, 80%, 55%)',   // Cyan
  'hsl(280, 60%, 50%)',   // Violet
  'hsl(190, 75%, 50%)',   // Teal
];

export function PhaseBreakdownChart({ data }: PhaseBreakdownChartProps) {
  const chartData = useMemo(() => {
    return CONSTRUCTION_PHASES
      .map((phase, index) => ({
        phase,
        amount: data[phase] || 0,
        fill: CHART_COLORS[index % CHART_COLORS.length],
      }))
      .filter((item) => item.amount > 0);
  }, [data]);

  const formatAmount = (value: number) => {
    if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `${(value / 1000).toFixed(0)}K`;
    return value.toString();
  };

  if (chartData.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.5 }}
        className="card-elevated p-6"
      >
        <div className="flex items-center gap-2 mb-4">
          <HardHat className="h-5 w-5 text-secondary" />
          <h3 className="text-lg font-semibold text-foreground">Phase Breakdown</h3>
        </div>
        <div className="h-[200px] flex items-center justify-center text-muted-foreground">
          No phase data yet
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.5 }}
      className="card-elevated p-6"
    >
      <div className="flex items-center gap-2 mb-4">
        <HardHat className="h-5 w-5 text-secondary" />
        <h3 className="text-lg font-semibold text-foreground">Phase Breakdown</h3>
      </div>
      
      <div className="h-[200px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} layout="vertical" margin={{ top: 5, right: 20, left: 80, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
            <XAxis 
              type="number"
              tickFormatter={formatAmount}
              tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }}
              axisLine={{ stroke: 'hsl(var(--border))' }}
            />
            <YAxis 
              type="category"
              dataKey="phase"
              tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
              axisLine={{ stroke: 'hsl(var(--border))' }}
              width={75}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'hsl(var(--card))',
                border: '1px solid hsl(var(--border))',
                borderRadius: '8px',
              }}
              formatter={(value: number) => [`KES ${value.toLocaleString()}`, 'Amount']}
            />
            <Bar dataKey="amount" radius={[0, 4, 4, 0]}>
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.fill} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
}
