-- Create custom categories table for user-defined expense categories
CREATE TABLE public.custom_categories (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL,
    name TEXT NOT NULL,
    is_default BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create custom phases table for user-defined construction phases
CREATE TABLE public.custom_phases (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL,
    name TEXT NOT NULL,
    display_order INTEGER NOT NULL DEFAULT 0,
    is_default BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.custom_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.custom_phases ENABLE ROW LEVEL SECURITY;

-- RLS policies for custom_categories
CREATE POLICY "Users can view their own categories"
ON public.custom_categories FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own categories"
ON public.custom_categories FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own categories"
ON public.custom_categories FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own categories"
ON public.custom_categories FOR DELETE
USING (auth.uid() = user_id);

-- RLS policies for custom_phases
CREATE POLICY "Users can view their own phases"
ON public.custom_phases FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own phases"
ON public.custom_phases FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own phases"
ON public.custom_phases FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own phases"
ON public.custom_phases FOR DELETE
USING (auth.uid() = user_id);