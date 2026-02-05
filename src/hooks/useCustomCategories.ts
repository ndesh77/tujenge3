import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

// Default categories that all users start with
export const DEFAULT_CATEGORIES = [
  'Cement',
  'Labor',
];

export interface CustomCategory {
  id: string;
  name: string;
  is_default: boolean;
}

export function useCustomCategories() {
  const { user } = useAuth();
  const [categories, setCategories] = useState<CustomCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch categories from database
  const fetchCategories = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('custom_categories')
        .select('*')
        .order('created_at', { ascending: true });

      if (error) throw error;

      if (data && data.length > 0) {
        setCategories(data.map(c => ({
          id: c.id,
          name: c.name,
          is_default: c.is_default,
        })));
      } else {
        // Initialize with defaults for new users
        await initializeDefaults();
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Initialize default categories for new users
  const initializeDefaults = async () => {
    if (!user) return;

    try {
      const defaults = DEFAULT_CATEGORIES.map(name => ({
        user_id: user.id,
        name,
        is_default: true,
      }));

      // Use upsert to avoid duplicates
      const { data, error } = await supabase
        .from('custom_categories')
        .upsert(defaults, { onConflict: 'user_id,name', ignoreDuplicates: true })
        .select();

      if (error) throw error;

      if (data) {
        setCategories(data.map(c => ({
          id: c.id,
          name: c.name,
          is_default: c.is_default,
        })));
      }
    } catch (error) {
      console.error('Error initializing categories:', error);
    }
  };

  // Add a new category
  const addCategory = async (name: string): Promise<boolean> => {
    if (!user) return false;

    const trimmedName = name.trim();
    if (!trimmedName) {
      toast.error('Category name cannot be empty');
      return false;
    }

    if (categories.some(c => c.name.toLowerCase() === trimmedName.toLowerCase())) {
      toast.error('Category already exists');
      return false;
    }

    try {
      const { data, error } = await supabase
        .from('custom_categories')
        .insert({
          user_id: user.id,
          name: trimmedName,
          is_default: false,
        })
        .select()
        .single();

      if (error) throw error;

      if (data) {
        setCategories(prev => [...prev, {
          id: data.id,
          name: data.name,
          is_default: data.is_default,
        }]);
        toast.success(`Category "${trimmedName}" added`);
        return true;
      }
    } catch (error) {
      console.error('Error adding category:', error);
      toast.error('Failed to add category');
    }
    return false;
  };

  // Update a category name
  const updateCategory = async (id: string, newName: string): Promise<boolean> => {
    if (!user) return false;

    const trimmedName = newName.trim();
    if (!trimmedName) {
      toast.error('Category name cannot be empty');
      return false;
    }

    if (categories.some(c => c.name.toLowerCase() === trimmedName.toLowerCase() && c.id !== id)) {
      toast.error('Category already exists');
      return false;
    }

    try {
      const { error } = await supabase
        .from('custom_categories')
        .update({ name: trimmedName })
        .eq('id', id);

      if (error) throw error;

      setCategories(prev => prev.map(c => c.id === id ? { ...c, name: trimmedName } : c));
      toast.success(`Category renamed to "${trimmedName}"`);
      return true;
    } catch (error) {
      console.error('Error updating category:', error);
      toast.error('Failed to update category');
    }
    return false;
  };

  // Delete a category
  const deleteCategory = async (id: string): Promise<boolean> => {
    const category = categories.find(c => c.id === id);
    if (!category) return false;

    try {
      const { error } = await supabase
        .from('custom_categories')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setCategories(prev => prev.filter(c => c.id !== id));
      toast.success(`Category "${category.name}" deleted`);
      return true;
    } catch (error) {
      console.error('Error deleting category:', error);
      toast.error('Failed to delete category');
    }
    return false;
  };

  useEffect(() => {
    fetchCategories();
  }, [user]);

  // Deduplicate category names (case-insensitive)
  const uniqueCategoryNames = Array.from(
    new Map(categories.map(c => [c.name.toLowerCase(), c.name])).values()
  );

  return {
    categories,
    categoryNames: uniqueCategoryNames,
    isLoading,
    addCategory,
    updateCategory,
    deleteCategory,
    refetch: fetchCategories,
  };
}
