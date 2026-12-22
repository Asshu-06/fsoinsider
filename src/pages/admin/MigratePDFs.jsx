import { useState } from 'react'
import { supabase } from '../../lib/supabase'
import { Loader2, CheckCircle, AlertCircle, Upload } from 'lucide-react'

const MigratePDFs = () => {
  const [migrating, setMigrating] = useState(false)
  const [progress, setProgress] = useState([])
  const [complete, setComplete] = useState(false)
  const [error, setError] = useState(null)

  const startMigration = async () => {
    setMigrating(true)
    setProgress([])
    setComplete(false)
    setError(null)

    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        throw new Error('Not logged in')
      }

      let page = 0
      let done = false
      let totalMigrated = 0
      let totalFailed = 0

      while (!done) {
        setProgress(prev => [...prev, `Migrating batch ${page + 1}...`])

        const response = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/protected-ebook-pdf`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${session.access_token}`
            },
            body: JSON.stringify({
              action: 'migrate',
              page: page
            })
          }
        )

        if (!response.ok) {
          const errorText = await response.text()
          throw new Error(`Migration failed: ${errorText}`)
        }

        const result = await response.json()
        
        if (result.error) {
          throw new Error(result.error)
        }

        totalMigrated += result.migratedFiles || 0
        totalFailed += result.failedFiles || 0

        setProgress(prev => [
          ...prev,
          `✅ Batch ${page + 1}: Migrated ${result.migratedFiles} files in ${result.migratedBooks} books, ${result.failedFiles} failed`
        ])

        if (result.done) {
          done = true
          setProgress(prev => [
            ...prev,
            '',
            `🎉 Migration Complete!`,
            `Total migrated: ${totalMigrated} files`,
            totalFailed > 0 ? `⚠️ Failed: ${totalFailed} files` : '✅ No failures'
          ])
          setComplete(true)
        } else {
          page = result.nextPage
        }
      }
    } catch (err) {
      console.error('Migration error:', err)
      setError(err.message)
      setProgress(prev => [...prev, `❌ Error: ${err.message}`])
    } finally {
      setMigrating(false)
    }
  }

  return (
    <div className="p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex items-center gap-3 mb-4">
            <Upload className="w-8 h-8 text-purple-600" />
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Migrate PDFs to Private Storage</h1>
              <p className="text-sm text-gray-600 mt-1">
                Move e-book PDFs from public storage to private storage for password protection
              </p>
            </div>
          </div>

          {/* Warning */}
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <div className="flex gap-3">
              <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-yellow-800">
                <p className="font-semibold mb-1">Before starting migration:</p>
                <ul className="list-disc list-inside space-y-1 ml-2">
                  <li>Ensure the <code className="bg-yellow-100 px-1 rounded">ebook-pdfs</code> bucket exists and is private</li>
                  <li>This process copies PDFs to private storage and updates database records</li>
                  <li>Original public PDFs will remain until you clean them up</li>
                  <li>Migration runs in batches of 3 ebooks at a time</li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Migration Button */}
        {!migrating && !complete && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 text-center">
            <button
              onClick={startMigration}
              className="px-8 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition font-semibold text-lg"
            >
              Start Migration
            </button>
          </div>
        )}

        {/* Progress Log */}
        {progress.length > 0 && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              {migrating && <Loader2 className="w-5 h-5 animate-spin text-purple-600" />}
              {complete && <CheckCircle className="w-5 h-5 text-green-600" />}
              Migration Progress
            </h2>
            
            <div className="bg-gray-50 rounded-lg p-4 font-mono text-sm space-y-1 max-h-96 overflow-y-auto">
              {progress.map((line, index) => (
                <div
                  key={index}
                  className={`${
                    line.startsWith('✅') ? 'text-green-700' :
                    line.startsWith('❌') ? 'text-red-700' :
                    line.startsWith('⚠️') ? 'text-yellow-700' :
                    line.startsWith('🎉') ? 'text-purple-700 font-bold' :
                    'text-gray-700'
                  }`}
                >
                  {line || '\u00A0'}
                </div>
              ))}
            </div>

            {error && (
              <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm text-red-800 font-semibold">Error occurred:</p>
                <p className="text-sm text-red-700 mt-1">{error}</p>
              </div>
            )}

            {complete && (
              <div className="mt-4 flex gap-3">
                <button
                  onClick={() => window.location.reload()}
                  className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition"
                >
                  Refresh Page
                </button>
                <button
                  onClick={() => window.location.href = '/my-books'}
                  className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition"
                >
                  Test Downloads
                </button>
              </div>
            )}
          </div>
        )}

        {/* Instructions */}
        <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h3 className="font-semibold text-blue-900 mb-2">After Migration:</h3>
          <ol className="list-decimal list-inside space-y-1 text-sm text-blue-800">
            <li>Test downloading e-books from "My Books" page</li>
            <li>Verify PDFs require password to open</li>
            <li>Check that watermarks appear correctly</li>
            <li>(Optional) Clean up old public PDFs using the cleanup function</li>
          </ol>
        </div>
      </div>
    </div>
  )
}

export default MigratePDFs
