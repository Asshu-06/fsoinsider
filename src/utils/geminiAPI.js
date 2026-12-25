/**
 * Admin Gemini AI API Integration Utility
 * Handles admin API key for platform-wide AI features
 * Used for: AI explanations, AI-generated solutions, admin assistant
 * IMPORTANT: This is completely separate from user personal API keys
 */

import { supabase } from '../lib/supabase'

const invokeAdminGemini = async (body) => {
  const { data, error } = await supabase.functions.invoke('admin-gemini', { body })
  if (error) throw error
  return data
}

// Context types for admin API usage
export const ADMIN_CONTEXT = {
  ASSISTANT: 'admin_assistant',        // Admin chatbot (legacy, may be removed)
  EXPLANATIONS: 'admin_explanations',  // AI explanations for questions
  SOLUTIONS: 'admin_solutions'         // AI-generated solutions for exams
}

/**
 * Save admin Gemini API key securely
 * This performs atomic verify-and-save operation
 * Preserves previous working key if new key verification fails
 */
export const saveGeminiAPIKey = async (apiKey) => {
  try {
    const result = await invokeAdminGemini({ action: 'save', apiKey })
    
    // Parse edge function response properly
    if (!result || typeof result.success === 'undefined') {
      return { success: false, error: 'VERIFICATION_FAILED', message: 'Invalid response from server' }
    }
    
    return result
  } catch (error) {
    console.error('Error saving admin API key:', error)
    
    // FIXED: Improved Supabase Edge Function error parsing
    const errorMessage = error?.message || error?.context?.error || 'Failed to save API key'
    
    // Check for specific error patterns in the error message
    if (/timeout|timed out|abort/i.test(errorMessage)) {
      return { 
        success: false, 
        error: 'SERVICE_UNAVAILABLE', 
        message: 'Gemini verification timed out after 60 seconds. Please retry later.' 
      }
    }
    
    if (/API_KEY_INVALID|api key.*invalid|invalid.*api key|401/i.test(errorMessage)) {
      return { 
        success: false, 
        error: 'INVALID_API_KEY', 
        message: 'The API key is invalid or expired.' 
      }
    }
    
    if (/429|RESOURCE_EXHAUSTED|quota/i.test(errorMessage)) {
      return { 
        success: false, 
        error: 'QUOTA_EXCEEDED', 
        message: 'API quota exceeded. Please use a new API key.' 
      }
    }
    
    return { 
      success: false, 
      error: 'VERIFICATION_FAILED', 
      message: errorMessage 
    }
  }
}

/**
 * Verify an admin Gemini API key. A valid response envelope authenticates the
 * key; empty content, missing parts, thinking tokens, and MAX_TOKENS are not
 * authentication failures.
 */
export const verifyGeminiAPIKey = async (apiKey, { updateStoredStatus = true } = {}) => {
  try {
    const result = await invokeAdminGemini({ action: 'verify', apiKey, updateStoredStatus })
    
    // Parse edge function response properly
    if (!result || typeof result.success === 'undefined') {
      return { success: false, error: 'VERIFICATION_FAILED', message: 'Invalid response from server' }
    }
    
    return result
  } catch (error) {
    console.error('Error verifying admin API key:', error)
    
    // FIXED: Improved Supabase Edge Function error parsing
    const errorMessage = error?.message || error?.context?.error || 'Failed to verify admin API key'
    
    if (/timeout|timed out|abort/i.test(errorMessage)) {
      return { 
        success: false, 
        error: 'SERVICE_UNAVAILABLE', 
        message: 'Gemini verification timed out after 60 seconds. Please retry later.' 
      }
    }
    
    if (/API_KEY_INVALID|api key.*invalid|invalid.*api key|401/i.test(errorMessage)) {
      return { 
        success: false, 
        error: 'INVALID_API_KEY', 
        message: 'The admin API key is invalid or expired.' 
      }
    }
    
    if (/429|RESOURCE_EXHAUSTED|quota/i.test(errorMessage)) {
      return { 
        success: false, 
        error: 'QUOTA_EXCEEDED', 
        message: 'Admin API quota exceeded. Please use a new API key.' 
      }
    }
    
    return { 
      success: false, 
      error: 'VERIFICATION_FAILED', 
      message: errorMessage 
    }
  }
}

/**
 * Send chat message to Gemini API (Admin Assistant - Legacy)
 * NOTE: For admin chat functionality. Consider deprecating in favor of admin-only features.
 */
export const sendChatMessage = async (message, conversationHistory = []) => {
  try {
    const contents = [
      ...conversationHistory.map(msg => ({ role: msg.role === 'assistant' ? 'model' : 'user', parts: [{ text: msg.content }] })),
      { role: 'user', parts: [{ text: message }] }
    ]
    const result = await invokeAdminGemini({ action: 'generate', contents, generationConfig: { maxOutputTokens: 2048, temperature: 0.7 } })
    return { success: true, response: result.response, tokensUsed: result.usageMetadata?.totalTokenCount || 0 }
  } catch (error) {
    return { success: false, error: error?.context?.error || 'API_ERROR', message: error.message || 'Failed to get response from AI' }
  }
}

/**
 * Generate an AI explanation for a question using the admin API key.
 * This is the main function for platform-wide AI explanations.
 */
