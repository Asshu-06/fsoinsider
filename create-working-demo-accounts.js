/**
 * Create Working Demo Accounts
 * Creates new accounts with passwords that Supabase will hash correctly
 */

import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

const demoAccounts = [
  {
    email: 'demo@fsoinsider.com',
    password: 'Demo@12345',
    full_name: 'Demo User',
    role: 'user'
  },
  {
    email: 'admin@fsoinsider.com', 
    password: 'Admin@12345',
    full_name: 'Admin Demo',
    role: 'admin'
  },
  {
    email: 'test@fsoinsider.com',
    password: 'Test@12345', 
    full_name: 'Test User',
    role: 'user'
  }
];

async function createDemoAccounts() {
  console.log('\n👤 CREATING WORKING DEMO ACCOUNTS\n');
  
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false }
  });

  for (const account of demoAccounts) {
    try {
      const { data, error } = await supabase.auth.admin.createUser({
        email: account.email,
        password: account.password,
        email_confirm: true,
        user_metadata: {
          full_name: account.full_name,
          role: account.role
        }
      });

      if (error && error.message.includes('already registered')) {
        console.log(`⚠️  ${account.email} - Already exists`);
      } else if (error) {
        console.log(`❌ ${account.email} - ${error.message}`);
      } else {
        // Create profile
        await supabase.from('profiles').insert({
          id: data.user.id,
          email: account.email,
          full_name: account.full_name,
          role: account.role
        });
        console.log(`✅ ${account.email} - Created successfully`);
      }
    } catch (err) {
      console.log(`❌ ${account.email} - ${err.message}`);
    }
  }

  console.log('\n✅ DEMO ACCOUNTS READY!\n');
  console.log('Login with these credentials:\n');
  demoAccounts.forEach(a => {
    console.log(`📧 Email: ${a.email}`);
    console.log(`🔑 Password: ${a.password}`);
    console.log(`👤 Role: ${a.role}\n`);
  });
}

createDemoAccounts();
