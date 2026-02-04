-- Create a SECURITY DEFINER function to get the current user's email
CREATE OR REPLACE FUNCTION public.get_current_user_email()
RETURNS text
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT email::text FROM auth.users WHERE id = auth.uid()
$$;

-- Drop existing problematic RLS policies
DROP POLICY IF EXISTS "Users can view invitations to them" ON public.shared_access;
DROP POLICY IF EXISTS "Users can accept invitations" ON public.shared_access;

-- Recreate policies using the security definer function
CREATE POLICY "Users can view invitations to them"
ON public.shared_access
FOR SELECT
USING (
  (shared_with_id = auth.uid())
  OR (shared_with_email = public.get_current_user_email())
);

CREATE POLICY "Users can accept invitations"
ON public.shared_access
FOR UPDATE
USING (
  shared_with_email = public.get_current_user_email()
)
WITH CHECK (
  shared_with_email = public.get_current_user_email()
);