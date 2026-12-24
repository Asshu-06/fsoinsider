/**
 * Check Supabase Schema
 * Verifies that the ebooks table has all required fields
 * 
 * Usage: node check-supabase-schema.js
 */

import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://xchkvfqjhwciviceuvxv.supabase.co'
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhjaGt2ZnFqaHdjaXZpY2V1dnh2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU0MjkyNTcsImV4cCI6MjExMTAwNTI1N30.Z8vfGN2ShAT1vfga1VFaCf7gBrsnCCRUUk97tVTJw28'

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

const REQUIRED_FIELDS = [
  'id',
  'title',
  'slug',
  'author',
  'publisher',
  'publication_year',
  'isbn',
  'short_description',
  'description',
  'featured_image_url',
  'pdf_url',
  'pages',
  'file_size',
  'language',
  'original_price',
  'sale_price',
  'price',
  'is_featured',
  'is_downloadable',
  'is_free',
  'published',
  'meta_description',
  'meta_keywords',
  'meta_title',
  'created_at',
  'updated_at'
]

async function checkSchema() {
  console.log('🔍 Checking Supabase ebooks table schema...\n')

  try {
    // Try to fetch one record to see what fields exist
    const { data, error } = await supabase
      .from('ebooks')
      .select('*')
      .limit(1)

    if (error) {
      console.error('❌ Error accessing ebooks table:', error.message)
      console.log('\n⚠️  The ebooks table might not exist in Supabase.')
      console.log('   Please create it in the Supabase Dashboard first.')
      return
    }

    if (!data || data.length === 0) {
      console.log('⚠️  Ebooks table exists but is empty')
      console.log('   Cannot verify schema without data')
      console.log('   The migration script will tell you if fields are missing\n')
      return
    }

    const existingFields = Object.keys(data[0])
    console.log('✅ Ebooks table exists')
    console.log(`📊 Found ${existingFields.length} fields in table\n`)

    // Check which required fields exist
    const missingFields = []
    const presentFields = []

    REQUIRED_FIELDS.forEach(field => {
      if (existingFields.includes(field)) {
        presentFields.push(field)
      } else {
        missingFields.push(field)
      }
    })

    console.log('✅ Present fields:')
    presentFields.forEach(field => console.log(`   ✓ ${field}`))

    if (missingFields.length > 0) {
      console.log('\n⚠️  Missing fields:')
      missingFields.forEach(field => console.log(`   ✗ ${field}`))
      console.log('\n   These fields need to be added to the ebooks table before migration.')
      console.log('   Add them in: Supabase Dashboard → Table Editor → ebooks → Add Column')
    } else {
      console.log('\n✅ All required fields are present!')
      console.log('   Ready for migration.')
    }

    // Show extra fields that exist but aren't in our mapping
    const extraFields = existingFields.filter(f => !REQUIRED_FIELDS.includes(f))
    if (extraFields.length > 0) {
      console.log('\n📋 Additional fields in table (not mapped):')
      extraFields.forEach(field => console.log(`   • ${field}`))
    }

    console.log('\n' + '='.repeat(60))
    console.log('Schema check complete!')
    console.log('='.repeat(60))

  } catch (error) {
    console.error('❌ Unexpected error:', error.message)
  }
}

checkSchema()
