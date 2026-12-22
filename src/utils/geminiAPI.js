/**
 * Admin Gemini AI API Integration Utility
 * Handles admin API key for platform-wide AI features
 * Used for: AI explanations, AI-generated solutions, admin assistant
 * IMPORTANT: This is completely separate from user personal API keys
 */

import { supabase } from '../lib/supabase'
import CryptoJS from 'crypto-js'

// Encryption key - Store this in environment variable in production
const ENCRYPTION_SECRET = import.meta.env.VITE_ENCRYPTION_SECRET || 'your-secret-encryption-key-change-in-production'

// Context types for admin API usage
export const ADMIN_CONTEXT = {
  ASSISTANT: 'admin_assistant',        // Admin chatbot (legacy, may be removed)
  EXPLANATIONS: 'admin_explanations',  // AI explanations for questions
  SOLUTIONS: 'admin_solutions'         // AI-generated solutions for exams
}

/**
 * Encrypt API key before storing in database
 */
export const encryptAPIKey = (apiKey) => {
  return CryptoJS.AES.encrypt(apiKey, ENCRYPTION_SECRET).toString()
}

/**
 * Decrypt API key when needed for API calls
 */
export const decryptAPIKey = (encryptedKey) => {
  const bytes = CryptoJS.AES.decrypt(encryptedKey, ENCRYPTION_SECRET)
  return bytes.toString(CryptoJS.enc.Utf8)
}

/**
 * Save admin Gemini API key securely
 */
