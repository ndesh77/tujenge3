-- Create enum for access roles
CREATE TYPE public.access_role AS ENUM ('viewer', 'commenter', 'editor');

-- Create shared_access table for account sharing
CREATE TABLE public.shared_access (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    owner_id UUID NOT NULL,
    shared_with_email TEXT NOT NULL,
    shared_with_id UUID,
    role access_role NOT NULL DEFAULT 'viewer',
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE (owner_id, shared_with_email)
);

-- Enable Row Level Security
ALTER TABLE public.shared_access ENABLE ROW LEVEL SECURITY;

-- Owner can manage their shared access entries
CREATE POLICY "Owners can view their shared access entries"
ON public.shared_access
FOR SELECT
USING (auth.uid() = owner_id);

CREATE POLICY "Owners can create shared access entries"
ON public.shared_access
FOR INSERT
WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Owners can update their shared access entries"
ON public.shared_access
FOR UPDATE
USING (auth.uid() = owner_id);

CREATE POLICY "Owners can delete their shared access entries"
ON public.shared_access
FOR DELETE
USING (auth.uid() = owner_id);

-- Users can view invitations sent to them
CREATE POLICY "Users can view invitations to them"
ON public.shared_access
FOR SELECT
USING (shared_with_id = auth.uid() OR shared_with_email = (SELECT email FROM auth.users WHERE id = auth.uid()));

-- Users can accept invitations (update shared_with_id and status)
CREATE POLICY "Users can accept invitations"
ON public.shared_access
FOR UPDATE
USING (shared_with_email = (SELECT email FROM auth.users WHERE id = auth.uid()))
WITH CHECK (shared_with_email = (SELECT email FROM auth.users WHERE id = auth.uid()));

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_shared_access_updated_at
BEFORE UPDATE ON public.shared_access
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Add policy for shared users to view owner's expenses based on role
CREATE POLICY "Shared users can view owner expenses"
ON public.expenses
FOR SELECT
USING (
    auth.uid() = user_id
    OR EXISTS (
        SELECT 1 FROM public.shared_access sa
        WHERE sa.owner_id = expenses.user_id
        AND (sa.shared_with_id = auth.uid() OR sa.shared_with_email = (SELECT email FROM auth.users WHERE id = auth.uid()))
        AND sa.status = 'accepted'
        AND sa.role IN ('viewer', 'commenter', 'editor')
    )
);

-- Editors can update owner's expenses
CREATE POLICY "Editors can update owner expenses"
ON public.expenses
FOR UPDATE
USING (
    auth.uid() = user_id
    OR EXISTS (
        SELECT 1 FROM public.shared_access sa
        WHERE sa.owner_id = expenses.user_id
        AND (sa.shared_with_id = auth.uid() OR sa.shared_with_email = (SELECT email FROM auth.users WHERE id = auth.uid()))
        AND sa.status = 'accepted'
        AND sa.role = 'editor'
    )
);