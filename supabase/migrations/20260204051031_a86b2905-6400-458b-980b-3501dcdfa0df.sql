-- Drop existing policies on shared_access that might be too permissive
DROP POLICY IF EXISTS "Owners can view their shared access entries" ON public.shared_access;
DROP POLICY IF EXISTS "Users can view invitations to them" ON public.shared_access;
DROP POLICY IF EXISTS "Owners can update their shared access entries" ON public.shared_access;
DROP POLICY IF EXISTS "Users can accept invitations" ON public.shared_access;
DROP POLICY IF EXISTS "Owners can delete their shared access entries" ON public.shared_access;
DROP POLICY IF EXISTS "Owners can create shared access entries" ON public.shared_access;

-- Create a SECURITY DEFINER function to check shared access without exposing data
-- This prevents direct table queries from leaking email addresses
CREATE OR REPLACE FUNCTION public.check_shared_access(p_owner_id uuid, p_role access_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.shared_access
    WHERE owner_id = p_owner_id
      AND status = 'accepted'
      AND role = p_role
      AND (
        shared_with_id = auth.uid()
        OR shared_with_email = (SELECT email FROM auth.users WHERE id = auth.uid())::text
      )
  )
$$;

-- Create function to check if user has any shared access to an owner's data
CREATE OR REPLACE FUNCTION public.has_shared_access_to(p_owner_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.shared_access
    WHERE owner_id = p_owner_id
      AND status = 'accepted'
      AND (
        shared_with_id = auth.uid()
        OR shared_with_email = (SELECT email FROM auth.users WHERE id = auth.uid())::text
      )
  )
$$;

-- Recreate RLS policies with proper restrictions
-- Only owners can see entries they created
CREATE POLICY "Owners can view their shared access entries" 
ON public.shared_access 
FOR SELECT 
USING (auth.uid() = owner_id);

-- Recipients can only see invitations addressed TO THEM specifically
CREATE POLICY "Users can view invitations to them" 
ON public.shared_access 
FOR SELECT 
USING (
  shared_with_id = auth.uid() 
  OR shared_with_email = (SELECT email FROM auth.users WHERE id = auth.uid())::text
);

-- Owners can create new share entries
CREATE POLICY "Owners can create shared access entries" 
ON public.shared_access 
FOR INSERT 
WITH CHECK (auth.uid() = owner_id);

-- Owners can update their own share entries (change role, etc.)
CREATE POLICY "Owners can update their shared access entries" 
ON public.shared_access 
FOR UPDATE 
USING (auth.uid() = owner_id);

-- Recipients can accept/decline invitations addressed to them
CREATE POLICY "Users can accept invitations" 
ON public.shared_access 
FOR UPDATE 
USING (
  shared_with_email = (SELECT email FROM auth.users WHERE id = auth.uid())::text
)
WITH CHECK (
  shared_with_email = (SELECT email FROM auth.users WHERE id = auth.uid())::text
);

-- Owners can revoke access
CREATE POLICY "Owners can delete their shared access entries" 
ON public.shared_access 
FOR DELETE 
USING (auth.uid() = owner_id);

-- Update expenses RLS policies to use the security definer functions
DROP POLICY IF EXISTS "Shared users can view owner expenses" ON public.expenses;
DROP POLICY IF EXISTS "Editors can update owner expenses" ON public.expenses;

-- Shared users can view expenses using security definer function
CREATE POLICY "Shared users can view owner expenses" 
ON public.expenses 
FOR SELECT 
USING (
  auth.uid() = user_id 
  OR public.has_shared_access_to(user_id)
);

-- Editors can update expenses using security definer function
CREATE POLICY "Editors can update owner expenses" 
ON public.expenses 
FOR UPDATE 
USING (
  auth.uid() = user_id 
  OR public.check_shared_access(user_id, 'editor'::access_role)
);