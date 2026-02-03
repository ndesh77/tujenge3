import { useState } from 'react';
import { Plus, Trash2, Layers } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { CustomPhase } from '@/hooks/useCustomPhases';

interface ManagePhasesDialogProps {
  phases: CustomPhase[];
  onAdd: (name: string) => Promise<boolean>;
  onDelete: (id: string) => Promise<boolean>;
  trigger?: React.ReactNode;
}

export function ManagePhasesDialog({
  phases,
  onAdd,
  onDelete,
  trigger,
}: ManagePhasesDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [newPhase, setNewPhase] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  const handleAdd = async () => {
    if (!newPhase.trim()) return;
    setIsAdding(true);
    const success = await onAdd(newPhase);
    if (success) {
      setNewPhase('');
    }
    setIsAdding(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAdd();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" size="sm" className="gap-2">
            <Layers className="h-4 w-4" />
            Manage Phases
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-primary" />
            Manage Construction Phases
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 mt-4">
          {/* Add new phase */}
          <div className="flex gap-2">
            <Input
              placeholder="New phase name..."
              value={newPhase}
              onChange={(e) => setNewPhase(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isAdding}
            />
            <Button onClick={handleAdd} disabled={isAdding || !newPhase.trim()}>
              <Plus className="h-4 w-4" />
            </Button>
          </div>

          {/* Phase list */}
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {phases.map((phase, index) => (
              <div
                key={phase.id}
                className="flex items-center justify-between p-3 rounded-lg bg-muted/50 border border-border"
              >
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground w-6">{index + 1}.</span>
                  <span className="font-medium">{phase.name}</span>
                  {phase.is_default && (
                    <Badge variant="secondary" className="text-xs">
                      Default
                    </Badge>
                  )}
                </div>
                {!phase.is_default && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-destructive hover:text-destructive"
                    onClick={() => onDelete(phase.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            ))}
          </div>

          <p className="text-xs text-muted-foreground">
            Default phases cannot be deleted. Add custom phases for your project timeline.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
