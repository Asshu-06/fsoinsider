-- Quick fix: Publish all draft bundles
-- Run this in Supabase SQL Editor if you want to publish all bundles at once

UPDATE exam_bundles 
SET status = 'published'
WHERE status = 'draft';

-- Check the updated bundles
SELECT id, title, status, price, created_at
FROM exam_bundles
ORDER BY created_at DESC;
