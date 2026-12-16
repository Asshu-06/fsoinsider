-- Check Bundle Ebooks Relationship
-- Run this in Supabase SQL Editor to see your ebooks and their bundles

-- 1. Check all ebooks
SELECT 
  id,
  title,
  category_id,
  published,
  created_at
FROM ebooks
ORDER BY created_at DESC
LIMIT 10;

-- 2. Check bundle_ebooks relationship
SELECT 
  be.id as bundle_ebook_id,
  be.bundle_id,
  eb.title as bundle_title,
  be.ebook_id,
  e.title as ebook_title,
  be.display_order
FROM bundle_ebooks be
LEFT JOIN exam_bundles eb ON be.bundle_id = eb.id
LEFT JOIN ebooks e ON be.ebook_id = e.id
ORDER BY be.created_at DESC;

-- 3. If your ebook exists but is not linked to a bundle, 
-- replace BUNDLE_ID and EBOOK_ID with actual IDs from above queries:
-- 
-- INSERT INTO bundle_ebooks (bundle_id, ebook_id, display_order)
-- VALUES ('YOUR_BUNDLE_ID', 'YOUR_EBOOK_ID', 1);
