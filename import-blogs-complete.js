/**
 * Import All Blogs from SQL Data to Supabase
 */

import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://xchkvfqjhwciviceuvxv.supabase.co'
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhjaGt2ZnFqaHdjaXZpY2V1dnh2Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc5NTQyOTI1NywiZXhwIjoyMTExMDA1MjU3fQ.WW80Qdw-zuVkgwyalgpGFh2autjiSDeCwTXMc0OwUlI'

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)

const stats = {
  inserted: 0,
  skipped: 0,
  errors: 0
}

// Blog posts data from your SQL database
const blogsData = [
  {
    title: 'FSSAI on Identical Flavours in Alcoholic Beverages: Rules, Labelling & Enforcement',
    description: 'The Food Safety and Standards Authority of India (FSSAI) has clarified its regulatory position on the use of identical or characteristic flavours in alcoholic beverages.',
    content: `<p>The Food Safety and Standards Authority of India (FSSAI) has clarified its regulatory position on the use of <strong>identical or characteristic flavours in alcoholic beverages</strong>, following reports of enforcement action against certain alcoholic beverage manufacturers.</p>

<p>The clarification is important because it does <strong>not</strong> mean that the use of all flavouring substances in alcoholic beverages is prohibited. Rather, the regulatory concern relates specifically to the use of a flavour that is intended to recreate the characteristic flavour of the very alcoholic beverage being represented as a standard product.</p>

<h2>Why is this an issue?</h2>

<p>The characteristic sensory profile of an alcoholic beverage can result from several factors, including its raw materials, fermentation, yeast activity, distillation, maturation and other recognized manufacturing processes.</p>

<p>According to FSSAI's clarification, certain products were found to be manufactured substantially using neutral or extra-neutral spirit and subsequently supplemented with external flavours intended to recreate the characteristic aroma and taste associated with standardized products.</p>

<h2>Key Regulatory Takeaway</h2>

<p>The most important takeaway is that <strong>FSSAI has not announced a blanket prohibition on flavouring substances in alcoholic beverages.</strong></p>

<p>The regulatory focus is on compliance with applicable product standards, accurate declaration of the true nature of the product, and prevention of misleading or deceptive labelling.</p>`,
    featured_image_url: 'uploads/2026/08/351e011b-be00-48d9-995d-e18584d3f577.png',
    published: true,
    created_at: new Date('2026-08-23').toISOString()
  },
  {
    title: 'Tukaram Mundhe\'s Food Safety Crackdown: Strong Enforcement or Overreach?',
    description: 'Analysis of Maharashtra FDA Commissioner Tukaram Mundhe\'s food safety enforcement drive and its impact on the food industry.',
    content: `<p>Tukaram Mundhe is back in the spotlight. But this time, the discussion is not about a routine administrative posting. It is his current role as the <strong>Commissioner of Maharashtra Food and Drug Administration (FDA)</strong> and the highly visible food-safety enforcement drive being carried out across the state.</p>

<p>Since taking charge, his administration has intensified inspections of restaurants, food businesses, government canteens, warehouses and online food-delivery infrastructure. The campaign has attracted public attention because several well-known establishments and major food businesses have faced regulatory action.</p>

<h2>Why is Tukaram Mundhe in the news?</h2>

<p>The Maharashtra FDA has been conducting intensive food-safety inspections across the state, with particular attention to hygiene, food handling, storage, pest control, licensing and other regulatory requirements.</p>

<p>On <strong>13 August 2026</strong>, the Maharashtra FDA inspected <strong>86 establishments</strong> involved in storing, selling or delivering food through online platforms. The drive resulted in <strong>60 improvement notices, suspension of 14 food-business licences and temporary stoppage of operations at one establishment</strong>.</p>

<h2>What are the positive aspects of this approach?</h2>

<h3>1. Stronger deterrence</h3>
<p>Visible enforcement can create a deterrent effect. When businesses know that inspections may result in notices, licence suspension or other regulatory action where violations are established, compliance is less likely to be treated as optional.</p>

<h3>2. Greater public awareness</h3>
<p>The current campaign has also brought food safety into everyday conversations. Consumers are increasingly discussing questions about restaurant licensing, kitchen hygiene, food storage, and cold chain maintenance.</p>`,
    featured_image_url: null,
    published: true,
    created_at: new Date('2026-08-23').toISOString()
  },
  {
    title: 'Fostering Student Growth through Mindful Mentoring',
    description: 'Lorem ipsum dolor sit amet consectur adipisicing elit, sed do eiusmod tempor inc idid unt ut labore et dolore magna aliqua enim ad minim veniam.',
    content: `<p>Lorem ipsum dolor sit amet consectur adipisicing elit, sed do eiusmod tempor inc idid unt ut labore et dolore magna aliqua enim ad minim veniam, quis nostrud exerec tation ullamco laboris nis aliquip commodo consequat duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur enim ipsam.</p>

<p>Lorem ipsum dolor sit amet consectur adipisicing elit, sed do eiusmod tempor inc idid unt ut labore et dolore magna aliqua enim ad minim veniam, quis nostrud exerec tation ullamco laboris nis aliquip commodo consequat duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur enim ipsam.</p>

<h3>Where Does it Come From Template</h3>

<ul>
  <li>Tempus imperdiet nulla malesuada pellentesque elit eget gravida cum sociis</li>
  <li>Neque sodales ut etiam sit amet nisl purus non tellus orci ac auctor</li>
  <li>Tristique nulla aliquet enim tortor at auctor urna. Sit amet aliquam id diam maer</li>
  <li>Tempus imperdiet nulla malesuada pellentesque elit eget gravida cum sociis</li>
</ul>`,
    featured_image_url: 'uploads/2026/08/0f35fef9-7984-4bc6-9a7c-c03f09e784d3.webp',
    published: false, // This one was inactive in your SQL (blog_status = 0)
    created_at: new Date('2026-08-12').toISOString()
  }
]

