import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'

dotenv.config()

const supabaseUrl = process.env.VITE_SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase credentials in .env file')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey)

async function listAllTables() {
  console.log('\n📊 Fetching all tables from Supabase...\n')
  
  // Query PostgreSQL system tables to get all user tables
  const { data, error } = await supabase.rpc('exec_sql', {
    query: `
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
        AND table_type = 'BASE TABLE'
      ORDER BY table_name;
    `
  })
  
  if (error) {
    console.log('⚠️  Could not query system tables. Trying alternative method...\n')
    
    // Try listing some common tables manually
    const tablesToCheck = [
      'users', 'admins', 'ebooks', 'courses', 'blogs', 'testimonials',
      'free_resources', 'fssai_updates', 'vacancy_alerts', 'support_tickets',
      'ebook_categories', 'course_categories', 'blog_categories',
      'user_ebooks', 'user_courses', 'ebook_pdfs', 'ebook_reviews',
      'course_reviews', 'course_modules', 'one_to_one_sessions',
      'frequently_asked_questions', 'youtube_previews', 'settings',
      'page_meta_contents', 'fssai_categories', 'session_unavailable_dates'
    ]
    
    console.log('✅ Tables that exist in your database:\n')
    
    for (const table of tablesToCheck) {
      const { count, error } = await supabase
        .from(table)
        .select('*', { count: 'exact', head: true })
      
      if (!error) {
        console.log(`   ✓ ${table} (${count || 0} records)`)
      }
    }
    
    console.log('\n')
    return
  }
  
  if (data && data.length > 0) {
    console.log('✅ All tables in your Supabase database:\n')
    data.forEach(row => {
      console.log(`   ✓ ${row.table_name}`)
    })
    console.log(`\n📊 Total: ${data.length} tables\n`)
  }
}

listAllTables().catch(console.error)
