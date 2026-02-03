import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, Camera, FileText, Loader2, CheckCircle2, Sparkles, AlertCircle } from 'lucide-react';
import { OCRResult } from '@/types/expense';
import { Button } from '@/components/ui/button';
import { scanReceipt } from '@/lib/receiptScanner';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { toast } from 'sonner';

interface ReceiptScannerProps {
  onScanComplete: (result: OCRResult['data']) => void;
}

type ScanState = 'idle' | 'uploading' | 'processing' | 'complete' | 'error';

export function ReceiptScanner({ onScanComplete }: ReceiptScannerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [scanState, setScanState] = useState<ScanState>('idle');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file');
      return;
    }

    // Create preview
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    setScanState('uploading');
    setErrorMessage(null);

    try {
      // Short delay for UX
      await new Promise((resolve) => setTimeout(resolve, 300));
      setScanState('processing');

      // Call real AI OCR
      const result = await scanReceipt(file);

      if (!result.success) {
        throw new Error('Failed to process receipt');
      }

      setScanState('complete');
      await new Promise((resolve) => setTimeout(resolve, 500));
      
      onScanComplete(result.data);
      setIsOpen(false);
      
    } catch (error) {
      console.error('Scan error:', error);
      setScanState('error');
      setErrorMessage(error instanceof Error ? error.message : 'Failed to scan receipt');
      toast.error('Scan failed', { 
        description: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  };

  const resetState = () => {
    setScanState('idle');
    setPreviewUrl(null);
    setErrorMessage(null);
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

        <div className="mt-4">
          <AnimatePresence mode="wait">
            {scanState === 'idle' && (
              <motion.div
                key="upload"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <div
                  className={`upload-zone ${isDragging ? 'active' : ''}`}
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleFileSelect(file);
                    }}
                  />
                  <div className="flex flex-col items-center gap-4">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
                      <Upload className="h-8 w-8 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium text-foreground">
                        Drop your receipt here
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        or click to browse files
                      </p>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <FileText className="h-3.5 w-3.5" />
                      <span>Supports JPG, PNG up to 10MB</span>
                    </div>
                  </div>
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
                {previewUrl && (
                  <div className="relative overflow-hidden rounded-xl">
                    <img
                      src={previewUrl}
                      alt="Receipt preview"
                      className="w-full h-64 object-cover"
                    />
                    
                    {/* Scan overlay */}
                    {scanState === 'processing' && (
                      <div className="absolute inset-0 bg-gradient-to-b from-primary/20 to-transparent">
                        <div className="absolute inset-x-0 h-0.5 bg-primary shadow-glow scan-line" />
                      </div>
                    )}

                    {/* Status overlay */}
                    <div className="absolute inset-0 flex items-center justify-center bg-background/60 backdrop-blur-sm">
                      <div className="text-center">
                        {scanState === 'uploading' && (
                          <>
                            <Loader2 className="h-10 w-10 text-primary animate-spin mx-auto" />
                            <p className="mt-3 font-medium text-foreground">Uploading...</p>
                          </>
                        )}
                        {scanState === 'processing' && (
                          <>
                            <div className="relative">
                              <Loader2 className="h-10 w-10 text-primary animate-spin mx-auto" />
                              <Sparkles className="h-5 w-5 text-primary absolute -top-1 -right-1 animate-pulse" />
                            </div>
                            <p className="mt-3 font-medium text-foreground">AI Processing...</p>
                            <p className="mt-1 text-sm text-muted-foreground">
                              Extracting receipt data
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
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </DialogContent>
    </Dialog>
  );
}
