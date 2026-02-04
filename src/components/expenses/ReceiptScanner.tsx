import { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, Camera, FileText, Loader2, CheckCircle2, Sparkles, AlertCircle, Image, FileUp } from 'lucide-react';
import { OCRResult } from '@/types/expense';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { scanReceipt, scanPDF } from '@/lib/receiptScanner';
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

interface ReceiptScannerProps {
  onScanComplete: (result: OCRResult['data'], receiptUrl?: string, previewUrl?: string) => void;
}

type ScanState = 'idle' | 'uploading' | 'processing' | 'complete' | 'error';
type InputMode = 'select' | 'camera' | 'file';

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const SUPPORTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic'];
const SUPPORTED_PDF_TYPE = 'application/pdf';

export function ReceiptScanner({ onScanComplete }: ReceiptScannerProps) {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [scanState, setScanState] = useState<ScanState>('idle');
  const [inputMode, setInputMode] = useState<InputMode>('select');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const validateFile = (file: File): string | null => {
    if (file.size > MAX_FILE_SIZE) {
      return 'File size exceeds 10MB limit';
    }
    
    const isImage = SUPPORTED_IMAGE_TYPES.includes(file.type);
    const isPDF = file.type === SUPPORTED_PDF_TYPE;
    
    if (!isImage && !isPDF) {
      return 'Please upload an image (JPG, PNG, WebP) or PDF file';
    }
    
    return null;
  };

  const handleFileSelect = useCallback(async (file: File) => {
    const validationError = validateFile(file);
    if (validationError) {
      toast.error(validationError);
      return;
    }

    const isPDF = file.type === SUPPORTED_PDF_TYPE;
    
    // Create preview for images
    if (!isPDF) {
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    } else {
      setPreviewUrl(null);
    }
    
    setScanState('uploading');
    setErrorMessage(null);
    setProgress(10);
    setStatusMessage('Uploading file...');

    try {
      // Upload to storage first
      let receiptUrl: string | undefined;
      if (user) {
        setProgress(20);
        const uploadedUrl = await uploadReceiptImage(file, user.id);
        if (uploadedUrl) {
          receiptUrl = uploadedUrl;
        }
      }

      setScanState('processing');
      setProgress(40);
      setStatusMessage(isPDF ? 'Processing PDF...' : 'AI analyzing receipt...');

      // Call appropriate scanner
      let result: OCRResult;
      
      if (isPDF) {
        setProgress(50);
        setStatusMessage('Extracting text from PDF...');
        result = await scanPDF(file);
      } else {
        result = await scanReceipt(file);
      }

      setProgress(90);
      setStatusMessage('Finalizing results...');

      if (!result.success) {
        throw new Error('Failed to process receipt');
      }

      setProgress(100);
      setScanState('complete');
      await new Promise((resolve) => setTimeout(resolve, 500));
      
      // Get local preview URL for images
      const localPreviewUrl = !isPDF ? URL.createObjectURL(file) : undefined;
      
      onScanComplete(result.data, receiptUrl, localPreviewUrl);
      setIsOpen(false);
      
    } catch (error) {
      console.error('Scan error:', error);
      setScanState('error');
      setErrorMessage(error instanceof Error ? error.message : 'Failed to scan receipt');
      toast.error('Scan failed', { 
        description: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }, [user, onScanComplete]);

  const resetState = () => {
    setScanState('idle');
    setInputMode('select');
    setPreviewUrl(null);
    setErrorMessage(null);
    setProgress(0);
    setStatusMessage('');
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFileSelect(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const openCamera = () => {
    setInputMode('camera');
    setTimeout(() => {
      cameraInputRef.current?.click();
    }, 100);
  };

  const openFilePicker = () => {
    setInputMode('file');
    fileInputRef.current?.click();
  };

  const handleCameraCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    } else {
      setInputMode('select');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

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

        {/* Hidden inputs for camera and file */}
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
          className="hidden"
          onChange={handleFileChange}
        />

        <div className="mt-4">
          <AnimatePresence mode="wait">
            {scanState === 'idle' && inputMode === 'select' && (
              <motion.div
                key="select-mode"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-4"
              >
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
                        Open camera to capture receipt directly
                      </p>
                    </div>
                  </div>
                </button>

                {/* File upload option */}
                <div
                  className={`upload-zone ${isDragging ? 'active' : ''}`}
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onClick={openFilePicker}
                >
                  <div className="flex items-center gap-4">
                    <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-muted">
                      <FileUp className="h-7 w-7 text-muted-foreground" />
                    </div>
                    <div className="text-left">
                      <p className="font-semibold text-foreground">Upload File</p>
                      <p className="text-sm text-muted-foreground">
                        Drop image or PDF, or click to browse
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground pt-2">
                  <FileText className="h-3.5 w-3.5" />
                  <span>Supports JPG, PNG, PDF up to 10MB • Extracts handwritten text</span>
                </div>
              </motion.div>
            )}

            {(scanState === 'uploading' || scanState === 'processing' || scanState === 'complete' || scanState === 'error') && (
              <motion.div
                key="processing"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="relative"
              >
                <div className="relative overflow-hidden rounded-xl border border-border bg-muted/30 min-h-[256px]">
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt="Receipt preview"
                      className="w-full h-64 object-cover"
                    />
                  ) : (
                    <div className="w-full h-64 flex items-center justify-center bg-muted/50">
                      <FileText className="h-16 w-16 text-muted-foreground/50" />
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
                            {scanState === 'processing' ? 'Extracting items including handwritten text...' : 'Please wait...'}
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
                      {scanState === 'error' && (
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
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
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </DialogContent>
    </Dialog>
  );
}
