import { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { Camera, Video, Upload, Loader2, X, Check, Image as ImageIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
  const [selectedPhase, setSelectedPhase] = useState('');
  const [description, setDescription] = useState('');
  const [captureDate, setCaptureDate] = useState(new Date().toISOString().split('T')[0]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    }
  };

  const handleSubmit = async () => {
    if (!selectedFile || !selectedPhase) return;

    const result = await onUpload(
      selectedFile,
      selectedPhase,
      description || undefined,
      new Date(captureDate)
    );

    if (result) {
      resetForm();
      onOpenChange(false);
    }
  };

  const resetForm = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setSelectedPhase('');
    setDescription('');
    setCaptureDate(new Date().toISOString().split('T')[0]);
  };

  const isVideo = selectedFile?.type.startsWith('video/');

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) resetForm(); onOpenChange(o); }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Camera className="h-5 w-5 text-primary" />
            Upload Project Media
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 pt-4">
          {/* File Selection */}
          {!selectedFile ? (
            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex flex-col items-center gap-3 p-6 rounded-xl border-2 border-dashed border-primary/30 hover:border-primary hover:bg-primary/5 transition-all"
              >
                <div className="p-4 rounded-full bg-primary/10">
                  <ImageIcon className="h-8 w-8 text-primary" />
                </div>
                <span className="text-sm font-medium">Upload Photo</span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </button>

              <button
                onClick={() => videoInputRef.current?.click()}
                className="flex flex-col items-center gap-3 p-6 rounded-xl border-2 border-dashed border-secondary/30 hover:border-secondary hover:bg-secondary/5 transition-all"
              >
                <div className="p-4 rounded-full bg-secondary/10">
                  <Video className="h-8 w-8 text-secondary" />
                </div>
                <span className="text-sm font-medium">Upload Video</span>
                <input
                  ref={videoInputRef}
                  type="file"
                  accept="video/*"
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </button>
            </div>
          ) : (
            <div className="relative">
              {/* Preview */}
              <div className="aspect-video rounded-xl overflow-hidden bg-muted relative">
                {isVideo ? (
                  <video
                    src={previewUrl || ''}
                    controls
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <img
                    src={previewUrl || ''}
                    alt="Preview"
                    className="w-full h-full object-contain"
                  />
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
              </div>
              
              <p className="text-sm text-muted-foreground mt-2 truncate">
                {selectedFile.name}
              </p>
            </div>
          )}

          {/* Phase Selection */}
          <div>
            <Label className="text-sm font-medium mb-3 block">
              Construction Phase
            </Label>
            <div className="flex flex-wrap gap-2">
              {phaseNames.map((phase) => (
                <button
                  key={phase}
                  type="button"
                  onClick={() => setSelectedPhase(phase)}
                  className={cn(
                    "flex items-center gap-2 px-3 py-2 rounded-lg border-2 transition-all",
                    "text-sm font-medium",
                    selectedPhase === phase
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border hover:border-primary/50"
                  )}
                >
                  {selectedPhase === phase && <Check className="h-3 w-3" />}
                  {phase}
                </button>
              ))}
            </div>
          </div>

          {/* Capture Date */}
          <div>
            <Label htmlFor="captureDate" className="text-sm font-medium mb-2 block">
              Date Captured
            </Label>
            <Input
              id="captureDate"
              type="date"
              value={captureDate}
              onChange={(e) => setCaptureDate(e.target.value)}
            />
          </div>

          {/* Description */}
          <div>
            <Label htmlFor="description" className="text-sm font-medium mb-2 block">
              Description (optional)
            </Label>
            <Textarea
              id="description"
              placeholder="Add notes about this progress..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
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
              disabled={!selectedFile || !selectedPhase || isUploading}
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
                  Upload
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
