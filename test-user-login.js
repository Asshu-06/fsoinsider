/**
 * Test User Login Verification
 * 
 * This script tests if migrated users can actually log in to Supabase
 */

import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://xchkvfqjhwciviceuvxv.supabase.co';
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY;

// Test users
const testUsers = [
  { email: 'codetrickz22@gmail.com', password: 'User@1234', name: 'Codetrickz' },
  { email: 'sakthivel19010@gmail.com', password: '190100', name: 'Sakthivel' },
  { email: 'bhagyalata.panigrahy@gmail.com', password: 'bitu@4093', name: 'Bhagyalata' },
  { email: 'kalpanafoodsafety@gmail.com', password: 'FSO@Sep2026', name: 'Kalpana Yadav' },
  { email: 'webdeveloper030303@gmail.com', password: 'User@1234', name: 'CDZ' },
];

async function testLogin() {
  console.log('\n' + '='.repeat(80));
  console.log('🧪 TESTING USER LOGIN');
  console.log('='.repeat(80) + '\n');

  if (!SUPABASE_ANON_KEY) {
    console.error('❌ ERROR: VITE_SUPABASE_ANON_KEY not found in .env');
    process.exit(1);
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

  for (const user of testUsers) {
    console.log(`\nTesting: ${user.email}`);
    console.log(`Password: ${user.password}`);
    
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: user.password,
      });

      if (error) {
        console.log(`❌ FAILED: ${error.message}`);
      } else {
        console.log(`✅ SUCCESS: User ${user.name} logged in`);
        console.log(`   User ID: ${data.user.id}`);
        console.log(`   Email: ${data.user.email}`);
        
        // Sign out
        await supabase.auth.signOut();
      }
    } catch (err) {
      console.log(`❌ ERROR: ${err.message}`);
    }
  }

  console.log('\n' + '='.repeat(80));
  console.log('TEST COMPLETE');
  console.log('='.repeat(80) + '\n');
}

testLogin().catch(console.error);
