/**
 * User Migration Script with Decoded Passwords
 * 
 * This script:
 * 1. Reads users from users.sql
 * 2. Decodes their vpassword (base64)
 * 3. Creates Supabase Auth users with those passwords
 * 4. Creates profile records
 * 
 * IMPORTANT: Run this ONCE to avoid duplicate users
 */

import { createClient } from '@supabase/supabase-js'
import fs from 'fs'

const SUPABASE_URL = process.env.VITE_SUPABASE_URL
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY // You'll need this

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
  console.error('❌ Missing environment variables!')
  console.error('Required: VITE_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY')
  process.exit(1)
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})

// Sample users from your SQL file (extract these)
const users = [
  {
    uuid: '86cff0c5-fa74-47a3-9b22-e98a53ef13be',
    name: 'Codetrickz',
    email: 'codetrickz22@gmail.com',
    vpassword: 'VXNlckAxMjM0' // Base64 encoded
  },
  {
    uuid: '7b0c3836-fe6e-4e5e-af38-962979f29832',
    name: 'chinmoya padhi',
    email: 'chinmoya.padhi@gmail.com',
    vpassword: 'RlNPQEF1ZzIwMjY='
  },
  // Add more users here...
]

function decodePassword(base64Password) {
  try {
    return Buffer.from(base64Password, 'base64').toString('utf-8')
  } catch (error) {
    console.error('Failed to decode password:', error)
    return null
  }
}

async function migrateUser(user) {
  try {
    const decodedPassword = decodePassword(user.vpassword)
    
    if (!decodedPassword) {
      console.log(`⚠️  Skipping ${user.email} - couldn't decode password`)
      return { success: false, email: user.email, error: 'Password decode failed' }
    }

    // Create auth user with specific UUID
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: user.email,
      password: decodedPassword,
      email_confirm: true, // Auto-confirm email
      user_metadata: {
        full_name: user.name,
        migrated: true,
        original_uuid: user.uuid
      }
    })

    if (authError) {
      console.log(`❌ Failed to create auth user: ${user.email}`)
      console.log(`   Error: ${authError.message}`)
      return { success: false, email: user.email, error: authError.message }
    }

    // Create profile
    const { error: profileError } = await supabase
      .from('profiles')
      .insert({
        id: authData.user.id,
        full_name: user.name,
        email: user.email,
        role: 'user'
      })

    if (profileError) {
      console.log(`⚠️  Auth created but profile failed: ${user.email}`)
      console.log(`   Error: ${profileError.message}`)
      return { success: 'partial', email: user.email, authId: authData.user.id }
    }

    console.log(`✅ Migrated: ${user.email} (Password: ${decodedPassword.substring(0, 3)}***)`)
    return { 
      success: true, 
      email: user.email, 
      authId: authData.user.id,
      password: decodedPassword // Store temporarily to send to users
    }

  } catch (error) {
    console.log(`❌ Error migrating ${user.email}:`, error.message)
    return { success: false, email: user.email, error: error.message }
  }
}

async function main() {
  console.log('🚀 Starting user migration...\n')
  console.log(`Total users to migrate: ${users.length}\n`)

  const results = []
  let successCount = 0
  let failCount = 0

  for (const user of users) {
    const result = await migrateUser(user)
    results.push(result)
    
    if (result.success === true) {
      successCount++
    } else {
      failCount++
    }

    // Small delay to avoid rate limiting
    await new Promise(resolve => setTimeout(resolve, 100))
  }

  console.log('\n' + '='.repeat(50))
  console.log('📊 Migration Summary:')
  console.log('='.repeat(50))
  console.log(`✅ Success: ${successCount}`)
  console.log(`❌ Failed: ${failCount}`)
  console.log(`📝 Total: ${users.length}`)
  
  // Save results to file
  fs.writeFileSync(
    'migration-results.json',
    JSON.stringify(results, null, 2)
  )
  console.log('\n📄 Detailed results saved to: migration-results.json')
  
  // Create CSV for users to reference their passwords
  const csvLines = ['Email,Password,Status']
  results.forEach(r => {
    if (r.success) {
      csvLines.push(`${r.email},${r.password},Migrated`)
    }
  })
  fs.writeFileSync('user-passwords.csv', csvLines.join('\n'))
  console.log('📄 User passwords saved to: user-passwords.csv')
  console.log('\n⚠️  IMPORTANT: Send user-passwords.csv to users securely or trigger password reset emails!')
}

main()
