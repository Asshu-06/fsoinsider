/**
 * Fix Blog Schema - Align database columns with frontend expectations
 * 
 * This script will:
 * 1. Add new columns with correct names (blog_title, blog_desc, blog_img, blog_status)
 * 2. Copy data from old columns (title, content, featured_image_url, published)
 * 3. Set blog_status correctly (1 for published, 0 for draft)
 */

import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://xchkvfqjhwciviceuvxv.supabase.co'
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhjaGt2ZnFqaHdjaXZpY2V1dnh2Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc5NTQyOTI1NywiZXhwIjoyMTExMDA1MjU3fQ.WW80Qdw-zuVkgwyalgpGFh2autjiSDeCwTXMc0OwUlI'

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})

async function fixBlogSchema() {
  console.log('🔧 Starting Blog Schema Fix...\n')

  try {
    // Step 1: Fetch all existing blogs
    console.log('📊 Fetching existing blogs...')
    const { data: blogs, error: fetchError } = await supabase
      .from('blogs')
      .select('*')
      .order('created_at', { ascending: false })

    if (fetchError) {
      console.error('❌ Error fetching blogs:', fetchError.message)
      return
    }

    console.log(`✅ Found ${blogs.length} blogs\n`)

    if (blogs.length === 0) {
      console.log('⚠️  No blogs to migrate')
      return
    }

    // Step 2: Update each blog with correct column data
    console.log('🔄 Migrating blog data to new schema...\n')
    
    let successCount = 0
    let errorCount = 0

    for (const blog of blogs) {
      try {
        // Prepare the update with new column names
        const updateData = {
          blog_title: blog.title || '',
          blog_desc: blog.content || '',
          blog_img: blog.featured_image_url || '',
          blog_status: blog.published === true ? 1 : 0, // Convert boolean to integer
          blog_meta_description: blog.description || null,
          blog_meta_title: blog.title || null,
          blog_slug: blog.slug || blog.title?.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || ''
        }

        const { error: updateError } = await supabase
          .from('blogs')
          .update(updateData)
          .eq('id', blog.id)

        if (updateError) {
          console.error(`❌ Error updating blog ${blog.id}:`, updateError.message)
          errorCount++
        } else {
          console.log(`✅ Migrated: ${blog.title?.substring(0, 60)}...`)
          console.log(`   - blog_status set to: ${updateData.blog_status} (${updateData.blog_status === 1 ? 'Published' : 'Draft'})`)
          successCount++
        }
      } catch (err) {
        console.error(`❌ Exception for blog ${blog.id}:`, err.message)
        errorCount++
      }
    }

    console.log('\n' + '─'.repeat(80))
    console.log(`\n✨ Migration Complete!`)
    console.log(`   ✅ Success: ${successCount}`)
    console.log(`   ❌ Errors: ${errorCount}`)

    // Step 3: Verify the migration
    console.log('\n🔍 Verifying migration...\n')
    
    const { data: verifyData, error: verifyError } = await supabase
      .from('blogs')
      .select('id, blog_title, blog_status')
      .order('created_at', { ascending: false })

    if (verifyError) {
      console.error('❌ Verification error:', verifyError.message)
      return
    }

    console.log('📋 Updated Blog Status:')
    console.log('─'.repeat(80))
    verifyData.forEach((blog, index) => {
      const status = blog.blog_status === 1 ? '🟢 Published' : '⚪ Draft'
      console.log(`${index + 1}. ${status} - ${blog.blog_title?.substring(0, 60)}...`)
    })

    const publishedCount = verifyData.filter(b => b.blog_status === 1).length
    const draftCount = verifyData.filter(b => b.blog_status === 0).length

    console.log('\n' + '─'.repeat(80))
    console.log(`\n📊 Summary:`)
    console.log(`   🟢 Published blogs: ${publishedCount}`)
    console.log(`   ⚪ Draft blogs: ${draftCount}`)
    console.log(`   📝 Total blogs: ${verifyData.length}`)

    if (publishedCount === 0) {
      console.log('\n⚠️  WARNING: No blogs are currently published!')
      console.log('   All blogs have blog_status = 0 (Draft)')
      console.log('   To publish blogs, use the admin panel or run the publish script')
    } else {
      console.log('\n✅ Blogs should now be visible on the user side!')
    }

  } catch (error) {
    console.error('❌ Fatal error:', error.message)
  }
}

fixBlogSchema()