export const saveGeminiAPIKey = async (apiKey, status = 'active') => {
  try {
    // Encrypt the API key
    const encryptedKey = encryptAPIKey(apiKey)
    const savedAt = new Date().toISOString()
    
    // Store in database with admin context
    const { data, error } = await supabase
      .from('ai_settings')
      .upsert({
        setting_key: 'gemini_api_key',
        setting_value: encryptedKey,
        status,
        context: 'admin_explanations', // Set context for admin usage
        last_verified_at: status === 'active' ? savedAt : null,
        updated_at: savedAt
      }, {
        onConflict: 'setting_key'
      })
      .select()
      .single()

    if (error) throw error
    return { success: true, data }
  } catch (error) {
    console.error('Error saving admin API key:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Get stored admin Gemini API key (decrypted)
 */
export const getGeminiAPIKey = async () => {
  try {
    const { data, error } = await supabase
      .from('ai_settings')
      .select('setting_value, status')
      .eq('setting_key', 'gemini_api_key')
      .single()

    if (error) throw error
    
    if (!data || !data.setting_value) {
      return { success: false, error: 'Admin API key not configured' }
    }

    // Decrypt the API key
    const apiKey = decryptAPIKey(data.setting_value)
    
    return { 
      success: true, 
      apiKey,
      status: data.status
    }
  } catch (error) {
    console.error('Error retrieving admin API key:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Update admin API key status
 */
export const updateAPIKeyStatus = async (status) => {
  try {
    const update = {
      status,
      updated_at: new Date().toISOString()
    }
    if (status === 'active') update.last_verified_at = update.updated_at

    const { error } = await supabase
      .from('ai_settings')
      .update(update)
      .eq('setting_key', 'gemini_api_key')

    if (error) throw error
    return { success: true }
  } catch (error) {
    console.error('Error updating admin API key status:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Helper function to implement exponential backoff retry logic
 */
const retryWithBackoff = async (fn, maxRetries = 3, initialDelay = 1000) => {
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await fn()
    } catch (error) {
      // Check if it's a 503 error (temporary server overload)
      const is503Error = error.message?.includes('503') || 
                        error.message?.includes('high demand') ||
                        error.message?.includes('temporarily unavailable')
      
      // Only retry on 503 errors, not on other errors
      if (!is503Error || attempt === maxRetries - 1) {
        throw error // Re-throw if not 503 or if final attempt
      }
      
      // Calculate exponential backoff delay: 1s, 2s, 4s, etc.
      const delay = initialDelay * Math.pow(2, attempt)
      console.log(`503 error detected. Retrying in ${delay}ms... (Attempt ${attempt + 1}/${maxRetries})`)
      
      // Wait before retrying
      await new Promise(resolve => setTimeout(resolve, delay))
    }
  }
}

/**
 * Verify admin Gemini API key with one lightweight request and a bounded timeout.
 */
export const verifyGeminiAPIKey = async (apiKey, { updateStoredStatus = true } = {}) => {
  try {
    let keyToVerify = apiKey
    if (!keyToVerify) {
      const savedKey = await getGeminiAPIKey()
      if (!savedKey.success) {
        return {
          success: false,
          error: 'API_KEY_NOT_CONFIGURED',
          message: 'No saved admin API key was found.'
        }
      }
      keyToVerify = savedKey.apiKey
    }

    // A single small request avoids long retry delays during a temporary outage.
    // The SDK timeout bounds network verification to 10 seconds.
    const { GoogleGenerativeAI } = await import('@google/generative-ai')
    const genAI = new GoogleGenerativeAI(keyToVerify)
    const model = genAI.getGenerativeModel({
      model: 'gemini-3.8-flash',
      generationConfig: { maxOutputTokens: 8, temperature: 0 }
    })
    const result = await model.generateContent('Reply only: OK', { timeout: 10000 })
    const response = await result.response
    const text = response.text()

    if (!text) {
      throw new Error('Invalid response from API')
    }
    
    // Success
    if (updateStoredStatus) await updateAPIKeyStatus('active')
    return { 
      success: true, 
      message: 'Admin API key verified successfully',
      response: text
    }
    
  } catch (error) {
    console.error('Admin API verification error:', error)
    
    // Keep a timed-out key saved as pending verification; it may work when retried.
    if (/timeout|timed out|abort/i.test(error.message || '')) {
      return {
        success: false,
        error: 'SERVICE_UNAVAILABLE',
        message: 'Gemini verification timed out after 10 seconds. The key can remain saved as pending verification; please retry later.'
      }
    }

    // Handle 503 errors (service temporarily unavailable)
    if (error.message?.includes('503') || error.message?.includes('high demand') || error.message?.includes('temporarily unavailable')) {
      return { 
        success: false, 
        error: 'SERVICE_UNAVAILABLE',
        message: 'Google Gemini API is temporarily experiencing high demand. Please try verifying again in a few minutes.'
      }
    }
    
    // Handle specific error types
    if (error.message?.includes('API_KEY_INVALID') || error.message?.includes('invalid')) {
      if (updateStoredStatus) await updateAPIKeyStatus('invalid')
      return { 
        success: false, 
        error: 'INVALID_API_KEY',
        message: 'The admin API key is invalid or expired'
      }
    }
    
    if (error.message?.includes('429') || error.message?.includes('RESOURCE_EXHAUSTED') || error.message?.includes('quota')) {
      if (updateStoredStatus) await updateAPIKeyStatus('quota_exceeded')
      return { 
        success: false, 
        error: 'QUOTA_EXCEEDED',
        message: 'Admin API quota exceeded. Please use a new API key.'
      }
    }
    
    return { 
      success: false, 
      error: 'VERIFICATION_FAILED',
      message: error.message || 'Failed to verify admin API key'
    }
  }
}

/**
 * Send chat message to Gemini API (Admin Assistant - Legacy)
 * NOTE: For admin chat functionality. Consider deprecating in favor of admin-only features.
 */
export const sendChatMessage = async (message, conversationHistory = []) => {
  try {
    // Get admin API key
    const keyResult = await getGeminiAPIKey()
    if (!keyResult.success) {
      return { 
        success: false, 
        error: 'API_KEY_NOT_CONFIGURED',
        message: 'Admin Gemini API key is not configured. Please add an API key in settings.'
      }
    }

    const { apiKey, status } = keyResult

    // Check if key is in valid status
    if (status === 'quota_exceeded') {
      return {
        success: false,
        error: 'QUOTA_EXCEEDED',
        message: 'Admin free tier quota exhausted. Please update with a new API key.'
      }
    }

    if (status === 'invalid') {
      return {
        success: false,
        error: 'INVALID_API_KEY',
        message: 'The current admin API key is invalid. Please update with a new key.'
      }
    }

    // Initialize Gemini
    const { GoogleGenerativeAI } = await import('@google/generative-ai')
    const genAI = new GoogleGenerativeAI(apiKey)
    const model = genAI.getGenerativeModel({ model: 'gemini-3.8-flash' })

    // Build conversation context
    const chat = model.startChat({
      history: conversationHistory.map(msg => ({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: msg.content }]
      })),
      generationConfig: {
        maxOutputTokens: 2048,
        temperature: 0.7,
      },
    })

    // Send message
    const result = await chat.sendMessage(message)
    const response = await result.response
    const text = response.text()

    // Log usage with admin_assistant context
    await logAPIUsage({
      tokens_used: response.usageMetadata?.totalTokenCount || 0,
      status: 'success',
      model: 'gemini-3.8-flash',
      context: ADMIN_CONTEXT.ASSISTANT
    })

    return {
      success: true,
      response: text,
      tokensUsed: response.usageMetadata?.totalTokenCount || 0
    }

  } catch (error) {
    console.error('Admin chat error:', error)

    // Handle quota exceeded
    if (error.message?.includes('429') || error.message?.includes('RESOURCE_EXHAUSTED') || error.message?.includes('quota')) {
      await updateAPIKeyStatus('quota_exceeded')
      await logAPIUsage({
        status: 'quota_exceeded',
        error_message: error.message,
        context: ADMIN_CONTEXT.ASSISTANT
      })
      
      return {
        success: false,
        error: 'QUOTA_EXCEEDED',
        message: 'Admin free tier quota exhausted. Please update with a new API key.'
      }
    }

    // Handle invalid API key
    if (error.message?.includes('API_KEY_INVALID') || error.message?.includes('invalid')) {
      await updateAPIKeyStatus('invalid')
      await logAPIUsage({
        status: 'error',
        error_message: 'Invalid API key',
        context: ADMIN_CONTEXT.ASSISTANT
      })
      
      return {
        success: false,
        error: 'INVALID_API_KEY',
        message: 'The admin API key is invalid. Please update with a valid key.'
      }
    }

    // Generic error
    await logAPIUsage({
      status: 'error',
      error_message: error.message,
      context: ADMIN_CONTEXT.ASSISTANT
    })

    return {
      success: false,
      error: 'API_ERROR',
      message: error.message || 'Failed to get response from AI'
    }
  }
}

/**
 * Generate an AI explanation for a question using the admin API key.
 * This is the main function for platform-wide AI explanations.
 */
export const generateQuestionExplanation = async (questionText, correctAnswer, options = []) => {
  try {
    // Get admin API key
    const keyResult = await getGeminiAPIKey()
    if (!keyResult.success) {
      return { 
        success: false, 
        error: 'API_KEY_NOT_CONFIGURED',
        message: 'Admin API key not configured. Please contact administrator.'
      }
    }

    const { apiKey, status } = keyResult

    // Check if key is in valid status
    if (status === 'quota_exceeded') {
      return {
        success: false,
        error: 'QUOTA_EXCEEDED',
        message: 'Admin API quota exhausted. Please contact administrator.'
      }
    }

    if (status === 'invalid') {
      return {
        success: false,
        error: 'INVALID_API_KEY',
        message: 'Admin API key is invalid. Please contact administrator.'
      }
    }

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

    // Allow enough time for generation, while the SDK aborts stalled requests.
    const { GoogleGenerativeAI } = await import('@google/generative-ai')
    const genAI = new GoogleGenerativeAI(apiKey)
    const model = genAI.getGenerativeModel({
      model: 'gemini-3.8-flash',
      generationConfig: {
        temperature: 0.7,
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 600,
      }
    })

    const result = await model.generateContent(prompt, { timeout: 60000 })
    const response = await result.response
    const text = response.text()

    if (!text) {
      throw new Error('Empty response from API')
    }

    // Log usage with admin_explanations context
    await logAPIUsage({
      tokens_used: response.usageMetadata?.totalTokenCount || 0,
      status: 'success',
      model: 'gemini-3.8-flash',
      context: ADMIN_CONTEXT.EXPLANATIONS
    })

    return {
      success: true,
      explanation: text,
      tokensUsed: response.usageMetadata?.totalTokenCount || 0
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
      await updateAPIKeyStatus('quota_exceeded')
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
      await updateAPIKeyStatus('invalid')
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
    const { data, error } = await supabase
      .from('ai_settings')
      .select('status, last_verified_at, updated_at')
      .eq('setting_key', 'gemini_api_key')
      .single()

    if (error) throw error

    // Check if API key exists
    const hasKey = data && data.status !== 'not_configured'

    return {
      success: true,
      hasKey,
      status: data?.status || 'not_configured',
      lastVerified: data?.last_verified_at,
      lastUpdated: data?.updated_at
    }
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
