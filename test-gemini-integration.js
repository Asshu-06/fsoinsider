/**
 * Gemini Admin API Integration - Test Script
 * 
 * This script tests the complete admin and student workflows for the Gemini API integration.
 * Run this after deployment to verify everything works correctly.
 * 
 * Prerequisites:
 * - Node.js installed
 * - npm packages: @supabase/supabase-js
 * - Valid admin and student test accounts
 * 
 * Usage:
 *   node test-gemini-integration.js
 */

import { createClient } from '@supabase/supabase-js'

// Configuration - UPDATE THESE VALUES
const SUPABASE_URL = 'YOUR_SUPABASE_URL'
const SUPABASE_ANON_KEY = 'YOUR_SUPABASE_ANON_KEY'
const ADMIN_EMAIL = 'admin@example.com'
const ADMIN_PASSWORD = 'admin_password'
const STUDENT_EMAIL = 'student@example.com'
const STUDENT_PASSWORD = 'student_password'
const TEST_API_KEY = 'AIzaSy...' // Replace with actual test API key

// Test results
const results = {
  passed: [],
  failed: [],
  warnings: []
}

function log(type, message) {
  const timestamp = new Date().toISOString()
  console.log(`[${timestamp}] [${type.toUpperCase()}] ${message}`)
  
  if (type === 'pass') results.passed.push(message)
  else if (type === 'fail') results.failed.push(message)
  else if (type === 'warn') results.warnings.push(message)
}

async function testAdminWorkflow(supabase, adminToken) {
  log('info', '========================================')
  log('info', 'TESTING ADMIN WORKFLOW')
  log('info', '========================================')
  
  // Test 1: Admin can check API key status
  log('info', 'Test 1: Admin checking API key status...')
  try {
    const { data, error } = await supabase.functions.invoke('admin-gemini', {
      body: { action: 'status' },
      headers: { Authorization: `Bearer ${adminToken}` }
    })
    
    if (error) throw error
    if (data.success && typeof data.hasKey === 'boolean') {
      log('pass', 'Admin can check API key status')
    } else {
      log('fail', 'Invalid status response structure')
    }
  } catch (error) {
    log('fail', `Admin status check failed: ${error.message}`)
  }
  
  // Test 2: Admin can verify API key
  log('info', 'Test 2: Admin verifying API key...')
  try {
    const { data, error } = await supabase.functions.invoke('admin-gemini', {
      body: { action: 'verify', apiKey: TEST_API_KEY, updateStoredStatus: false },
      headers: { Authorization: `Bearer ${adminToken}` }
    })
    
    if (error) throw error
    if (data.success && data.authenticationVerified) {
      log('pass', 'Admin can verify API key')
    } else {
      log('fail', `API key verification failed: ${data.message || 'Unknown error'}`)
    }
  } catch (error) {
    log('fail', `Admin verify failed: ${error.message}`)
  }
  
  // Test 3: Admin can save API key
  log('info', 'Test 3: Admin saving API key...')
  try {
    const { data, error } = await supabase.functions.invoke('admin-gemini', {
      body: { action: 'save', apiKey: TEST_API_KEY },
      headers: { Authorization: `Bearer ${adminToken}` }
    })
    
    if (error) throw error
    if (data.success && data.authenticationVerified) {
      log('pass', 'Admin can save API key')
    } else {
      log('fail', `API key save failed: ${data.message || 'Unknown error'}`)
    }
  } catch (error) {
    log('fail', `Admin save failed: ${error.message}`)
  }
  
  // Test 4: Verify invalid API key is rejected
  log('info', 'Test 4: Testing invalid API key rejection...')
  try {
    const { data, error } = await supabase.functions.invoke('admin-gemini', {
      body: { action: 'verify', apiKey: 'INVALID_KEY_12345', updateStoredStatus: false },
      headers: { Authorization: `Bearer ${adminToken}` }
    })
    
    if (data.error === 'INVALID_API_KEY') {
      log('pass', 'Invalid API keys are properly rejected')
    } else {
      log('warn', 'Invalid API key was not rejected as expected')
    }
  } catch (error) {
    // Expected to fail
    if (error.message.includes('invalid') || error.message.includes('401')) {
      log('pass', 'Invalid API keys are properly rejected')
    } else {
      log('warn', `Unexpected error for invalid key: ${error.message}`)
    }
  }
  
  // Test 5: Verify timeout handling
  log('info', 'Test 5: Testing timeout handling (this may take 60+ seconds)...')
  log('warn', 'Skipping timeout test - takes too long. Manual testing recommended.')
}

