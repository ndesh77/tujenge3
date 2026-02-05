import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

interface CustomSupplier {
  id: string;
  name: string;
  is_default: boolean;
}

const DEFAULT_SUPPLIERS = ['Ruiru Mabati Suppliers'];

export function useCustomSuppliers() {
  const { user } = useAuth();
  const [suppliers, setSuppliers] = useState<CustomSupplier[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchSuppliers = useCallback(async () => {
    if (!user) {
      setSuppliers([]);
      setIsLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('custom_suppliers')
        .select('*')
        .order('created_at', { ascending: true });

      if (error) throw error;

      if (!data || data.length === 0) {
        // Initialize with default suppliers using upsert to avoid duplicates
        const defaultInserts = DEFAULT_SUPPLIERS.map((name) => ({
          user_id: user.id,
          name,
          is_default: true,
        }));

        const { data: inserted, error: insertError } = await supabase
          .from('custom_suppliers')
          .upsert(defaultInserts, { onConflict: 'user_id,name', ignoreDuplicates: true })
          .select();

        if (insertError) throw insertError;

        setSuppliers(inserted || []);
      } else {
        setSuppliers(data);
      }
    } catch (error) {
      console.error('Error fetching suppliers:', error);
      toast.error('Failed to load suppliers');
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchSuppliers();
  }, [fetchSuppliers]);

  const addSupplier = useCallback(async (name: string) => {
    if (!user) return null;

    const trimmedName = name.trim();
    if (!trimmedName) return null;

    // Check for duplicates
    if (suppliers.some((s) => s.name.toLowerCase() === trimmedName.toLowerCase())) {
      toast.error('Supplier already exists');
      return null;
    }

    try {
      const { data, error } = await supabase
        .from('custom_suppliers')
        .insert({
          user_id: user.id,
          name: trimmedName,
          is_default: false,
        })
        .select()
        .single();

      if (error) throw error;

      setSuppliers((prev) => [...prev, data]);
      toast.success(`Added supplier: ${trimmedName}`);
      return data;
    } catch (error) {
      console.error('Error adding supplier:', error);
      toast.error('Failed to add supplier');
      return null;
    }
  }, [user, suppliers]);

  const updateSupplier = useCallback(async (id: string, newName: string) => {
    if (!user) return false;

    const trimmedName = newName.trim();
    if (!trimmedName) return false;

    // Check for duplicates (excluding current supplier)
    if (suppliers.some((s) => s.id !== id && s.name.toLowerCase() === trimmedName.toLowerCase())) {
      toast.error('Supplier name already exists');
      return false;
    }

    try {
      const { error } = await supabase
        .from('custom_suppliers')
        .update({ name: trimmedName })
        .eq('id', id);

      if (error) throw error;

      setSuppliers((prev) =>
        prev.map((s) => (s.id === id ? { ...s, name: trimmedName } : s))
      );
      toast.success(`Updated supplier: ${trimmedName}`);
      return true;
    } catch (error) {
      console.error('Error updating supplier:', error);
      toast.error('Failed to update supplier');
      return false;
    }
  }, [user, suppliers]);

  const deleteSupplier = useCallback(async (id: string) => {
    if (!user) return false;

    try {
      const { error } = await supabase
        .from('custom_suppliers')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setSuppliers((prev) => prev.filter((s) => s.id !== id));
      toast.success('Supplier deleted');
      return true;
    } catch (error) {
      console.error('Error deleting supplier:', error);
      toast.error('Failed to delete supplier');
      return false;
    }
  }, [user]);

  const supplierNames = suppliers.map((s) => s.name);

  return {
    suppliers,
    supplierNames,
    isLoading,
    addSupplier,
    updateSupplier,
    deleteSupplier,
    refetch: fetchSuppliers,
  };
}
