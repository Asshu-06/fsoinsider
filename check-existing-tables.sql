-- Check what tables actually exist in the database
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_type = 'BASE TABLE'
  AND (
    table_name LIKE '%exam%' 
    OR table_name LIKE '%bundle%'
  )
ORDER BY table_name;

-- Check for any columns that reference bundles
SELECT 
  table_name,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND (
    column_name LIKE '%bundle%'
    OR table_name LIKE '%bundle%'
  )
ORDER BY table_name, ordinal_position;
