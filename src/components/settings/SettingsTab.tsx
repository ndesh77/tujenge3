import { useState } from 'react';
import { motion } from 'framer-motion';
import { Settings, User, Palette, LogOut, Check, Tag, Layers } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/contexts/AuthContext';
import { ManageCategoriesDialog } from './ManageCategoriesDialog';
import { ManagePhasesDialog } from './ManagePhasesDialog';
import { useCustomCategories } from '@/hooks/useCustomCategories';
import { useCustomPhases } from '@/hooks/useCustomPhases';
import { toast } from 'sonner';

const APP_NAME_KEY = 'house_project_app_name';

export function SettingsTab() {
  const { user, signOut } = useAuth();
  const { categories, addCategory, deleteCategory, isLoading: categoriesLoading } = useCustomCategories();
  const { phases, addPhase, deletePhase, isLoading: phasesLoading } = useCustomPhases();
  
  const [appName, setAppName] = useState(() => 
    localStorage.getItem(APP_NAME_KEY) || 'My House Project Tool'
  );
  const [isSaving, setIsSaving] = useState(false);

  const handleSaveAppName = () => {
    setIsSaving(true);
    localStorage.setItem(APP_NAME_KEY, appName);
    // Trigger a custom event to update the header
    window.dispatchEvent(new CustomEvent('appNameChanged', { detail: appName }));
    setTimeout(() => {
      setIsSaving(false);
      toast.success('App name updated!');
    }, 300);
  };

  const handleSignOut = async () => {
    await signOut();
    toast.success('Signed out successfully');
  };

  return (
    <div className="pb-24">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6"
      >
        <h1 className="text-2xl font-bold text-foreground">Settings</h1>
        <p className="text-muted-foreground mt-1">Customize your experience</p>
      </motion.div>

      <div className="space-y-4">
        {/* User Profile */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="card-elevated p-6"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <User className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">Account</h3>
              <p className="text-sm text-muted-foreground">Your profile information</p>
            </div>
          </div>
          
          <div className="space-y-3">
            <div className="p-3 rounded-lg bg-muted/50">
              <p className="text-xs text-muted-foreground mb-1">Email</p>
              <p className="text-sm font-medium text-foreground">{user?.email || 'Not signed in'}</p>
            </div>
            
            <Button 
              variant="outline" 
              className="w-full gap-2 text-destructive hover:text-destructive"
              onClick={handleSignOut}
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </Button>
          </div>
        </motion.div>

        {/* App Customization */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="card-elevated p-6"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="h-10 w-10 rounded-xl bg-action/10 flex items-center justify-center">
              <Palette className="h-5 w-5 text-action" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">Customization</h3>
              <p className="text-sm text-muted-foreground">Personalize your app</p>
            </div>
          </div>
          
          <div className="space-y-3">
            <div>
              <Label htmlFor="appName">Application Name</Label>
              <div className="flex gap-2 mt-1.5">
                <Input
                  id="appName"
                  value={appName}
                  onChange={(e) => setAppName(e.target.value)}
                  placeholder="Enter app name"
                />
                <Button 
                  onClick={handleSaveAppName}
                  disabled={isSaving}
                  className="shrink-0"
                >
                  {isSaving ? <Check className="h-4 w-4" /> : 'Save'}
                </Button>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Categories Management */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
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
          transition={{ delay: 0.4 }}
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
          transition={{ delay: 0.5 }}
          className="p-4 rounded-lg bg-muted/50 border border-border"
        >
          <p className="text-sm text-muted-foreground">
            💡 Tip: You can also add new categories and phases directly when adding expenses using the + button next to each dropdown.
          </p>
        </motion.div>
      </div>
    </div>
  );
}
