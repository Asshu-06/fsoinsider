/**
 * Ebook Migration Script
 * Migrates ebooks from MySQL dump to Supabase
 * 
 * Usage: node migrate-ebooks.js
 */

import { createClient } from '@supabase/supabase-js'
import fs from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

// Supabase credentials from .env
const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://xchkvfqjhwciviceuvxv.supabase.co'
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhjaGt2ZnFqaHdjaXZpY2V1dnh2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU0MjkyNTcsImV4cCI6MjExMTAwNTI1N30.Z8vfGN2ShAT1vfga1VFaCf7gBrsnCCRUUk97tVTJw28'

// Initialize Supabase client
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

// MySQL to Supabase field mapping
const FIELD_MAPPING = {
  'id': null, // Don't migrate MySQL ID, let Supabase generate new one
  'ebook_uuid': null, // Will generate new UUID
  'category_id': 'category_id',
  'ebook_title': 'title',
  'ebook_slug': 'slug',
  'ebook_author': 'author',
  'publisher': 'publisher',
  'publication_year': 'publication_year',
  'isbn': 'isbn',
  'short_description': 'short_description',
  'description': 'description',
  'featured_image': 'featured_image_url',
  'ebook_file': 'pdf_url',
  'pages': 'pages',
  'file_size': 'file_size',
  'language': 'language',
  'original_price': 'original_price',
  'sale_price': 'sale_price',
  'is_featured': 'is_featured',
  'is_downloadable': 'is_downloadable',
  'ebook_status': 'published', // MySQL: 0=inactive, 1=active → Supabase: false/true
  'meta_description': 'meta_description',
  'meta_keywords': 'meta_keywords',
  'meta_title': 'meta_title',
  'created_at': 'created_at',
  'updated_at': 'updated_at'
}

/**
 * Parse INSERT statement from SQL file
 */
function parseInsertStatement(sqlLine) {
  // Extract values from INSERT INTO `ebooks` VALUES (...)
  const valuesMatch = sqlLine.match(/VALUES\s*\((.*)\);?$/i)
  if (!valuesMatch) return null

  const values = valuesMatch[1]
  const fields = []
  let current = ''
  let inString = false
  let escapeNext = false
  let depth = 0

  for (let i = 0; i < values.length; i++) {
    const char = values[i]

    if (escapeNext) {
      current += char
      escapeNext = false
      continue
    }

    if (char === '\\') {
      escapeNext = true
      current += char
      continue
    }

    if (char === '\'' && !inString) {
      inString = true
      continue
    } else if (char === '\'' && inString) {
      inString = false
      continue
    }

    if (!inString) {
      if (char === '(') depth++
      if (char === ')') depth--
      if (char === ',' && depth === 0) {
        fields.push(current.trim())
        current = ''
        continue
      }
    }

    current += char
  }

  if (current.trim()) {
    fields.push(current.trim())
  }

  return fields
}

/**
 * Transform MySQL ebook data to Supabase format
 */
function transformEbookData(mysqlFields) {
  const fieldNames = [
    'id', 'ebook_uuid', 'category_id', 'ebook_title', 'ebook_slug', 'ebook_author',
    'publisher', 'publication_year', 'isbn', 'short_description', 'description',
    'featured_image', 'gallery_images', 'ebook_file', 'pages', 'file_size',
    'language', 'original_price', 'sale_price', 'is_featured', 'is_downloadable',
    'ebook_status', 'meta_description', 'meta_keywords', 'meta_title',
    'created_by', 'updated_by', 'created_at', 'updated_at'
  ]

  const mysqlData = {}
  fieldNames.forEach((fieldName, index) => {
    if (index < mysqlFields.length) {
      let value = mysqlFields[index]
      
      // Handle NULL
      if (value === 'NULL') {
        value = null
      }
      // Remove quotes from strings
      else if (value.startsWith("'") && value.endsWith("'")) {
        value = value.slice(1, -1)
        // Unescape MySQL escapes
        value = value.replace(/\\'/g, "'").replace(/\\"/g, '"').replace(/\\\\/g, '\\')
      }
      // Parse numbers
      else if (!isNaN(value) && value !== '') {
        value = parseFloat(value)
      }

      mysqlData[fieldName] = value
    }
  })

  // Transform to Supabase format
  const supabaseData = {}

  Object.keys(FIELD_MAPPING).forEach(mysqlField => {
    const supabaseField = FIELD_MAPPING[mysqlField]
    if (supabaseField && mysqlData[mysqlField] !== undefined) {
      let value = mysqlData[mysqlField]

      // Special transformations
      if (mysqlField === 'ebook_status') {
        // Convert 0/1 to boolean
        value = value === 1 || value === '1'
      }
      else if (mysqlField === 'featured_image' && value) {
        // Keep the upload path for now
        // TODO: Later, download and upload to Supabase Storage
        value = `https://fsoinsider.com/${value}`
      }
      else if (mysqlField === 'ebook_file' && value) {
        // Keep the upload path for now
        value = `https://fsoinsider.com/${value}`
      }

      supabaseData[supabaseField] = value
    }
  })

  // Add default fields
  supabaseData.is_free = supabaseData.sale_price === 0 || supabaseData.sale_price === null
  supabaseData.price = supabaseData.sale_price || supabaseData.original_price || 0
  
  return supabaseData
}

