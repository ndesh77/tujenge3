import { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { Upload, Loader2, X, FileText, Image as ImageIcon, Video, File } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ProjectMedia } from '@/hooks/useProjectMedia';

interface MediaUploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  phaseNames: string[];
  onUpload: (file: File, phase: string, description?: string, capturedAt?: Date) => Promise<ProjectMedia | null>;
  isUploading: boolean;
}

export function MediaUploadDialog({
  open,
  onOpenChange,
  phaseNames,
  onUpload,
  isUploading,
}: MediaUploadDialogProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [comment, setComment] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      // Only create preview for images and videos
      if (file.type.startsWith('image/') || file.type.startsWith('video/')) {
        const url = URL.createObjectURL(file);
        setPreviewUrl(url);
      } else {
        setPreviewUrl(null);
      }
    }
  };

  const handleSubmit = async () => {
    if (!selectedFile) return;

    // Use first phase as default, or "General" if no phases
    const phase = phaseNames[0] || 'General';

    const result = await onUpload(
      selectedFile,
      phase,
      comment || undefined,
      new Date()
    );

    if (result) {
      resetForm();
      onOpenChange(false);
    }
  };

  const resetForm = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setComment('');
  };

  const isVideo = selectedFile?.type.startsWith('video/');
  const isImage = selectedFile?.type.startsWith('image/');
  const isDocument = selectedFile && !isVideo && !isImage;

  const getFileIcon = () => {
    if (isVideo) return <Video className="h-12 w-12 text-primary" />;
    if (isImage) return <ImageIcon className="h-12 w-12 text-primary" />;
    return <FileText className="h-12 w-12 text-primary" />;
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) resetForm(); onOpenChange(o); }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5 text-primary" />
            Upload to Gallery
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          {/* Simple File Upload */}
          {!selectedFile ? (
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full flex flex-col items-center gap-3 p-8 rounded-xl border-2 border-dashed border-primary/30 hover:border-primary hover:bg-primary/5 transition-all"
            >
              <div className="p-4 rounded-full bg-primary/10">
                <Upload className="h-8 w-8 text-primary" />
              </div>
              <div className="text-center">
                <span className="text-sm font-medium text-foreground block">
                  Tap to upload any file
                </span>
                <span className="text-xs text-muted-foreground mt-1 block">
                  Photos, videos, PDFs, documents
                </span>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/*,.pdf,.doc,.docx,.xls,.xlsx"
                onChange={handleFileSelect}
                className="hidden"
              />
            </button>
          ) : (
            <div className="relative">
              {/* File Preview */}
              {(isImage || isVideo) && previewUrl ? (
                <div className="aspect-video rounded-xl overflow-hidden bg-muted relative">
                  {isVideo ? (
                    <video
                      src={previewUrl}
                      controls
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <img
                      src={previewUrl}
                      alt="Preview"
                      className="w-full h-full object-contain"
                    />
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-4 p-6 rounded-xl bg-muted/50 border border-border">
                  {getFileIcon()}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">
                      {selectedFile.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {(selectedFile.size / 1024 / 1024).toFixed(1)} MB
                    </p>
                  </div>
                </div>
              )}
              
              <button
                onClick={() => {
                  setSelectedFile(null);
                  setPreviewUrl(null);
                }}
                className="absolute top-2 right-2 p-2 rounded-full bg-black/50 text-white hover:bg-black/70 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
              
              {(isImage || isVideo) && (
                <p className="text-sm text-muted-foreground mt-2 truncate">
                  {selectedFile.name}
                </p>
              )}
            </div>
          )}

          {/* Comment */}
          <div>
            <Textarea
              placeholder="Add a comment about this upload..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={2}
              className="resize-none"
            />
          </div>

          {/* Submit */}
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={() => { resetForm(); onOpenChange(false); }}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={!selectedFile || isUploading}
              className="flex-1 gap-2"
            >
              {isUploading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4" />
                  Post
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}