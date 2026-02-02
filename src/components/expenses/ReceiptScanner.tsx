import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, Camera, FileText, Loader2, CheckCircle2, Sparkles } from 'lucide-react';
import { OCRResult } from '@/types/expense';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

interface ReceiptScannerProps {
  onScanComplete: (result: OCRResult['data']) => void;
}

type ScanState = 'idle' | 'uploading' | 'processing' | 'complete';

export function ReceiptScanner({ onScanComplete }: ReceiptScannerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [scanState, setScanState] = useState<ScanState>('idle');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (file: File) => {
    if (!file.type.startsWith('image/')) return;

    // Create preview
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    setScanState('uploading');

    // Simulate upload delay
    await new Promise((resolve) => setTimeout(resolve, 800));
    setScanState('processing');

    // Simulate AI processing
    await new Promise((resolve) => setTimeout(resolve, 2000));

    // Mock OCR result
    const mockResult: OCRResult['data'] = {
      description: 'Cement bags - Grade 42.5',
      supplier: 'ABC Hardware Ltd',
      amount: 42500,
      quantity: 50,
      unitPrice: 850,
      date: '2025-01-30',
      category: 'Materials',
      confidence: 0.95,
      rawText: 'ABC HARDWARE LTD\nInvoice #12345\n...',
    };

    setScanState('complete');
    await new Promise((resolve) => setTimeout(resolve, 500));
    
    onScanComplete(mockResult);
    setIsOpen(false);
    
    // Reset state
    setTimeout(() => {
      setScanState('idle');
      setPreviewUrl(null);
    }, 300);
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
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button className="btn-primary gap-2">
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
                      <span>Supports JPG, PNG, PDF up to 10MB</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {(scanState === 'uploading' || scanState === 'processing' || scanState === 'complete') && (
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
