/**
 * Import Data from SQL to Supabase
 * This script imports blogs, free_resources, and vacancy_alerts
 */

import { createClient } from '@supabase/supabase-js'
import fs from 'fs'

const SUPABASE_URL = 'https://xchkvfqjhwciviceuvxv.supabase.co'
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhjaGt2ZnFqaHdjaXZpY2V1dnh2Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc5NTQyOTI1NywiZXhwIjoyMTExMDA1MjU3fQ.WW80Qdw-zuVkgwyalgpGFh2autjiSDeCwTXMc0OwUlI'

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)

const stats = {
  blogs: { inserted: 0, skipped: 0, errors: 0 },
  free_resources: { inserted: 0, skipped: 0, errors: 0 },
  vacancy_alerts: { inserted: 0, skipped: 0, errors: 0 }
}

// Sample Data - Add your actual data here
// Note: Blogs table structure needs to be checked - skipping for now
const blogsData = []

const freeResourcesData = [
  {
    title: 'Food Safety Checklist',
    description: 'A practical checklist to help Food Business Operators (FBOs), restaurants, hotels, and catering establishments maintain food safety and hygiene standards in day-to-day operations.',
    resource_type: 'pdf',
    thumbnail_url: 'uploads/2026/08/4cdcb2c9-fb73-445d-a7f3-e24cb03944f7.webp',
    file_url: 'uploads/2026/08/3786fe7a-afc7-477b-8694-265894ad41b0.pdf',
    visible: true,
    created_at: new Date('2026-08-11').toISOString()
  },
  {
    title: 'Complete FSS Act',
    description: 'Complete FSS Act 2006 document',
    resource_type: 'pdf',
    file_url: 'uploads/2026/08/20ea2095-71f8-403a-81d2-8df63e9036b1.pdf',
    visible: true,
    created_at: new Date('2026-08-23').toISOString()
  },
  {
    title: 'Central Food Safety Officer (CFSO) Exam Pattern 2026',
    description: 'Complete guide covering CFSO exam pattern, syllabus and preparation strategy',
    resource_type: 'pdf',
    file_url: 'uploads/2026/08/e133a5e7-65cf-4128-93ed-5c25e03862ac.pdf',
    visible: true,
    created_at: new Date('2026-08-30').toISOString()
  },
  {
    title: 'Government Job Opportunities for Food Technology Students',
    description: 'Complete breakdown of top government job opportunities for Food Technology, Food Science, and Food Engineering graduates',
    resource_type: 'pdf',
    file_url: 'uploads/2026/08/5fad1d96-cef4-43a7-b278-d8d91a0bffb8.pdf',
    visible: true,
    created_at: new Date('2026-08-30').toISOString()
  }
]

const vacancyAlertsData = [
  {
    title: 'FSSAI Recruitment 2026 – Technical Officer',
    description: 'Applications are invited for the post of Technical Officer in the Food Safety and Standards Authority of India.',
    organization: 'FSSAI',
    location: 'FSSAI',
    qualification: 'Food Technology / Related Degree',
    notification_pdf_url: 'uploads/2026/08/92dd3ec7-b69a-46f8-bd97-002ec1098877.pdf',
    application_link: 'https://example.com/',
    last_date: '2026-08-20',
    published: true,
    created_at: new Date('2026-08-11').toISOString()
  },
  {
    title: 'Recruitment of Food Safety Officer',
    description: 'The Food Safety and Standards Authority of India (FSSAI) invites online applications from eligible candidates for the recruitment of Food Safety Officers (FSO).',
    organization: 'Food Safety and Standards Authority of India (FSSAI)',
    location: 'Multiple Locations Across India',
    qualification: 'Food Technology, Dairy Technology, Biotechnology, Agricultural Science, Veterinary Sciences',
    application_link: 'https://example.com/apply',
    last_date: '2026-08-31',
    published: true,
    created_at: new Date('2026-08-14').toISOString()
  },
  {
    title: 'CSIR-CFTRI Project Associate-II Recruitment',
    description: 'CSIR-Central Food Technological Research Institute, Mysuru has released Advertisement No. PAT 56/2026 for Project Associate-II and Project Assistant-II',
    organization: 'CFTRI',
    location: 'CFTRI, Mysore',
    qualification: 'M.Sc. in Biochemistry / Chemistry / Biotechnology / Food Science',
    notification_pdf_url: 'uploads/2026/08/7fa46f53-0bb9-4f62-b745-081e2d5fbf2e.pdf',
    application_link: 'https://patcell.cftri.res.in/index.php/site/login',
    last_date: '2026-09-14',
    published: true,
    created_at: new Date('2026-08-23').toISOString()
  }
]