async function testStudentWorkflow(supabase, studentToken) {
  log('info', '========================================')
  log('info', 'TESTING STUDENT WORKFLOW')
  log('info', '========================================')
  
  // Test 6: Student CANNOT check API key status
  log('info', 'Test 6: Student attempting to check API key status (should fail)...')
  try {
    const { data, error } = await supabase.functions.invoke('admin-gemini', {
      body: { action: 'status' },
      headers: { Authorization: `Bearer ${studentToken}` }
    })
    
    if (data.error && data.error.includes('Admin access required')) {
      log('pass', 'Students are properly blocked from admin actions')
    } else {
      log('fail', 'Student was able to access admin-only action')
    }
  } catch (error) {
    if (error.message.includes('403') || error.message.includes('Admin')) {
      log('pass', 'Students are properly blocked from admin actions')
    } else {
      log('fail', `Unexpected error: ${error.message}`)
    }
  }
  
  // Test 7: Student CAN generate AI explanations
  log('info', 'Test 7: Student generating AI explanation...')
  try {
    const { data, error } = await supabase.functions.invoke('admin-gemini', {
      body: {
        action: 'generate',
        contents: [
          {
            role: 'user',
            parts: [{ text: 'What is 2+2?' }]
          }
        ],
        generationConfig: {
          maxOutputTokens: 100,
          temperature: 0.7
        }
      },
      headers: { Authorization: `Bearer ${studentToken}` }
    })
    
    if (error) throw error
    if (data.success && data.response) {
      log('pass', 'Students can generate AI explanations')
    } else {
      log('fail', `Student explanation generation failed: ${data.message || 'No response'}`)
    }
  } catch (error) {
    log('fail', `Student generate failed: ${error.message}`)
  }
  
  // Test 8: Verify student cannot save API key
  log('info', 'Test 8: Student attempting to save API key (should fail)...')
  try {
    const { data, error } = await supabase.functions.invoke('admin-gemini', {
      body: { action: 'save', apiKey: 'FAKE_KEY' },
      headers: { Authorization: `Bearer ${studentToken}` }
    })
    
    if (data.error && data.error.includes('Admin access required')) {
      log('pass', 'Students cannot save API keys')
    } else {
      log('fail', 'Student was able to save API key (security issue!)')
    }
  } catch (error) {
    if (error.message.includes('403') || error.message.includes('Admin')) {
      log('pass', 'Students cannot save API keys')
    } else {
      log('fail', `Unexpected error: ${error.message}`)
    }
  }
}

async function testDatabaseSecurity(supabase, studentToken) {
  log('info', '========================================')
  log('info', 'TESTING DATABASE SECURITY')
  log('info', '========================================')
  
  // Test 9: Student cannot directly query ai_settings
  log('info', 'Test 9: Student attempting direct database access (should fail)...')
  try {
    const { data, error } = await supabase
      .from('ai_settings')
      .select('*')
      .eq('setting_key', 'gemini_api_key')
    
    if (error || !data || data.length === 0) {
      log('pass', 'Students cannot directly access ai_settings table')
    } else {
      log('fail', 'Student can access ai_settings directly (RLS policy issue!)')
    }
  } catch (error) {
    log('pass', 'Students cannot directly access ai_settings table')
  }
}

