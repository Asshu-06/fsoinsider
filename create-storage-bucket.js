/**
 * Create Supabase Storage Bucket
 * This script creates the 'uploads' bucket with proper configuration
 */

import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://xchkvfqjhwciviceuvxv.supabase.co'
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhjaGt2ZnFqaHdjaXZpY2V1dnh2Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc5NTQyOTI1NywiZXhwIjoyMTExMDA1MjU3fQ.WW80Qdw-zuVkgwyalgpGFh2autjiSDeCwTXMc0OwUlI'

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)

async function createStorageBucket() {
  console.log('🚀 Creating Supabase Storage Bucket...\n')

  try {
    // Check if bucket already exists
    console.log('📋 Checking existing buckets...')
    const { data: buckets, error: listError } = await supabase.storage.listBuckets()
    
    if (listError) {
      throw listError
    }

    const uploadsBucket = buckets.find(b => b.name === 'uploads')
    
    if (uploadsBucket) {
      console.log('✅ Bucket "uploads" already exists!')
      console.log('   ID:', uploadsBucket.id)
      console.log('   Public:', uploadsBucket.public)
      console.log('\n✨ You can now run: node upload-files-to-supabase.js')
      return
    }

    // Create the bucket
    console.log('📦 Creating "uploads" bucket...')
    const { data, error } = await supabase.storage.createBucket('uploads', {
      public: true,
      fileSizeLimit: 52428800, // 50MB
    })

    if (error) {
      throw error
    }

    console.log('✅ Bucket created successfully!')
    console.log('   Name: uploads')
    console.log('   Public: Yes')
    console.log('   Size Limit: 50MB')
    console.log('\n✨ Next step: Run node upload-files-to-supabase.js')

  } catch (error) {
    console.error('❌ Error:', error.message)
    process.exit(1)
  }
}

createStorageBucket()
