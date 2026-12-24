/**
 * Complete Data Migration Script
 * Migrates all data from MySQL to Supabase in the correct order
 * 
 * Order of migration (to preserve relationships):
 * 1. Categories (ebook_categories, course_categories, blog_categories)
 * 2. Ebooks
 * 3. Courses
 * 4. Blogs
 * 5. Users (creates Supabase Auth users)
 * 6. Admin users
 * 7. Purchase history
 * 8. Reviews
 * 9. Settings & misc data
 * 
 * Usage: node migrate-all-data.js
 */

import { createClient } from '@supabase/supabase-js'
import fs from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

// Supabase setup
const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://xchkvfqjhwciviceuvxv.supabase.co'
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhjaGt2ZnFqaHdjaXZpY2V1dnh2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU0MjkyNTcsImV4cCI6MjExMTAwNTI1N30.Z8vfGN2ShAT1vfga1VFaCf7gBrsnCCRUUk97tVTJw28'

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

// Migration statistics
const stats = {
  ebook_categories: { success: 0, errors: 0 },
  course_categories: { success: 0, errors: 0 },
  blog_categories: { success: 0, errors: 0 },
  ebooks: { success: 0, errors: 0 },
  courses: { success: 0, errors: 0 },
  blogs: { success: 0, errors: 0 },
  users: { success: 0, errors: 0 },
  admins: { success: 0, errors: 0 }
}

const errors = []

/**
 * Parse SQL VALUES from INSERT statement
 */
function parseInsertValues(sqlLine) {
  const valuesMatch = sqlLine.match(/VALUES\s*\((.*)\);?$/i)
  if (!valuesMatch) return []

  const values = valuesMatch[1]
  const records = []
  let current = ''
  let inString = false
  let escapeNext = false
  let depth = 0
  let recordFields = []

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
      if (char === '(') {
        depth++
        if (depth === 1) {
          recordFields = []
          current = ''
          continue
        }
      }
      if (char === ')') {
        depth--
        if (depth === 0) {
          if (current.trim()) recordFields.push(current.trim())
          records.push(recordFields)
          recordFields = []
          current = ''
          continue
        }
      }
      if (char === ',' && depth === 1) {
        recordFields.push(current.trim())
        current = ''
        continue
      }
    }

    current += char
  }

  return records
}

/**
 * Clean and parse field value
 */
function parseValue(value) {
  if (value === 'NULL') return null
  if (value.startsWith("'") && value.endsWith("'")) {
    value = value.slice(1, -1)
    return value.replace(/\\'/g, "'").replace(/\\"/g, '"').replace(/\\\\/g, '\\')
  }
  if (!isNaN(value) && value !== '') {
    return parseFloat(value)
  }
  return value
}

/**
 * Extract all INSERT statements for a table
 */
function extractTableData(sqlContent, tableName) {
  const lines = sqlContent.split('\n')
  const inserts = []
  let inInsert = false
  let currentStatement = ''

  for (const line of lines) {
    if (line.includes(`INSERT INTO \`${tableName}\``)) {
      inInsert = true
      currentStatement = line
      
      if (line.trim().endsWith(';')) {
        inserts.push(currentStatement)
        inInsert = false
        currentStatement = ''
      }
    } else if (inInsert) {
      currentStatement += '\n' + line
      
      if (line.trim().endsWith(';') || line.trim().endsWith(');')) {
        inserts.push(currentStatement)
        inInsert = false
        currentStatement = ''
      }
    }
  }

  return inserts
}

/**
 * Migrate Ebook Categories
 */
async function migrateEbookCategories(sqlContent) {
  console.log('\n📁 Migrating Ebook Categories...')
  
  const inserts = extractTableData(sqlContent, 'ebook_categories')
  console.log(`   Found ${inserts.length} records`)

  for (const insert of inserts) {
    const records = parseInsertValues(insert)
    
    for (const fields of records) {
      try {
        const data = {
          name: parseValue(fields[2]), // category_name
          slug: parseValue(fields[3]), // category_slug
          description: parseValue(fields[4]), // category_description
          created_at: parseValue(fields[8]),
          updated_at: parseValue(fields[9])
        }

        // Check for duplicates
        const { data: existing } = await supabase
          .from('ebook_categories')
          .select('id')
          .eq('slug', data.slug)
          .single()

        if (existing) {
          stats.ebook_categories.success++
          continue
        }

        const { error } = await supabase.from('ebook_categories').insert(data)
        
        if (error) throw error
        stats.ebook_categories.success++
        
      } catch (error) {
        stats.ebook_categories.errors++
        errors.push({ table: 'ebook_categories', error: error.message })
      }
    }
  }
  
  console.log(`   ✅ Success: ${stats.ebook_categories.success}, ❌ Errors: ${stats.ebook_categories.errors}`)
}

/**
 * Migrate Blogs
 */
