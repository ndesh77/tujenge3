-- Add phase column to expenses table for construction phases
ALTER TABLE public.expenses 
ADD COLUMN IF NOT EXISTS phase text DEFAULT 'Foundation';

-- Update existing expenses with appropriate phases based on category
UPDATE public.expenses SET phase = 
  CASE 
    WHEN category = 'Materials' THEN 'Foundation'
    WHEN category = 'Equipment' THEN 'Site Clearance'
    WHEN category = 'Labor' THEN 'Walling'
    WHEN category = 'Services' THEN 'Finishing'
    WHEN category = 'Transport' THEN 'Foundation'
    ELSE 'Preparation'
  END
WHERE phase IS NULL OR phase = 'Foundation';

-- Add a comment for documentation
COMMENT ON COLUMN public.expenses.phase IS 'Construction phase: Preparation, Site Clearance, Foundation, Walling, Roofing, Finishing, Interiors';