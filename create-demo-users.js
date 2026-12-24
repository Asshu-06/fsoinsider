/**
 * Create Demo User Accounts
 * 
 * Creates fresh demo accounts that will work for testing
 */

import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://xchkvfqjhwciviceuvxv.supabase.co';
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

const demoUsers = [
  {
    email: 'demo@fsoinsider.com',
    password: 'Demo@12345',
    name: 'Demo User',
    role: 'user'
  },
  {
    email: 'admin@fsoinsider.com',
    password: 'Admin@12345',
    name: 'Admin Demo',
    role: 'admin'
  },
  {
    email: 'test@fsoinsider.com',
    password: 'Test@12345',
    name: 'Test User',
    role: 'user'
  },
];

async function createDemoUsers() {
  console.log('\n' + '='.repeat(80));
  console.log('👤 CREATING DEMO USER ACCOUNTS');
  console.log('='.repeat(80) + '\n');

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

  for (const user of demoUsers) {
    console.log(`\nCreating: ${user.email}`);
    
    try {
      // Create user with Supabase's native password hashing
      const { data, error } = await supabase.auth.admin.createUser({
        email: user.email,
        password: user.password, // Supabase will hash this correctly
        email_confirm: true, // Auto-verify email
        user_metadata: {
          full_name: user.name,
          role: user.role,
        },
      });

      if (error) {
        if (error.message.includes('already registered')) {
          console.log(`⚠️  SKIPPED: User already exists`);
        } else {
          console.log(`❌ FAILED: ${error.message}`);
        }
      } else {
        console.log(`✅ SUCCESS: ${user.name} created`);
        console.log(`   Email: ${user.email}`);
        console.log(`   Password: ${user.password}`);
        console.log(`   Role: ${user.role}`);
        
        // Create profile
        const { error: profileError } = await supabase
          .from('profiles')
          .insert({
            id: data.user.id,
            email: user.email,
            full_name: user.name,
            role: user.role,
          });

        if (profileError) {
          console.log(`   ⚠️  Profile creation warning: ${profileError.message}`);
        } else {
          console.log(`   ✅ Profile created`);
        }
      }
    } catch (err) {
      console.log(`❌ ERROR: ${err.message}`);
    }
  }

  console.log('\n' + '='.repeat(80));
  console.log('✅ DEMO USERS READY');
  console.log('='.repeat(80));
  console.log('\n📝 TEST THESE ACCOUNTS:\n');
  demoUsers.forEach(user => {
    console.log(`   Email: ${user.email}`);
    console.log(`   Password: ${user.password}`);
    console.log(`   Role: ${user.role}`);
    console.log('');
  });
}

createDemoUsers().catch(console.error);
