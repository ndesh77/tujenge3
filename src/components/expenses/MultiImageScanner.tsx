import { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, Camera, FileText, Loader2, CheckCircle2, Sparkles, AlertCircle, Images, X, Plus, FileUp } from 'lucide-react';
import { OCRResult } from '@/types/expense';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { scanMultipleReceipts, scanReceipt, scanPDF } from '@/lib/receiptScanner';
import { uploadReceiptImage } from '@/lib/receiptStorage';
import { useAuth } from '@/contexts/AuthContext';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { toast } from 'sonner';

interface MultiImageScannerProps {
  onScanComplete: (result: OCRResult['data'], receiptUrl?: string, previewUrl?: string) => void;
}

type ScanState = 'idle' | 'uploading' | 'processing' | 'complete' | 'error';

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB per file
const MAX_FILES = 5;
const SUPPORTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic'];
const SUPPORTED_PDF_TYPE = 'application/pdf';

interface SelectedFile {
  file: File;
  previewUrl: string;
  id: string;
}

export function MultiImageScanner({ onScanComplete }: MultiImageScannerProps) {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [scanState, setScanState] = useState<ScanState>('idle');
  const [selectedFiles, setSelectedFiles] = useState<SelectedFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const validateFile = (file: File): string | null => {
    if (file.size > MAX_FILE_SIZE) {
      return `${file.name} exceeds 10MB limit`;
    }
    
    const isImage = SUPPORTED_IMAGE_TYPES.includes(file.type);
    const isPDF = file.type === SUPPORTED_PDF_TYPE;
    
    if (!isImage && !isPDF) {
      return `${file.name} is not a supported format`;
    }
    
    return null;
  };

  const addFiles = (files: FileList | File[]) => {
    const newFiles: SelectedFile[] = [];
    const errors: string[] = [];
    
    for (const file of Array.from(files)) {
      if (selectedFiles.length + newFiles.length >= MAX_FILES) {
        errors.push(`Maximum ${MAX_FILES} files allowed`);
        break;
      }
      
      const error = validateFile(file);
      if (error) {
        errors.push(error);
        continue;
      }
      
      const previewUrl = file.type !== SUPPORTED_PDF_TYPE 
        ? URL.createObjectURL(file) 
        : '';
      
      newFiles.push({
        file,
        previewUrl,
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      });
    }
    
    if (errors.length > 0) {
      toast.error(errors[0]);
    }
    
    if (newFiles.length > 0) {
      setSelectedFiles(prev => [...prev, ...newFiles]);
    }
  };

  const removeFile = (id: string) => {
    setSelectedFiles(prev => {
      const file = prev.find(f => f.id === id);
      if (file?.previewUrl) {
        URL.revokeObjectURL(file.previewUrl);
      }
      return prev.filter(f => f.id !== id);
    });
  };

  const processFiles = useCallback(async () => {
    if (selectedFiles.length === 0) return;
    
    setScanState('uploading');
    setErrorMessage(null);
    setProgress(10);
    setStatusMessage('Preparing files...');

    try {
      // Upload first image to storage if user is logged in
      let receiptUrl: string | undefined;
      if (user && selectedFiles[0]) {
        setProgress(20);
        setStatusMessage('Uploading to storage...');
        const uploadedUrl = await uploadReceiptImage(selectedFiles[0].file, user.id);
        if (uploadedUrl) {
          receiptUrl = uploadedUrl;
        }
      }

      setScanState('processing');
      setProgress(40);
      
      const hasPDF = selectedFiles.some(f => f.file.type === SUPPORTED_PDF_TYPE);
      const imageFiles = selectedFiles.filter(f => f.file.type !== SUPPORTED_PDF_TYPE);
      const pdfFiles = selectedFiles.filter(f => f.file.type === SUPPORTED_PDF_TYPE);
      
      let result: OCRResult;
      
      if (pdfFiles.length > 0 && imageFiles.length === 0) {
        // PDF only
        setStatusMessage('Extracting text from PDF...');
        result = await scanPDF(pdfFiles[0].file);
      } else if (imageFiles.length === 1 && pdfFiles.length === 0) {
        // Single image
        setStatusMessage('AI analyzing receipt...');
        result = await scanReceipt(imageFiles[0].file);
      } else if (imageFiles.length > 1) {
        // Multiple images
        setStatusMessage(`AI analyzing ${imageFiles.length} images...`);
        result = await scanMultipleReceipts(imageFiles.map(f => f.file));
      } else {
        // Mixed - process images together, PDF separately, merge results
        setStatusMessage('Processing mixed document types...');
        const [imageResult, pdfResult] = await Promise.all([
          imageFiles.length > 0 ? scanMultipleReceipts(imageFiles.map(f => f.file)) : null,
          pdfFiles.length > 0 ? scanPDF(pdfFiles[0].file) : null,
        ]);
        
        // Merge results
        const mergedItems = [
          ...(imageResult?.data?.items || []),
          ...(pdfResult?.data?.items || []),
        ];
        
        result = {
          success: true,
          data: {
            supplier: imageResult?.data?.supplier || pdfResult?.data?.supplier || 'Unknown',
            date: imageResult?.data?.date || pdfResult?.data?.date || new Date().toISOString().split('T')[0],
            totalAmount: mergedItems.reduce((sum, item) => sum + item.amount, 0),
            items: mergedItems,
            confidence: Math.min(imageResult?.data?.confidence || 1, pdfResult?.data?.confidence || 1),
            rawText: '',
          },
        };
      }

      setProgress(90);
      setStatusMessage('Finalizing results...');

      if (!result.success) {
        throw new Error('Failed to process receipt');
      }

      setProgress(100);
      setScanState('complete');
      await new Promise((resolve) => setTimeout(resolve, 500));
      
      // Get first image preview
      const firstImagePreview = selectedFiles.find(f => f.previewUrl)?.previewUrl;
      
      onScanComplete(result.data, receiptUrl, firstImagePreview);
      setIsOpen(false);
      
    } catch (error) {
      console.error('Scan error:', error);
      setScanState('error');
      setErrorMessage(error instanceof Error ? error.message : 'Failed to scan receipt');
      toast.error('Scan failed', { 
        description: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }, [selectedFiles, user, onScanComplete]);

  const resetState = () => {
    // Clean up preview URLs
    selectedFiles.forEach(f => {
      if (f.previewUrl) URL.revokeObjectURL(f.previewUrl);
    });
    setSelectedFiles([]);
    setScanState('idle');
    setErrorMessage(null);
    setProgress(0);
    setStatusMessage('');
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    addFiles(e.dataTransfer.files);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const openCamera = () => {
    cameraInputRef.current?.click();
  };

  const openFilePicker = () => {
    fileInputRef.current?.click();
  };

  const handleCameraCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      addFiles(files);
    }
    e.target.value = '';
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      addFiles(files);
    }
    e.target.value = '';
  };

  const isProcessing = scanState === 'uploading' || scanState === 'processing' || scanState === 'complete';

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {
      setIsOpen(open);
      if (!open) resetState();
    }}>
      <DialogTrigger asChild>
        <Button className="gap-2 bg-action hover:bg-action/90 text-action-foreground">
          <Camera className="h-4 w-4" />
          Scan Receipt
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            AI Receipt Scanner
          </DialogTitle>
        </DialogHeader>

        {/* Hidden inputs */}
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={handleCameraCapture}
        />
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,application/pdf"
          multiple
          className="hidden"
          onChange={handleFileChange}
        />

        <div className="mt-4">
          <AnimatePresence mode="wait">
            {/* Selection Mode */}
            {scanState === 'idle' && (
              <motion.div
                key="select-mode"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-4"
              >
                {/* Selected files preview */}
                {selectedFiles.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium">
                        Selected files ({selectedFiles.length}/{MAX_FILES})
                      </p>
                      <Button variant="ghost" size="sm" onClick={() => setSelectedFiles([])}>
                        Clear all
                      </Button>
                    </div>
                    <div className="grid grid-cols-5 gap-2">
                      {selectedFiles.map((sf) => (
                        <motion.div
                          key={sf.id}
                          initial={{ scale: 0.8, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          className="relative aspect-square rounded-lg border border-border overflow-hidden group"
                        >
                          {sf.previewUrl ? (
                            <img 
                              src={sf.previewUrl} 
                              alt="Preview" 
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-muted">
                              <FileText className="h-6 w-6 text-muted-foreground" />
                            </div>
                          )}
                          <button
                            onClick={() => removeFile(sf.id)}
                            className="absolute top-1 right-1 h-5 w-5 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </motion.div>
                      ))}
                      {selectedFiles.length < MAX_FILES && (
                        <button
                          onClick={openFilePicker}
                          className="aspect-square rounded-lg border-2 border-dashed border-border flex items-center justify-center hover:bg-muted/50 transition-colors"
                        >
                          <Plus className="h-6 w-6 text-muted-foreground" />
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Camera option */}
                <button
                  onClick={openCamera}
                  className="w-full p-6 rounded-xl border-2 border-dashed border-primary/30 bg-primary/5 hover:bg-primary/10 hover:border-primary/50 transition-all duration-200 group"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10 group-hover:bg-primary/20 transition-colors">
                      <Camera className="h-7 w-7 text-primary" />
                    </div>
                    <div className="text-left">
                      <p className="font-semibold text-foreground">Take Photo</p>
                      <p className="text-sm text-muted-foreground">
                        Capture receipt with camera
                      </p>
                    </div>
                  </div>
                </button>

                {/* File upload area */}
                <div
                  className={`upload-zone ${isDragging ? 'active' : ''}`}
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onClick={openFilePicker}
                >
                  <div className="flex items-center gap-4">
                    <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-muted">
                      <Images className="h-7 w-7 text-muted-foreground" />
                    </div>
                    <div className="text-left">
                      <p className="font-semibold text-foreground">Upload Files</p>
                      <p className="text-sm text-muted-foreground">
                        Drop images/PDF or click to browse (up to {MAX_FILES})
                      </p>
                    </div>
                  </div>
                </div>

                {/* Process button */}
                {selectedFiles.length > 0 && (
                  <Button 
                    onClick={processFiles} 
                    className="w-full gap-2"
                    size="lg"
                  >
                    <Sparkles className="h-4 w-4" />
                    Process {selectedFiles.length} File{selectedFiles.length > 1 ? 's' : ''}
                  </Button>
                )}

                <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground pt-2">
                  <FileText className="h-3.5 w-3.5" />
                  <span>JPG, PNG, PDF up to 10MB each • Multiple images consolidated</span>
                </div>
              </motion.div>
            )}

            {/* Processing state */}
            {isProcessing && (
              <motion.div
                key="processing"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="relative"
              >
                <div className="relative overflow-hidden rounded-xl border border-border bg-muted/30 min-h-[256px]">
                  {/* Preview grid */}
                  {selectedFiles.length > 0 && (
                    <div className={`grid ${selectedFiles.length > 1 ? 'grid-cols-2 gap-1' : ''} h-64`}>
                      {selectedFiles.slice(0, 4).map((sf, idx) => (
                        <div key={sf.id} className={`relative ${selectedFiles.length > 4 && idx === 3 ? 'relative' : ''}`}>
                          {sf.previewUrl ? (
                            <img
                              src={sf.previewUrl}
                              alt="Preview"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-muted/50">
                              <FileText className="h-12 w-12 text-muted-foreground/50" />
                            </div>
                          )}
                          {selectedFiles.length > 4 && idx === 3 && (
                            <div className="absolute inset-0 bg-background/80 flex items-center justify-center">
                              <span className="font-semibold">+{selectedFiles.length - 4} more</span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                  
                  {/* Scan overlay */}
                  {scanState === 'processing' && (
                    <div className="absolute inset-0 bg-gradient-to-b from-primary/20 to-transparent">
                      <div className="absolute inset-x-0 h-0.5 bg-primary shadow-glow scan-line" />
                    </div>
                  )}

                  {/* Status overlay */}
                  <div className="absolute inset-0 flex items-center justify-center bg-background/60 backdrop-blur-sm">
                    <div className="text-center px-6 max-w-sm">
                      {(scanState === 'uploading' || scanState === 'processing') && (
                        <>
                          <div className="relative">
                            <Loader2 className="h-10 w-10 text-primary animate-spin mx-auto" />
                            <Sparkles className="h-5 w-5 text-primary absolute -top-1 -right-1 animate-pulse" />
                          </div>
                          <p className="mt-3 font-medium text-foreground">{statusMessage || 'Processing...'}</p>
                          <div className="mt-3 w-full">
                            <Progress value={progress} className="h-2" />
                          </div>
                          <p className="mt-2 text-sm text-muted-foreground">
                            Extracting all items with enhanced accuracy...
                          </p>
                        </>
                      )}
                      {scanState === 'complete' && (
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{ type: 'spring', bounce: 0.5 }}
                        >
                          <CheckCircle2 className="h-12 w-12 text-success mx-auto" />
                          <p className="mt-3 font-medium text-foreground">Scan Complete!</p>
                        </motion.div>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Error state */}
            {scanState === 'error' && (
              <motion.div
                key="error"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="p-8 text-center"
              >
                <AlertCircle className="h-12 w-12 text-destructive mx-auto" />
                <p className="mt-3 font-medium text-foreground">Scan Failed</p>
                <p className="mt-1 text-sm text-muted-foreground">{errorMessage}</p>
                <Button 
                  variant="outline" 
                  className="mt-4" 
                  onClick={resetState}
                >
                  Try Again
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </DialogContent>
    </Dialog>
  );
}