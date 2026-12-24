/**
 * Send Password Reset Emails to Migrated Users
 * 
 * After user migration, run this script to send password reset emails
 * to all users who were migrated from MySQL
 * 
 * Usage: node send-password-resets.js
 */

import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://xchkvfqjhwciviceuvxv.supabase.co'
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhjaGt2ZnFqaHdjaXZpY2V1dnh2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU0MjkyNTcsImV4cCI6MjExMTAwNTI1N30.Z8vfGN2ShAT1vfga1VFaCf7gBrsnCCRUUk97tVTJw28'

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

async function sendPasswordResets() {
  console.log('📧 Sending Password Reset Emails to Migrated Users...\n')

  try {
    // Get all users (need admin access for this)
    const { data: { users }, error } = await supabase.auth.admin.listUsers()

    if (error) {
      console.error('❌ Error fetching users:', error.message)
      console.log('\n⚠️  This script requires Supabase Service Role Key')
      console.log('   You need to run this from Supabase Dashboard or with service role key')
      return
    }

    if (!users || users.length === 0) {
      console.log('No users found in Supabase Auth')
      return
    }

    // Filter migrated users
    const migratedUsers = users.filter(user => 
      user.user_metadata?.migrated_from_mysql === true
    )

    console.log(`Found ${users.length} total users`)
    console.log(`Found ${migratedUsers.length} migrated users\n`)

    if (migratedUsers.length === 0) {
      console.log('✅ No migrated users need password resets')
      return
    }

    let successCount = 0
    let errorCount = 0

    console.log('Sending password reset emails...\n')

    for (const user of migratedUsers) {
      try {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(
          user.email,
          {
            redirectTo: `${SUPABASE_URL.replace('.supabase.co', '')}/reset-password`
          }
        )

        if (resetError) throw resetError

        console.log(`✅ ${user.email}`)
        successCount++

        // Rate limiting
        await new Promise(resolve => setTimeout(resolve, 1000))

      } catch (error) {
        console.log(`❌ ${user.email}: ${error.message}`)
        errorCount++
      }
    }

    console.log('\n' + '='.repeat(60))
    console.log('📊 Summary')
    console.log('='.repeat(60))
    console.log(`✅ Emails sent: ${successCount}`)
    console.log(`❌ Errors: ${errorCount}`)
    console.log(`📧 Total migrated users: ${migratedUsers.length}`)

    console.log('\n📝 Next Steps:')
    console.log('   1. Users will receive password reset emails')
    console.log('   2. They need to click the link and set new password')
    console.log('   3. Monitor support requests for login issues')
    console.log('   4. Consider sending a follow-up email after 24 hours')

  } catch (error) {
    console.error('\n❌ Unexpected error:', error.message)
  }
}

// Alternative: Manual email list generation
async function generateEmailList() {
  console.log('📋 Generating Email List of Migrated Users...\n')

  try {
    const { data: { users }, error } = await supabase.auth.admin.listUsers()

    if (error) {
      console.error('❌ Error:', error.message)
      return
    }

    const migratedUsers = users.filter(user => 
      user.user_metadata?.migrated_from_mysql === true
    )

    console.log('Migrated User Emails:')
    console.log('='.repeat(60))
    migratedUsers.forEach(user => {
      console.log(user.email)
    })
    console.log('='.repeat(60))
    console.log(`Total: ${migratedUsers.length} users`)

    console.log('\n💡 You can:')
    console.log('   1. Copy these emails')
    console.log('   2. Use them in your email service (SendGrid, Mailchimp, etc.)')
    console.log('   3. Send a custom migration notification email')

  } catch (error) {
    console.error('❌ Error:', error.message)
  }
}

// Check command line arguments
const args = process.argv.slice(2)

if (args.includes('--list')) {
  generateEmailList()
} else if (args.includes('--help')) {
  console.log('Password Reset Email Tool')
  console.log('\nUsage:')
  console.log('  node send-password-resets.js          Send password reset emails')
  console.log('  node send-password-resets.js --list   Generate email list only')
  console.log('  node send-password-resets.js --help   Show this help')
} else {
  sendPasswordResets()
}
