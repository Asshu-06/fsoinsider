/**
 * Complete Supabase Schema Audit
 * This script checks ALL tables and their actual columns in the database
 */

import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'

dotenv.config()

const supabaseUrl = process.env.VITE_SUPABASE_URL
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseKey)

const TABLES_TO_CHECK = [
  'ebooks',
  'ebook_categories',
  'ebook_pdfs',
  'ebook_faqs',
  'ebook_gallery_images',
  'courses',
  'course_categories',
  'course_modules',
  'course_videos',
  'blogs',
  'blog_categories',
  'free_resources',
  'fssai_updates',
  'fssai_categories',
  'vacancy_alerts',
  'testimonials',
  'youtube_previews',
  'frequently_asked_questions',
  'users',
  'profiles',
  'user_ebooks',
  'user_courses',
  'purchases',
  'payment_transactions',
  'support_tickets',
  'support_ticket_replies',
  'one_to_one_sessions',
  'session_unavailable_dates',
  'website_settings',
  'page_meta_contents',
  'coupons',
  'examinations',
  'examination_categories',
  'examination_bundles',
  'bundle_examinations',
  'examination_questions',
  'examination_results'
]

async function getTableColumns(tableName) {
  try {
    const { data, error } = await supabase
      .from(tableName)
      .select('*')
      .limit(1)
    
    if (error) {
      return { exists: false, error: error.message }
    }
    
    if (!data || data.length === 0) {
      // Table exists but is empty
      const { count } = await supabase
        .from(tableName)
        .select('*', { count: 'exact', head: true })
      
      return { exists: true, columns: [], count: 0 }
    }
    
    const columns = Object.keys(data[0])
    return { exists: true, columns, sample: data[0] }
  } catch (err) {
    return { exists: false, error: err.message }
  }
}

async function auditSchema() {
  console.log('\n🔍 COMPLETE SUPABASE SCHEMA AUDIT\n')
  console.log('='.repeat(80))
  
  const results = {}
  
  for (const table of TABLES_TO_CHECK) {
    process.stdout.write(`Checking ${table}...`)
    const result = await getTableColumns(table)
    results[table] = result
    
    if (result.exists) {
      console.log(` ✅ (${result.columns.length} columns)`)
    } else {
      console.log(` ❌ ${result.error || 'Not found'}`)
    }
  }
  
  console.log('\n' + '='.repeat(80))
  console.log('DETAILED SCHEMA REPORT\n')
  
  for (const [table, result] of Object.entries(results)) {
    if (result.exists && result.columns.length > 0) {
      console.log(`\n📋 ${table.toUpperCase()}`)
      console.log('-'.repeat(80))
      console.log('Columns:', result.columns.join(', '))
      
      // Check for common issues
      const issues = []
      
      if (table === 'blogs' && !result.columns.includes('published_date')) {
        issues.push('⚠️  Missing published_date column')
      }
      
      if (table === 'blogs' && result.columns.includes('blog_status')) {
        issues.push('ℹ️  Uses blog_status (not published)')
      }
      
      if (result.columns.includes('blog_desc') || result.columns.includes('course_desc')) {
        issues.push('⚠️  Contains HTML content - needs SafeHtml component')
      }
      
      if (issues.length > 0) {
        console.log('\nIssues:')
        issues.forEach(issue => console.log(`  ${issue}`))
      }
    }
  }
  
  // Summary
  console.log('\n' + '='.repeat(80))
  console.log('SUMMARY\n')
  
  const existing = Object.entries(results).filter(([, r]) => r.exists)
  const missing = Object.entries(results).filter(([, r]) => !r.exists)
  
  console.log(`✅ Tables found: ${existing.length}`)
  existing.forEach(([table]) => console.log(`   - ${table}`))
  
  if (missing.length > 0) {
    console.log(`\n❌ Tables missing: ${missing.length}`)
    missing.forEach(([table]) => console.log(`   - ${table}`))
  }
  
  console.log('\n' + '='.repeat(80))
}

auditSchema().catch(console.error)
