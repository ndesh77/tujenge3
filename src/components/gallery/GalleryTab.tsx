import { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Camera, 
  Loader2,
  Image as ImageIcon
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ProjectMediaGallery } from './ProjectMediaGallery';
import { MediaUploadDialog } from './MediaUploadDialog';
import { ReceiptGallery } from './ReceiptGallery';
import { useProjectMedia } from '@/hooks/useProjectMedia';
import { useCustomPhases } from '@/hooks/useCustomPhases';
import { useExpenses } from '@/hooks/useExpenses';

export function GalleryTab() {
  const [showUploadDialog, setShowUploadDialog] = useState(false);
  
  const { media, mediaByPhase, isLoading, isUploading, uploadMedia, deleteMedia } = useProjectMedia();
  const { phaseNames } = useCustomPhases();
  const { expenses } = useExpenses();

  // Get receipts from expenses
  const receipts = expenses.filter((e) => e.receiptUrl);

  // Combine media count + receipts count for display
  const totalItems = media.length + receipts.length;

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
            {totalItems} {totalItems === 1 ? 'item' : 'items'} · Project updates & receipts
          </p>
        </div>
        
        <Button
          onClick={() => setShowUploadDialog(true)}
          className="gap-2"
        >
          <Camera className="h-4 w-4" />
          Upload
        </Button>
      </motion.div>

      {/* Unified Content - Project Media + Receipts together */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        {isLoading ? (
          <div className="card-elevated p-12 flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <div className="space-y-6">
            {/* Project Media */}
            <ProjectMediaGallery
              mediaByPhase={mediaByPhase}
              phaseNames={phaseNames}
              onDelete={deleteMedia}
            />

            {/* Receipts Section */}
            {receipts.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <ImageIcon className="h-4 w-4 text-muted-foreground" />
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Receipts</h3>
                  <span className="text-xs bg-muted px-2 py-0.5 rounded-full text-muted-foreground">{receipts.length}</span>
                </div>
                <ReceiptGallery receipts={receipts} />
              </div>
            )}

            {/* Empty state */}
            {media.length === 0 && receipts.length === 0 && (
              <div className="card-elevated p-12 text-center">
                <Camera className="h-12 w-12 mx-auto text-muted-foreground/40 mb-4" />
                <h3 className="text-lg font-semibold text-foreground mb-1">No posts yet</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Upload photos, videos, or documents to track your project progress
                </p>
                <Button onClick={() => setShowUploadDialog(true)} className="gap-2">
                  <Camera className="h-4 w-4" />
                  Upload First Post
                </Button>
              </div>
            )}
          </div>
        )}
      </motion.div>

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
