import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';
import { 
  Image,
  Video,
  Play,
  Trash2,
  FolderOpen,
  FileText,
  MessageSquare,
  MoreVertical,
} from 'lucide-react';
import { ProjectMedia } from '@/hooks/useProjectMedia';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface ProjectMediaGalleryProps {
  mediaByPhase: Record<string, ProjectMedia[]>;
  phaseNames: string[];
  onDelete: (id: string) => Promise<boolean>;
}

export function ProjectMediaGallery({ 
  mediaByPhase, 
  phaseNames,
  onDelete 
}: ProjectMediaGalleryProps) {
  const [selectedMedia, setSelectedMedia] = useState<ProjectMedia | null>(null);
  const [deleteMedia, setDeleteMedia] = useState<ProjectMedia | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    if (!deleteMedia) return;
    setIsDeleting(true);
    await onDelete(deleteMedia.id);
    setIsDeleting(false);
    setDeleteMedia(null);
  };

  // Flatten all media and sort by date (newest first) for timeline/feed view
  const allMedia = Object.values(mediaByPhase).flat().sort(
    (a, b) => new Date(b.captured_at).getTime() - new Date(a.captured_at).getTime()
  );

  if (allMedia.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card-elevated p-12 text-center"
      >
        <FolderOpen className="h-16 w-16 mx-auto text-muted-foreground/30 mb-4" />
        <h3 className="text-lg font-semibold text-foreground mb-2">No Posts Yet</h3>
        <p className="text-muted-foreground mb-4">
          Start documenting your construction progress by uploading photos, videos, and documents
        </p>
      </motion.div>
    );
  }

  return (
    <>
      {/* Social-media style feed */}
      <div className="space-y-4">
        {allMedia.map((item, index) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.03 }}
            className="card-elevated overflow-hidden"
          >
            {/* Post Header */}
            <div className="flex items-center justify-between p-4 pb-2">
              <div className="flex items-center gap-3">
                <div className={cn(
                  "h-10 w-10 rounded-full flex items-center justify-center",
                  item.media_type === 'video' ? "bg-primary/10" : "bg-secondary/10"
                )}>
                  {item.media_type === 'video' ? (
                    <Video className="h-5 w-5 text-primary" />
                  ) : (
                    <Image className="h-5 w-5 text-secondary" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{item.phase}</p>
                  <p className="text-xs text-muted-foreground">
                    {format(new Date(item.captured_at), 'MMM d, yyyy · h:mm a')}
                  </p>
                </div>
              </div>
              
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    onClick={() => setDeleteMedia(item)}
                    className="text-destructive gap-2"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            {/* Comment/Description */}
            {item.description && (
              <div className="px-4 pb-3">
                <p className="text-sm text-foreground">{item.description}</p>
              </div>
            )}

            {/* Media Content */}
            <div 
              className="relative cursor-pointer bg-muted"
              onClick={() => setSelectedMedia(item)}
            >
              {item.media_type === 'image' ? (
                <img
                  src={item.file_url}
                  alt={item.description || item.file_name}
                  className="w-full max-h-[500px] object-contain"
                  loading="lazy"
                />
              ) : (
                <div className="relative">
                  <video
                    src={item.file_url}
                    className="w-full max-h-[500px] object-contain"
                    muted
                  />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                    <div className="p-4 rounded-full bg-primary/90 text-primary-foreground">
                      <Play className="h-8 w-8" />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Post Footer */}
            <div className="p-3 flex items-center gap-4 border-t border-border/50">
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <MessageSquare className="h-3.5 w-3.5" />
                {item.file_name}
              </span>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Media Preview Dialog */}
      <Dialog open={!!selectedMedia} onOpenChange={() => setSelectedMedia(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] p-0 overflow-hidden">
          <DialogHeader className="p-4 border-b">
            <DialogTitle className="flex items-center gap-2">
              {selectedMedia?.media_type === 'video' ? (
                <Video className="h-5 w-5 text-primary" />
              ) : (
                <Image className="h-5 w-5 text-primary" />
              )}
              {selectedMedia?.phase} - {format(new Date(selectedMedia?.captured_at || ''), 'PPP')}
            </DialogTitle>
          </DialogHeader>
          
          {selectedMedia && (
            <div className="relative max-h-[75vh] overflow-hidden bg-black flex items-center justify-center">
              {selectedMedia.media_type === 'image' ? (
                <img
                  src={selectedMedia.file_url}
                  alt={selectedMedia.description || selectedMedia.file_name}
                  className="max-w-full max-h-[75vh] object-contain"
                />
              ) : (
                <video
                  src={selectedMedia.file_url}
                  controls
                  autoPlay
                  className="max-w-full max-h-[75vh]"
                />
              )}
            </div>
          )}
          
          {selectedMedia?.description && (
            <div className="p-4 border-t">
              <p className="text-muted-foreground">{selectedMedia.description}</p>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteMedia} onOpenChange={() => setDeleteMedia(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Post</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this post? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={isDeleting}
            >
              {isDeleting ? 'Deleting...' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}