
-- Add unique constraints to prevent duplicate defaults
CREATE UNIQUE INDEX IF NOT EXISTS idx_custom_categories_user_name ON custom_categories (user_id, name);
CREATE UNIQUE INDEX IF NOT EXISTS idx_custom_phases_user_name ON custom_phases (user_id, name);
CREATE UNIQUE INDEX IF NOT EXISTS idx_custom_suppliers_user_name ON custom_suppliers (user_id, name);