async function importBlogs() {
  console.log('\n📰 Importing Blogs...')
  console.log('   ⚠️  Blogs table structure needs to be verified - skipping for now')
  console.log('   Run the check-supabase-tables.js script to see blog columns')
}

async function importFreeResources() {
  console.log('\n📚 Importing Free Resources...')
  
  for (const resource of freeResourcesData) {
    try {
      // Check if already exists
      const { data: existing } = await supabase
        .from('free_resources')
        .select('id')
        .eq('title', resource.title)
        .single()

      if (existing) {
        console.log(`   ⏭️  Skipped: ${resource.title} (already exists)`)
        stats.free_resources.skipped++
        continue
      }

      // Insert resource
      const { error } = await supabase
        .from('free_resources')
        .insert({
          title: resource.title,
          description: resource.description,
          resource_type: resource.resource_type,
          thumbnail_url: resource.thumbnail_url,
          file_url: resource.file_url,
          visible: resource.visible,
          created_at: resource.created_at
        })

      if (error) throw error

      console.log(`   ✅ Imported: ${resource.title}`)
      stats.free_resources.inserted++

    } catch (error) {
      console.log(`   ❌ Error: ${resource.title} - ${error.message}`)
      stats.free_resources.errors++
    }
  }
}

async function importVacancyAlerts() {
  console.log('\n💼 Importing Vacancy Alerts...')
  
  for (const vacancy of vacancyAlertsData) {
    try {
      // Check if already exists
      const { data: existing } = await supabase
        .from('vacancy_alerts')
        .select('id')
        .eq('title', vacancy.title)
        .single()

      if (existing) {
        console.log(`   ⏭️  Skipped: ${vacancy.title} (already exists)`)
        stats.vacancy_alerts.skipped++
        continue
      }

      // Insert vacancy
      const { error } = await supabase
        .from('vacancy_alerts')
        .insert({
          title: vacancy.title,
          description: vacancy.description,
          organization: vacancy.organization,
          location: vacancy.location,
          qualification: vacancy.qualification,
          notification_pdf_url: vacancy.notification_pdf_url,
          application_link: vacancy.application_link,
          last_date: vacancy.last_date,
          published: vacancy.published,
          created_at: vacancy.created_at
        })

      if (error) throw error

      console.log(`   ✅ Imported: ${vacancy.title}`)
      stats.vacancy_alerts.inserted++

    } catch (error) {
      console.log(`   ❌ Error: ${vacancy.title} - ${error.message}`)
      stats.vacancy_alerts.errors++
    }
  }
}

async function main() {
  console.log('🚀 Starting Data Import to Supabase...\n')
  console.log('='.repeat(60))

  await importBlogs()
  await importFreeResources()
  await importVacancyAlerts()

  // Print summary
  console.log('\n' + '='.repeat(60))
  console.log('📊 Import Summary')
  console.log('='.repeat(60))
  
  console.log('\n📰 Blogs:')
  console.log(`   ✅ Inserted: ${stats.blogs.inserted}`)
  console.log(`   ⏭️  Skipped:  ${stats.blogs.skipped}`)
  console.log(`   ❌ Errors:   ${stats.blogs.errors}`)
  
  console.log('\n📚 Free Resources:')
  console.log(`   ✅ Inserted: ${stats.free_resources.inserted}`)
  console.log(`   ⏭️  Skipped:  ${stats.free_resources.skipped}`)
  console.log(`   ❌ Errors:   ${stats.free_resources.errors}`)
  
  console.log('\n💼 Vacancy Alerts:')
  console.log(`   ✅ Inserted: ${stats.vacancy_alerts.inserted}`)
  console.log(`   ⏭️  Skipped:  ${stats.vacancy_alerts.skipped}`)
  console.log(`   ❌ Errors:   ${stats.vacancy_alerts.errors}`)
  
  console.log('\n' + '='.repeat(60))
  console.log('✨ Import complete!')
  console.log('\n📝 Next Steps:')
  console.log('   1. Verify data in Supabase Dashboard')
  console.log('   2. Check your website to see the imported content')
  console.log('   3. Update URLs if needed')
}

main().catch(error => {
  console.error('\n❌ Fatal error:', error)
  process.exit(1)
})
