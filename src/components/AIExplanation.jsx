import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Sparkles, Loader2, AlertCircle, RefreshCw } from 'lucide-react'
import { generateQuestionExplanation } from '../utils/geminiAPI'
import { showToast } from '../utils/toast'
import ReactMarkdown from 'react-markdown'

/**
 * AI Explanation Component
 * Generates AI-powered explanations for exam questions using admin API key
 * This feature is available to ALL users without requiring personal API keys
 * 
 * USAGE LOGIC:
 * 1. If manual explanation exists (existingExplanation prop), show it first
 * 2. Admin API key is ONLY used when:
 *    - No manual explanation exists, OR
 *    - User explicitly clicks "Get AI Explanation" button
 * 3. If admin API quota is exceeded, shows clear alert to update API key
 * 
 * This ensures:
 * - Manual explanations are prioritized
 * - Admin API quota is preserved
 * - Clear feedback when API needs updating
 */
const AIExplanation = ({ questionText, correctAnswer, options = [], existingExplanation = null }) => {
  const navigate = useNavigate()
  const [aiExplanation, setAiExplanation] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [showAI, setShowAI] = useState(false)

  const handleGenerateExplanation = async () => {
    setLoading(true)
    setError(null)
    setShowAI(true)

    try {
      const result = await generateQuestionExplanation(questionText, correctAnswer, options)

      if (!result.success) {
        // Handle specific errors
        if (result.error === 'API_KEY_NOT_CONFIGURED') {
          setError('AI explanations are currently unavailable. The administrator needs to configure the API key.')
        } else if (result.error === 'SERVICE_UNAVAILABLE') {
          setError('⏳ The AI service is temporarily experiencing high demand. Please wait a moment and try again.')
        } else if (result.error === 'QUOTA_EXCEEDED') {
          setError('⚠️ ADMIN ALERT: The admin API key has exceeded its free tier quota. Please update the API key in Admin Settings → API Settings to restore AI explanations for all users.')
        } else if (result.error === 'INVALID_API_KEY') {
          setError('AI explanation service is currently unavailable. The admin API key is invalid. Please contact the administrator to update it.')
        } else {
          setError(result.message || 'Failed to generate explanation. Please try again.')
        }
        setLoading(false)
        return
      }

      setAiExplanation(result.explanation)
      showToast.success('AI explanation generated successfully!')
    } catch (error) {
      console.error('Error generating explanation:', error)
      setError('An unexpected error occurred. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleRetry = () => {
    setError(null)
    setAiExplanation(null)
    handleGenerateExplanation()
  }

  const handleAskFollowUp = (question, explanation, answer, opts) => {
    // Prepare context for chatbot
    const context = {
      question: question,
      correctAnswer: answer,
      explanation: explanation,
      options: opts
    }
    
    // Store context in sessionStorage to pass to chatbot
    sessionStorage.setItem('chatbot_context', JSON.stringify(context))
    
    // Navigate to chatbot with context indicator
    navigate('/my-chatbot?context=question')
    
    showToast.success('Opening AI Chatbot with question context...')
  }

  // If there's an existing manual explanation, show ONLY that with follow-up option
  if (existingExplanation && !showAI) {
    return (
      <div className="mt-4 space-y-3">
        {/* Manual Explanation */}
        <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
          <div className="flex items-start gap-2">
            <Sparkles className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <div className="font-medium text-blue-900 mb-1">Explanation</div>
              <div className="text-blue-800 text-sm whitespace-pre-line">{existingExplanation}</div>
            </div>
          </div>
        </div>

        {/* Follow-up Question Section */}
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-4 border border-blue-200">
          <div className="flex items-start gap-2 mb-3">
            <Sparkles className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-semibold text-blue-900 mb-1">
                Need a follow-up?
              </p>
              <p className="text-xs text-blue-700">
                Ask personalized questions and get help from your AI assistant
              </p>
            </div>
          </div>
          
          <button
            onClick={() => handleAskFollowUp(questionText, existingExplanation, correctAnswer, options)}
            className="w-full px-4 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-medium rounded-lg hover:opacity-90 transition flex items-center justify-center gap-2"
          >
            <Sparkles className="w-4 h-4" />
            Go to AI Chatbot
          </button>
          <p className="text-xs text-gray-600 mt-2 text-center">
            💡 This will use your personal API key for personalized assistance
          </p>
        </div>
      </div>
    )
  }

  // No existing explanation or user clicked to get AI explanation
  if (!showAI) {
    return (
      <div className="mt-4">
        <button
          onClick={handleGenerateExplanation}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg hover:opacity-90 transition disabled:opacity-50"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Generating AI Explanation...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              Get AI Explanation
            </>
          )}
        </button>
        <p className="text-xs text-gray-500 mt-2">
          ✨ Powered by AI - Available to all users
        </p>
      </div>
    )
  }

  // Show AI explanation or error
  return (
    <div className="mt-4">
      {loading && (
        <div className="p-4 bg-gradient-to-r from-purple-50 to-blue-50 rounded-lg border-2 border-purple-200">
          <div className="flex items-center gap-3">
            <Loader2 className="w-5 h-5 text-purple-600 animate-spin flex-shrink-0" />
            <div>
              <div className="font-medium text-purple-900">Generating AI Explanation...</div>
              <div className="text-sm text-purple-700">Our AI is analyzing the question and answer</div>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className={`p-4 rounded-lg border-2 ${
          error.includes('ADMIN ALERT') 
            ? 'bg-orange-50 border-orange-300' 
            : 'bg-red-50 border-red-200'
        }`}>
          <div className="flex items-start gap-3">
            <AlertCircle className={`w-5 h-5 flex-shrink-0 mt-0.5 ${
              error.includes('ADMIN ALERT') 
                ? 'text-orange-600' 
                : 'text-red-600'
            }`} />
            <div className="flex-1">
              <div className={`font-medium mb-1 ${
                error.includes('ADMIN ALERT') 
                  ? 'text-orange-900' 
                  : 'text-red-900'
              }`}>
                {error.includes('ADMIN ALERT') ? '⚠️ Administrator Action Required' : 'Unable to Generate Explanation'}
              </div>
              <div className={`text-sm ${
                error.includes('ADMIN ALERT') 
                  ? 'text-orange-800' 
                  : 'text-red-700'
              }`}>
                {error.replace('⚠️ ADMIN ALERT: ', '')}
              </div>
            </div>
          </div>
          <button
            onClick={handleRetry}
            className={`mt-3 inline-flex items-center gap-2 px-3 py-1.5 text-white text-sm rounded-lg transition ${
              error.includes('ADMIN ALERT')
                ? 'bg-orange-600 hover:bg-orange-700'
                : 'bg-red-600 hover:bg-red-700'
            }`}
          >
            <RefreshCw className="w-4 h-4" />
            Try Again
          </button>
        </div>
      )}

      {aiExplanation && (
        <div className="p-4 bg-gradient-to-r from-purple-50 to-blue-50 rounded-lg border-2 border-purple-200">
          <div className="flex items-start gap-2 mb-3">
            <Sparkles className="w-5 h-5 text-purple-600 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <div className="font-bold text-purple-900 mb-1">AI-Generated Explanation</div>
              <div className="text-xs text-purple-700 mb-3">
                ✨ Generated using platform AI - No personal API key required
              </div>
            </div>
          </div>
          
          <div className="prose prose-sm max-w-none text-gray-800">
            <ReactMarkdown
              components={{
                p: ({ children }) => <p className="mb-2 leading-relaxed">{children}</p>,
                ul: ({ children }) => <ul className="list-disc list-inside mb-2 space-y-1">{children}</ul>,
                ol: ({ children }) => <ol className="list-decimal list-inside mb-2 space-y-1">{children}</ol>,
                strong: ({ children }) => <strong className="font-bold text-gray-900">{children}</strong>,
                li: ({ children }) => <li className="ml-2">{children}</li>
              }}
            >
              {aiExplanation}
            </ReactMarkdown>
          </div>

          {/* Show existing manual explanation too if available */}
          {existingExplanation && (
            <div className="mt-4 pt-4 border-t border-purple-200">
              <div className="font-medium text-purple-900 mb-2">Manual Explanation (by instructor):</div>
              <div className="text-sm text-gray-700 whitespace-pre-line">{existingExplanation}</div>
            </div>
          )}

          <div className="mt-4 pt-4 border-t border-purple-200 space-y-3">
            {/* Regenerate Button */}
            <button
              onClick={handleRetry}
              className="inline-flex items-center gap-2 px-3 py-1.5 bg-purple-600 text-white text-sm rounded-lg hover:bg-purple-700 transition"
            >
              <RefreshCw className="w-4 h-4" />
              Regenerate Explanation
            </button>

            {/* Follow-up Question Section */}
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-4 border border-blue-200">
              <div className="flex items-start gap-2 mb-3">
                <Sparkles className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm font-semibold text-blue-900 mb-1">
                    Still need help understanding this answer?
                  </p>
                  <p className="text-xs text-blue-700">
                    Ask a follow-up question and get personalized help from your AI assistant
                  </p>
                </div>
              </div>
              
              <button
                onClick={() => handleAskFollowUp(questionText, aiExplanation, correctAnswer, options)}
                className="w-full px-4 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-medium rounded-lg hover:opacity-90 transition flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                Ask Follow-up Question in AI Chatbot
              </button>
              <p className="text-xs text-gray-600 mt-2 text-center">
                💡 This will use your personal API key for personalized assistance
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default AIExplanation
