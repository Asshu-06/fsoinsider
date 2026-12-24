/**
 * Check Blog RLS Policies
 * 
 * Verifies if Row Level Security is preventing blog access
 */

import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://xchkvfqjhwciviceuvxv.supabase.co'
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhjaGt2ZnFqaHdjaXZpY2V1dnh2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU0MjkyNTcsImV4cCI6MjExMTAwNTI1N30.Z8vfGN2ShAT1vfga1VFaCf7gBrsnCCRUUk97tVTJw28'

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

async function checkBlogRLS() {
  console.log('🔍 Testing Blog Access with ANON Key...\n')
  console.log('This simulates what a regular user (not logged in) would see.\n')

  try {
    // Test 1: Try to read all blogs
    console.log('Test 1️⃣: Fetching all blogs...')
    const { data: allBlogs, error: allError, count } = await supabase
      .from('blogs')
      .select('*', { count: 'exact' })

    if (allError) {
      console.log('❌ Error:', allError.message)
      console.log('   This might indicate RLS is blocking access\n')
    } else {
      console.log(`✅ Success! Found ${count} blogs`)
      console.log(`   ${allBlogs?.length || 0} blogs returned\n`)
    }

    // Test 2: Try to read with blog_status filter (what frontend does)
    console.log('Test 2️⃣: Fetching published blogs (blog_status = 1)...')
    const { data: publishedBlogs, error: publishedError } = await supabase
      .from('blogs')
      .select('*')
      .eq('blog_status', 1)

    if (publishedError) {
      console.log('❌ Error:', publishedError.message)
      console.log('   Column blog_status might not exist yet\n')
    } else {
      console.log(`✅ Success! Found ${publishedBlogs?.length || 0} published blogs\n`)
      
      if (publishedBlogs && publishedBlogs.length > 0) {
        console.log('📋 Published Blogs:')
        console.log('─'.repeat(80))
        publishedBlogs.forEach((blog, index) => {
          console.log(`${index + 1}. ${blog.blog_title || blog.title}`)
          console.log(`   Status: ${blog.blog_status} | Created: ${new Date(blog.created_at).toLocaleDateString()}`)
        })
      } else {
        console.log('⚠️  No published blogs found!')
        console.log('   Possible reasons:')
        console.log('   - All blogs have blog_status = 0 (Draft)')
        console.log('   - Column blog_status does not exist')
        console.log('   - RLS policy is blocking access')
      }
    }

    console.log('\n' + '─'.repeat(80))
    console.log('\n💡 Diagnosis:')
    
    if (allError) {
      console.log('\n❌ ISSUE: Cannot access blogs table')
      console.log('   CAUSE: Row Level Security (RLS) is likely enabled and blocking access')
      console.log('   FIX: Add RLS policy to allow public read access')
      console.log('\n   Run this SQL in Supabase:')
      console.log('   ```sql')
      console.log('   ALTER TABLE blogs ENABLE ROW LEVEL SECURITY;')
      console.log('   ')
      console.log('   CREATE POLICY "Allow public read access to published blogs"')
      console.log('   ON blogs FOR SELECT')
      console.log('   USING (blog_status = 1);')
      console.log('   ```')
    } else if (publishedError) {
      console.log('\n⚠️  ISSUE: Can access table but blog_status column missing')
      console.log('   FIX: Run the schema migration (see FIX_BLOGS_GUIDE.md)')
    } else if (!publishedBlogs || publishedBlogs.length === 0) {
      console.log('\n⚠️  ISSUE: No published blogs')
      console.log('   CAUSE: All blogs have blog_status = 0 (Draft)')
      console.log('   FIX: Run "node publish-all-blogs.js" or use admin panel')
    } else {
      console.log('\n✅ Everything looks good!')
      console.log('   Blogs should be visible on the frontend')
      console.log('   If not, try clearing browser cache')
    }

  } catch (error) {
    console.error('❌ Fatal Error:', error.message)
  }
}

checkBlogRLS()
