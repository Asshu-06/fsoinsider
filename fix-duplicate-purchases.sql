-- Fix duplicate purchase records
-- This script removes duplicate pending/failed purchase records
-- Keeps only the most recent record for each user_id + ebook_id combination

-- First, identify and delete older duplicate pending/failed records
DELETE FROM purchases
WHERE id IN (
  SELECT p1.id
  FROM purchases p1
  INNER JOIN purchases p2 ON 
    p1.user_id = p2.user_id AND 
    p1.ebook_id = p2.ebook_id AND
    p1.id < p2.id
  WHERE p1.payment_status IN ('pending', 'failed')
);

-- Show remaining purchases
SELECT user_id, ebook_id, payment_status, COUNT(*) as count
FROM purchases
GROUP BY user_id, ebook_id, payment_status
HAVING COUNT(*) > 1;
