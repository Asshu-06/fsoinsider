-- Fix ai_settings table by adding context column if it doesn't exist
-- This handles the case where the table was created without the context column

-- Add context column if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'ai_settings' 
    AND column_name = 'context'
  ) THEN
    ALTER TABLE public.ai_settings 
    ADD COLUMN context TEXT DEFAULT 'admin';
    
    RAISE NOTICE 'Added context column to ai_settings table';
  ELSE
    RAISE NOTICE 'Context column already exists in ai_settings table';
  END IF;
END $$;

-- Ensure the column has the correct default value
ALTER TABLE public.ai_settings 
ALTER COLUMN context SET DEFAULT 'admin';

-- Update any existing rows that might have NULL context
UPDATE public.ai_settings 
SET context = 'admin' 
WHERE context IS NULL;

-- Verify the column exists
SELECT column_name, data_type, column_default, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'ai_settings' 
  AND column_name = 'context';

COMMENT ON COLUMN public.ai_settings.context IS 'Context where the AI setting is used (e.g., admin, user, global)';
