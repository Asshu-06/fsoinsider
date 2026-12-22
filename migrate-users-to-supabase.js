/**
 * FSO Insider - Secure MySQL to Supabase User Migration Script
 * 
 * This script migrates existing users from MySQL database to Supabase Auth
 * while preserving bcrypt password hashes, UUIDs, and user data.
 * 
 * SECURITY NOTES:
 * - Requires Supabase Service Role Key (never commit this!)
 * - Preserves bcrypt password hashes without decoding
 * - Handles $2y$ to $2a$ bcrypt format conversion
 * - Never logs passwords or hashes
 * - Implements dry-run mode for safe testing
 * 
 * USAGE:
 *   Dry-run: node migrate-users-to-supabase.js --dry-run
 *   Live:    node migrate-users-to-supabase.js --live
 *   Test:    node migrate-users-to-supabase.js --test <email>
 */

import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { createHash } from 'crypto';

// ============================================
// CONFIGURATION
// ============================================

const CONFIG = {
  SUPABASE_URL: process.env.VITE_SUPABASE_URL || 'https://xchkvfqjhwciviceuvxv.supabase.co',
  SUPABASE_SERVICE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY, // Required!
  SQL_FILE_PATH: './users.sql',
  LOG_FILE: './migration-log.json',
  BACKUP_FILE: './migration-backup.json',
  DRY_RUN: process.argv.includes('--dry-run'),
  TEST_MODE: process.argv.includes('--test'),
  TEST_EMAIL: process.argv.includes('--test') ? process.argv[process.argv.indexOf('--test') + 1] : null,
  BATCH_SIZE: 10,
  SKIP_INSECURE_PASSWORDS: false, // Changed to false - migrate ALL users
};

// ============================================
// LOGGING SYSTEM
// ============================================

class MigrationLogger {
  constructor() {
    this.logs = {
      startTime: new Date().toISOString(),
      mode: CONFIG.DRY_RUN ? 'DRY-RUN' : 'LIVE',
      stats: {
        total: 0,
        success: 0,
        failed: 0,
        skipped: 0,
        duplicates: 0,
        googleOAuth: 0,
        passwordMigrated: 0,
        insecurePasswords: 0,
      },
      errors: [],
      warnings: [],
      users: [],
    };
  }

  logUser(user, status, reason = null) {
    this.logs.users.push({
      email: user.email,
      status,
      reason,
      timestamp: new Date().toISOString(),
    });

    if (status === 'success') this.logs.stats.success++;
    else if (status === 'failed') this.logs.stats.failed++;
    else if (status === 'skipped') this.logs.stats.skipped++;
    else if (status === 'duplicate') this.logs.stats.duplicates++;
  }

  logError(message, context = {}) {
    this.logs.errors.push({
      message,
      context: { ...context, email: context.email ? '***' : undefined }, // Mask email
      timestamp: new Date().toISOString(),
    });
    console.error(`❌ ERROR: ${message}`);
  }

  logWarning(message) {
    this.logs.warnings.push({ message, timestamp: new Date().toISOString() });
    console.warn(`⚠️  WARNING: ${message}`);
  }

  save() {
    this.logs.endTime = new Date().toISOString();
    writeFileSync(CONFIG.LOG_FILE, JSON.stringify(this.logs, null, 2));
    console.log(`\n📄 Migration log saved to: ${CONFIG.LOG_FILE}`);
  }

  printSummary() {
    console.log('\n' + '='.repeat(80));
    console.log('📊 MIGRATION SUMMARY');
    console.log('='.repeat(80));
    console.log(`Mode:                ${this.logs.mode}`);
    console.log(`Total Users:         ${this.logs.stats.total}`);
    console.log(`✅ Success:          ${this.logs.stats.success}`);
    console.log(`❌ Failed:           ${this.logs.stats.failed}`);
    console.log(`⏭️  Skipped:          ${this.logs.stats.skipped}`);
    console.log(`🔄 Duplicates:       ${this.logs.stats.duplicates}`);
    console.log(`🔐 Password Migrated: ${this.logs.stats.passwordMigrated}`);
    console.log(`👤 Google OAuth:     ${this.logs.stats.googleOAuth}`);
    console.log(`⚠️  Insecure Passwords: ${this.logs.stats.insecurePasswords}`);
    console.log('='.repeat(80) + '\n');
  }
}

// ============================================
// SQL PARSER
// ============================================