async function importBlogs() {
  console.log('🚀 Starting Blog Import to Supabase...\n')
  console.log('='.repeat(60))
  console.log(`\n📰 Importing ${blogsData.length} Blog Posts...\n`)
  
  for (let i = 0; i < blogsData.length; i++) {
    const blog = blogsData[i]
    
    try {
      console.log(`[${i + 1}/${blogsData.length}] ${blog.title}`)
      
      // Check if already exists
      const { data: existing } = await supabase
        .from('blogs')
        .select('id')
        .eq('title', blog.title)
        .single()

      if (existing) {
        console.log(`   ⏭️  Already exists, skipping...\n`)
        stats.skipped++
        continue
      }

      // Insert blog
      const { error } = await supabase
        .from('blogs')
        .insert({
          title: blog.title,
          description: blog.description,
          content: blog.content,
          featured_image_url: blog.featured_image_url,
          published: blog.published,
          created_at: blog.created_at
        })

      if (error) throw error

      console.log(`   ✅ Successfully imported!\n`)
      stats.inserted++

    } catch (error) {
      console.log(`   ❌ Error: ${error.message}\n`)
      stats.errors++
    }
  }

  // Print summary
  console.log('='.repeat(60))
  console.log('📊 Import Summary')
  console.log('='.repeat(60))
  console.log(`✅ Inserted: ${stats.inserted}`)
  console.log(`⏭️  Skipped:  ${stats.skipped}`)
  console.log(`❌ Errors:   ${stats.errors}`)
  console.log('='.repeat(60))

  if (stats.inserted > 0) {
    console.log('\n✨ Import complete!')
    console.log('\n📝 Next Steps:')
    console.log('   1. Visit http://localhost:5173')
    console.log('   2. Check your blogs page')
    console.log('   3. Verify images are displaying correctly')
  }
}

importBlogs().catch(error => {
  console.error('\n❌ Fatal error:', error)
  process.exit(1)
})
