import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'

dotenv.config()

const supabaseUrl = process.env.VITE_SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase credentials in .env file')
  console.error('   Please add SUPABASE_SERVICE_ROLE_KEY to your .env file')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey)

const tablesToCheck = [
  'users',
  'ebooks',
  'courses',
  'bundles',
  'examinations',
  'blogs',
  'user_ebooks',
  'user_courses',
  'user_ebook_purchase_transactions',
  'user_course_purchase_transactions',
  'examination_results',
  'support_tickets',
  'testimonials',
  'free_resources',
  'fssai_updates',
  'vacancy_alerts',
]

async function getTableCount(tableName) {
  try {
    const { count, error } = await supabase
      .from(tableName)
      .select('*', { count: 'exact', head: true })
    
    if (error) {
      return { exists: false, count: 0 }
    }
    
    return { exists: true, count: count || 0 }
  } catch (err) {
    return { exists: false, count: 0 }
  }
}

async function getStorageCount(bucketName) {
  try {
    const { data: files, error } = await supabase
      .storage
      .from(bucketName)
      .list()
    
    if (error) {
      return { exists: false, count: 0 }
    }
    
    return { exists: true, count: files?.length || 0 }
  } catch (err) {
    return { exists: false, count: 0 }
  }
}

async function main() {
  console.log('\n📊 ============================================')
  console.log('📊  FSO INSIDER - DATA CHECK REPORT')
  console.log('📊 ============================================\n')
  
  console.log('🔍 Checking database tables...\n')
  
  let totalRecords = 0
  const tableResults = []
  
  for (const table of tablesToCheck) {
    const result = await getTableCount(table)
    if (result.exists && result.count > 0) {
      totalRecords += result.count
      tableResults.push({ table, count: result.count })
      console.log(`   ${table.padEnd(40)} ${result.count} records`)
    }
  }
  
  if (tableResults.length === 0) {
    console.log('   ✅ All tables are empty!\n')
  } else {
    console.log(`\n   📊 Total records across all tables: ${totalRecords}\n`)
  }
  
  console.log('📦 Checking storage buckets...\n')
  
  const buckets = [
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
  
  let totalFiles = 0
  const bucketResults = []
  
  for (const bucket of buckets) {
    const result = await getStorageCount(bucket)
    if (result.exists && result.count > 0) {
      totalFiles += result.count
      bucketResults.push({ bucket, count: result.count })
      console.log(`   ${bucket.padEnd(40)} ${result.count} files`)
    }
  }
  
  if (bucketResults.length === 0) {
    console.log('   ✅ All storage buckets are empty!\n')
  } else {
    console.log(`\n   📦 Total files across all buckets: ${totalFiles}\n`)
  }
  
  console.log('═════════════════════════════════════════════\n')
  
  if (totalRecords === 0 && totalFiles === 0) {
    console.log('✅ Your database is already clean!')
    console.log('✅ No data needs to be cleared.\n')
  } else {
    console.log('⚠️  SUMMARY OF DATA TO BE DELETED:\n')
    console.log(`   📊 Database records: ${totalRecords}`)
    console.log(`   📦 Storage files: ${totalFiles}\n`)
    console.log('💡 To clear all this data, run:')
    console.log('   node clear-all-data.js\n')
  }
}

main().catch(console.error)
