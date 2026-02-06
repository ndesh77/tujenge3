import { useState } from 'react';
import { motion } from 'framer-motion';
import { User, LogOut, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/contexts/AuthContext';
import { ShareAccessCard } from './ShareAccessCard';
import { ThemeSelector } from './ThemeSelector';
import { ScriptureCarousel } from '@/components/scripture/ScriptureCarousel';
import { EmailReportCard } from './EmailReportCard';
import { toast } from 'sonner';

const APP_NAME_KEY = 'house_project_app_name';

export function SettingsTab() {
  const { user, signOut } = useAuth();
  
  const [appName, setAppName] = useState(() => 
    localStorage.getItem(APP_NAME_KEY) || 'Housebuilder Costing'
  );
  const [isSaving, setIsSaving] = useState(false);

  const handleSaveAppName = () => {
    setIsSaving(true);
    localStorage.setItem(APP_NAME_KEY, appName);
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

        {/* Theme Selector */}
        <ThemeSelector />

        {/* Email Reports */}
        <EmailReportCard userEmail={user?.email || ''} />

        {/* Share Access */}
        <ShareAccessCard />

        {/* App Customization */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="card-elevated p-6"
        >
          <div className="flex items-center gap-3 mb-4">
            <div className="h-10 w-10 rounded-xl bg-accent/10 flex items-center justify-center">
              <span className="text-lg">✏️</span>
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

        {/* Scripture */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <ScriptureCarousel variant="banner" />
        </motion.div>

        {/* Info */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="p-4 rounded-lg bg-muted/50 border border-border"
        >
          <p className="text-sm text-muted-foreground">
            💡 Tip: Use the Quick Add tab to rapidly record expenses with one tap!
          </p>
        </motion.div>
      </div>
    </div>
  );
}
