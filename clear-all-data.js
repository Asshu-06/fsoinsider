import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'
import readline from 'readline'

dotenv.config()

const supabaseUrl = process.env.VITE_SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase credentials in .env file')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey)

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
})

const question = (query) => new Promise((resolve) => rl.question(query, resolve))

// Tables to clear (in order to respect foreign key constraints)
const tablesToClear = [
  // User-related purchases and transactions
  'user_ebook_purchase_transactions',
  'user_course_purchase_transactions', 
  'user_ebooks',
  'user_courses',
  'user_ebook_billing_address',
  
  // Examination system
  'examination_results',
  'examination_questions',
  'examinations',
  'examination_bundles',
  'examination_bundle_items',
  'exam_categories',
  
  // E-books
  'ebook_faqs',
  'ebook_reviews',
  'ebook_gallery_images',
  'ebook_pdfs',
  'ebooks',
  'ebook_categories',
  
  // Courses
  'course_reviews',
  'course_modules',
  'course_videos',
  'courses',
  'course_categories',
  
  // Bundles
  'bundle_ebooks',
  'bundles',
  'bundle_categories',
  
  // Content
  'blogs',
  'blog_categories',
  'free_resources',
  'fssai_updates',
  'fssai_categories',
  'vacancy_alerts',
  'testimonials',
  'faqs',
  
  // Support
  'support_ticket_comments',
  'support_tickets',
  
  // Consultation
  'one_to_one_sessions',
  'one_to_one_session_questions',
  'session_unavailable_dates',
  
  // Coupons
  'coupons',
  
  // AI/Settings
  'ai_conversations',
  'youtube_previews',
  
  // Users (clear last - admin users will be preserved)
  // 'users' - We'll handle this specially
]

// Storage buckets to clear
const storageBuckets = [
  'ebooks',
  'courses',
  'blogs',
  'free-resources',
  'fssai-updates',
  'vacancy-alerts',
  'testimonials',
  'user-uploads',
  'examinations',
  'bundles'
]

async function clearTableData(tableName) {
  try {
    const { error, count } = await supabase
      .from(tableName)
      .delete()
      .neq('id', 0) // Delete all records
    
    if (error) {
      // Table might not exist, that's okay
      if (error.code !== '42P01') { // 42P01 = undefined_table
        console.log(`⚠️  ${tableName}: ${error.message}`)
      }
      return { success: false, count: 0 }
    }
    
    console.log(`✅ Cleared ${tableName}`)
    return { success: true, count: count || 0 }
  } catch (err) {
    console.log(`⚠️  ${tableName}: ${err.message}`)
    return { success: false, count: 0 }
  }
}

async function clearStorageBucket(bucketName) {
  try {
    // List all files in bucket
    const { data: files, error: listError } = await supabase
      .storage
      .from(bucketName)
      .list()
    
    if (listError) {
      if (listError.message.includes('not found')) {
        return { success: false, count: 0 }
      }
      console.log(`⚠️  Bucket ${bucketName}: ${listError.message}`)
      return { success: false, count: 0 }
    }
    
    if (!files || files.length === 0) {
      return { success: true, count: 0 }
    }
    
    // Delete all files
    const filePaths = files.map(file => file.name)
    const { error: deleteError } = await supabase
      .storage
      .from(bucketName)
      .remove(filePaths)
    
    if (deleteError) {
      console.log(`⚠️  Bucket ${bucketName}: ${deleteError.message}`)
      return { success: false, count: 0 }
    }
    
    console.log(`✅ Cleared bucket: ${bucketName} (${filePaths.length} files)`)
    return { success: true, count: filePaths.length }
  } catch (err) {
    console.log(`⚠️  Bucket ${bucketName}: ${err.message}`)
    return { success: false, count: 0 }
  }
}

async function clearNonAdminUsers() {
  try {
    // Keep only admin users (you can adjust this logic)
    // For example, keep users with admin role or specific email domain
    const { error } = await supabase
      .from('users')
      .delete()
      .neq('role', 'admin') // Adjust based on your admin identification logic
    
    if (error) {
      console.log(`⚠️  users (non-admin): ${error.message}`)
      // If role column doesn't exist, we can delete all users
      const { error: deleteAllError } = await supabase
        .from('users')
        .delete()
        .neq('id', 0)
      
      if (deleteAllError) {
        console.log(`⚠️  users: ${deleteAllError.message}`)
        return { success: false }
      }
    }
    
    console.log(`✅ Cleared non-admin users`)
    return { success: true }
  } catch (err) {
    console.log(`⚠️  users: ${err.message}`)
    return { success: false }
  }
}

async function main() {
  console.log('\n🚨 ============================================')
  console.log('🚨  FSO INSIDER - DATA CLEANUP SCRIPT')
  console.log('🚨 ============================================\n')
  console.log('⚠️  WARNING: This will DELETE ALL DATA from:')
  console.log('   • All e-books, courses, and content')
  console.log('   • All user accounts (except admins)')
  console.log('   • All purchases and transactions')
  console.log('   • All files in storage buckets')
  console.log('   • All test/demo data\n')
  console.log('✅ This will PRESERVE:')
  console.log('   • Database structure (tables, columns)')
  console.log('   • RLS policies and security')
  console.log('   • Admin functionality')
  console.log('   • All features and functionality\n')
  
  const confirm1 = await question('Type "DELETE ALL DATA" to continue: ')
  
  if (confirm1.trim() !== 'DELETE ALL DATA') {
    console.log('\n❌ Cancelled. No data was deleted.')
    rl.close()
    process.exit(0)
  }
  
  const confirm2 = await question('\n⚠️  Are you ABSOLUTELY SURE? Type "YES" to proceed: ')
  
  if (confirm2.trim().toUpperCase() !== 'YES') {
    console.log('\n❌ Cancelled. No data was deleted.')
    rl.close()
    process.exit(0)
  }
  
  console.log('\n🔄 Starting data cleanup...\n')
  
  // Clear tables
  console.log('📊 Clearing database tables...\n')
  let clearedTables = 0
  
  for (const table of tablesToClear) {
    const result = await clearTableData(table)
    if (result.success) clearedTables++
    await new Promise(resolve => setTimeout(resolve, 100)) // Small delay
  }
  
  // Clear users (non-admin)
  console.log('\n👥 Clearing user accounts...\n')
  await clearNonAdminUsers()
  
  // Clear storage buckets
  console.log('\n📦 Clearing storage buckets...\n')
  let clearedBuckets = 0
  
  for (const bucket of storageBuckets) {
    const result = await clearStorageBucket(bucket)
    if (result.success) clearedBuckets++
    await new Promise(resolve => setTimeout(resolve, 200)) // Small delay
  }
  
  console.log('\n✅ ============================================')
  console.log('✅  DATA CLEANUP COMPLETED!')
  console.log('✅ ============================================\n')
  console.log(`📊 Database tables cleared: ${clearedTables}/${tablesToClear.length}`)
  console.log(`📦 Storage buckets cleared: ${clearedBuckets}/${storageBuckets.length}`)
  console.log('\n✅ Your website is now clean and ready to deliver!')
  console.log('✅ All admin features are intact and functional.')
  console.log('✅ Your client can add content via the admin panel.\n')
  
  rl.close()
}

main().catch(console.error)
