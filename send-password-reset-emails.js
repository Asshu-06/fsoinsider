/**
 * Send Password Reset Emails to All Migrated Users
 * 
 * This script sends password reset emails to all users who were migrated
 * from MySQL, so they can set new passwords in Supabase.
 */

import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://xchkvfqjhwciviceuvxv.supabase.co';
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

// Options
const DRY_RUN = process.argv.includes('--dry-run');
const BATCH_SIZE = 10; // Send 10 at a time to avoid rate limits
const DELAY_BETWEEN_BATCHES = 2000; // 2 seconds

async function sendPasswordResetEmails() {
  console.log('\n' + '='.repeat(80));
  console.log('📧 SENDING PASSWORD RESET EMAILS TO MIGRATED USERS');
  console.log('='.repeat(80));
  console.log(`Mode: ${DRY_RUN ? '🧪 DRY-RUN' : '⚠️  LIVE'}\n`);

  if (!SUPABASE_SERVICE_KEY) {
    console.error('❌ ERROR: SUPABASE_SERVICE_ROLE_KEY not found in .env');
    process.exit(1);
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  try {
    // Read migration log to get list of successfully migrated users
    console.log('📖 Reading migration log...\n');
    const migrationLog = JSON.parse(readFileSync('./migration-log.json', 'utf-8'));
    
    // Get only successful migrations (not duplicates or already existed)
    const successfulUsers = migrationLog.users
      .filter(u => u.status === 'success' && !u.reason)
      .map(u => u.email);

    console.log(`Found ${successfulUsers.length} successfully migrated users\n`);

    if (DRY_RUN) {
      console.log('🧪 DRY-RUN MODE - Would send emails to:\n');
      successfulUsers.slice(0, 10).forEach((email, idx) => {
        console.log(`   ${idx + 1}. ${email}`);
      });
      console.log(`   ... and ${successfulUsers.length - 10} more users\n`);
      console.log('Run without --dry-run to actually send emails');
      return;
    }

    // Send password reset emails in batches
    let sent = 0;
    let failed = 0;

    for (let i = 0; i < successfulUsers.length; i += BATCH_SIZE) {
      const batch = successfulUsers.slice(i, i + BATCH_SIZE);
      console.log(`\nProcessing batch ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(successfulUsers.length / BATCH_SIZE)}...`);

      for (const email of batch) {
        try {
          const { error } = await supabase.auth.resetPasswordForEmail(email, {
            redirectTo: `${SUPABASE_URL.replace('.supabase.co', '')}/reset-password`,
          });

          if (error) {
            console.log(`❌ ${email}: ${error.message}`);
            failed++;
          } else {
            console.log(`✅ ${email}`);
            sent++;
          }

          // Small delay between individual sends
          await new Promise(resolve => setTimeout(resolve, 100));
        } catch (err) {
          console.log(`❌ ${email}: ${err.message}`);
          failed++;
        }
      }

      // Delay between batches to avoid rate limiting
      if (i + BATCH_SIZE < successfulUsers.length) {
        console.log(`   Waiting ${DELAY_BETWEEN_BATCHES / 1000}s before next batch...`);
        await new Promise(resolve => setTimeout(resolve, DELAY_BETWEEN_BATCHES));
      }
    }

    // Print summary
    console.log('\n' + '='.repeat(80));
    console.log('📊 EMAIL SENDING SUMMARY');
    console.log('='.repeat(80));
    console.log(`Total Users:     ${successfulUsers.length}`);
    console.log(`✅ Sent:         ${sent}`);
    console.log(`❌ Failed:       ${failed}`);
    console.log('='.repeat(80) + '\n');

    if (sent > 0) {
      console.log('✅ Password reset emails sent!');
      console.log('\n📧 Users will receive emails with instructions to reset their passwords.');
      console.log('   The reset link will redirect them to: /reset-password\n');
    }

  } catch (error) {
    console.error('\n❌ ERROR:', error.message);
    process.exit(1);
  }
}

// Show usage
if (process.argv.length === 2) {
  console.log(`
╔════════════════════════════════════════════════════════════╗
║  Send Password Reset Emails to Migrated Users            ║
╚════════════════════════════════════════════════════════════╝

USAGE:
  Dry-run (test):  node send-password-reset-emails.js --dry-run
  Live (send):     node send-password-reset-emails.js --live

WHAT THIS DOES:
  1. Reads migration-log.json to get all successfully migrated users
  2. Sends password reset email to each user via Supabase Auth
  3. Users receive email with link to set new password
  4. Users click link and are redirected to /reset-password page

REQUIREMENTS:
  - SUPABASE_SERVICE_ROLE_KEY in .env
  - migration-log.json from successful migration
  - Supabase email templates configured

NOTES:
  - Sends emails in batches of ${BATCH_SIZE} to avoid rate limits
  - ${DELAY_BETWEEN_BATCHES / 1000}s delay between batches
  - Users with Google OAuth don't need password reset
`);
  process.exit(0);
}

// Run script
sendPasswordResetEmails().catch(console.error);