/**
 * Main migration function
 */
async function migrateEbooks() {
  console.log('🚀 Starting Ebook Migration...\n')

  // Read SQL file
  const sqlFilePath = join(__dirname, '..', 'u306170136_fsoinsider.sql')
  console.log(`📂 Reading SQL file: ${sqlFilePath}`)

  if (!fs.existsSync(sqlFilePath)) {
    console.error('❌ SQL file not found!')
    process.exit(1)
  }

  const sqlContent = fs.readFileSync(sqlFilePath, 'utf8')
  console.log('✅ SQL file loaded\n')

  // Extract ebook INSERT statements
  console.log('🔍 Extracting ebook data...')
  const lines = sqlContent.split('\n')
  const ebookInserts = []
  
  let inEbookInsert = false
  let currentStatement = ''

  for (const line of lines) {
    if (line.includes('INSERT INTO `ebooks`')) {
      inEbookInsert = true
      currentStatement = line
      
      if (line.trim().endsWith(';')) {
        ebookInserts.push(currentStatement)
        inEbookInsert = false
        currentStatement = ''
      }
    } else if (inEbookInsert) {
      currentStatement += '\n' + line
      
      if (line.trim().endsWith(';')) {
        ebookInserts.push(currentStatement)
        inEbookInsert = false
        currentStatement = ''
      }
    }
  }

  console.log(`✅ Found ${ebookInserts.length} ebook records\n`)

  if (ebookInserts.length === 0) {
    console.log('⚠️  No ebook data found in SQL file')
    return
  }

  // Process each ebook
  let successCount = 0
  let errorCount = 0
  const errors = []

  for (let i = 0; i < ebookInserts.length; i++) {
    const insert = ebookInserts[i]
    console.log(`\n📚 Processing ebook ${i + 1}/${ebookInserts.length}...`)

    try {
      // Parse INSERT statement
      const fields = parseInsertStatement(insert)
      if (!fields) {
        throw new Error('Failed to parse INSERT statement')
      }

      // Transform data
      const ebookData = transformEbookData(fields)
      console.log(`   Title: ${ebookData.title}`)
      console.log(`   Slug: ${ebookData.slug}`)

      // Check if ebook already exists (by slug to avoid duplicates)
      const { data: existing } = await supabase
        .from('ebooks')
        .select('id, title')
        .eq('slug', ebookData.slug)
        .single()

      if (existing) {
        console.log(`   ⚠️  Ebook already exists: "${existing.title}" (skipping)`)
        successCount++
        continue
      }

      // Insert into Supabase
      const { data, error } = await supabase
        .from('ebooks')
        .insert(ebookData)
        .select()

      if (error) {
        throw error
      }

      console.log(`   ✅ Migrated successfully (ID: ${data[0].id})`)
      successCount++

    } catch (error) {
      console.log(`   ❌ Error: ${error.message}`)
      errorCount++
      errors.push({
        ebook: i + 1,
        error: error.message
      })
    }

    // Add a small delay to avoid rate limiting
    await new Promise(resolve => setTimeout(resolve, 100))
  }

  // Summary
  console.log('\n' + '='.repeat(60))
  console.log('📊 Migration Summary')
  console.log('='.repeat(60))
  console.log(`✅ Success: ${successCount}`)
  console.log(`❌ Errors:  ${errorCount}`)
  console.log(`📚 Total:   ${ebookInserts.length}`)

  if (errors.length > 0) {
    console.log('\n❌ Error Details:')
    errors.forEach(err => {
      console.log(`   Ebook ${err.ebook}: ${err.error}`)
    })
  }

  console.log('\n✨ Migration complete!')
  console.log('\n📝 Next steps:')
  console.log('   1. Verify ebooks in Supabase Dashboard')
  console.log('   2. Check if images and PDFs display correctly')
  console.log('   3. If successful, run migration for other data types')
}

// Run migration
migrateEbooks().catch(error => {
  console.error('\n❌ Migration failed:', error)
  process.exit(1)
})
