-- Add matches_budget column to expenses table
ALTER TABLE public.expenses ADD COLUMN IF NOT EXISTS matches_budget boolean DEFAULT NULL;