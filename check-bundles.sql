-- Check examination bundles
SELECT 
    id,
    title,
    description,
    price,
    status,
    created_at
FROM exam_bundles
ORDER BY created_at DESC
LIMIT 10;

-- Check if status column exists
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'exam_bundles' 
AND column_name = 'status';

-- Count bundles by status
SELECT status, COUNT(*) as count
FROM exam_bundles
GROUP BY status;