export const generateQuestionExplanation = async (questionText, correctAnswer, options = []) => {
  try {
    // Normalize options and resolve the answer key (e.g. "C") to its full text.
    const optionTexts = Array.isArray(options)
      ? options.map(option => String(option ?? '').trim()).filter(Boolean)
      : []
    const optionEntries = optionTexts.map((text, index) => ({
      key: String.fromCharCode(65 + index),
      text
    }))
    const answerValue = String(correctAnswer ?? '').trim()
    const answerKeyMatch = answerValue.match(/^([A-Za-z])(?:\s*[).:-]|\s*$)/)
    const matchingOption = answerKeyMatch
      ? optionEntries.find(option => option.key === answerKeyMatch[1].toUpperCase())
      : null
    const answerForPrompt = matchingOption
      ? `${matchingOption.key}) ${matchingOption.text}`
      : answerValue || 'Not provided'
    const optionsText = optionEntries.length
      ? optionEntries.map(option => `${option.key}) ${option.text}`).join('\n')
      : 'No options were provided.'

    const prompt = `You are a careful, accurate tutor. Give a complete explanation for the question below.

QUESTION:
${questionText}

OPTIONS:
${optionsText}

CORRECT ANSWER:
${answerForPrompt}

Explain why this answer is correct. For calculation or measurement questions, show the formula or arrangement, substitute the values, calculate each step, include units, and explicitly connect the result to the correct option. For packing/counting questions, state how one item is oriented and how many fit along each box dimension; do not rely on volume alone.

Write complete sentences and finish the reasoning before stopping. Use plain text or Markdown only; do not use LaTeX delimiters or commands. Keep the explanation focused (about 80-140 words). End with a clear final-answer sentence.`

    const result = await invokeAdminGemini({
      action: 'generate',
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.7, topK: 40, topP: 0.95, maxOutputTokens: 600 }
    })
    const text = result.response?.trim()

    if (!text) {
      throw new Error('Empty response from API')
    }

    // Log usage with admin_explanations context
    await logAPIUsage({
      tokens_used: result.usageMetadata?.totalTokenCount || 0,
      status: 'success',
      model: 'gemini-1.5-flash',
      context: ADMIN_CONTEXT.EXPLANATIONS
    })

    return {
      success: true,
      explanation: text,
      tokensUsed: result.usageMetadata?.totalTokenCount || 0
    }

  } catch (error) {
    const isTimeout = /timeout|timed out|abort/i.test(error.message || '')
    if (isTimeout) {
      console.warn('Gemini explanation request timed out after 60 seconds.')
      await logAPIUsage({
        status: 'timeout',
        error_message: error.message,
        context: ADMIN_CONTEXT.EXPLANATIONS
      })

      return {
        success: false,
        error: 'SERVICE_UNAVAILABLE',
        message: 'Gemini did not respond within 60 seconds. Please check your connection and try again.'
      }
    }

    console.error('Explanation generation error:', error)

    // Handle 503 errors (service temporarily unavailable)
    if (error.message?.includes('503') || error.message?.includes('high demand') || error.message?.includes('temporarily unavailable')) {
      await logAPIUsage({
        status: 'service_unavailable',
        error_message: error.message,
        context: ADMIN_CONTEXT.EXPLANATIONS
      })
      
      return {
        success: false,
        error: 'SERVICE_UNAVAILABLE',
        message: 'AI service is temporarily experiencing high demand. Please try again in a few moments.'
      }
    }

    // Handle quota exceeded
    if (error.message?.includes('429') || error.message?.includes('RESOURCE_EXHAUSTED') || error.message?.includes('quota')) {
      await logAPIUsage({
        status: 'quota_exceeded',
        error_message: error.message,
        context: ADMIN_CONTEXT.EXPLANATIONS
      })
      
      return {
        success: false,
        error: 'QUOTA_EXCEEDED',
        message: 'Admin API quota exhausted. Please try again later or contact administrator.'
      }
    }

    // Handle invalid API key
    if (error.message?.includes('API_KEY_INVALID') || error.message?.includes('invalid')) {
      await logAPIUsage({
        status: 'error',
        error_message: 'Invalid API key',
        context: ADMIN_CONTEXT.EXPLANATIONS
      })
      
      return {
        success: false,
        error: 'INVALID_API_KEY',
        message: 'Admin API key is invalid. Please contact administrator.'
      }
    }

    // Generic error
    await logAPIUsage({
      status: 'error',
      error_message: error.message,
      context: ADMIN_CONTEXT.EXPLANATIONS
    })

    return {
      success: false,
      error: 'API_ERROR',
      message: error.message || 'Failed to generate explanation. Please try again.'
    }
  }
}

/**
 * Log API usage for monitoring (with context support)
 */
const logAPIUsage = async (logData) => {
  try {
    const { data: { user } } = await supabase.auth.getUser()
    
    await supabase
      .from('ai_usage_logs')
      .insert({
        user_id: user?.id,
        context: logData.context || ADMIN_CONTEXT.ASSISTANT, // Default to admin_assistant for backward compatibility
        ...logData,
        created_at: new Date().toISOString()
      })
  } catch (error) {
    console.error('Error logging admin API usage:', error)
  }
}

/**
 * Get admin API key status (masked for display)
 */
export const getAPIKeyStatus = async () => {
  try {
    return await invokeAdminGemini({ action: 'status' })
  } catch (error) {
    console.error('Error getting admin API key status:', error)
    return {
      success: false,
      hasKey: false,
      status: 'not_configured'
    }
  }
}

/**
 * Check if admin has configured API key for explanations
 */
export const hasAdminAPIKey = async () => {
  const status = await getAPIKeyStatus()
  return status.hasKey && status.status === 'active'
}
