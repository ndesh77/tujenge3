import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Image, 
  Video, 
  Receipt, 
  Camera, 
  FolderOpen,
  ChevronDown,
  ChevronRight,
  Loader2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { ReceiptGallery } from './ReceiptGallery';
import { ProjectMediaGallery } from './ProjectMediaGallery';
import { MediaUploadDialog } from './MediaUploadDialog';
import { useProjectMedia } from '@/hooks/useProjectMedia';
import { useCustomPhases } from '@/hooks/useCustomPhases';
import { useExpenses } from '@/hooks/useExpenses';

type GalleryView = 'receipts' | 'project';

export function GalleryTab() {
  const [activeView, setActiveView] = useState<GalleryView>('project');
  const [showUploadDialog, setShowUploadDialog] = useState(false);
  
  const { media, mediaByPhase, isLoading, isUploading, uploadMedia, deleteMedia } = useProjectMedia();
  const { phaseNames } = useCustomPhases();
  const { expenses } = useExpenses();

  // Get receipts from expenses
  const receipts = expenses.filter((e) => e.receiptUrl);

  const viewTabs = [
    { id: 'project' as GalleryView, label: 'Project Progress', icon: Camera, count: media.length },
    { id: 'receipts' as GalleryView, label: 'Receipts', icon: Receipt, count: receipts.length },
  ];

  return (
    <div className="pb-24 space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-start justify-between"
      >
        <div>
          <h1 className="text-2xl font-bold text-foreground">Gallery</h1>
          <p className="text-muted-foreground mt-1">
            View and manage your project media
          </p>
        </div>
        
        {activeView === 'project' && (
          <Button
            onClick={() => setShowUploadDialog(true)}
            className="gap-2"
          >
            <Camera className="h-4 w-4" />
            Upload
          </Button>
        )}
      </motion.div>

      {/* View Tabs */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="flex gap-2"
      >
        {viewTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeView === tab.id;
          
          return (
            <button
              key={tab.id}
              onClick={() => setActiveView(tab.id)}
              className={cn(
                "flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 transition-all duration-200",
                "text-sm font-medium",
                isActive
                  ? "border-primary bg-primary/10 text-primary shadow-sm"
                  : "border-border bg-card text-muted-foreground hover:border-primary/50"
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
              <span className={cn(
                "px-2 py-0.5 rounded-full text-xs",
                isActive ? "bg-primary text-primary-foreground" : "bg-muted"
              )}>
                {tab.count}
              </span>
            </button>
          );
        })}
      </motion.div>

      {/* Content */}
      <AnimatePresence mode="wait">
        {activeView === 'project' && (
          <motion.div
            key="project"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            {isLoading ? (
              <div className="card-elevated p-12 flex items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : (
              <ProjectMediaGallery
                mediaByPhase={mediaByPhase}
                phaseNames={phaseNames}
                onDelete={deleteMedia}
              />
            )}
          </motion.div>
        )}

        {activeView === 'receipts' && (
          <motion.div
            key="receipts"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <ReceiptGallery receipts={receipts} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Upload Dialog */}
      <MediaUploadDialog
        open={showUploadDialog}
        onOpenChange={setShowUploadDialog}
        phaseNames={phaseNames}
        onUpload={uploadMedia}
        isUploading={isUploading}
      />
    </div>
  );
}
