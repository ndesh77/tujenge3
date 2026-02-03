import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { toast } from 'sonner';

interface InlineAddSelectProps {
  label: string;
  value: string;
  options: string[];
  onValueChange: (value: string) => void;
  onAddNew: (name: string) => Promise<boolean>;
  placeholder?: string;
  isLoading?: boolean;
}

export function InlineAddSelect({
  label,
  value,
  options,
  onValueChange,
  onAddNew,
  placeholder = 'Select...',
  isLoading = false,
}: InlineAddSelectProps) {
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newValue, setNewValue] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleAddNew = async () => {
    const trimmed = newValue.trim();
    if (!trimmed) {
      toast.error('Please enter a name');
      return;
    }
    
    if (options.some(opt => opt.toLowerCase() === trimmed.toLowerCase())) {
      toast.error('This already exists');
      return;
    }

    setIsSubmitting(true);
    try {
      const success = await onAddNew(trimmed);
      if (success) {
        onValueChange(trimmed);
        setNewValue('');
        setIsAddingNew(false);
        toast.success(`Added "${trimmed}"`);
      }
    } catch (error) {
      toast.error('Failed to add');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between">
        <Label>{label}</Label>
        <span className="text-xs text-muted-foreground">
          Select or <button 
            type="button" 
            onClick={() => setIsAddingNew(true)} 
            className="text-primary hover:underline font-medium"
            disabled={isLoading}
          >
            add new
          </button>
        </span>
      </div>
      <div className="flex gap-2">
        <Select
          value={value}
          onValueChange={onValueChange}
          disabled={isLoading}
        >
          <SelectTrigger className="flex-1">
            <SelectValue placeholder={isLoading ? 'Loading...' : placeholder} />
          </SelectTrigger>
          <SelectContent>
            {options.map((option) => (
              <SelectItem key={option} value={option}>
                {option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        
        <Popover open={isAddingNew} onOpenChange={setIsAddingNew}>
          <PopoverTrigger asChild>
            <Button 
              type="button" 
              variant="outline" 
              size="icon"
              className="shrink-0"
              disabled={isLoading}
              title={`Add new ${label.toLowerCase()}`}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-64" align="end">
            <div className="space-y-3">
              <p className="text-sm font-medium">Add new {label.toLowerCase()}</p>
              <Input
                value={newValue}
                onChange={(e) => setNewValue(e.target.value)}
                placeholder={`Enter ${label.toLowerCase()} name`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddNew();
                  }
                }}
              />
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setIsAddingNew(false);
                    setNewValue('');
                  }}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={handleAddNew}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? 'Adding...' : 'Add'}
                </Button>
              </div>
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
}
