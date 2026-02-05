import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Image, 
  Video, 
  Play, 
  ChevronDown, 
  ChevronRight, 
  Trash2, 
  Eye,
  FolderOpen,
  X
} from 'lucide-react';
import { format } from 'date-fns';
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
  const [expandedPhases, setExpandedPhases] = useState<Set<string>>(new Set(phaseNames));
  const [selectedMedia, setSelectedMedia] = useState<ProjectMedia | null>(null);
  const [deleteMedia, setDeleteMedia] = useState<ProjectMedia | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const togglePhase = (phase: string) => {
    setExpandedPhases((prev) => {
      const next = new Set(prev);
      if (next.has(phase)) {
        next.delete(phase);
      } else {
        next.add(phase);
      }
      return next;
    });
  };

  const handleDelete = async () => {
    if (!deleteMedia) return;
    setIsDeleting(true);
    await onDelete(deleteMedia.id);
    setIsDeleting(false);
    setDeleteMedia(null);
  };

  const totalMedia = Object.values(mediaByPhase).flat().length;

  if (totalMedia === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card-elevated p-12 text-center"
      >
        <FolderOpen className="h-16 w-16 mx-auto text-muted-foreground/30 mb-4" />
        <h3 className="text-lg font-semibold text-foreground mb-2">No Media Yet</h3>
        <p className="text-muted-foreground mb-4">
          Start documenting your construction progress by uploading photos and videos
        </p>
      </motion.div>
    );
  }

  // Get all phases that have media, plus any phase names without media
  const allPhases = [...new Set([...Object.keys(mediaByPhase), ...phaseNames])].filter(
    (phase) => mediaByPhase[phase]?.length > 0
  );

  return (
    <>
      <div className="space-y-4">
        {allPhases.map((phase, phaseIndex) => {
          const phaseMedia = mediaByPhase[phase] || [];
          const isExpanded = expandedPhases.has(phase);
          const imageCount = phaseMedia.filter((m) => m.media_type === 'image').length;
          const videoCount = phaseMedia.filter((m) => m.media_type === 'video').length;

          return (
            <motion.div
              key={phase}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: phaseIndex * 0.05 }}
              className="card-elevated overflow-hidden"
            >
              {/* Phase Header */}
              <button
                onClick={() => togglePhase(phase)}
                className="w-full flex items-center justify-between p-4 hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  {isExpanded ? (
                    <ChevronDown className="h-5 w-5 text-muted-foreground" />
                  ) : (
                    <ChevronRight className="h-5 w-5 text-muted-foreground" />
                  )}
                  <span className="font-semibold text-foreground">{phase}</span>
                </div>
                
                <div className="flex items-center gap-3">
                  {imageCount > 0 && (
                    <span className="flex items-center gap-1 text-sm text-muted-foreground">
                      <Image className="h-4 w-4" />
                      {imageCount}
                    </span>
                  )}
                  {videoCount > 0 && (
                    <span className="flex items-center gap-1 text-sm text-muted-foreground">
                      <Video className="h-4 w-4" />
                      {videoCount}
                    </span>
                  )}
                </div>
              </button>

              {/* Phase Media Grid */}
              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="border-t border-border"
                  >
                    <div className="p-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                      {phaseMedia.map((item, index) => (
                        <motion.div
                          key={item.id}
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: index * 0.03 }}
                          className="group relative aspect-square rounded-xl overflow-hidden border border-border bg-muted cursor-pointer"
                          onClick={() => setSelectedMedia(item)}
                        >
                          {item.media_type === 'image' ? (
                            <img
                              src={item.file_url}
                              alt={item.description || item.file_name}
                              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                          ) : (
                            <div className="relative w-full h-full bg-black/10">
                              <video
                                src={item.file_url}
                                className="w-full h-full object-cover"
                                muted
                              />
                              <div className="absolute inset-0 flex items-center justify-center">
                                <div className="p-3 rounded-full bg-primary/90 text-primary-foreground">
                                  <Play className="h-6 w-6" />
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Overlay */}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

                          {/* Actions */}
                          <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeleteMedia(item);
                              }}
                              className="p-2 rounded-full bg-destructive/90 text-destructive-foreground hover:bg-destructive transition-colors"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>

                          {/* Date */}
                          <div className="absolute bottom-2 left-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <p className="text-white text-xs truncate">
                              {format(new Date(item.captured_at), 'MMM d, yyyy')}
                            </p>
                            {item.description && (
                              <p className="text-white/80 text-xs truncate mt-0.5">
                                {item.description}
                              </p>
                            )}
                          </div>

                          {/* Type Badge */}
                          <div className="absolute top-2 left-2">
                            <div className={cn(
                              "p-1.5 rounded-full",
                              item.media_type === 'video' ? "bg-primary" : "bg-secondary"
                            )}>
                              {item.media_type === 'video' ? (
                                <Video className="h-3 w-3 text-primary-foreground" />
                              ) : (
                                <Image className="h-3 w-3 text-secondary-foreground" />
                              )}
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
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
            <AlertDialogTitle>Delete Media</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this {deleteMedia?.media_type}? This action cannot be undone.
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
