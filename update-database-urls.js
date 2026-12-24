/**
 * Update Database URLs to Point to Supabase Storage
 * 
 * After uploading files to Supabase Storage, run this script to:
 * 1. Find all records with old file URLs
 * 2. Update them to point to Supabase Storage
 * 
 * Usage: node update-database-urls.js
 */

import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://xchkvfqjhwciviceuvxv.supabase.co'
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhjaGt2ZnFqaHdjaXZpY2V1dnh2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU0MjkyNTcsImV4cCI6MjExMTAwNTI1N30.Z8vfGN2ShAT1vfga1VFaCf7gBrsnCCRUUk97tVTJw28'

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

const BUCKET_NAME = 'uploads'

const stats = {
  ebooks: { checked: 0, updated: 0 },
  courses: { checked: 0, updated: 0 },
  blogs: { checked: 0, updated: 0 }
}

/**
 * Convert old URL to Supabase Storage URL
 */
function convertToSupabaseUrl(oldUrl) {
  if (!oldUrl) return null
  
  // If already a full URL, extract the path
  if (oldUrl.includes('http')) {
    const match = oldUrl.match(/uploads\/(.+)$/)
    if (match) {
      oldUrl = 'uploads/' + match[1]
    }
  }

  // Remove leading uploads/ if present
  const path = oldUrl.replace(/^uploads\//, '')

  // Generate Supabase Storage URL
  const { data } = supabase.storage.from(BUCKET_NAME).getPublicUrl(path)
  
  return data.publicUrl
}

/**
 * Update Ebook URLs
 */
async function updateEbookUrls() {
  console.log('\n📚 Updating Ebook URLs...')

  try {
    // Get all ebooks
    const { data: ebooks, error } = await supabase
      .from('ebooks')
      .select('id, featured_image_url, pdf_url, title')

    if (error) throw error

    if (!ebooks || ebooks.length === 0) {
      console.log('   No ebooks found')
      return
    }

    stats.ebooks.checked = ebooks.length
    console.log(`   Found ${ebooks.length} ebooks`)

    for (const ebook of ebooks) {
      let needsUpdate = false
      const updates = {}

      // Check featured_image_url
      if (ebook.featured_image_url && !ebook.featured_image_url.includes(SUPABASE_URL)) {
        updates.featured_image_url = convertToSupabaseUrl(ebook.featured_image_url)
        needsUpdate = true
      }

      // Check pdf_url
      if (ebook.pdf_url && !ebook.pdf_url.includes(SUPABASE_URL)) {
        updates.pdf_url = convertToSupabaseUrl(ebook.pdf_url)
        needsUpdate = true
      }

      if (needsUpdate) {
        const { error: updateError } = await supabase
          .from('ebooks')
          .update(updates)
          .eq('id', ebook.id)

        if (updateError) {
          console.log(`   ❌ Failed to update: ${ebook.title}`)
        } else {
          console.log(`   ✅ Updated: ${ebook.title}`)
          stats.ebooks.updated++
        }
      }
    }

    console.log(`   Updated ${stats.ebooks.updated}/${stats.ebooks.checked} ebooks`)

  } catch (error) {
    console.error('   ❌ Error:', error.message)
  }
}

/**
 * Update Course URLs
 */
async function updateCourseUrls() {
  console.log('\n🎓 Updating Course URLs...')

  try {
    // Get all courses
    const { data: courses, error } = await supabase
      .from('courses')
      .select('id, featured_image_url, title')

    if (error) throw error

    if (!courses || courses.length === 0) {
      console.log('   No courses found')
      return
    }

    stats.courses.checked = courses.length
    console.log(`   Found ${courses.length} courses`)

    for (const course of courses) {
      if (course.featured_image_url && !course.featured_image_url.includes(SUPABASE_URL)) {
        const newUrl = convertToSupabaseUrl(course.featured_image_url)

        const { error: updateError } = await supabase
          .from('courses')
          .update({ featured_image_url: newUrl })
          .eq('id', course.id)

        if (updateError) {
          console.log(`   ❌ Failed to update: ${course.title}`)
        } else {
          console.log(`   ✅ Updated: ${course.title}`)
          stats.courses.updated++
        }
      }
    }

    console.log(`   Updated ${stats.courses.updated}/${stats.courses.checked} courses`)

  } catch (error) {
    console.error('   ❌ Error:', error.message)
  }
}

/**
 * Update Blog URLs
 */
async function updateBlogUrls() {
  console.log('\n📰 Updating Blog URLs...')

  try {
    // Get all blogs
    const { data: blogs, error } = await supabase
      .from('blogs')
      .select('id, featured_image_url, title')

    if (error) throw error

    if (!blogs || blogs.length === 0) {
      console.log('   No blogs found')
      return
    }

    stats.blogs.checked = blogs.length
    console.log(`   Found ${blogs.length} blogs`)

    for (const blog of blogs) {
      if (blog.featured_image_url && !blog.featured_image_url.includes(SUPABASE_URL)) {
        const newUrl = convertToSupabaseUrl(blog.featured_image_url)

        const { error: updateError } = await supabase
          .from('blogs')
          .update({ featured_image_url: newUrl })
          .eq('id', blog.id)

        if (updateError) {
          console.log(`   ❌ Failed to update: ${blog.title}`)
        } else {
          console.log(`   ✅ Updated: ${blog.title}`)
          stats.blogs.updated++
        }
      }
    }

    console.log(`   Updated ${stats.blogs.updated}/${stats.blogs.checked} blogs`)

  } catch (error) {
    console.error('   ❌ Error:', error.message)
  }
}

/**
 * Main function
 */
async function updateAllUrls() {
  console.log('🔄 Updating Database URLs to Supabase Storage...')
  console.log('='.repeat(60))

  await updateEbookUrls()
  await updateCourseUrls()
  await updateBlogUrls()

  // Summary
  console.log('\n' + '='.repeat(60))
  console.log('📊 Update Summary')
  console.log('='.repeat(60))
  console.log(`Ebooks:  ${stats.ebooks.updated}/${stats.ebooks.checked} updated`)
  console.log(`Courses: ${stats.courses.updated}/${stats.courses.checked} updated`)
  console.log(`Blogs:   ${stats.blogs.updated}/${stats.blogs.checked} updated`)
  console.log('='.repeat(60))

  console.log('\n✨ URL update complete!')
  console.log('\n📝 Next Steps:')
  console.log('   1. Test website: https://fsoinsider.com')
  console.log('   2. Verify images load correctly')
  console.log('   3. Test PDF downloads')
  console.log('   4. Check a few random ebooks/courses/blogs')
}

// Run updates
updateAllUrls().catch(error => {
  console.error('\n❌ Fatal error:', error)
  process.exit(1)
})
