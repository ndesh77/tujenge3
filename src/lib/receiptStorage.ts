import { supabase } from '@/integrations/supabase/client';

export async function uploadReceiptImage(file: File, userId: string): Promise<string | null> {
  try {
    const fileExt = file.name.split('.').pop() || 'jpg';
    const fileName = `${userId}/${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
    
    const { error: uploadError } = await supabase.storage
      .from('receipts')
      .upload(fileName, file, {
        cacheControl: '3600',
        upsert: false,
      });

    if (uploadError) {
      console.error('Upload error:', uploadError);
      throw uploadError;
    }

    // Get signed URL for private bucket
    const { data: urlData, error: urlError } = await supabase.storage
      .from('receipts')
      .createSignedUrl(fileName, 60 * 60 * 24 * 365); // 1 year expiry

    if (urlError) {
      console.error('URL generation error:', urlError);
      // Return the path instead if signed URL fails
      return fileName;
    }

    return urlData.signedUrl;
  } catch (error) {
    console.error('Failed to upload receipt:', error);
    return null;
  }
}

export async function getReceiptUrl(path: string): Promise<string | null> {
  // If it's already a full URL, return it
  if (path.startsWith('http')) {
    return path;
  }

  try {
    const { data, error } = await supabase.storage
      .from('receipts')
      .createSignedUrl(path, 60 * 60); // 1 hour for viewing

    if (error) {
      console.error('Error getting signed URL:', error);
      return null;
    }

    return data.signedUrl;
  } catch (error) {
    console.error('Failed to get receipt URL:', error);
    return null;
  }
}
