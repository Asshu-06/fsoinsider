-- Add "is_free" column to ebooks table
-- This allows admins to mark ebooks as free (no purchase required)

-- Add the is_free column
ALTER TABLE ebooks 
ADD COLUMN IF NOT EXISTS is_free BOOLEAN DEFAULT FALSE;

-- Add comment for documentation
COMMENT ON COLUMN ebooks.is_free IS 'When TRUE, users can access this ebook without purchasing';

-- Create an index for better query performance on free ebooks
CREATE INDEX IF NOT EXISTS idx_ebooks_is_free ON ebooks(is_free) WHERE is_free = TRUE;

-- Update the view/policy logic (optional - for RLS)
-- Free ebooks should be accessible to all authenticated users

-- Create a helper function to check if user has access to an ebook
-- This checks: direct purchase OR bundle access OR free ebook
CREATE OR REPLACE FUNCTION user_has_ebook_access(p_user_id UUID, p_ebook_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  -- Check if ebook is free
  IF EXISTS (
    SELECT 1 FROM ebooks 
    WHERE id = p_ebook_id AND is_free = TRUE
  ) THEN
    RETURN TRUE;
  END IF;
  
  -- Check direct purchase
  IF EXISTS (
    SELECT 1 FROM purchases
    WHERE user_id = p_user_id 
      AND ebook_id = p_ebook_id 
      AND payment_status = 'completed'
  ) THEN
    RETURN TRUE;
  END IF;
  
  -- Check bundle access
  IF user_has_ebook_access_via_bundle(p_user_id, p_ebook_id) THEN
    RETURN TRUE;
  END IF;
  
  RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION user_has_ebook_access(UUID, UUID) TO authenticated;

COMMENT ON FUNCTION user_has_ebook_access IS 'Checks if a user has access to an ebook through purchase, bundle, or free access';
