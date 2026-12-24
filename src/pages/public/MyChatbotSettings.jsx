import { useState, useEffect } from 'react'
import { Key, CheckCircle, XCircle, AlertTriangle, Loader2, Eye, EyeOff, RefreshCw, Sparkles, Info, ExternalLink, ChevronRight, Shield } from 'lucide-react'
import { Link } from 'react-router-dom'
import { 
  saveUserAPIKey, 
  verifyUserAPIKey, 
  getUserAPIKeyStatus,
  deleteUserAPIKey
} from '../../utils/userGeminiAPI'
import { showToast } from '../../utils/toast'
import { alertSuccess, confirmDialog } from '../../utils/modal'

const MyChatbotSettings = () => {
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
  const [showGuide, setShowGuide] = useState(false)

  useEffect(() => {
    loadStatus()
  }, [])

  const loadStatus = async () => {
    setLoading(true)
    const result = await getUserAPIKeyStatus()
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
      const verifyResult = await verifyUserAPIKey(apiKey)
      
      if (!verifyResult.success) {
        if (verifyResult.error === 'QUOTA_EXCEEDED') {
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
      const saveResult = await saveUserAPIKey(apiKey)
      
      if (!saveResult.success) {
        showToast.error('Failed to save API key: ' + saveResult.error)
        setVerifying(false)
        return
      }

      // Success!
      await alertSuccess(
        'Your personal API key has been verified and saved successfully! You can now use the AI Chatbot.',
        'API Key Configured'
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
    
    const result = await verifyUserAPIKey()
    
    if (result.success) {
      await alertSuccess('Your API key is active and working correctly!', 'Verification Successful')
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

  const handleDeleteKey = async () => {
    const confirmed = await confirmDialog(
      'Are you sure you want to remove your API key? You will no longer be able to use the AI Chatbot until you add a new key.',
      'Remove API Key'
    )

    if (confirmed) {
      const result = await deleteUserAPIKey()
      if (result.success) {
        showToast.success('API key removed successfully')
        await loadStatus()
      } else {
        showToast.error('Failed to remove API key')
      }
    }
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
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-blue-50">
      {/* Hero Section */}
      <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white py-16">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center">
            <div className="flex items-center justify-center gap-3 mb-4">
              <Sparkles className="w-12 h-12" />
              <h1 className="text-4xl md:text-5xl font-bold">AI Chatbot Settings</h1>
            </div>
            <p className="text-xl text-purple-100">
              Configure your personal API key to unlock AI-powered conversations
            </p>
            <div className="mt-6 flex items-center justify-center gap-2 text-purple-200 text-sm">
              <Link to="/" className="hover:text-white transition">Home</Link>
              <ChevronRight className="w-4 h-4" />
              <span>Chatbot Settings</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto">
          
          {/* Quick Access to Chatbot */}
          {status.hasKey && status.status === 'active' && (
            <div className="bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-xl shadow-lg p-6 mb-8">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-white/20 rounded-lg">
                    <CheckCircle className="w-8 h-8" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold">Your Chatbot is Ready!</h3>
                    <p className="text-green-100 mt-1">Start chatting with your AI assistant now</p>
                  </div>
                </div>
                <Link
                  to="/my-chatbot"
                  className="px-6 py-3 bg-white text-green-600 font-semibold rounded-lg hover:bg-green-50 transition flex items-center gap-2"
                >
                  <Sparkles className="w-5 h-5" />
                  Open Chatbot
                </Link>
              </div>
            </div>
          )}

          {/* Info Banner - What is this? */}
          <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-6 mb-8">
            <div className="flex items-start gap-4">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Info className="w-6 h-6 text-blue-600" />
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-blue-900 text-lg mb-2">What is this API Key?</h3>
                <p className="text-blue-800 mb-3">
                  To use our AI Chatbot feature, you need your own Google Gemini API key. This is <strong>completely free</strong> and 
                  ensures that your conversations remain private and are powered by your personal API quota.
                </p>
                <p className="text-blue-800 mb-3">
                  <strong>Important:</strong> This personal API key is only used for your chatbot conversations. 
                  AI explanations for exam questions are provided by the platform and don't require your API key.
                </p>
                <button
                  onClick={() => setShowGuide(!showGuide)}
                  className="inline-flex items-center gap-2 text-blue-600 font-semibold hover:text-blue-700 transition"
                >
                  {showGuide ? 'Hide Setup Guide' : 'Show Setup Guide'}
                  <ChevronRight className={`w-4 h-4 transition-transform ${showGuide ? 'rotate-90' : ''}`} />
                </button>
              </div>
            </div>
          </div>

          {/* Setup Guide - Collapsible */}
          {showGuide && (
            <div className="bg-white rounded-xl shadow-md p-6 mb-8 border-2 border-purple-200">
              <h3 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                <ExternalLink className="w-6 h-6 text-purple-600" />
                Step-by-Step Setup Guide
              </h3>
              
              <div className="space-y-6">
                {/* Step 1 */}
                <div className="flex gap-4">
                  <div className="flex-shrink-0 w-10 h-10 bg-purple-600 text-white rounded-full flex items-center justify-center font-bold">
                    1
                  </div>
                  <div className="flex-1">
                    <h4 className="font-bold text-lg text-gray-900 mb-2">Visit Google AI Studio</h4>
                    <p className="text-gray-700 mb-2">
                      Open the official Google AI Studio website where you can create free API keys.
                    </p>
                    <a
                      href="https://aistudio.google.com/app/apikey"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition"
                    >
                      <ExternalLink className="w-4 h-4" />
                      Open Google AI Studio
                    </a>
                  </div>
                </div>

                {/* Step 2 */}
                <div className="flex gap-4">
                  <div className="flex-shrink-0 w-10 h-10 bg-purple-600 text-white rounded-full flex items-center justify-center font-bold">
                    2
                  </div>
                  <div className="flex-1">
                    <h4 className="font-bold text-lg text-gray-900 mb-2">Sign In with Google</h4>
                    <p className="text-gray-700">
                      Use your Google account to sign in. If you don't have one, you can create it for free at 
                      <a href="https://accounts.google.com" target="_blank" rel="noopener noreferrer" className="text-purple-600 hover:underline ml-1">
                        accounts.google.com
                      </a>
                    </p>
                  </div>
                </div>

                {/* Step 3 */}
                <div className="flex gap-4">
                  <div className="flex-shrink-0 w-10 h-10 bg-purple-600 text-white rounded-full flex items-center justify-center font-bold">
                    3
                  </div>
                  <div className="flex-1">
                    <h4 className="font-bold text-lg text-gray-900 mb-2">Create API Key</h4>
                    <p className="text-gray-700 mb-2">
                      Click the <strong>"Create API Key"</strong> button. You may need to create or select a Google Cloud project first (this is also free).
                    </p>
                    <div className="bg-gray-50 border-l-4 border-gray-400 p-3 text-sm text-gray-700">
                      <strong>Tip:</strong> If asked to create a project, give it any name you like (e.g., "My Chatbot Project")
                    </div>
                  </div>
                </div>

                {/* Step 4 */}
                <div className="flex gap-4">
                  <div className="flex-shrink-0 w-10 h-10 bg-purple-600 text-white rounded-full flex items-center justify-center font-bold">
                    4
                  </div>
                  <div className="flex-1">
                    <h4 className="font-bold text-lg text-gray-900 mb-2">Copy Your API Key</h4>
                    <p className="text-gray-700 mb-2">
                      After creation, your API key will be displayed. It will look something like:
                    </p>
                    <div className="bg-gray-900 text-green-400 font-mono text-sm p-3 rounded">
                      AIzaSyA••••••••••••••••••••••••••••••••
                    </div>
                    <p className="text-gray-700 mt-2">
                      Click the copy button to copy it to your clipboard. <strong>Keep it safe!</strong>
                    </p>
                  </div>
                </div>

                {/* Step 5 */}
                <div className="flex gap-4">
                  <div className="flex-shrink-0 w-10 h-10 bg-purple-600 text-white rounded-full flex items-center justify-center font-bold">
                    5
                  </div>
                  <div className="flex-1">
                    <h4 className="font-bold text-lg text-gray-900 mb-2">Paste and Save Below</h4>
                    <p className="text-gray-700">
                      Scroll down to the "Add Your API Key" section, paste your key, and click <strong>"Save & Verify Key"</strong>. 
                      We'll test it to make sure it works!
                    </p>
                  </div>
                </div>
              </div>

              {/* Free Tier Info */}
              <div className="mt-6 bg-green-50 border-l-4 border-green-500 p-4">
                <h4 className="font-bold text-green-900 mb-2">✅ Completely Free!</h4>
                <ul className="list-disc list-inside space-y-1 text-green-800 text-sm">
                  <li>Google Gemini API is free to use with generous limits</li>
                  <li>15 requests per minute, 1,500 requests per day</li>
                  <li>No credit card required</li>
                  <li>Perfect for personal use and learning</li>
                </ul>
              </div>
            </div>
          )}

          {/* Current Status Card */}
          <div className="bg-white rounded-xl shadow-md p-6 mb-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Key className="w-6 h-6 text-purple-600" />
              Current API Key Status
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

                  <div className="pt-4 border-t flex items-center gap-3">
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

                    <button
                      onClick={handleDeleteKey}
                      disabled={verifying}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition disabled:opacity-50"
                    >
                      <XCircle className="w-4 h-4" />
                      Remove Key
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Add/Update API Key Card */}
          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-2">
              {status.hasKey ? 'Update Your API Key' : 'Add Your API Key'}
            </h2>
            <p className="text-gray-600 mb-6">
              {status.hasKey 
                ? 'Replace your current API key if the quota is exhausted or if you want to switch to a different key.'
                : 'Enter your personal Google Gemini API key to start using the AI Chatbot.'}
            </p>

            {/* API Key Input */}
            <div className="mb-6">
              <label className="block text-gray-700 font-medium mb-2">
                Your Gemini API Key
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
              <p className="text-xs text-gray-500 mt-2 flex items-center gap-1">
                <Shield className="w-3 h-3" />
                Your API key is encrypted before storage and never shared with anyone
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

          {/* Security & Privacy Note */}
          <div className="mt-6 bg-purple-50 border-l-4 border-purple-500 rounded-lg p-4">
            <h3 className="font-semibold text-purple-900 mb-2 flex items-center gap-2">
              <Shield className="w-5 h-5" />
              Security & Privacy
            </h3>
            <ul className="list-disc list-inside space-y-1 text-purple-800 text-sm">
              <li>Your API key is encrypted using AES-256 encryption before storage</li>
              <li>Keys are stored securely in our database and never exposed to others</li>
              <li>Your conversations are private and only you can access them</li>
              <li>You can remove your API key anytime from this page</li>
              <li>We never use your personal API key for platform features</li>
            </ul>
          </div>

          {/* Help Section */}
          <div className="mt-6 bg-gray-50 border border-gray-200 rounded-lg p-4">
            <h3 className="font-semibold text-gray-900 mb-2">Need Help?</h3>
            <p className="text-gray-700 text-sm mb-3">
              If you're having trouble setting up your API key or the chatbot isn't working, please check:
            </p>
            <ul className="list-disc list-inside space-y-1 text-gray-700 text-sm">
              <li>Make sure your API key starts with "AIzaSy"</li>
              <li>Verify that you copied the entire key without extra spaces</li>
              <li>Check if you've exceeded your free quota (1,500 requests/day)</li>
              <li>Try creating a new API key if the current one doesn't work</li>
            </ul>
          </div>

        </div>
      </div>
    </div>
  )
}

export default MyChatbotSettings