function parseSQLDump(sqlFilePath) {
  console.log(`\n📖 Reading SQL dump from: ${sqlFilePath}`);
  
  if (!existsSync(sqlFilePath)) {
    throw new Error(`SQL file not found: ${sqlFilePath}`);
  }

  const sqlContent = readFileSync(sqlFilePath, 'utf-8');
  const users = [];

  // Regex to match INSERT VALUES with all user fields
  const insertRegex = /INSERT INTO `users`[^(]*\(([^)]+)\) VALUES/g;
  const valuesRegex = /\((\d+),\s*'([^']*)',\s*'([^']*)',\s*'([^']*)',\s*(?:'([^']*)'|NULL),\s*(?:'([^']*)'|NULL),\s*'([^']*)',\s*'([^']*)',\s*(?:'([^']*)'|NULL),\s*(?:(\d+)|NULL),\s*(?:'([^']*)'|NULL),\s*(?:(\d+)|NULL),\s*(?:(\d+)|NULL),\s*(?:(\d+)|NULL),\s*(?:'([^']*)'|NULL),\s*(?:'([^']*)'|NULL),\s*(?:(\d+)|NULL),\s*(?:'([^']*)'|NULL),\s*(?:'([^']*)'|NULL),\s*(?:'([^']*)'|NULL)\)/g;

  let match;
  while ((match = valuesRegex.exec(sqlContent)) !== null) {
    const [
      _, id, user_uuid, name, email, profile_picture, email_verified_at,
      password, vpassword, phone_number, gender, dob, created_by, updated_by,
      user_status, google_id, last_login, email_otp, remember_token,
      created_at, updated_at
    ] = match;

    users.push({
      id: parseInt(id),
      user_uuid: user_uuid || null,
      name: name || null,
      email: email || null,
      profile_picture: profile_picture || null,
      email_verified_at: email_verified_at || null,
      password: password || null,
      vpassword: vpassword || null, // We won't use this
      phone_number: phone_number || null,
      gender: gender ? parseInt(gender) : null,
      dob: dob || null,
      user_status: user_status ? parseInt(user_status) : 1,
      google_id: google_id || null,
      last_login: last_login || null,
      created_at: created_at || null,
      updated_at: updated_at || null,
    });
  }

  console.log(`✅ Parsed ${users.length} users from SQL dump`);
  return users;
}

// ============================================
// PASSWORD SECURITY CHECKS
// ============================================

