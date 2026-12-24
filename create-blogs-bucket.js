/**
 * Create Blogs Storage Bucket in Supabase
 */

import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://xchkvfqjhwciviceuvxv.supabase.co'
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhjaGt2ZnFqaHdjaXZpY2V1dnh2Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc5NTQyOTI1NywiZXhwIjoyMTExMDA1MjU3fQ.WW80Qdw-zuVkgwyalgpGFh2autjiSDeCwTXMc0OwUlI'

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)

async function createBlogsBucket() {
  console.log('🪣 Creating Blogs Storage Bucket...\n')

  try {
    // Check if bucket already exists
    console.log('1️⃣  Checking existing buckets...')
    const { data: buckets, error: listError } = await supabase.storage.listBuckets()
    
    if (listError) {
      console.error('❌ Error listing buckets:', listError.message)
      return
    }

    const blogsBucketExists = buckets.find(b => b.name === 'blogs')
    
    if (blogsBucketExists) {
      console.log('✅ Blogs bucket already exists!\n')
      console.log('Bucket details:')
      console.log(`   Name: ${blogsBucketExists.name}`)
      console.log(`   Public: ${blogsBucketExists.public}`)
      console.log(`   ID: ${blogsBucketExists.id}`)
      return
    }

    // Create the bucket
    console.log('2️⃣  Creating "blogs" bucket...')
    const { data: newBucket, error: createError } = await supabase.storage.createBucket('blogs', {
      public: true, // Make it public so blog images can be accessed without auth
      fileSizeLimit: 10485760, // 10MB limit
      allowedMimeTypes: ['image/png', 'image/jpeg', 'image/jpg', 'image/gif', 'image/webp']
    })

    if (createError) {
      console.error('❌ Error creating bucket:', createError.message)
      return
    }

    console.log('✅ Blogs bucket created successfully!\n')

    // Verify creation
    console.log('3️⃣  Verifying bucket...')
    const { data: verifyBuckets } = await supabase.storage.listBuckets()
    const createdBucket = verifyBuckets.find(b => b.name === 'blogs')
    
    if (createdBucket) {
      console.log('✅ Verification successful!\n')
      console.log('📋 Bucket Details:')
      console.log('─'.repeat(80))
      console.log(`   Name: ${createdBucket.name}`)
      console.log(`   Public: ${createdBucket.public}`)
      console.log(`   ID: ${createdBucket.id}`)
      console.log(`   Created: ${createdBucket.created_at}`)
      console.log('─'.repeat(80))
      console.log('\n✅ You can now upload blog images from the admin panel!')
    }

  } catch (error) {
    console.error('❌ Fatal error:', error.message)
  }
}

createBlogsBucket()
