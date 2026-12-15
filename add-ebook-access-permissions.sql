-- ============================================================================
-- Add Access Permissions to eBooks
-- ============================================================================
-- This migration adds an access_permission column to control whether users
-- can download eBooks or only read them online.
-- Default: 'read_download' for backward compatibility with existing eBooks
-- ============================================================================

-- Add access_permission column to ebooks table
ALTER TABLE ebooks 
ADD COLUMN IF NOT EXISTS access_permission TEXT DEFAULT 'read_download' 
CHECK (access_permission IN ('read_only', 'read_download'));

-- Update existing ebooks to have read_download permission (backward compatibility)
UPDATE ebooks 
SET access_permission = 'read_download' 
WHERE access_permission IS NULL;

-- Add index for faster queries
CREATE INDEX IF NOT EXISTS idx_ebooks_access_permission ON ebooks(access_permission);

-- Verify the changes
SELECT 
  COUNT(*) as total_ebooks,
  COUNT(*) FILTER (WHERE access_permission = 'read_download') as read_download_count,
  COUNT(*) FILTER (WHERE access_permission = 'read_only') as read_only_count
FROM ebooks;
