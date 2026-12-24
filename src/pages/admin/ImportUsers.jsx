import { useState } from 'react'
import { supabase } from '../../lib/supabase'
import { Loader2, Upload, CheckCircle, AlertCircle, Users, Key } from 'lucide-react'

const ImportUsers = () => {
  const [importing, setImporting] = useState(false)
  const [progress, setProgress] = useState([])
  const [stats, setStats] = useState({ success: 0, failed: 0, skipped: 0 })

  // All users from decoded-passwords.csv
  const usersToImport = [
    { email: 'codetrickz22@gmail.com', password: 'User@1234', name: 'Codetrickz' },
    { email: 'chinmoya.padhi@gmail.com', password: 'FSO@Aug2026', name: 'Chinmoya Padhi' },
    { email: 'webdeveloper030303@gmail.com', password: 'User@1234', name: 'CDZ' },
    { email: 'kalpanafoodsafety@gmail.com', password: 'FSO@Sep2026', name: 'Kalpana Yadav' },
    { email: 'manvi.singh@ie.razorpay.com', password: 'FSO@Sep2026', name: 'Manvi Manvi Singh' },
    { email: 'bhagyalata.panigrahy@gmail.com', password: 'bittu@4093', name: 'Bhagyalata' },
    { email: 'debbarmasuraj050@gmail.com', password: 'FSO@Sep2026', name: 'Suraj Debbarma' },
    { email: 'gudiyasharma7454@gmail.com', password: 'Surabhi@1313', name: 'SURABHI SHARMA' },
    { email: 'pal.ranadip62@gmail.com', password: 'FSO@Sep2026', name: 'Ranadip Pal' },
    { email: 'soniparampra23@gmail.com', password: 'Psoni@1322930#', name: 'Parampara Soni' },
    { email: 'haniyadavy490@gmail.com', password: '123@hani', name: 'Hani Yadav' },
    { email: 'vamsirambarikela44@gmail.com', password: 'FSO@Sep2026', name: 'Vamsi Krishna' },
    { email: 'pragyan.6ty9@gmail.com', password: 'FSO@Sep2026', name: 'Pragyan Mohanto' },
    { email: 'gedelaaruna15@gmail.com', password: 'FSO@Sep2026', name: 'Gedela Aruna' },
    { email: 'prernawakdikar@gmail.com', password: 'FSO@Sep2026', name: 'Prerna Wakdikar' },
    { email: 'ramyagovindsamy1698@gmail.com', password: 'FSO@Sep2026', name: 'Ramya Govindsamy' },
    { email: 'akheera30@gmail.com', password: 'FSO@Sep2026', name: 'Min Min' },
    { email: 'sharmakalit009@gmail.com', password: 'KS@k7832', name: 'Kalit' },
    { email: 'sakthivel19010@gmail.com', password: '190100', name: 'Sakthivel' },
    { email: 'satyajit10m@gmail.com', password: 'FSO@Sep2026', name: 'Satyajit Mohanty' },
    { email: 'jagritiisingh2003@gmail.com', password: 'J@griti', name: 'Jagriti' },
    { email: 'venkypuli333@gmail.com', password: 'Venky@1994', name: 'Venkateshwarlu Puli' },
    { email: 'poonammewaraacmbio98@gmail.com', password: 'FSO@Sep2026', name: 'Poonam Mewara' },
    { email: 'ravichandu2024@gmail.com', password: '9966175988', name: 'CHANDRASEKHAR' },
    { email: 'jjfut.9876@gmail.com', password: 'simran', name: 'Simran Kour' },
    { email: 'korutlakiran044@gmail.com', password: 'Narik123', name: 'Kiran' },
    { email: 'princy8122003@gmail.com', password: 'FSO@Sep2026', name: 'Princy Raj' },
  ]

  const importUser = async (user) => {
    try {
      // Check if user already exists
      const { data: existingUser } = await supabase
        .from('profiles')
        .select('email')
        .eq('email', user.email)
        .single()

      if (existingUser) {
        setProgress(prev => [...prev, `⏭️  Skipped: ${user.email} (already exists)`])
        setStats(prev => ({ ...prev, skipped: prev.skipped + 1 }))
        return { success: false, skipped: true }
      }

      // Sign up the user
      const { data: authData, error: signUpError } = await supabase.auth.signUp({
        email: user.email,
        password: user.password,
        options: {
          data: {
            full_name: user.name,
            migrated: true
          }
        }
      })

      if (signUpError) {
        // If user exists in auth but not in profiles, that's ok
        if (signUpError.message.includes('already registered')) {
          setProgress(prev => [...prev, `⏭️  Skipped: ${user.email} (already registered)`])
          setStats(prev => ({ ...prev, skipped: prev.skipped + 1 }))
          return { success: false, skipped: true }
        }
        throw signUpError
      }

      // Create or update profile
      if (authData.user) {
        const { error: profileError } = await supabase
          .from('profiles')
          .upsert({
            id: authData.user.id,
            full_name: user.name,
            email: user.email,
            role: 'user'
          }, {
            onConflict: 'id'
          })

        if (profileError && !profileError.message.includes('duplicate')) {
          throw profileError
        }
      }

      setProgress(prev => [...prev, `✅ Created: ${user.email}`])
      setStats(prev => ({ ...prev, success: prev.success + 1 }))
      return { success: true }

    } catch (error) {
      console.error(`Failed to import ${user.email}:`, error)
      setProgress(prev => [...prev, `❌ Failed: ${user.email} - ${error.message}`])
      setStats(prev => ({ ...prev, failed: prev.failed + 1 }))
      return { success: false, error: error.message }
    }
  }

  const startImport = async () => {
    setImporting(true)
    setProgress([])
    setStats({ success: 0, failed: 0, skipped: 0 })

    setProgress(['🚀 Starting user import...', ''])

    for (const user of usersToImport) {
      await importUser(user)
      // Small delay to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 200))
    }

    setProgress(prev => [
      ...prev,
      '',
      '✅ Import complete!',
      `Success: ${stats.success + 1} | Failed: ${stats.failed} | Skipped: ${stats.skipped}`
    ])
    setImporting(false)
  }

  return (
    <div className="p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex items-center gap-3 mb-4">
            <Users className="w-8 h-8 text-purple-600" />
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Import Migrated Users</h1>
              <p className="text-sm text-gray-600 mt-1">
                Import {usersToImport.length} users from your previous system with their existing passwords
              </p>
            </div>
          </div>

          {/* Info Box */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex gap-3">
              <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-blue-800">
                <p className="font-semibold mb-1">About this import:</p>
                <ul className="list-disc list-inside space-y-1 ml-2">
                  <li>Users will be created with their existing passwords</li>
                  <li>Users can login immediately without password reset</li>
                  <li>Existing users will be skipped (no duplicates)</li>
                  <li>Profile records will be created automatically</li>
                  <li>All users will have "user" role (not admin)</li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Stats */}
        {(stats.success > 0 || stats.failed > 0 || stats.skipped > 0) && (
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Success</p>
                  <p className="text-2xl font-bold text-green-600">{stats.success}</p>
                </div>
                <CheckCircle className="w-8 h-8 text-green-600" />
              </div>
            </div>
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Failed</p>
                  <p className="text-2xl font-bold text-red-600">{stats.failed}</p>
                </div>
                <AlertCircle className="w-8 h-8 text-red-600" />
              </div>
            </div>
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Skipped</p>
                  <p className="text-2xl font-bold text-gray-600">{stats.skipped}</p>
                </div>
                <Key className="w-8 h-8 text-gray-600" />
              </div>
            </div>
          </div>
        )}

        {/* Import Button */}
        {!importing && progress.length === 0 && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
            <Upload className="w-16 h-16 text-purple-600 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              Ready to import {usersToImport.length} users
            </h2>
            <p className="text-gray-600 mb-6">
              Click the button below to start the import process
            </p>
            <button
              onClick={startImport}
              className="px-8 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition font-semibold text-lg"
            >
              Start Import
            </button>
          </div>
        )}

        {/* Progress Log */}
        {progress.length > 0 && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              {importing && <Loader2 className="w-5 h-5 animate-spin text-purple-600" />}
              {!importing && <CheckCircle className="w-5 h-5 text-green-600" />}
              Import Progress
            </h2>
            
            <div className="bg-gray-50 rounded-lg p-4 font-mono text-sm space-y-1 max-h-96 overflow-y-auto">
              {progress.map((line, index) => (
                <div
                  key={index}
                  className={`${
                    line.startsWith('✅') ? 'text-green-700' :
                    line.startsWith('❌') ? 'text-red-700' :
                    line.startsWith('⏭️') ? 'text-gray-600' :
                    line.startsWith('🚀') ? 'text-purple-700 font-bold' :
                    'text-gray-700'
                  }`}
                >
                  {line || '\u00A0'}
                </div>
              ))}
            </div>

            {!importing && (
              <div className="mt-4 flex gap-3">
                <button
                  onClick={() => window.location.reload()}
                  className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition"
                >
                  Refresh Page
                </button>
                <button
                  onClick={() => window.location.href = '/admin/users'}
                  className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition"
                >
                  View Users
                </button>
              </div>
            )}
          </div>
        )}

        {/* User List Preview */}
        {!importing && progress.length === 0 && (
          <div className="mt-6 bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="font-semibold text-gray-900 mb-4">Users to Import ({usersToImport.length})</h3>
            <div className="max-h-64 overflow-y-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 sticky top-0">
                  <tr>
                    <th className="text-left p-2 font-semibold text-gray-700">Name</th>
                    <th className="text-left p-2 font-semibold text-gray-700">Email</th>
                    <th className="text-left p-2 font-semibold text-gray-700">Password</th>
                  </tr>
                </thead>
                <tbody>
                  {usersToImport.map((user, index) => (
                    <tr key={index} className="border-t border-gray-100 hover:bg-gray-50">
                      <td className="p-2">{user.name}</td>
                      <td className="p-2 text-gray-600">{user.email}</td>
                      <td className="p-2 font-mono text-xs text-gray-500">{user.password}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default ImportUsers
