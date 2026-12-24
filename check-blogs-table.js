/**
 * Check Blogs Table Structure and Create Sample
 */

import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://xchkvfqjhwciviceuvxv.supabase.co'
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhjaGt2ZnFqaHdjaXZpY2V1dnh2Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc5NTQyOTI1NywiZXhwIjoyMTExMDA1MjU3fQ.WW80Qdw-zuVkgwyalgpGFh2autjiSDeCwTXMc0OwUlI'

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)

async function checkBlogsTable() {
  console.log('🔍 Checking Blogs Table Structure...\n')

  try {
    // Try inserting a minimal test record to see what columns are required
    console.log('📝 Attempting to insert a test blog...')
    
    const testBlog = {
      title: 'Test Blog Post',
      content: 'Test content'
    }

    const { data, error } = await supabase
      .from('blogs')
      .insert(testBlog)
      .select()

    if (error) {
      console.log('❌ Insert failed:', error.message)
      console.log('\n💡 This tells us what columns might be missing or required.')
      
      // Try to select to see existing structure
      console.log('\n🔎 Checking existing data...')
      const { data: existing, error: selectError } = await supabase
        .from('blogs')
        .select('*')
        .limit(1)

      if (existing && existing.length > 0) {
        console.log('\n✅ Found existing blog. Columns:')
        Object.keys(existing[0]).forEach(col => {
          console.log(`   - ${col}`)
        })
      } else if (selectError) {
        console.log('❌ Select error:', selectError.message)
      } else {
        console.log('⚠️  Table is empty, cannot determine structure from data')
      }
    } else {
      console.log('✅ Test insert successful!')
      console.log('\n📋 Columns in the inserted record:')
      Object.keys(data[0]).forEach(col => {
        console.log(`   - ${col}`)
      })
      
      // Delete the test record
      await supabase
        .from('blogs')
        .delete()
        .eq('id', data[0].id)
      console.log('\n🗑️  Test record deleted')
    }

  } catch (error) {
    console.error('❌ Error:', error.message)
  }
}

checkBlogsTable()
