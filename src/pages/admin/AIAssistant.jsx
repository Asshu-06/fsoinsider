/**
 * DEPRECATED: Admin AI Assistant
 * This page is kept for backward compatibility but will be removed in future versions.
 * 
 * NEW APPROACH:
 * - Admins should use /admin/ai-settings to configure the admin API key
 * - The admin API key powers platform-wide AI explanations (not admin chat)
 * - For personal chatbot, users should use their own API keys at /my-chatbot
 * 
 * This component may be removed once all admins migrate to the new system.
 */

import { useState, useEffect, useRef } from 'react'
import { Send, Loader2, Sparkles, AlertCircle, Settings, Trash2, Copy, Check } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { sendChatMessage, getAPIKeyStatus } from '../../utils/geminiAPI'
import { showToast } from '../../utils/toast'
import ReactMarkdown from 'react-markdown'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism'

const AIAssistant = () => {
  const navigate = useNavigate()
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [apiKeyStatus, setApiKeyStatus] = useState(null)
  const [checkingStatus, setCheckingStatus] = useState(true)
  const [copiedCode, setCopiedCode] = useState(null)
  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    checkAPIKeyStatus()
    // Focus input on mount
    inputRef.current?.focus()
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const checkAPIKeyStatus = async () => {
    setCheckingStatus(true)
    const status = await getAPIKeyStatus()
    setApiKeyStatus(status)
    setCheckingStatus(false)
  }

  const handleSend = async () => {
    if (!input.trim() || loading) return

    const userMessage = input.trim()
    setInput('')

    // Add user message to chat
    const newMessages = [...messages, { role: 'user', content: userMessage }]
    setMessages(newMessages)
    setLoading(true)

    try {
      // Send to Gemini API
      const result = await sendChatMessage(userMessage, messages)

      if (!result.success) {
        // Handle specific errors
        if (result.error === 'QUOTA_EXCEEDED') {
          // Add quota exhausted message with button
          setMessages([
            ...newMessages,
            {
              role: 'assistant',
              content: null,
              isQuotaError: true
            }
          ])
          // Update status
          await checkAPIKeyStatus()
        } else if (result.error === 'API_KEY_NOT_CONFIGURED') {
          setMessages([
            ...newMessages,
            {
              role: 'assistant',
              content: null,
              isConfigError: true
            }
          ])
        } else if (result.error === 'INVALID_API_KEY') {
          setMessages([
            ...newMessages,
            {
              role: 'assistant',
              content: null,
              isInvalidKeyError: true
            }
          ])
          await checkAPIKeyStatus()
        } else {
          showToast.error(result.message || 'Failed to get response')
          setMessages(newMessages) // Remove last message on error
        }
      } else {
        // Add assistant response
        setMessages([
          ...newMessages,
          {
            role: 'assistant',
            content: result.response,
            tokensUsed: result.tokensUsed
          }
        ])
      }
    } catch (error) {
      console.error('Chat error:', error)
      showToast.error('An error occurred. Please try again.')
      setMessages(newMessages) // Remove last message on error
    } finally {
      setLoading(false)
    }
  }

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleNewChat = () => {
    if (messages.length > 0) {
      if (window.confirm('Start a new conversation? Current chat will be cleared.')) {
        setMessages([])
        setInput('')
        inputRef.current?.focus()
      }
    }
  }

  const copyCode = (code, index) => {
    navigator.clipboard.writeText(code)
    setCopiedCode(index)
    showToast.success('Code copied to clipboard!')
    setTimeout(() => setCopiedCode(null), 2000)
  }

  // Custom markdown components
  const markdownComponents = {
    code({ node, inline, className, children, ...props }) {
      const match = /language-(\w+)/.exec(className || '')
      const codeString = String(children).replace(/\n$/, '')
      const codeIndex = `${codeString.substring(0, 20)}-${Math.random()}`

      return !inline && match ? (
        <div className="relative group">
          <button
            onClick={() => copyCode(codeString, codeIndex)}
            className="absolute top-2 right-2 p-2 bg-gray-700 hover:bg-gray-600 rounded-lg opacity-0 group-hover:opacity-100 transition text-white z-10"
            title="Copy code"
          >
            {copiedCode === codeIndex ? (
              <Check className="w-4 h-4" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
          </button>
          <SyntaxHighlighter
            style={vscDarkPlus}
            language={match[1]}
            PreTag="div"
            customStyle={{
              margin: 0,
              borderRadius: '0.5rem',
              fontSize: '0.875rem'
            }}
            {...props}
          >
            {codeString}
          </SyntaxHighlighter>
        </div>
      ) : (
        <code className="bg-gray-100 text-red-600 px-1.5 py-0.5 rounded text-sm font-mono" {...props}>
          {children}
        </code>
      )
    },
    p({ children }) {
      return <p className="mb-3 leading-relaxed">{children}</p>
    },
    ul({ children }) {
      return <ul className="list-disc list-inside mb-3 space-y-1">{children}</ul>
    },
    ol({ children }) {
      return <ol className="list-decimal list-inside mb-3 space-y-1">{children}</ol>
    },
    strong({ children }) {
      return <strong className="font-bold text-gray-900">{children}</strong>
    },
    table({ children }) {
      return (
        <div className="overflow-x-auto mb-3">
          <table className="min-w-full border border-gray-300">{children}</table>
        </div>
      )
    },
    th({ children }) {
      return <th className="border border-gray-300 px-4 py-2 bg-gray-100 font-semibold">{children}</th>
    },
    td({ children }) {
      return <td className="border border-gray-300 px-4 py-2">{children}</td>
    }
  }

  // Status banner when API key not configured or quota exceeded
  const shouldShowBanner = !checkingStatus && apiKeyStatus && (
    apiKeyStatus.status === 'not_configured' ||
    apiKeyStatus.status === 'quota_exceeded' ||
    apiKeyStatus.status === 'invalid'
  )

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)]">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white px-6 py-4 shadow-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/20 rounded-lg backdrop-blur">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">AI Assistant (Legacy)</h1>
              <p className="text-sm opacity-90">Powered by Admin API Key - Deprecated</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleNewChat}
              disabled={messages.length === 0}
              className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg transition flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Trash2 className="w-4 h-4" />
              <span className="hidden sm:inline">New Chat</span>
            </button>
            <button
              onClick={() => navigate('/admin/ai-settings')}
              className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg transition flex items-center gap-2"
            >
              <Settings className="w-4 h-4" />
              <span className="hidden sm:inline">API Settings</span>
            </button>
          </div>
        </div>
      </div>

      {/* Deprecation Notice */}
      <div className="bg-orange-100 border-l-4 border-orange-500 px-6 py-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-6 h-6 text-orange-600 flex-shrink-0 mt-1" />
          <div className="flex-1">
            <p className="font-semibold text-orange-900 mb-2">⚠️ This Feature is Deprecated</p>
            <p className="text-orange-800 text-sm mb-2">
              Admin chatbot functionality is being phased out. The admin API key is now used exclusively for 
              platform-wide AI explanations (available to all users on exam questions).
            </p>
            <p className="text-orange-800 text-sm">
              <strong>For personal AI assistance:</strong> Users should configure their own API keys and use 
              the personal chatbot feature instead.
            </p>
          </div>
        </div>
      </div>

      {/* API Key Status Banner */}
      {shouldShowBanner && (
        <div className={`px-6 py-3 ${
          apiKeyStatus.status === 'quota_exceeded' ? 'bg-red-100 border-red-500' :
          apiKeyStatus.status === 'invalid' ? 'bg-orange-100 border-orange-500' :
          'bg-yellow-100 border-yellow-500'
        } border-l-4 flex items-center justify-between`}>
          <div className="flex items-center gap-3">
            <AlertCircle className={`w-5 h-5 ${
              apiKeyStatus.status === 'quota_exceeded' ? 'text-red-600' :
              apiKeyStatus.status === 'invalid' ? 'text-orange-600' :
              'text-yellow-600'
            }`} />
            <div>
              <p className={`font-semibold ${
                apiKeyStatus.status === 'quota_exceeded' ? 'text-red-900' :
                apiKeyStatus.status === 'invalid' ? 'text-orange-900' :
                'text-yellow-900'
              }`}>
                {apiKeyStatus.status === 'quota_exceeded' ? 'API Quota Exceeded' :
                 apiKeyStatus.status === 'invalid' ? 'Invalid API Key' :
                 'API Key Not Configured'}
              </p>
              <p className={`text-sm ${
                apiKeyStatus.status === 'quota_exceeded' ? 'text-red-700' :
                apiKeyStatus.status === 'invalid' ? 'text-orange-700' :
                'text-yellow-700'
              }`}>
                {apiKeyStatus.status === 'quota_exceeded' ? 'The free tier quota has been exhausted. Please add a new API key.' :
                 apiKeyStatus.status === 'invalid' ? 'The current API key is invalid. Please update with a valid key.' :
                 'Please configure your Gemini API key to start using the AI assistant.'}
              </p>
            </div>
          </div>
          <button
            onClick={() => navigate('/admin/ai-settings')}
            className={`px-4 py-2 rounded-lg font-semibold transition ${
              apiKeyStatus.status === 'quota_exceeded' ? 'bg-red-600 hover:bg-red-700 text-white' :
              apiKeyStatus.status === 'invalid' ? 'bg-orange-600 hover:bg-orange-700 text-white' :
              'bg-yellow-600 hover:bg-yellow-700 text-white'
            }`}
          >
            {apiKeyStatus.status === 'not_configured' ? 'Add API Key' : 'Update API Key'}
          </button>
        </div>
      )}

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto bg-gray-50 px-4 py-6">
        <div className="max-w-4xl mx-auto space-y-6">
          {messages.length === 0 && !checkingStatus && (
            <div className="text-center py-12">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-purple-100 rounded-full mb-4">
                <Sparkles className="w-8 h-8 text-purple-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Start a Conversation</h2>
              <p className="text-gray-600 mb-6">
                Ask me anything! I can help with coding, documentation, problem-solving, and more.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl mx-auto">
                {[
                  "Explain how React hooks work",
                  "Write a SQL query to find duplicates",
                  "Debug this JavaScript error",
                  "Best practices for API security"
                ].map((suggestion, index) => (
                  <button
                    key={index}
                    onClick={() => setInput(suggestion)}
                    className="px-4 py-3 bg-white border-2 border-gray-200 rounded-lg hover:border-purple-500 hover:bg-purple-50 transition text-left text-sm"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((message, index) => (
            <div
              key={index}
              className={`flex gap-4 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {message.role === 'assistant' && (
                <div className="flex-shrink-0 w-8 h-8 bg-gradient-to-br from-purple-500 to-blue-600 rounded-full flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-white" />
                </div>
              )}
              
              <div
                className={`max-w-3xl rounded-2xl px-5 py-4 ${
                  message.role === 'user'
                    ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white'
                    : 'bg-white shadow-md text-gray-900'
                }`}
              >
                {message.isQuotaError ? (
                  <div>
                    <div className="flex items-start gap-3 mb-4">
                      <AlertCircle className="w-6 h-6 text-red-600 flex-shrink-0 mt-1" />
                      <div>
                        <p className="font-semibold text-red-900 mb-2">Quota Exceeded</p>
                        <p className="text-red-700 leading-relaxed">
                          I have completed the free tier quota. Please update with a new API key to get your response.
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => navigate('/admin/ai-settings')}
                      className="w-full px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg transition flex items-center justify-center gap-2"
                    >
                      <Settings className="w-4 h-4" />
                      Update API Key
                    </button>
                  </div>
                ) : message.isConfigError ? (
                  <div>
                    <div className="flex items-start gap-3 mb-4">
                      <AlertCircle className="w-6 h-6 text-yellow-600 flex-shrink-0 mt-1" />
                      <div>
                        <p className="font-semibold text-yellow-900 mb-2">API Key Not Configured</p>
                        <p className="text-yellow-700 leading-relaxed">
                          Please configure your Gemini API key in settings to start chatting.
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => navigate('/admin/ai-settings')}
                      className="w-full px-4 py-2 bg-yellow-600 hover:bg-yellow-700 text-white font-semibold rounded-lg transition flex items-center justify-center gap-2"
                    >
                      <Settings className="w-4 h-4" />
                      Add API Key
                    </button>
                  </div>
                ) : message.isInvalidKeyError ? (
                  <div>
                    <div className="flex items-start gap-3 mb-4">
                      <AlertCircle className="w-6 h-6 text-orange-600 flex-shrink-0 mt-1" />
                      <div>
                        <p className="font-semibold text-orange-900 mb-2">Invalid API Key</p>
                        <p className="text-orange-700 leading-relaxed">
                          The current API key is invalid or expired. Please update with a new key.
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => navigate('/admin/ai-settings')}
                      className="w-full px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white font-semibold rounded-lg transition flex items-center justify-center gap-2"
                    >
                      <Settings className="w-4 h-4" />
                      Update API Key
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="prose prose-sm max-w-none">
                      <ReactMarkdown components={markdownComponents}>
                        {message.content}
                      </ReactMarkdown>
                    </div>
                    {message.tokensUsed && (
                      <div className="mt-3 pt-3 border-t border-gray-200 text-xs text-gray-500">
                        Tokens used: {message.tokensUsed}
                      </div>
                    )}
                  </>
                )}
              </div>

              {message.role === 'user' && (
                <div className="flex-shrink-0 w-8 h-8 bg-gray-700 rounded-full flex items-center justify-center text-white font-semibold">
                  A
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex gap-4">
              <div className="flex-shrink-0 w-8 h-8 bg-gradient-to-br from-purple-500 to-blue-600 rounded-full flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <div className="bg-white shadow-md rounded-2xl px-5 py-4">
                <div className="flex items-center gap-2 text-gray-600">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Thinking...</span>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input Area */}
      <div className="bg-white border-t border-gray-200 px-4 py-4">
        <div className="max-w-4xl mx-auto">
          <div className="flex gap-3">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder={
                shouldShowBanner
                  ? "Please configure your API key to start chatting..."
                  : "Ask me anything... (Press Enter to send, Shift+Enter for new line)"
              }
              disabled={loading || shouldShowBanner}
              className="flex-1 px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none disabled:bg-gray-100 disabled:cursor-not-allowed"
              rows="2"
            />
            <button
              onClick={handleSend}
              disabled={!input.trim() || loading || shouldShowBanner}
              className="px-6 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-xl hover:opacity-90 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Send className="w-5 h-5" />
              )}
            </button>
          </div>
          <p className="text-xs text-gray-500 mt-2 text-center">
            AI responses may contain errors. Always verify important information.
          </p>
        </div>
      </div>
    </div>
  )
}

export default AIAssistant
