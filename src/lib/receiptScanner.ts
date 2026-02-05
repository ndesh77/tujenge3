import { OCRResult } from '@/types/expense';
import { supabase } from '@/integrations/supabase/client';

const SCAN_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/scan-receipt`;

async function getAuthToken(): Promise<string> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) throw new Error('Please sign in to scan receipts');
  return session.access_token;
}

/**
 * Scan multiple image receipts using AI OCR (consolidated extraction)
 */
export async function scanMultipleReceipts(files: File[]): Promise<OCRResult> {
  const token = await getAuthToken();
  const images = await Promise.all(
    files.map(async (file) => ({
      base64: await fileToBase64(file),
      mimeType: file.type || 'image/jpeg',
    }))
  );
  
  const response = await fetch(SCAN_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify({ images }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || `Scan failed: ${response.status}`);
  }

  return response.json();
}

/**
 * Scan an image receipt using AI OCR
 */
export async function scanReceipt(file: File): Promise<OCRResult> {
  const token = await getAuthToken();
  const base64 = await fileToBase64(file);
  
  const response = await fetch(SCAN_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify({
      imageBase64: base64,
      mimeType: file.type,
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || `Scan failed: ${response.status}`);
  }

  return response.json();
}

/**
 * Scan a PDF document using AI OCR
 */
export async function scanPDF(file: File): Promise<OCRResult> {
  const token = await getAuthToken();
  const base64 = await fileToBase64(file);
  
  const response = await fetch(SCAN_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify({
      imageBase64: base64,
      mimeType: 'application/pdf',
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || `PDF scan failed: ${response.status}`);
  }

  return response.json();
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = reject;
  });
}
