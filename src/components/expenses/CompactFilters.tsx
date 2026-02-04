import { motion } from 'framer-motion';
import { Search, Calendar, DollarSign, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface CompactFiltersProps {
  search: string;
  dateFrom: string;
  dateTo: string;
  amountMin: string;
  amountMax: string;
  onSearchChange: (value: string) => void;
  onDateFromChange: (value: string) => void;
  onDateToChange: (value: string) => void;
  onAmountMinChange: (value: string) => void;
  onAmountMaxChange: (value: string) => void;
  onClearDates: () => void;
  onClearAmounts: () => void;
}

export function CompactFilters({
  search,
  dateFrom,
  dateTo,
  amountMin,
  amountMax,
  onSearchChange,
  onDateFromChange,
  onDateToChange,
  onAmountMinChange,
  onAmountMaxChange,
  onClearDates,
  onClearAmounts,
}: CompactFiltersProps) {
  const hasDateFilter = dateFrom || dateTo;
  const hasAmountFilter = amountMin || amountMax;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className="space-y-3"
    >
      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search expenses..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-9 h-10 bg-card border-border"
        />
        {search && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onSearchChange('')}
            className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 p-0"
          >
            <X className="h-3 w-3" />
          </Button>
        )}
      </div>

      {/* Date & Amount Row */}
      <div className="flex flex-wrap gap-3">
        {/* Date Range */}
        <div className="flex items-center gap-2 flex-1 min-w-[200px]">
          <div className="flex items-center gap-1 text-muted-foreground">
            <Calendar className="h-3.5 w-3.5" />
            <span className="text-xs font-medium">Date:</span>
          </div>
          <div className="flex items-center gap-1 flex-1">
            <Input
              type="date"
              value={dateFrom}
              onChange={(e) => onDateFromChange(e.target.value)}
              className="h-8 text-xs flex-1 bg-card"
            />
            <span className="text-muted-foreground text-xs">to</span>
            <Input
              type="date"
              value={dateTo}
              onChange={(e) => onDateToChange(e.target.value)}
              className="h-8 text-xs flex-1 bg-card"
            />
            {hasDateFilter && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onClearDates}
                className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
              >
                <X className="h-3 w-3" />
              </Button>
            )}
          </div>
        </div>

        {/* Amount Range */}
        <div className="flex items-center gap-2 flex-1 min-w-[180px]">
          <div className="flex items-center gap-1 text-muted-foreground">
            <DollarSign className="h-3.5 w-3.5" />
            <span className="text-xs font-medium">Amount:</span>
          </div>
          <div className="flex items-center gap-1 flex-1">
            <Input
              type="number"
              placeholder="Min"
              value={amountMin}
              onChange={(e) => onAmountMinChange(e.target.value)}
              className="h-8 text-xs w-20 bg-card"
              min="0"
            />
            <span className="text-muted-foreground text-xs">-</span>
            <Input
              type="number"
              placeholder="Max"
              value={amountMax}
              onChange={(e) => onAmountMaxChange(e.target.value)}
              className="h-8 text-xs w-20 bg-card"
              min="0"
            />
            {hasAmountFilter && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onClearAmounts}
                className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
              >
                <X className="h-3 w-3" />
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Active Range Filters Display */}
      {(hasDateFilter || hasAmountFilter) && (
        <div className="flex flex-wrap gap-2">
          {hasDateFilter && (
            <Badge variant="outline" className="gap-1 text-xs">
              <Calendar className="h-3 w-3" />
              {dateFrom || 'Start'} → {dateTo || 'End'}
              <button onClick={onClearDates} className="ml-1 hover:text-destructive">
                <X className="h-3 w-3" />
              </button>
            </Badge>
          )}
          {hasAmountFilter && (
            <Badge variant="outline" className="gap-1 text-xs">
              <DollarSign className="h-3 w-3" />
              {amountMin || '0'} - {amountMax || '∞'}
              <button onClick={onClearAmounts} className="ml-1 hover:text-destructive">
                <X className="h-3 w-3" />
              </button>
            </Badge>
          )}
        </div>
      )}
    </motion.div>
  );
}