async function testErrorHandling(supabase, adminToken) {
  log('info', '========================================')
  log('info', 'TESTING ERROR HANDLING')
  log('info', '========================================')
  
  // Test 10: Empty API key
  log('info', 'Test 10: Testing empty API key handling...')
  try {
    const { data } = await supabase.functions.invoke('admin-gemini', {
      body: { action: 'verify', apiKey: '' },
      headers: { Authorization: `Bearer ${adminToken}` }
    })
    
    if (data.error === 'API_KEY_NOT_CONFIGURED') {
      log('pass', 'Empty API keys are properly rejected')
    } else {
      log('warn', 'Empty API key handling may need improvement')
    }
  } catch (error) {
    log('warn', `Error handling empty key: ${error.message}`)
  }
  
  // Test 11: Malformed request
  log('info', 'Test 11: Testing malformed request handling...')
  try {
    const { data } = await supabase.functions.invoke('admin-gemini', {
      body: { action: 'invalid_action' },
      headers: { Authorization: `Bearer ${adminToken}` }
    })
    
    if (data.error) {
      log('pass', 'Malformed requests are properly rejected')
    } else {
      log('warn', 'Malformed request handling may need improvement')
    }
  } catch (error) {
    log('pass', 'Malformed requests are properly rejected')
  }
}

async function runTests() {
  console.log('\n')
  console.log('================================================================================')
  console.log('GEMINI ADMIN API INTEGRATION - AUTOMATED TEST SUITE')
  console.log('================================================================================')
  console.log('\n')
  
  // Initialize Supabase client
  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  
  // Login as admin
  log('info', 'Logging in as admin...')
  const { data: adminAuth, error: adminError } = await supabase.auth.signInWithPassword({
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD
  })
  
  if (adminError || !adminAuth.session) {
    log('fail', `Admin login failed: ${adminError?.message || 'No session'}`)
    return
  }
  
  const adminToken = adminAuth.session.access_token
  log('pass', 'Admin login successful')
  
  // Run admin tests
  await testAdminWorkflow(supabase, adminToken)
  
  // Logout admin
  await supabase.auth.signOut()
  
  // Login as student
  log('info', 'Logging in as student...')
  const { data: studentAuth, error: studentError } = await supabase.auth.signInWithPassword({
    email: STUDENT_EMAIL,
    password: STUDENT_PASSWORD
  })
  
  if (studentError || !studentAuth.session) {
    log('fail', `Student login failed: ${studentError?.message || 'No session'}`)
    return
  }
  
  const studentToken = studentAuth.session.access_token
  log('pass', 'Student login successful')
  
  // Run student tests
  await testStudentWorkflow(supabase, studentToken)
  await testDatabaseSecurity(supabase, studentToken)
  
  // Logout student
  await supabase.auth.signOut()
  
  // Login as admin for error handling tests
  log('info', 'Logging in as admin for error handling tests...')
  const { data: adminAuth2 } = await supabase.auth.signInWithPassword({
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD
  })
  
  await testErrorHandling(supabase, adminAuth2.session.access_token)
  
  // Print summary
  console.log('\n')
  console.log('================================================================================')
  console.log('TEST SUMMARY')
  console.log('================================================================================')
  console.log(`✓ PASSED: ${results.passed.length}`)
  console.log(`✗ FAILED: ${results.failed.length}`)
  console.log(`⚠ WARNINGS: ${results.warnings.length}`)
  console.log('================================================================================')
  
  if (results.failed.length > 0) {
    console.log('\nFailed Tests:')
    results.failed.forEach(test => console.log(`  ✗ ${test}`))
  }
  
  if (results.warnings.length > 0) {
    console.log('\nWarnings:')
    results.warnings.forEach(test => console.log(`  ⚠ ${test}`))
  }
  
  console.log('\n')
  
  // Exit with appropriate code
  process.exit(results.failed.length > 0 ? 1 : 0)
}

// Run the tests
runTests().catch(error => {
  console.error('Test suite failed:', error)
  process.exit(1)
})
