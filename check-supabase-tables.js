/**
 * Check Supabase Table Structures
 */

import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://xchkvfqjhwciviceuvxv.supabase.co'
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhjaGt2ZnFqaHdjaXZpY2V1dnh2Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc5NTQyOTI1NywiZXhwIjoyMTExMDA1MjU3fQ.WW80Qdw-zuVkgwyalgpGFh2autjiSDeCwTXMc0OwUlI'

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)

async function checkTables() {
  console.log('🔍 Checking Supabase Table Structures...\n')

  const tables = ['blogs', 'free_resources', 'vacancy_alerts']

  for (const table of tables) {
    console.log(`\n📋 Table: ${table}`)
    console.log('='.repeat(60))
    
    try {
      const { data, error } = await supabase
        .from(table)
        .select('*')
        .limit(1)

      if (error) {
        console.log(`   ❌ Error: ${error.message}`)
        continue
      }

      if (data && data.length > 0) {
        console.log('   ✅ Columns found:')
        Object.keys(data[0]).forEach(col => {
          console.log(`      - ${col}`)
        })
      } else {
        console.log('   ⚠️  Table exists but is empty')
        console.log('   Attempting to get schema from insert...')
      }

    } catch (error) {
      console.log(`   ❌ Error: ${error.message}`)
    }
  }
}

checkTables()
