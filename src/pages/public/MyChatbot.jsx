import { useState, useEffect, useRef } from 'react'
import { Send, Loader2, Sparkles, AlertCircle, Settings, Trash2, Copy, Check, ChevronRight } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { sendUserChatMessage, getUserAPIKeyStatus } from '../../utils/userGeminiAPI'
import { showToast } from '../../utils/toast'
import ReactMarkdown from 'react-markdown'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism'

const MyChatbot = () => {
  const navigate = useNavigate()
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [apiKeyStatus, setApiKeyStatus] = useState(null)
  const [checkingStatus, setCheckingStatus] = useState(true)
  const [copiedCode, setCopiedCode] = useState(null)
  const [questionContext, setQuestionContext] = useState(null)
  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    checkAPIKeyStatus()
    loadQuestionContext()
    // Focus input on mount
    inputRef.current?.focus()
  }, [])

  const loadQuestionContext = () => {
    // Check if we have question context from explanation page
    const contextStr = sessionStorage.getItem('chatbot_context')
    if (contextStr) {
      try {
        const context = JSON.parse(contextStr)
        setQuestionContext(context)
        
        // Add context message to chat
        const contextMessage = `I need help understanding this question:\n\n**Question:** ${context.question}\n\n**Correct Answer:** ${context.correctAnswer}\n\n**AI Explanation:** ${context.explanation}\n\nCan you help me understand this better?`
        
        setMessages([{
          role: 'system',
          content: `You are helping a student understand this exam question. Here's the context:\n\nQuestion: ${context.question}\nCorrect Answer: ${context.correctAnswer}\nPrevious Explanation: ${context.explanation}\n\nPlease help the student with any follow-up questions about this topic.`,
          isContext: true
        }])
        
        // Clear context after loading
        sessionStorage.removeItem('chatbot_context')
        
        showToast.success('Question context loaded! You can now ask follow-up questions.')
      } catch (error) {
        console.error('Error loading context:', error)
      }
    }
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const checkAPIKeyStatus = async () => {
    setCheckingStatus(true)
    const status = await getUserAPIKeyStatus()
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
      // Send to Gemini API using user's personal API key
      const result = await sendUserChatMessage(userMessage, messages)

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
    <div className="min-h-screen bg-gray-50">
      {/* Breadcrumb Header */}
      <div className="bg-white border-b border-gray-200 py-4">
        <div className="container mx-auto px-4">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Link to="/" className="hover:text-purple-600 transition">Home</Link>
            <ChevronRight className="w-4 h-4" />
            <span className="text-purple-600 font-medium">My Chatbot</span>
          </div>
        </div>
      </div>

      <div className="flex flex-col h-[calc(100vh-8rem)]">
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white px-6 py-4 shadow-lg">
          <div className="container mx-auto">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/20 rounded-lg backdrop-blur">
                  <Sparkles className="w-6 h-6" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold">My AI Chatbot</h1>
                  <p className="text-sm opacity-90">Your Personal AI Assistant - Powered by Your API Key</p>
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
                  onClick={() => navigate('/my-chatbot-settings')}
                  className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg transition flex items-center gap-2"
                >
                  <Settings className="w-4 h-4" />
                  <span className="hidden sm:inline">Settings</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* API Key Status Banner */}
        {shouldShowBanner && (
          <div className={`px-6 py-4 ${
            apiKeyStatus.status === 'quota_exceeded' ? 'bg-red-100 border-red-500' :
            apiKeyStatus.status === 'invalid' ? 'bg-orange-100 border-orange-500' :
            'bg-blue-100 border-blue-500'
          } border-l-4`}>
            <div className="container mx-auto">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-3">
                  <AlertCircle className={`w-5 h-5 ${
                    apiKeyStatus.status === 'quota_exceeded' ? 'text-red-600' :
                    apiKeyStatus.status === 'invalid' ? 'text-orange-600' :
                    'text-blue-600'
                  }`} />
                  <div>
                    <p className={`font-semibold ${
                      apiKeyStatus.status === 'quota_exceeded' ? 'text-red-900' :
                      apiKeyStatus.status === 'invalid' ? 'text-orange-900' :
                      'text-blue-900'
                    }`}>
                      {apiKeyStatus.status === 'quota_exceeded' ? 'Your API Quota Exceeded' :
                       apiKeyStatus.status === 'invalid' ? 'Invalid API Key' :
                       'Configure Your Personal API Key'}
                    </p>
                    <p className={`text-sm ${
                      apiKeyStatus.status === 'quota_exceeded' ? 'text-red-700' :
                      apiKeyStatus.status === 'invalid' ? 'text-orange-700' :
                      'text-blue-700'
                    }`}>
                      {apiKeyStatus.status === 'quota_exceeded' ? 'Your personal API quota is exhausted. Please add a new API key.' :
                       apiKeyStatus.status === 'invalid' ? 'Your API key is invalid or expired. Please update it.' :
                       'To use the chatbot, you need to configure your personal Google Gemini API key (completely free!).'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => navigate('/my-chatbot-settings')}
                  className={`px-4 py-2 rounded-lg font-semibold transition whitespace-nowrap ${
                    apiKeyStatus.status === 'quota_exceeded' ? 'bg-red-600 hover:bg-red-700 text-white' :
                    apiKeyStatus.status === 'invalid' ? 'bg-orange-600 hover:bg-orange-700 text-white' :
                    'bg-blue-600 hover:bg-blue-700 text-white'
                  }`}
                >
                  {apiKeyStatus.status === 'not_configured' ? 'Setup API Key' : 'Update API Key'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto bg-gradient-to-br from-purple-50 via-white to-blue-50 px-4 py-6">
          <div className="max-w-4xl mx-auto space-y-6">
            {messages.length === 0 && !checkingStatus && (
              <div className="text-center py-12">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-purple-500 to-blue-600 rounded-full mb-4">
                  <Sparkles className="w-8 h-8 text-white" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Start a Conversation</h2>
                <p className="text-gray-600 mb-6">
                  Ask me anything! I can help with learning, homework, coding, creative writing, and more.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl mx-auto">
                  {[
                    "Explain how photosynthesis works",
                    "Help me learn Python programming",
                    "Write a creative story about space",
                    "Solve this math problem step by step"
                  ].map((suggestion, index) => (
                    <button
                      key={index}
                      onClick={() => setInput(suggestion)}
                      disabled={shouldShowBanner}
                      className="px-4 py-3 bg-white border-2 border-gray-200 rounded-lg hover:border-purple-500 hover:bg-purple-50 transition text-left text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
                
                {/* Info Note */}
                <div className="mt-8 max-w-2xl mx-auto bg-purple-50 border-2 border-purple-200 rounded-lg p-4 text-left">
                  <p className="text-sm text-purple-900 mb-2">
                    <strong>Note:</strong> This chatbot uses your personal API key. Your conversations are private and use your own API quota.
                  </p>
                  <p className="text-xs text-purple-700">
                    For AI-powered explanations of exam questions, you don't need an API key - those are provided by the platform!
                  </p>
                </div>
              </div>
            )}

            {/* Question Context Card */}
            {questionContext && (
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-xl p-6 shadow-lg mb-6">
                <div className="flex items-start gap-3 mb-4">
                  <Sparkles className="w-6 h-6 text-blue-600 flex-shrink-0 mt-1" />
                  <div className="flex-1">
                    <h3 className="text-lg font-bold text-blue-900 mb-2">📚 Question Context Loaded</h3>
                    <p className="text-sm text-blue-700 mb-4">
                      You can now ask follow-up questions about this exam question using your personal AI assistant.
                    </p>
                  </div>
                </div>
                
                <div className="bg-white rounded-lg p-4 space-y-3">
                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Question:</p>
                    <p className="text-sm text-gray-800 font-medium">{questionContext.question}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Correct Answer:</p>
                    <p className="text-sm text-green-700 font-semibold">{questionContext.correctAnswer}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Initial Explanation:</p>
                    <p className="text-sm text-gray-700 leading-relaxed line-clamp-3">{questionContext.explanation}</p>
                  </div>
                </div>
                
                <div className="mt-4 p-3 bg-purple-50 rounded-lg border border-purple-200">
                  <p className="text-xs text-purple-800">
                    💡 <strong>Tip:</strong> Ask specific follow-up questions like "Can you explain this in simpler terms?" or "Why is option A incorrect?"
                  </p>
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
                      ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow-lg'
                      : 'bg-white shadow-md text-gray-900'
                  }`}
                >
                  {message.isQuotaError ? (
                    <div>
                      <div className="flex items-start gap-3 mb-4">
                        <AlertCircle className="w-6 h-6 text-red-600 flex-shrink-0 mt-1" />
                        <div>
                          <p className="font-semibold text-red-900 mb-2">Your API Quota Exceeded</p>
                          <p className="text-red-700 leading-relaxed">
                            Your personal API key has reached its free tier limit. Please update with a new API key to continue chatting.
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => navigate('/my-chatbot-settings')}
                        className="w-full px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg transition flex items-center justify-center gap-2"
                      >
                        <Settings className="w-4 h-4" />
                        Update API Key
                      </button>
                    </div>
                  ) : message.isConfigError ? (
                    <div>
                      <div className="flex items-start gap-3 mb-4">
                        <AlertCircle className="w-6 h-6 text-blue-600 flex-shrink-0 mt-1" />
                        <div>
                          <p className="font-semibold text-blue-900 mb-2">API Key Not Configured</p>
                          <p className="text-blue-700 leading-relaxed">
                            Please configure your personal Gemini API key to start chatting. It's completely free!
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => navigate('/my-chatbot-settings')}
                        className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition flex items-center justify-center gap-2"
                      >
                        <Settings className="w-4 h-4" />
                        Setup API Key
                      </button>
                    </div>
                  ) : message.isInvalidKeyError ? (
                    <div>
                      <div className="flex items-start gap-3 mb-4">
                        <AlertCircle className="w-6 h-6 text-orange-600 flex-shrink-0 mt-1" />
                        <div>
                          <p className="font-semibold text-orange-900 mb-2">Invalid API Key</p>
                          <p className="text-orange-700 leading-relaxed">
                            Your current API key is invalid or expired. Please update with a new key.
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => navigate('/my-chatbot-settings')}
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
                  <div className="flex-shrink-0 w-8 h-8 bg-gradient-to-br from-gray-600 to-gray-800 rounded-full flex items-center justify-center text-white font-semibold text-sm">
                    You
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
                    ? "Please configure your API key in Chatbot Settings to start..."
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
            <div className="flex items-center justify-between mt-2">
              <p className="text-xs text-gray-500">
                AI responses may contain errors. Always verify important information.
              </p>
              <Link
                to="/my-chatbot-settings"
                className="text-xs text-purple-600 hover:text-purple-700 font-medium"
              >
                Manage API Key →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default MyChatbot
