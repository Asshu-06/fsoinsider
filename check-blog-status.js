/**
 * Check Blog Status Column
 */

import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://xchkvfqjhwciviceuvxv.supabase.co'
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhjaGt2ZnFqaHdjaXZpY2V1dnh2Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc5NTQyOTI1NywiZXhwIjoyMTExMDA1MjU3fQ.WW80Qdw-zuVkgwyalgpGFh2autjiSDeCwTXMc0OwUlI'

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)

async function checkBlogStatus() {
  console.log('🔍 Checking Blog Status Column...\n')

  try {
    const { data, error } = await supabase
      .from('blogs')
      .select('*')
      .limit(1)

    if (error) {
      console.error('❌ Error:', error.message)
      return
    }

    console.log(`📊 Total blogs: ${data.length}\n`)
    
    if (data.length > 0) {
      console.log('📋 Available Columns:')
      console.log('─'.repeat(80))
      Object.keys(data[0]).forEach(col => {
        console.log(`   - ${col}: ${JSON.stringify(data[0][col])}`)
      })
      console.log('\n' + '─'.repeat(80))
    }

    console.log('\n💡 Note: Frontend expects these columns:')
    console.log('   - blog_title (for title)')
    console.log('   - blog_status (1 = Published, 0 = Draft)')
    console.log('   - blog_img (for image)')
    console.log('   - blog_desc (for content)')
    console.log('   - blog_meta_description (for preview text)')

  } catch (error) {
    console.error('❌ Error:', error.message)
  }
}

checkBlogStatus()
