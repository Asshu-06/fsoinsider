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
  const messagesContainerRef = useRef(null)
  const inputRef = useRef(null)
  const isInitialMount = useRef(true)

  useEffect(() => {
    checkAPIKeyStatus()
    loadQuestionContext()
    // Focus input on mount
    inputRef.current?.focus()
    
    // Scroll to top on initial mount
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTop = 0
    }
    isInitialMount.current = false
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
    // Only scroll to bottom when new messages are added, not on initial mount
    if (!isInitialMount.current && messages.length > 0) {
      scrollToBottom()
    }
  }, [messages])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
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
        <div className="relative group my-2">
          <button
            onClick={() => copyCode(codeString, codeIndex)}
            className="absolute top-1.5 right-1.5 p-1.5 bg-gray-700 hover:bg-gray-600 rounded opacity-0 group-hover:opacity-100 transition text-white z-10"
            title="Copy code"
          >
            {copiedCode === codeIndex ? (
              <Check className="w-3.5 h-3.5" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </button>
          <SyntaxHighlighter
            style={vscDarkPlus}
            language={match[1]}
            PreTag="div"
            customStyle={{
              margin: 0,
              borderRadius: '0.375rem',
              fontSize: '0.8125rem',
              padding: '0.75rem'
            }}
            {...props}
          >
            {codeString}
          </SyntaxHighlighter>
        </div>
      ) : (
        <code className="bg-gray-100 text-red-600 px-1 py-0.5 rounded text-xs font-mono" {...props}>
          {children}
        </code>
      )
    },
    p({ children }) {
      return <p className="mb-2 leading-relaxed text-sm">{children}</p>
    },
    ul({ children }) {
      return <ul className="list-disc list-inside mb-2 space-y-0.5 text-sm">{children}</ul>
    },
    ol({ children }) {
      return <ol className="list-decimal list-inside mb-2 space-y-0.5 text-sm">{children}</ol>
    },
    strong({ children }) {
      return <strong className="font-bold text-gray-900">{children}</strong>
    },
    table({ children }) {
      return (
        <div className="overflow-x-auto mb-2">
          <table className="min-w-full border border-gray-300 text-sm">{children}</table>
        </div>
      )
    },
    th({ children }) {
      return <th className="border border-gray-300 px-3 py-1.5 bg-gray-100 font-semibold text-xs">{children}</th>
    },
    td({ children }) {
      return <td className="border border-gray-300 px-3 py-1.5 text-xs">{children}</td>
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
      <div className="bg-white border-b border-gray-200 py-3">
        <div className="container mx-auto px-4">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Link to="/" className="hover:text-purple-600 transition">Home</Link>
            <ChevronRight className="w-4 h-4" />
            <span className="text-purple-600 font-medium">My Chatbot</span>
          </div>
        </div>
      </div>

      {/* Main Content - Centered with max width */}
      <div className="container mx-auto px-4 py-6 max-w-5xl">
        <div className="bg-white rounded-xl shadow-lg overflow-hidden" style={{ height: 'calc(100vh - 200px)', maxHeight: '800px', minHeight: '500px' }}>
          <div className="flex flex-col h-full">
          {/* Header */}
          <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white px-4 py-3 flex-shrink-0">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <div className="p-1.5 bg-white/20 rounded-lg backdrop-blur flex-shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h1 className="text-lg font-bold truncate">My AI Chatbot</h1>
                  <p className="text-xs opacity-90 hidden sm:block">Your Personal AI Assistant</p>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  onClick={handleNewChat}
                  disabled={messages.length === 0}
                  className="px-3 py-1.5 bg-white/20 hover:bg-white/30 rounded-lg transition flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">New Chat</span>
                </button>
                <button
                  onClick={() => navigate('/my-chatbot-settings')}
                  className="px-3 py-1.5 bg-white/20 hover:bg-white/30 rounded-lg transition flex items-center gap-1.5 text-sm"
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Settings</span>
                </button>
              </div>
            </div>
          </div>

          {/* API Key Status Banner */}
          {shouldShowBanner && (
            <div className={`px-4 py-3 ${
              apiKeyStatus.status === 'quota_exceeded' ? 'bg-red-50 border-b-2 border-red-500' :
              apiKeyStatus.status === 'invalid' ? 'bg-orange-50 border-b-2 border-orange-500' :
              'bg-blue-50 border-b-2 border-blue-500'
            } flex-shrink-0`}>
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <AlertCircle className={`w-4 h-4 ${
                    apiKeyStatus.status === 'quota_exceeded' ? 'text-red-600' :
                    apiKeyStatus.status === 'invalid' ? 'text-orange-600' :
                    'text-blue-600'
                  }`} />
                  <div>
                    <p className={`font-semibold text-sm ${
                      apiKeyStatus.status === 'quota_exceeded' ? 'text-red-900' :
                      apiKeyStatus.status === 'invalid' ? 'text-orange-900' :
                      'text-blue-900'
                    }`}>
                      {apiKeyStatus.status === 'quota_exceeded' ? 'API Quota Exceeded' :
                       apiKeyStatus.status === 'invalid' ? 'Invalid API Key' :
                       'Configure Your API Key'}
                    </p>
                    <p className={`text-xs ${
                      apiKeyStatus.status === 'quota_exceeded' ? 'text-red-700' :
                      apiKeyStatus.status === 'invalid' ? 'text-orange-700' :
                      'text-blue-700'
                    }`}>
                      {apiKeyStatus.status === 'quota_exceeded' ? 'Please add a new API key.' :
                       apiKeyStatus.status === 'invalid' ? 'Please update your API key.' :
                       'Setup your personal Gemini API key (free!)'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => navigate('/my-chatbot-settings')}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition text-sm whitespace-nowrap ${
                    apiKeyStatus.status === 'quota_exceeded' ? 'bg-red-600 hover:bg-red-700 text-white' :
                    apiKeyStatus.status === 'invalid' ? 'bg-orange-600 hover:bg-orange-700 text-white' :
                    'bg-blue-600 hover:bg-blue-700 text-white'
                  }`}
                >
                  {apiKeyStatus.status === 'not_configured' ? 'Setup' : 'Update'}
                </button>
              </div>
            </div>
          )}

          {/* Messages Area */}
          <div 
            ref={messagesContainerRef}
            className="flex-1 overflow-y-auto bg-gradient-to-br from-purple-50 via-white to-blue-50 px-4 py-4"
          >
            <div className="space-y-4">
              {messages.length === 0 && !checkingStatus && (
              <div className="text-center py-6 sm:py-8">
                <div className="inline-flex items-center justify-center w-12 h-12 sm:w-14 sm:h-14 bg-gradient-to-br from-purple-500 to-blue-600 rounded-full mb-3">
                  <Sparkles className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
                </div>
                <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-2">Start a Conversation</h2>
                <p className="text-sm text-gray-600 mb-4 px-4">
                  Ask me anything! I can help with learning, homework, coding, and more.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-w-2xl mx-auto px-4">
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
                      className="px-3 py-2 bg-white border border-gray-200 rounded-lg hover:border-purple-500 hover:bg-purple-50 transition text-left text-sm disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
                
                {/* Info Note */}
                <div className="mt-6 max-w-2xl mx-auto bg-purple-50 border border-purple-200 rounded-lg p-3 text-left mx-4">
                  <p className="text-xs text-purple-900 mb-1">
                    <strong>Note:</strong> This chatbot uses your personal API key. Your conversations are private.
                  </p>
                  <p className="text-xs text-purple-700">
                    For AI explanations of exam questions, you don't need an API key!
                  </p>
                </div>
              </div>
            )}

            {/* Question Context Card */}
            {questionContext && (
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-3 sm:p-4 shadow-sm mb-4">
                <div className="flex items-start gap-2 mb-3">
                  <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm sm:text-base font-bold text-blue-900 mb-1">📚 Question Context Loaded</h3>
                    <p className="text-xs text-blue-700 mb-3">
                      You can now ask follow-up questions about this exam question.
                    </p>
                  </div>
                </div>
                
                <div className="bg-white rounded-lg p-2.5 sm:p-3 space-y-2">
                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase mb-0.5">Question:</p>
                    <p className="text-xs text-gray-800 font-medium break-words">{questionContext.question}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase mb-0.5">Correct Answer:</p>
                    <p className="text-xs text-green-700 font-semibold">{questionContext.correctAnswer}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase mb-0.5">Initial Explanation:</p>
                    <p className="text-xs text-gray-700 leading-relaxed line-clamp-2">{questionContext.explanation}</p>
                  </div>
                </div>
                
                <div className="mt-3 p-2 bg-purple-50 rounded border border-purple-200">
                  <p className="text-xs text-purple-800">
                    💡 <strong>Tip:</strong> Ask specific questions like "Explain in simpler terms"
                  </p>
                </div>
              </div>
            )}

            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex gap-2 sm:gap-3 ${message.role === 'user' ? 'justify-end' : 'justify-start'} ${
                  message.role === 'assistant' ? 'items-start' : 'items-end'
                }`}
              >
                {message.role === 'assistant' && (
                  <div className="flex-shrink-0 w-7 h-7 bg-gradient-to-br from-purple-500 to-blue-600 rounded-full flex items-center justify-center">
                    <Sparkles className="w-4 h-4 text-white" />
                  </div>
                )}
                
                <div
                  className={`max-w-[85%] sm:max-w-3xl rounded-xl px-3 py-2.5 sm:px-4 sm:py-3 ${
                    message.role === 'user'
                      ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow-md'
                      : 'bg-white shadow-sm text-gray-900'
                  }`}
                >
                  {message.isQuotaError ? (
                    <div>
                      <div className="flex items-start gap-2 mb-3">
                        <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <p className="font-semibold text-red-900 mb-1 text-sm">Your API Quota Exceeded</p>
                          <p className="text-red-700 leading-relaxed text-xs">
                            Your personal API key has reached its free tier limit. Please update with a new API key.
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => navigate('/my-chatbot-settings')}
                        className="w-full px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg transition flex items-center justify-center gap-1.5 text-xs"
                      >
                        <Settings className="w-3.5 h-3.5" />
                        Update API Key
                      </button>
                    </div>
                  ) : message.isConfigError ? (
                    <div>
                      <div className="flex items-start gap-2 mb-3">
                        <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <p className="font-semibold text-blue-900 mb-1 text-sm">API Key Not Configured</p>
                          <p className="text-blue-700 leading-relaxed text-xs">
                            Please configure your personal Gemini API key to start chatting. It's free!
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => navigate('/my-chatbot-settings')}
                        className="w-full px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition flex items-center justify-center gap-1.5 text-xs"
                      >
                        <Settings className="w-3.5 h-3.5" />
                        Setup API Key
                      </button>
                    </div>
                  ) : message.isInvalidKeyError ? (
                    <div>
                      <div className="flex items-start gap-2 mb-3">
                        <AlertCircle className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <p className="font-semibold text-orange-900 mb-1 text-sm">Invalid API Key</p>
                          <p className="text-orange-700 leading-relaxed text-xs">
                            Your current API key is invalid or expired. Please update with a new key.
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => navigate('/my-chatbot-settings')}
                        className="w-full px-3 py-1.5 bg-orange-600 hover:bg-orange-700 text-white font-semibold rounded-lg transition flex items-center justify-center gap-1.5 text-xs"
                      >
                        <Settings className="w-3.5 h-3.5" />
                        Update API Key
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="prose prose-sm max-w-none break-words text-sm">
                        <ReactMarkdown components={markdownComponents}>
                          {message.content}
                        </ReactMarkdown>
                      </div>
                      {message.tokensUsed && (
                        <div className="mt-2 pt-2 border-t border-gray-200 text-xs text-gray-500">
                          Tokens used: {message.tokensUsed}
                        </div>
                      )}
                    </>
                  )}
                </div>

                {message.role === 'user' && (
                  <div className="flex-shrink-0 w-7 h-7 bg-gradient-to-br from-gray-600 to-gray-800 rounded-full flex items-center justify-center text-white font-semibold text-xs">
                    You
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex gap-2 sm:gap-3 items-start">
                <div className="flex-shrink-0 w-7 h-7 bg-gradient-to-br from-purple-500 to-blue-600 rounded-full flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-white" />
                </div>
                <div className="bg-white shadow-sm rounded-xl px-3 py-2.5 sm:px-4 sm:py-3">
                  <div className="flex items-center gap-2 text-gray-600 text-sm">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Thinking...</span>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
            </div>
          </div>

          {/* Input Area */}
          <div className="bg-white border-t border-gray-200 px-4 py-3 flex-shrink-0">
            <div className="flex gap-2 items-end">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder={
                  shouldShowBanner
                    ? "Please configure your API key to start..."
                    : "Ask me anything... (Enter to send, Shift+Enter for new line)"
                }
                disabled={loading || shouldShowBanner}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none disabled:bg-gray-100 disabled:cursor-not-allowed text-sm"
                rows="2"
                style={{ minHeight: '56px', maxHeight: '120px', height: '56px' }}
              />
              <button
                onClick={handleSend}
                disabled={!input.trim() || loading || shouldShowBanner}
                className="px-4 h-14 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg hover:opacity-90 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 flex-shrink-0"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </button>
            </div>
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mt-1.5 gap-1.5">
              <p className="text-xs text-gray-500">
                AI responses may contain errors. Always verify important information.
              </p>
              <Link
                to="/my-chatbot-settings"
                className="text-xs text-purple-600 hover:text-purple-700 font-medium whitespace-nowrap"
              >
                Manage API Key →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
    </div>
  )
}

export default MyChatbot
