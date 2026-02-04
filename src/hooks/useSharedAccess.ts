import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export type AccessRole = 'viewer' | 'commenter' | 'editor';

export interface SharedAccessEntry {
  id: string;
  owner_id: string;
  shared_with_email: string;
  shared_with_id: string | null;
  role: AccessRole;
  status: 'pending' | 'accepted' | 'declined';
  created_at: string;
  updated_at: string;
}

// Send email notification for sharing
async function sendShareInviteEmail(
  recipientEmail: string, 
  role: AccessRole,
  ownerName?: string
): Promise<boolean> {
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData.session?.access_token) {
      console.warn('No session for email notification');
      return false;
    }

    const response = await supabase.functions.invoke('send-share-invite', {
      body: {
        recipientEmail,
        role,
        ownerName,
        appUrl: window.location.origin,
      },
    });

    if (response.error) {
      console.error('Email notification error:', response.error);
      return false;
    }

    return true;
  } catch (error) {
    console.error('Failed to send email notification:', error);
    return false;
  }
}

export function useSharedAccess() {
  const { user } = useAuth();
  const [sharedByMe, setSharedByMe] = useState<SharedAccessEntry[]>([]);
  const [sharedWithMe, setSharedWithMe] = useState<SharedAccessEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchSharedAccess = useCallback(async () => {
    if (!user) {
      setSharedByMe([]);
      setSharedWithMe([]);
      setIsLoading(false);
      return;
    }

    try {
      // Fetch entries where I'm the owner
      const { data: byMe, error: byMeError } = await supabase
        .from('shared_access')
        .select('*')
        .eq('owner_id', user.id)
        .order('created_at', { ascending: false });

      if (byMeError) throw byMeError;

      // Fetch entries shared with me
      const { data: withMe, error: withMeError } = await supabase
        .from('shared_access')
        .select('*')
        .or(`shared_with_id.eq.${user.id},shared_with_email.eq.${user.email}`)
        .order('created_at', { ascending: false });

      if (withMeError) throw withMeError;

      setSharedByMe((byMe || []) as SharedAccessEntry[]);
      setSharedWithMe((withMe || []) as SharedAccessEntry[]);
    } catch (error) {
      console.error('Error fetching shared access:', error);
      toast.error('Failed to load sharing settings');
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchSharedAccess();
  }, [fetchSharedAccess]);

  const shareAccess = async (email: string, role: AccessRole): Promise<boolean> => {
    if (!user) return false;

    // Validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      toast.error('Please enter a valid email address');
      return false;
    }

    if (email.toLowerCase() === user.email?.toLowerCase()) {
      toast.error("You can't share with yourself");
      return false;
    }

    // Check for existing share
    const existing = sharedByMe.find(
      e => e.shared_with_email.toLowerCase() === email.toLowerCase()
    );
    if (existing) {
      toast.error('Already shared with this email');
      return false;
    }

    try {
      // Insert with explicit type casting for role enum
      const { data, error } = await supabase
        .from('shared_access')
        .insert({
          owner_id: user.id,
          shared_with_email: email.toLowerCase(),
          role: role as 'viewer' | 'commenter' | 'editor',
          status: 'pending',
        })
        .select()
        .single();

      if (error) {
        console.error('Insert error:', error);
        if (error.code === '23505') {
          toast.error('Already shared with this email');
        } else if (error.message?.includes('row-level security')) {
          toast.error('Permission denied. Please try again.');
        } else {
          throw error;
        }
        return false;
      }

      setSharedByMe(prev => [data as SharedAccessEntry, ...prev]);

      // Get owner name for email
      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('user_id', user.id)
        .single();

      const ownerName = profile?.full_name || user.email?.split('@')[0];

      // Send email notification (non-blocking)
      sendShareInviteEmail(email, role, ownerName).then(sent => {
        if (sent) {
          toast.success(`Invitation sent to ${email}`);
        } else {
          toast.success(`Invited ${email} as ${role}`, {
            description: 'Email notification could not be sent',
          });
        }
      });

      return true;
    } catch (error) {
      console.error('Error sharing access:', error);
      toast.error('Failed to share access');
      return false;
    }
  };

  const updateRole = async (id: string, role: AccessRole): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from('shared_access')
        .update({ role })
        .eq('id', id);

      if (error) throw error;

      setSharedByMe(prev => 
        prev.map(entry => entry.id === id ? { ...entry, role } : entry)
      );
      toast.success('Role updated');
      return true;
    } catch (error) {
      console.error('Error updating role:', error);
      toast.error('Failed to update role');
      return false;
    }
  };

  const revokeAccess = async (id: string): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from('shared_access')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setSharedByMe(prev => prev.filter(entry => entry.id !== id));
      toast.success('Access revoked');
      return true;
    } catch (error) {
      console.error('Error revoking access:', error);
      toast.error('Failed to revoke access');
      return false;
    }
  };

  const acceptInvitation = async (id: string): Promise<boolean> => {
    if (!user) return false;

    try {
      const { error } = await supabase
        .from('shared_access')
        .update({ 
          shared_with_id: user.id,
          status: 'accepted' 
        })
        .eq('id', id);

      if (error) throw error;

      setSharedWithMe(prev => 
        prev.map(entry => entry.id === id ? { ...entry, status: 'accepted', shared_with_id: user.id } : entry)
      );
      toast.success('Invitation accepted');
      return true;
    } catch (error) {
      console.error('Error accepting invitation:', error);
      toast.error('Failed to accept invitation');
      return false;
    }
  };

  const declineInvitation = async (id: string): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from('shared_access')
        .update({ status: 'declined' })
        .eq('id', id);

      if (error) throw error;

      setSharedWithMe(prev => 
        prev.map(entry => entry.id === id ? { ...entry, status: 'declined' } : entry)
      );
      toast.success('Invitation declined');
      return true;
    } catch (error) {
      console.error('Error declining invitation:', error);
      toast.error('Failed to decline invitation');
      return false;
    }
  };

  return {
    sharedByMe,
    sharedWithMe,
    isLoading,
    shareAccess,
    updateRole,
    revokeAccess,
    acceptInvitation,
    declineInvitation,
    refresh: fetchSharedAccess,
  };
}
