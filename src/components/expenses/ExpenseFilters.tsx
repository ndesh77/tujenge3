import { motion } from 'framer-motion';
import { Filter, X, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { ExpenseCategory, ConstructionPhase } from '@/types/expense';
import { useCustomCategories } from '@/hooks/useCustomCategories';
import { useCustomPhases } from '@/hooks/useCustomPhases';

export interface ExpenseFiltersState {
  category: ExpenseCategory | 'all';
  phase: ConstructionPhase | 'all';
  dateFrom: string;
  dateTo: string;
  search: string;
  amountMin: string;
  amountMax: string;
}

interface ExpenseFiltersProps {
  filters: ExpenseFiltersState;
  onFiltersChange: (filters: ExpenseFiltersState) => void;
}

export function ExpenseFilters({ filters, onFiltersChange }: ExpenseFiltersProps) {
  const { categoryNames } = useCustomCategories();
  const { phaseNames } = useCustomPhases();

  const hasActiveFilters = 
    filters.category !== 'all' || 
    filters.phase !== 'all' || 
    filters.dateFrom !== '' || 
    filters.dateTo !== '' ||
    filters.search !== '' ||
    filters.amountMin !== '' ||
    filters.amountMax !== '';

  const clearFilters = () => {
    onFiltersChange({
      category: 'all',
      phase: 'all',
      dateFrom: '',
      dateTo: '',
      search: '',
      amountMin: '',
      amountMax: '',
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.15 }}
      className="card-elevated p-4 mb-6"
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-primary" />
          <h3 className="font-medium text-foreground">Filters</h3>
        </div>
        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearFilters}
            className="text-muted-foreground hover:text-foreground h-8 px-2"
          >
            <X className="h-4 w-4 mr-1" />
            Clear
          </Button>
        )}
      </div>

      {/* Search Bar */}
      <div className="relative mb-3">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search description, supplier..."
          value={filters.search}
          onChange={(e) => onFiltersChange({ ...filters, search: e.target.value })}
          className="pl-9 h-9"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        {/* Category Filter */}
        <Select
          value={filters.category}
          onValueChange={(value) => 
            onFiltersChange({ ...filters, category: value as ExpenseCategory | 'all' })
          }
        >
          <SelectTrigger className="h-9">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {categoryNames.map((cat) => (
              <SelectItem key={cat} value={cat}>{cat}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Phase Filter */}
        <Select
          value={filters.phase}
          onValueChange={(value) => 
            onFiltersChange({ ...filters, phase: value as ConstructionPhase | 'all' })
          }
        >
          <SelectTrigger className="h-9">
            <SelectValue placeholder="Phase" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Phases</SelectItem>
            {phaseNames.map((phase) => (
              <SelectItem key={phase} value={phase}>{phase}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Date From */}
        <Input
          type="date"
          placeholder="From"
          value={filters.dateFrom}
          onChange={(e) => onFiltersChange({ ...filters, dateFrom: e.target.value })}
          className="h-9"
        />

        {/* Date To */}
        <Input
          type="date"
          placeholder="To"
          value={filters.dateTo}
          onChange={(e) => onFiltersChange({ ...filters, dateTo: e.target.value })}
          className="h-9"
        />

        {/* Amount Min */}
        <Input
          type="number"
          placeholder="Min amount"
          value={filters.amountMin}
          onChange={(e) => onFiltersChange({ ...filters, amountMin: e.target.value })}
          className="h-9"
          min="0"
        />

        {/* Amount Max */}
        <Input
          type="number"
          placeholder="Max amount"
          value={filters.amountMax}
          onChange={(e) => onFiltersChange({ ...filters, amountMax: e.target.value })}
          className="h-9"
          min="0"
        />
      </div>
    </motion.div>
  );
}
