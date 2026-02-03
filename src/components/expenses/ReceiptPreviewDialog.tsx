import { useState, useEffect } from 'react';
import { Image as ImageIcon, X, Download, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { getReceiptUrl } from '@/lib/receiptStorage';

interface ReceiptPreviewDialogProps {
  receiptPath: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ReceiptPreviewDialog({ receiptPath, open, onOpenChange }: ReceiptPreviewDialogProps) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open && receiptPath) {
      setIsLoading(true);
      setError(null);
      
      getReceiptUrl(receiptPath)
        .then(url => {
          setImageUrl(url);
          if (!url) {
            setError('Failed to load receipt image');
          }
        })
        .catch(() => {
          setError('Failed to load receipt image');
        })
        .finally(() => {
          setIsLoading(false);
        });
    }
  }, [open, receiptPath]);

  const handleDownload = () => {
    if (imageUrl) {
      window.open(imageUrl, '_blank');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ImageIcon className="h-5 w-5 text-primary" />
            Receipt Image
          </DialogTitle>
        </DialogHeader>

        <div className="mt-4">
          {isLoading && (
            <div className="flex items-center justify-center h-64">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          )}
          
          {error && !isLoading && (
            <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
              <X className="h-12 w-12 mb-2" />
              <p>{error}</p>
            </div>
          )}
          
          {imageUrl && !isLoading && !error && (
            <div className="space-y-4">
              <div className="relative overflow-hidden rounded-lg border border-border max-h-[60vh] overflow-y-auto">
                <img
                  src={imageUrl}
                  alt="Receipt"
                  className="w-full object-contain"
                />
              </div>
              
              <div className="flex justify-end">
                <Button variant="outline" onClick={handleDownload} className="gap-2">
                  <Download className="h-4 w-4" />
                  Open Full Size
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
