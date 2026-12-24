/**
 * Verify Blogs in Supabase
 */

import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://xchkvfqjhwciviceuvxv.supabase.co'
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhjaGt2ZnFqaHdjaXZpY2V1dnh2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU0MjkyNTcsImV4cCI6MjExMTAwNTI1N30.Z8vfGN2ShAT1vfga1VFaCf7gBrsnCCRUUk97tVTJw28'

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

async function verifyBlogs() {
  console.log('🔍 Checking Blogs in Supabase...\n')

  try {
    const { data, error, count } = await supabase
      .from('blogs')
      .select('*', { count: 'exact' })

    if (error) {
      console.error('❌ Error fetching blogs:', error.message)
      return
    }

    console.log(`📊 Total blogs found: ${count || 0}\n`)

    if (data && data.length > 0) {
      console.log('✅ Blogs in database:')
      data.forEach((blog, index) => {
        console.log(`\n${index + 1}. ${blog.title}`)
        console.log(`   ID: ${blog.id}`)
        console.log(`   Published: ${blog.published}`)
        console.log(`   Featured Image: ${blog.featured_image_url || 'None'}`)
        console.log(`   Created: ${blog.created_at}`)
      })
    } else {
      console.log('⚠️  No blogs found in database')
    }

  } catch (error) {
    console.error('❌ Error:', error.message)
  }
}

verifyBlogs()