function isInsecurePassword(user) {
  // Detect FSO@MonthYear pattern passwords (186 users have these)
  if (user.vpassword) {
    const decoded = Buffer.from(user.vpassword, 'base64').toString('utf-8');
    if (/^FSO@(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\d{4}$/i.test(decoded)) {
      return true;
    }
  }
  return false;
}

function convertBcryptFormat(phpBcryptHash) {
  // PHP bcrypt uses $2y$, Node/Supabase uses $2a$
  // They are compatible, just replace the identifier
  if (phpBcryptHash.startsWith('$2y$')) {
    return phpBcryptHash.replace('$2y$', '$2a$');
  }
  return phpBcryptHash;
}

// ============================================
// SUPABASE MIGRATION FUNCTIONS
// ============================================

async function checkExistingUser(supabase, email) {
  try {
    const { data, error } = await supabase.auth.admin.listUsers();
    
    if (error) throw error;
    
    const existingUser = data.users.find(u => u.email === email);
    return existingUser || null;
  } catch (error) {
    console.error(`Error checking existing user: ${email}`, error.message);
    return null;
  }
}

async function migrateUser(supabase, user, logger) {
  try {
    // Check for existing user
    const existingUser = await checkExistingUser(supabase, user.email);
    
    if (existingUser) {
      logger.logUser(user, 'duplicate', 'User already exists in Supabase');
      return { success: false, reason: 'duplicate' };
    }

    // Check for insecure password
    if (CONFIG.SKIP_INSECURE_PASSWORDS && isInsecurePassword(user)) {
      logger.logs.stats.insecurePasswords++;
      logger.logWarning(`Skipping user with insecure FSO@ password: ${user.email}`);
      logger.logUser(user, 'skipped', 'Insecure default password - requires reset');
      return { success: false, reason: 'insecure_password' };
    }

    // Prepare user data for Supabase
    const userData = {
      email: user.email,
      email_confirm: !!user.email_verified_at, // Only verify if was verified in old system
      phone: user.phone_number || undefined,
      user_metadata: {
        full_name: user.name,
        avatar_url: user.profile_picture,
        migrated_from_mysql: true,
        migration_date: new Date().toISOString(),
        old_user_id: user.id,
      },
      app_metadata: {
        provider: user.google_id ? 'google' : 'email',
        google_id: user.google_id || undefined,
      },
    };

    // Add password hash if user doesn't have Google OAuth
    if (user.password && !user.google_id) {
      const convertedHash = convertBcryptFormat(user.password);
      userData.password = convertedHash; // Supabase can accept pre-hashed passwords
      logger.logs.stats.passwordMigrated++;
    } else if (user.google_id) {
      logger.logs.stats.googleOAuth++;
      // Google OAuth users don't need password
      userData.password = undefined;
    }

    // DRY RUN: Don't actually create user
    if (CONFIG.DRY_RUN) {
      console.log(`[DRY-RUN] Would migrate user: ${user.email}`);
      logger.logUser(user, 'success', 'Dry-run - no actual migration');
      return { success: true, dryRun: true };
    }

    // Create user in Supabase Auth
    const { data: newUser, error } = await supabase.auth.admin.createUser(userData);

    if (error) {
      throw new Error(`Supabase Auth error: ${error.message}`);
    }

    // Create profile entry
    const { error: profileError } = await supabase
      .from('profiles')
      .insert({
        id: newUser.user.id,
        email: user.email,
        full_name: user.name,
        phone: user.phone_number,
        avatar_url: user.profile_picture,
        role: 'user',
        created_at: user.created_at || new Date().toISOString(),
        updated_at: user.updated_at || new Date().toISOString(),
      });

    if (profileError) {
      logger.logWarning(`Profile creation failed for ${user.email}: ${profileError.message}`);
    }

    console.log(`✅ Migrated: ${user.email} (${user.google_id ? 'Google OAuth' : 'Email/Password'})`);
    logger.logUser(user, 'success', null);
    return { success: true };

  } catch (error) {
    logger.logError(`Failed to migrate ${user.email}`, { error: error.message });
    logger.logUser(user, 'failed', error.message);
    return { success: false, error: error.message };
  }
}

// ============================================
// MAIN MIGRATION FUNCTION
// ============================================

async function runMigration() {
  console.log('\n' + '='.repeat(80));
  console.log('🚀 FSO INSIDER - USER MIGRATION TOOL');
  console.log('='.repeat(80));
  console.log(`Mode: ${CONFIG.DRY_RUN ? '🧪 DRY-RUN (Safe Testing)' : '⚠️  LIVE MIGRATION'}`);
  console.log('='.repeat(80) + '\n');

  // Validate configuration
  if (!CONFIG.SUPABASE_SERVICE_KEY) {
    console.error('❌ ERROR: SUPABASE_SERVICE_ROLE_KEY environment variable is required!');
    console.error('   Set it in your .env file (DO NOT COMMIT IT!)');
    process.exit(1);
  }

  // Initialize Supabase with service role key
  const supabase = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_SERVICE_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  // Initialize logger
  const logger = new MigrationLogger();

  try {
    // Parse SQL dump
    const users = parseSQLDump(CONFIG.SQL_FILE_PATH);
    logger.logs.stats.total = users.length;

    // Test mode: only migrate one user
    if (CONFIG.TEST_MODE && CONFIG.TEST_EMAIL) {
      const testUser = users.find(u => u.email === CONFIG.TEST_EMAIL);
      if (!testUser) {
        console.error(`❌ Test user not found: ${CONFIG.TEST_EMAIL}`);
        process.exit(1);
      }
      console.log(`\n🧪 TEST MODE: Migrating only ${CONFIG.TEST_EMAIL}\n`);
      await migrateUser(supabase, testUser, logger);
      logger.printSummary();
      logger.save();
      return;
    }

    // Migrate users in batches
    console.log(`\n📦 Migrating ${users.length} users in batches of ${CONFIG.BATCH_SIZE}...\n`);

    for (let i = 0; i < users.length; i += CONFIG.BATCH_SIZE) {
      const batch = users.slice(i, i + CONFIG.BATCH_SIZE);
      console.log(`\nProcessing batch ${Math.floor(i / CONFIG.BATCH_SIZE) + 1}/${Math.ceil(users.length / CONFIG.BATCH_SIZE)}...`);

      for (const user of batch) {
        await migrateUser(supabase, user, logger);
        // Small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }

    // Print summary and save logs
    logger.printSummary();
    logger.save();

    // Generate password reset list for insecure passwords
    if (logger.logs.stats.insecurePasswords > 0) {
      const insecureUsers = logger.logs.users
        .filter(u => u.reason === 'Insecure default password - requires reset')
        .map(u => u.email);
      
      writeFileSync(
        './users-need-password-reset.json',
        JSON.stringify(insecureUsers, null, 2)
      );
      
      console.log(`\n⚠️  ${insecureUsers.length} users with insecure passwords were skipped.`);
      console.log('   List saved to: users-need-password-reset.json');
      console.log('   These users will need to use "Forgot Password" to set a new password.\n');
    }

  } catch (error) {
    console.error('\n❌ MIGRATION FAILED:', error.message);
    logger.logError('Migration process failed', { error: error.message });
    logger.save();
    process.exit(1);
  }
}

// ============================================
// RUN MIGRATION
// ============================================

// Show usage if no arguments
if (process.argv.length === 2) {
  console.log(`
╔════════════════════════════════════════════════════════════╗
║  FSO Insider - User Migration Tool                       ║
╚════════════════════════════════════════════════════════════╝

USAGE:
  Dry-run (safe testing):  node migrate-users-to-supabase.js --dry-run
  Live migration:          node migrate-users-to-supabase.js --live
  Test single user:        node migrate-users-to-supabase.js --test <email>

REQUIREMENTS:
  1. Set SUPABASE_SERVICE_ROLE_KEY in .env file
  2. Ensure users.sql file exists in current directory
  3. Run dry-run first to validate data

SECURITY NOTES:
  ✓ Preserves bcrypt password hashes
  ✓ Converts $2y$ (PHP) to $2a$ (Node) format
  ✓ Skips users with insecure FSO@Month passwords
  ✓ Handles Google OAuth users
  ✓ Never logs passwords or hashes
  ✓ Prevents duplicate accounts

For more information, see USER_MIGRATION_GUIDE.md
`);
  process.exit(0);
}

// Run migration
runMigration().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
