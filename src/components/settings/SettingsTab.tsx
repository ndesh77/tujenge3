import { motion } from 'framer-motion';
import { Settings, Tag, Layers } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ManageCategoriesDialog } from './ManageCategoriesDialog';
import { ManagePhasesDialog } from './ManagePhasesDialog';
import { useCustomCategories } from '@/hooks/useCustomCategories';
import { useCustomPhases } from '@/hooks/useCustomPhases';

export function SettingsTab() {
  const { categories, addCategory, deleteCategory, isLoading: categoriesLoading } = useCustomCategories();
  const { phases, addPhase, deletePhase, isLoading: phasesLoading } = useCustomPhases();

  return (
    <div className="pb-24">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6"
      >
        <h1 className="text-2xl font-bold text-foreground">Settings</h1>
        <p className="text-muted-foreground mt-1">Customize your project</p>
      </motion.div>

      <div className="space-y-4">
        {/* Categories Management */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="card-elevated p-6"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <Tag className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">Expense Categories</h3>
                <p className="text-sm text-muted-foreground">
                  {categoriesLoading ? 'Loading...' : `${categories.length} categories`}
                </p>
              </div>
            </div>
            <ManageCategoriesDialog
              categories={categories}
              onAdd={addCategory}
              onDelete={deleteCategory}
              trigger={
                <Button variant="outline" size="sm" className="gap-2">
                  <Settings className="h-4 w-4" />
                  Manage
                </Button>
              }
            />
          </div>
        </motion.div>

        {/* Phases Management */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="card-elevated p-6"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-action/10 flex items-center justify-center">
                <Layers className="h-5 w-5 text-action" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">Construction Phases</h3>
                <p className="text-sm text-muted-foreground">
                  {phasesLoading ? 'Loading...' : `${phases.length} phases`}
                </p>
              </div>
            </div>
            <ManagePhasesDialog
              phases={phases}
              onAdd={addPhase}
              onDelete={deletePhase}
              trigger={
                <Button variant="outline" size="sm" className="gap-2">
                  <Settings className="h-4 w-4" />
                  Manage
                </Button>
              }
            />
          </div>
        </motion.div>

        {/* Info */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="p-4 rounded-lg bg-muted/50 border border-border"
        >
          <p className="text-sm text-muted-foreground">
            Add custom categories and phases to match your construction project needs. 
            Default items cannot be deleted but you can add as many custom ones as needed.
          </p>
        </motion.div>
      </div>
    </div>
  );
}
