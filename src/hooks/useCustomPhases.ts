import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

// Default construction phases
export const DEFAULT_PHASES = [
  'Preconstruction',
  'Foundation',
];

export interface CustomPhase {
  id: string;
  name: string;
  display_order: number;
  is_default: boolean;
}

export function useCustomPhases() {
  const { user } = useAuth();
  const [phases, setPhases] = useState<CustomPhase[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch phases from database
  const fetchPhases = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('custom_phases')
        .select('*')
        .order('display_order', { ascending: true });

      if (error) throw error;

      if (data && data.length > 0) {
        setPhases(data.map(p => ({
          id: p.id,
          name: p.name,
          display_order: p.display_order,
          is_default: p.is_default,
        })));
      } else {
        // Initialize with defaults for new users
        await initializeDefaults();
      }
    } catch (error) {
      console.error('Error fetching phases:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Initialize default phases for new users
  const initializeDefaults = async () => {
    if (!user) return;

    try {
      const defaults = DEFAULT_PHASES.map((name, index) => ({
        user_id: user.id,
        name,
        display_order: index,
        is_default: true,
      }));

      // Use upsert to avoid duplicates
      const { data, error } = await supabase
        .from('custom_phases')
        .upsert(defaults, { onConflict: 'user_id,name', ignoreDuplicates: true })
        .select();

      if (error) throw error;

      if (data) {
        setPhases(data.map(p => ({
          id: p.id,
          name: p.name,
          display_order: p.display_order,
          is_default: p.is_default,
        })));
      }
    } catch (error) {
      console.error('Error initializing phases:', error);
    }
  };

  // Add a new phase
  const addPhase = async (name: string): Promise<boolean> => {
    if (!user) return false;

    const trimmedName = name.trim();
    if (!trimmedName) {
      toast.error('Phase name cannot be empty');
      return false;
    }

    if (phases.some(p => p.name.toLowerCase() === trimmedName.toLowerCase())) {
      toast.error('Phase already exists');
      return false;
    }

    try {
      const maxOrder = Math.max(...phases.map(p => p.display_order), -1);
      
      const { data, error } = await supabase
        .from('custom_phases')
        .insert({
          user_id: user.id,
          name: trimmedName,
          display_order: maxOrder + 1,
          is_default: false,
        })
        .select()
        .single();

      if (error) throw error;

      if (data) {
        setPhases(prev => [...prev, {
          id: data.id,
          name: data.name,
          display_order: data.display_order,
          is_default: data.is_default,
        }]);
        toast.success(`Phase "${trimmedName}" added`);
        return true;
      }
    } catch (error) {
      console.error('Error adding phase:', error);
      toast.error('Failed to add phase');
    }
    return false;
  };

  // Update a phase name
  const updatePhase = async (id: string, newName: string): Promise<boolean> => {
    if (!user) return false;

    const trimmedName = newName.trim();
    if (!trimmedName) {
      toast.error('Phase name cannot be empty');
      return false;
    }

    if (phases.some(p => p.name.toLowerCase() === trimmedName.toLowerCase() && p.id !== id)) {
      toast.error('Phase already exists');
      return false;
    }

    try {
      const { error } = await supabase
        .from('custom_phases')
        .update({ name: trimmedName })
        .eq('id', id);

      if (error) throw error;

      setPhases(prev => prev.map(p => p.id === id ? { ...p, name: trimmedName } : p));
      toast.success(`Phase renamed to "${trimmedName}"`);
      return true;
    } catch (error) {
      console.error('Error updating phase:', error);
      toast.error('Failed to update phase');
    }
    return false;
  };

  // Delete a phase
  const deletePhase = async (id: string): Promise<boolean> => {
    const phase = phases.find(p => p.id === id);
    if (!phase) return false;

    try {
      const { error } = await supabase
        .from('custom_phases')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setPhases(prev => prev.filter(p => p.id !== id));
      toast.success(`Phase "${phase.name}" deleted`);
      return true;
    } catch (error) {
      console.error('Error deleting phase:', error);
      toast.error('Failed to delete phase');
    }
    return false;
  };

  useEffect(() => {
    fetchPhases();
  }, [user]);

  // Deduplicate phase names (case-insensitive)
  const uniquePhaseNames = Array.from(
    new Map(phases.map(p => [p.name.toLowerCase(), p.name])).values()
  );

  return {
    phases,
    phaseNames: uniquePhaseNames,
    isLoading,
    addPhase,
    updatePhase,
    deletePhase,
    refetch: fetchPhases,
  };
}
