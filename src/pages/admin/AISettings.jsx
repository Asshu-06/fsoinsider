import { useState, useEffect } from 'react'
import { Key, CheckCircle, XCircle, AlertTriangle, Loader2, Eye, EyeOff, RefreshCw } from 'lucide-react'
import { 
  saveGeminiAPIKey, 
  verifyGeminiAPIKey, 
  getAPIKeyStatus 
} from '../../utils/geminiAPI'
import { showToast } from '../../utils/toast'
import { alertSuccess, confirmDialog } from '../../utils/modal'

const AISettings = () => {
  const [apiKey, setApiKey] = useState('')
  const [showKey, setShowKey] = useState(false)
  const [loading, setLoading] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [status, setStatus] = useState({
    hasKey: false,
    status: 'not_configured',
    lastVerified: null,
    lastUpdated: null
  })

  useEffect(() => {
    loadStatus()
  }, [])

  const loadStatus = async () => {
    setLoading(true)
    const result = await getAPIKeyStatus()
    if (result.success) {
      setStatus(result)
    }
    setLoading(false)
  }

  const handleSaveAndVerify = async () => {
    if (!apiKey.trim()) {
      showToast.error('Please enter an API key')
      return
    }

    // Basic validation - just check that it's not empty and has reasonable length
    if (apiKey.length < 20) {
      showToast.error('API key appears to be too short. Please check and try again.')
      return
    }

    setVerifying(true)

    try {
      // First verify the key
      const verifyResult = await verifyGeminiAPIKey(apiKey, { updateStoredStatus: false })
      
      if (!verifyResult.success) {
        if (verifyResult.error === 'SERVICE_UNAVAILABLE') {
          const saveResult = await saveGeminiAPIKey(apiKey, 'inactive')
          if (!saveResult.success) {
            showToast.error('Failed to save API key: ' + saveResult.error)
            return
          }

          setApiKey('')
          setShowKey(false)
          showToast.warning('API key was saved securely, but Google could not verify it right now. Use “Test Current Key” to verify it later.')
          await loadStatus()
          return
        } else if (verifyResult.error === 'QUOTA_EXCEEDED') {
          showToast.error('This API key has exceeded its quota. Please use a different key.')
        } else if (verifyResult.error === 'INVALID_API_KEY') {
          showToast.error('This API key is invalid or expired.')
        } else {
          showToast.error(verifyResult.message || 'Failed to verify API key')
        }
        setVerifying(false)
        return
      }

      // Save the key
      const saveResult = await saveGeminiAPIKey(apiKey)
      
      if (!saveResult.success) {
        showToast.error('Failed to save API key: ' + saveResult.error)
        setVerifying(false)
        return
      }

      // Success!
      await alertSuccess(
        'Admin Gemini API key has been verified and saved successfully! All users can now access AI-powered explanations.',
        'API Key Saved'
      )
      
      setApiKey('')
      setShowKey(false)
      await loadStatus()
      
    } catch (error) {
      console.error('Error:', error)
      showToast.error('An error occurred while saving the API key')
    } finally {
      setVerifying(false)
    }
  }

  const handleTestExistingKey = async () => {
    setVerifying(true)
    
    const result = await verifyGeminiAPIKey()
    
    if (result.success) {
      await alertSuccess('API key is active and working correctly!', 'Verification Successful')
      await loadStatus()
    } else {
      if (result.error === 'QUOTA_EXCEEDED') {
        showToast.error('API quota exceeded. Please add a new API key.')
      } else if (result.error === 'INVALID_API_KEY') {
        showToast.error('API key is invalid. Please update with a new key.')
      } else {
        showToast.error(result.message || 'Verification failed')
      }
      await loadStatus()
    }
    
    setVerifying(false)
  }

  const getStatusBadge = () => {
    switch (status.status) {
      case 'active':
        return (
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-green-100 text-green-800 rounded-lg">
            <CheckCircle className="w-5 h-5" />
            <span className="font-semibold">Active & Working</span>
          </div>
        )
      case 'quota_exceeded':
        return (
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-red-100 text-red-800 rounded-lg">
            <XCircle className="w-5 h-5" />
            <span className="font-semibold">Quota Exceeded</span>
          </div>
        )
      case 'inactive':
        return (
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-yellow-100 text-yellow-800 rounded-lg">
            <AlertTriangle className="w-5 h-5" />
            <span className="font-semibold">Saved — verification pending</span>
          </div>
        )
      case 'invalid':
        return (
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-orange-100 text-orange-800 rounded-lg">
            <AlertTriangle className="w-5 h-5" />
            <span className="font-semibold">Invalid Key</span>
          </div>
        )
      default:
        return (
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-800 rounded-lg">
            <AlertTriangle className="w-5 h-5" />
            <span className="font-semibold">Not Configured</span>
          </div>
        )
    }
  }

  const formatDate = (dateString) => {
    if (!dateString) return 'Never'
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">API Settings</h1>
        <p className="text-gray-600">
          Configure the admin API key for platform-wide AI features (question explanations and solutions)
        </p>
      </div>

      {/* Current Status Card */}
      <div className="bg-white rounded-xl shadow-md p-6 mb-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
          <Key className="w-6 h-6 text-purple-600" />
          Current Admin API Key Status
        </h2>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-gray-700 font-medium">Status:</span>
            {getStatusBadge()}
          </div>

          {status.hasKey && (
            <>
              <div className="flex items-center justify-between">
                <span className="text-gray-700 font-medium">Last Verified:</span>
                <span className="text-gray-600">{formatDate(status.lastVerified)}</span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-gray-700 font-medium">Last Updated:</span>
                <span className="text-gray-600">{formatDate(status.lastUpdated)}</span>
              </div>

              <div className="pt-4 border-t">
                <button
                  onClick={handleTestExistingKey}
                  disabled={verifying}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
                >
                  {verifying ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Testing...
                    </>
                  ) : (
                    <>
                      <RefreshCw className="w-4 h-4" />
                      Test Current Key
                    </>
                  )}
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Add/Update API Key Card */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-2">
          {status.hasKey ? 'Update Admin API Key' : 'Add Admin API Key'}
        </h2>
        <p className="text-gray-600 mb-6">
          {status.hasKey 
            ? 'Replace the current admin API key when quota is exhausted or if you want to switch keys.'
            : 'Enter the admin Google Gemini API key to enable AI-powered explanations for all users.'}
        </p>

        {/* Instructions */}
        <div className="bg-blue-50 border-l-4 border-blue-500 p-4 mb-6">
          <h3 className="font-semibold text-blue-900 mb-2">How to get a Gemini API Key:</h3>
          <ol className="list-decimal list-inside space-y-1 text-blue-800 text-sm">
            <li>Visit <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="underline hover:text-blue-600">Google AI Studio</a></li>
            <li>Sign in with your Google account</li>
            <li>Click "Create API Key" and select your project</li>
            <li>Copy the generated key (starts with "AIzaSy")</li>
            <li>Paste it below and click "Save & Verify"</li>
          </ol>
        </div>

        {/* API Key Input */}
        <div className="mb-6">
          <label className="block text-gray-700 font-medium mb-2">
            Admin Gemini API Key
          </label>
          <div className="relative">
            <input
              type={showKey ? 'text' : 'password'}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="AIzaSy••••••••••••••••••••••••••••••••"
              className="w-full px-4 py-3 pr-12 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              disabled={verifying}
            />
            <button
              type="button"
              onClick={() => setShowKey(!showKey)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
            >
              {showKey ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            The key is encrypted before storage. This field clears after saving for security; the status above confirms whether a key is saved.
          </p>
        </div>

        {/* Save Button */}
        <button
          onClick={handleSaveAndVerify}
          disabled={verifying || !apiKey}
          className="w-full px-6 py-3 bg-gradient-to-r from-purple-600 to-blue-600 text-white font-semibold rounded-lg hover:opacity-90 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {verifying ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Verifying API Key...
            </>
          ) : (
            <>
              <CheckCircle className="w-5 h-5" />
              Save & Verify Key
            </>
          )}
        </button>
      </div>

      {/* Security Note */}
      <div className="mt-6 bg-yellow-50 border-l-4 border-yellow-500 p-4">
        <h3 className="font-semibold text-yellow-900 mb-2">🔒 Security & Usage Information</h3>
        <ul className="list-disc list-inside space-y-1 text-yellow-800 text-sm">
          <li>This admin API key is used for platform-wide AI explanations and solutions</li>
          <li>All users can access AI explanations without needing their own API key</li>
          <li>API keys are encrypted at rest using AES-256 encryption</li>
          <li>Keys are never exposed to the frontend or stored in browser storage</li>
          <li>Gemini Free Tier: 15 requests per minute, 1500 requests per day</li>
          <li>When quota is exceeded, simply add a new API key to continue</li>
          <li>You can create multiple free API keys under the same Google account</li>
          <li><strong>Note:</strong> User personal chatbots use separate user-provided API keys</li>
        </ul>
      </div>
    </div>
  )
}

export default AISettings
