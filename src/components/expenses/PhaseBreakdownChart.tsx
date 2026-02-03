import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { ConstructionPhase, CONSTRUCTION_PHASES } from '@/types/expense';
import { HardHat } from 'lucide-react';

interface PhaseBreakdownChartProps {
  data: Record<ConstructionPhase, number>;
}

const phaseColors: Record<ConstructionPhase, string> = {
  'Preparation': 'hsl(var(--gold))',
  'Site Clearance': 'hsl(var(--crimson))',
  'Foundation': 'hsl(var(--gold-light))',
  'Walling': 'hsl(var(--crimson-light))',
  'Roofing': 'hsl(var(--gold-dark))',
  'Finishing': 'hsl(var(--action))',
  'Interiors': 'hsl(var(--muted-foreground))',
};

export function PhaseBreakdownChart({ data }: PhaseBreakdownChartProps) {
  const chartData = useMemo(() => {
    return CONSTRUCTION_PHASES
      .map((phase) => ({
        phase,
        amount: data[phase] || 0,
        fill: phaseColors[phase] || 'hsl(var(--muted-foreground))',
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
          <HardHat className="h-5 w-5 text-primary" />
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
        <HardHat className="h-5 w-5 text-primary" />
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
