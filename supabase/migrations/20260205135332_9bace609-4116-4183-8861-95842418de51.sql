-- Create project_media table for photos and videos of construction progress
CREATE TABLE public.project_media (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  phase TEXT NOT NULL,
  media_type TEXT NOT NULL CHECK (media_type IN ('image', 'video')),
  file_url TEXT NOT NULL,
  file_name TEXT NOT NULL,
  description TEXT,
  captured_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.project_media ENABLE ROW LEVEL SECURITY;

-- Create policies for user access
CREATE POLICY "Users can view their own media" 
ON public.project_media 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can upload their own media" 
ON public.project_media 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own media" 
ON public.project_media 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own media" 
ON public.project_media 
FOR DELETE 
USING (auth.uid() = user_id);

-- Create storage bucket for project media (photos/videos)
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('project-media', 'project-media', false, 104857600);

-- Storage policies for project-media bucket
CREATE POLICY "Users can view their own project media"
ON storage.objects FOR SELECT
USING (bucket_id = 'project-media' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can upload their own project media"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'project-media' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can update their own project media"
ON storage.objects FOR UPDATE
USING (bucket_id = 'project-media' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete their own project media"
ON storage.objects FOR DELETE
USING (bucket_id = 'project-media' AND auth.uid()::text = (storage.foldername(name))[1]);