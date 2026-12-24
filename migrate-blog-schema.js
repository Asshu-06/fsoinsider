/**
 * Migrate Blog Schema - Add required columns
 * 
 * This script executes SQL to add the missing columns to the blogs table
 */

import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://xchkvfqjhwciviceuvxv.supabase.co'
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhjaGt2ZnFqaHdjaXZpY2V1dnh2Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc5NTQyOTI1NywiZXhwIjoyMTExMDA1MjU3fQ.WW80Qdw-zuVkgwyalgpGFh2autjiSDeCwTXMc0OwUlI'

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)

async function migrateBlogSchema() {
  console.log('🔧 Migrating Blog Schema...\n')

  try {
    console.log('Step 1: Adding blog_title column...')
    await supabase.rpc('exec_sql', { 
      sql: 'ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_title TEXT'
    })
    await supabase.rpc('exec_sql', { 
      sql: 'UPDATE blogs SET blog_title = title WHERE blog_title IS NULL'
    })
    console.log('✅ blog_title added\n')

    console.log('Step 2: Adding blog_desc column...')
    await supabase.rpc('exec_sql', { 
      sql: 'ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_desc TEXT'
    })
    await supabase.rpc('exec_sql', { 
      sql: 'UPDATE blogs SET blog_desc = content WHERE blog_desc IS NULL'
    })
    console.log('✅ blog_desc added\n')

    console.log('Step 3: Adding blog_img column...')
    await supabase.rpc('exec_sql', { 
      sql: 'ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_img TEXT'
    })
    await supabase.rpc('exec_sql', { 
      sql: 'UPDATE blogs SET blog_img = featured_image_url WHERE blog_img IS NULL'
    })
    console.log('✅ blog_img added\n')

    console.log('Step 4: Adding blog_status column...')
    await supabase.rpc('exec_sql', { 
      sql: 'ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_status INTEGER DEFAULT 0'
    })
    await supabase.rpc('exec_sql', { 
      sql: 'UPDATE blogs SET blog_status = CASE WHEN published = true THEN 1 ELSE 0 END'
    })
    console.log('✅ blog_status added\n')

    console.log('Step 5: Adding metadata columns...')
    await supabase.rpc('exec_sql', { 
      sql: 'ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_meta_description TEXT'
    })
    await supabase.rpc('exec_sql', { 
      sql: 'ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_meta_title TEXT'
    })
    await supabase.rpc('exec_sql', { 
      sql: 'ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_meta_keywords TEXT'
    })
    await supabase.rpc('exec_sql', { 
      sql: 'ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_slug TEXT'
    })
    console.log('✅ Metadata columns added\n')

    console.log('✅ Schema migration complete!')

  } catch (error) {
    console.error('❌ Error:', error.message)
    console.log('\n⚠️  The RPC method might not be available.')
    console.log('Please run the SQL manually in Supabase SQL Editor:')
    console.log('File: add-blog-columns.sql')
  }
}

migrateBlogSchema()
