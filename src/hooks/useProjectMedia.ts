import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export interface ProjectMedia {
  id: string;
  user_id: string;
  phase: string;
  media_type: 'image' | 'video';
  file_url: string;
  file_name: string;
  description: string | null;
  captured_at: string;
  created_at: string;
}

export function useProjectMedia() {
  const { user } = useAuth();
  const [media, setMedia] = useState<ProjectMedia[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);

  const fetchMedia = useCallback(async () => {
    if (!user) {
      setMedia([]);
      setIsLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('project_media')
        .select('*')
        .order('captured_at', { ascending: false });

      if (error) throw error;
      setMedia((data as ProjectMedia[]) || []);
    } catch (error) {
      console.error('Error fetching media:', error);
      toast.error('Failed to load project media');
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchMedia();
  }, [fetchMedia]);

  const uploadMedia = useCallback(async (
    file: File,
    phase: string,
    description?: string,
    capturedAt?: Date
  ): Promise<ProjectMedia | null> => {
    if (!user) return null;

    setIsUploading(true);
    try {
      const fileExt = file.name.split('.').pop()?.toLowerCase();
      const fileName = `${user.id}/${Date.now()}-${Math.random().toString(36).substr(2, 9)}.${fileExt}`;
      
      // Determine media type
      const isVideo = file.type.startsWith('video/');
      const mediaType = isVideo ? 'video' : 'image';

      // Upload to storage
      const { error: uploadError } = await supabase.storage
        .from('project-media')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      // Get signed URL (1 year)
      const { data: signedData, error: signedError } = await supabase.storage
        .from('project-media')
        .createSignedUrl(fileName, 60 * 60 * 24 * 365);

      if (signedError) throw signedError;

      // Insert record
      const { data, error } = await supabase
        .from('project_media')
        .insert({
          user_id: user.id,
          phase,
          media_type: mediaType,
          file_url: signedData.signedUrl,
          file_name: file.name,
          description: description || null,
          captured_at: capturedAt?.toISOString() || new Date().toISOString(),
        })
        .select()
        .single();

      if (error) throw error;

      setMedia((prev) => [data as ProjectMedia, ...prev]);
      toast.success(`${mediaType === 'video' ? 'Video' : 'Photo'} uploaded!`);
      return data as ProjectMedia;
    } catch (error) {
      console.error('Error uploading media:', error);
      toast.error('Failed to upload media');
      return null;
    } finally {
      setIsUploading(false);
    }
  }, [user]);

  const deleteMedia = useCallback(async (id: string): Promise<boolean> => {
    if (!user) return false;

    try {
      const mediaItem = media.find((m) => m.id === id);
      if (!mediaItem) return false;

      // Delete from database
      const { error } = await supabase
        .from('project_media')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setMedia((prev) => prev.filter((m) => m.id !== id));
      toast.success('Media deleted');
      return true;
    } catch (error) {
      console.error('Error deleting media:', error);
      toast.error('Failed to delete media');
      return false;
    }
  }, [user, media]);

  const updateMedia = useCallback(async (
    id: string,
    updates: { description?: string; phase?: string }
  ): Promise<boolean> => {
    if (!user) return false;

    try {
      const { error } = await supabase
        .from('project_media')
        .update(updates)
        .eq('id', id);

      if (error) throw error;

      setMedia((prev) =>
        prev.map((m) => (m.id === id ? { ...m, ...updates } : m))
      );
      toast.success('Media updated');
      return true;
    } catch (error) {
      console.error('Error updating media:', error);
      toast.error('Failed to update media');
      return false;
    }
  }, [user]);

  // Group media by phase
  const mediaByPhase = media.reduce((acc, item) => {
    if (!acc[item.phase]) {
      acc[item.phase] = [];
    }
    acc[item.phase].push(item);
    return acc;
  }, {} as Record<string, ProjectMedia[]>);

  return {
    media,
    mediaByPhase,
    isLoading,
    isUploading,
    uploadMedia,
    deleteMedia,
    updateMedia,
    refetch: fetchMedia,
  };
}