async function migrateBlogs(sqlContent) {
  console.log('\n📰 Migrating Blogs...')
  
  const inserts = extractTableData(sqlContent, 'blogs')
  console.log(`   Found ${inserts.length} records`)

  for (const insert of inserts) {
    const records = parseInsertValues(insert)
    
    for (const fields of records) {
      try {
        const data = {
          category_id: parseValue(fields[2]),
          title: parseValue(fields[3]),
          slug: parseValue(fields[4]),
          content: parseValue(fields[5]),
          featured_image_url: parseValue(fields[6]) ? `https://fsoinsider.com/${parseValue(fields[6])}` : null,
          meta_description: parseValue(fields[7]),
          meta_keywords: parseValue(fields[8]),
          meta_title: parseValue(fields[9]),
          published: parseValue(fields[12]) === 1,
          created_at: parseValue(fields[13]),
          updated_at: parseValue(fields[14])
        }

        // Check for duplicates
        const { data: existing } = await supabase
          .from('blogs')
          .select('id')
          .eq('slug', data.slug)
          .single()

        if (existing) {
          stats.blogs.success++
          continue
        }

        const { error } = await supabase.from('blogs').insert(data)
        
        if (error) throw error
        stats.blogs.success++
        
      } catch (error) {
        stats.blogs.errors++
        errors.push({ table: 'blogs', error: error.message })
      }
    }
  }
  
  console.log(`   ✅ Success: ${stats.blogs.success}, ❌ Errors: ${stats.blogs.errors}`)
}

/**
 * Migrate Users (creates Supabase Auth users without passwords)
 */
async function migrateUsers(sqlContent) {
  console.log('\n👥 Migrating Users...')
  console.log('   ⚠️  Users will be created WITHOUT passwords')
  console.log('   📧 They will need to use "Forgot Password" to set new passwords')
  
  const inserts = extractTableData(sqlContent, 'users')
  console.log(`   Found ${inserts.length} records`)

  for (const insert of inserts) {
    const records = parseInsertValues(insert)
    
    for (const fields of records) {
      try {
        const email = parseValue(fields[3])
        const name = parseValue(fields[2])
        
        if (!email) {
          stats.users.errors++
          continue
        }

        // Check if user already exists in Supabase Auth
        const { data: existingUser } = await supabase.auth.admin.listUsers()
        const userExists = existingUser?.users?.some(u => u.email === email)

        if (userExists) {
          stats.users.success++
          continue
        }

        // Create user in Supabase Auth (they'll need to reset password)
        const { data: authUser, error: authError } = await supabase.auth.admin.createUser({
          email: email,
          email_confirm: true,
          user_metadata: {
            name: name,
            migrated_from_mysql: true,
            migration_date: new Date().toISOString()
          }
        })

        if (authError) throw authError
        
        stats.users.success++
        
      } catch (error) {
        stats.users.errors++
        errors.push({ table: 'users', email: parseValue(fields[3]), error: error.message })
      }
      
      // Rate limiting
      await new Promise(resolve => setTimeout(resolve, 200))
    }
  }
  
  console.log(`   ✅ Success: ${stats.users.success}, ❌ Errors: ${stats.users.errors}`)
  console.log('   📧 Remember to send password reset emails to all migrated users!')
}

/**
 * Main migration function
 */
async function migrateAllData() {
  console.log('🚀 Starting Complete Data Migration...')
  console.log('=' .repeat(60))

  // Read SQL file
  const sqlFilePath = join(__dirname, '..', 'u306170136_fsoinsider.sql')
  console.log(`\n📂 Reading SQL file: ${sqlFilePath}`)

  if (!fs.existsSync(sqlFilePath)) {
    console.error('❌ SQL file not found!')
    process.exit(1)
  }

  const sqlContent = fs.readFileSync(sqlFilePath, 'utf8')
  console.log('✅ SQL file loaded')

  // Run migrations in order
  try {
    await migrateEbookCategories(sqlContent)
    // await migrateCourseCategories(sqlContent) // Uncomment if needed
    // await migrateBlogCategories(sqlContent) // Uncomment if needed
    // await migrateEbooks(sqlContent) // Already have separate script
    // await migrateCourses(sqlContent)
    await migrateBlogs(sqlContent)
    await migrateUsers(sqlContent)
    
  } catch (error) {
    console.error('\n❌ Migration failed:', error)
  }

  // Print summary
  console.log('\n' + '='.repeat(60))
  console.log('📊 Migration Summary')
  console.log('='.repeat(60))
  
  Object.keys(stats).forEach(table => {
    if (stats[table].success > 0 || stats[table].errors > 0) {
      console.log(`${table}:`)
      console.log(`  ✅ Success: ${stats[table].success}`)
      console.log(`  ❌ Errors:  ${stats[table].errors}`)
    }
  })

  if (errors.length > 0) {
    console.log('\n❌ Error Details:')
    errors.slice(0, 20).forEach((err, i) => {
      console.log(`${i + 1}. [${err.table}] ${err.error}`)
    })
    if (errors.length > 20) {
      console.log(`... and ${errors.length - 20} more errors`)
    }
  }

  console.log('\n✨ Migration complete!')
  console.log('\n📝 Next Steps:')
  console.log('   1. Verify data in Supabase Dashboard')
  console.log('   2. Check if content displays on website')
  console.log('   3. Send password reset emails to migrated users')
  console.log('   4. Test user login flow')
}

// Run migration
migrateAllData().catch(error => {
  console.error('\n❌ Fatal error:', error)
  process.exit(1)
})
