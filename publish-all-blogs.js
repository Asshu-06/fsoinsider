/**
 * Publish All Blogs
 * 
 * This script sets blog_status = 1 (Published) for all blogs
 * Run this AFTER fix-blog-schema.js
 */

import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://xchkvfqjhwciviceuvxv.supabase.co'
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhjaGt2ZnFqaHdjaXZpY2V1dnh2Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc5NTQyOTI1NywiZXhwIjoyMTExMDA1MjU3fQ.WW80Qdw-zuVkgwyalgpGFh2autjiSDeCwTXMc0OwUlI'

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)

async function publishAllBlogs() {
  console.log('📢 Publishing All Blogs...\n')

  try {
    // Get all draft blogs
    const { data: drafts, error: fetchError } = await supabase
      .from('blogs')
      .select('id, blog_title, blog_status')
      .eq('blog_status', 0)

    if (fetchError) {
      console.error('❌ Error fetching blogs:', fetchError.message)
      return
    }

    if (drafts.length === 0) {
      console.log('✅ All blogs are already published!')
      return
    }

    console.log(`📝 Found ${drafts.length} draft blogs to publish:\n`)
    drafts.forEach((blog, index) => {
      console.log(`${index + 1}. ${blog.blog_title?.substring(0, 60)}...`)
    })

    console.log('\n🔄 Publishing all blogs...\n')

    // Publish all blogs
    const { error: updateError } = await supabase
      .from('blogs')
      .update({ blog_status: 1 })
      .eq('blog_status', 0)

    if (updateError) {
      console.error('❌ Error publishing blogs:', updateError.message)
      return
    }

    console.log('✅ All blogs have been published!\n')

    // Verify
    const { data: published, error: verifyError } = await supabase
      .from('blogs')
      .select('id, blog_title, blog_status')
      .eq('blog_status', 1)

    if (verifyError) {
      console.error('❌ Verification error:', verifyError.message)
      return
    }

    console.log('─'.repeat(80))
    console.log(`\n🟢 Published Blogs (${published.length}):\n`)
    published.forEach((blog, index) => {
      console.log(`${index + 1}. ${blog.blog_title?.substring(0, 60)}...`)
    })

    console.log('\n' + '─'.repeat(80))
    console.log('\n✅ SUCCESS! Blogs should now be visible on the user side.')
    console.log('   Visit /blogs page to see them.')

  } catch (error) {
    console.error('❌ Fatal error:', error.message)
  }
}

publishAllBlogs()
