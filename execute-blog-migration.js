/**
 * Execute Blog Schema Migration
 * 
 * This uses postgres client to execute the SQL directly
 */

import pg from 'pg'
const { Client } = pg

// You'll need your Supabase database connection string
// Get it from: Supabase Dashboard > Project Settings > Database > Connection string (URI)
// Format: postgresql://postgres:[YOUR-PASSWORD]@db.xchkvfqjhwciviceuvxv.supabase.co:5432/postgres

const connectionString = process.env.DATABASE_URL || 'postgresql://postgres.xchkvfqjhwciviceuvxv:[YOUR-PASSWORD]@aws-0-ap-south-1.pooler.supabase.com:6543/postgres'

async function executeMigration() {
  console.log('🔧 Executing Blog Schema Migration...\n')

  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false }
  })

  try {
    await client.connect()
    console.log('✅ Connected to database\n')

    // Add blog_title
    console.log('1️⃣  Adding blog_title column...')
    await client.query('ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_title TEXT')
    await client.query('UPDATE blogs SET blog_title = title WHERE blog_title IS NULL')
    console.log('   ✅ Done\n')

    // Add blog_desc
    console.log('2️⃣  Adding blog_desc column...')
    await client.query('ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_desc TEXT')
    await client.query('UPDATE blogs SET blog_desc = content WHERE blog_desc IS NULL')
    console.log('   ✅ Done\n')

    // Add blog_img
    console.log('3️⃣  Adding blog_img column...')
    await client.query('ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_img TEXT')
    await client.query('UPDATE blogs SET blog_img = featured_image_url WHERE blog_img IS NULL')
    console.log('   ✅ Done\n')

    // Add blog_status
    console.log('4️⃣  Adding blog_status column...')
    await client.query('ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_status INTEGER DEFAULT 0')
    await client.query('UPDATE blogs SET blog_status = CASE WHEN published = true THEN 1 ELSE 0 END')
    console.log('   ✅ Done\n')

    // Add metadata columns
    console.log('5️⃣  Adding metadata columns...')
    await client.query('ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_meta_description TEXT')
    await client.query('ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_meta_title TEXT')
    await client.query('ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_meta_keywords TEXT')
    await client.query('ALTER TABLE blogs ADD COLUMN IF NOT EXISTS blog_slug TEXT')
    
    // Update metadata from existing data
    await client.query('UPDATE blogs SET blog_meta_description = description WHERE blog_meta_description IS NULL AND description IS NOT NULL')
    await client.query('UPDATE blogs SET blog_meta_title = title WHERE blog_meta_title IS NULL')
    console.log('   ✅ Done\n')

    // Verify
    console.log('6️⃣  Verifying migration...')
    const result = await client.query(`
      SELECT 
        id,
        blog_title,
        blog_status,
        CASE WHEN blog_status = 1 THEN 'Published' ELSE 'Draft' END as status_text
      FROM blogs
      ORDER BY created_at DESC
    `)

    console.log('   ✅ Done\n')
    console.log('─'.repeat(80))
    console.log('\n📊 Migration Results:\n')
    
    result.rows.forEach((row, index) => {
      const statusIcon = row.blog_status === 1 ? '🟢' : '⚪'
      console.log(`${index + 1}. ${statusIcon} ${row.status_text} - ${row.blog_title?.substring(0, 50)}...`)
    })

    const publishedCount = result.rows.filter(r => r.blog_status === 1).length
    const draftCount = result.rows.filter(r => r.blog_status === 0).length

    console.log('\n' + '─'.repeat(80))
    console.log(`\n✅ Migration Complete!`)
    console.log(`   🟢 Published: ${publishedCount}`)
    console.log(`   ⚪ Draft: ${draftCount}`)
    console.log(`   📝 Total: ${result.rows.length}`)

    if (publishedCount === 0) {
      console.log('\n⚠️  All blogs are currently drafts (blog_status = 0)')
      console.log('   Run "node publish-all-blogs.js" to publish them')
    }

  } catch (error) {
    console.error('❌ Error:', error.message)
    console.log('\n💡 If connection fails, you need to:')
    console.log('   1. Install pg: npm install pg')
    console.log('   2. Get your database password from Supabase Dashboard')
    console.log('   3. Update the connection string in this file')
  } finally {
    await client.end()
  }
}

executeMigration()
