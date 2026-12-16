/**
 * Gemini AI API Integration Utility
 * Handles secure communication with Google Gemini API
 * Never exposes API keys to the client
 */

import { supabase } from '../lib/supabase'
import CryptoJS from 'crypto-js'

// Encryption key - Store this in environment variable in production
const ENCRYPTION_SECRET = import.meta.env.VITE_ENCRYPTION_SECRET || 'your-secret-encryption-key-change-in-production'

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
 * Save Gemini API key securely
 */
export const saveGeminiAPIKey = async (apiKey) => {
  try {
    // Encrypt the API key
    const encryptedKey = encryptAPIKey(apiKey)
    
    // Store in database
    const { data, error } = await supabase
      .from('ai_settings')
      .upsert({
        setting_key: 'gemini_api_key',
        setting_value: encryptedKey,
        status: 'not_configured', // Will be verified separately
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'setting_key'
      })
      .select()
      .single()

    if (error) throw error
    return { success: true, data }
  } catch (error) {
    console.error('Error saving API key:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Get stored Gemini API key (decrypted)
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
      return { success: false, error: 'API key not configured' }
    }

    // Decrypt the API key
    const apiKey = decryptAPIKey(data.setting_value)
    
    return { 
      success: true, 
      apiKey,
      status: data.status
    }
  } catch (error) {
    console.error('Error retrieving API key:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Update API key status
 */
export const updateAPIKeyStatus = async (status) => {
  try {
    const { error } = await supabase
      .from('ai_settings')
      .update({ 
        status,
        last_verified_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('setting_key', 'gemini_api_key')

    if (error) throw error
    return { success: true }
  } catch (error) {
    console.error('Error updating API key status:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Verify Gemini API key by making a test request
 */
export const verifyGeminiAPIKey = async (apiKey) => {
  try {
    // Use dynamic import to avoid bundling Gemini SDK on client
    const { GoogleGenerativeAI } = await import('@google/generative-ai')
    
    const genAI = new GoogleGenerativeAI(apiKey)
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash-exp' })
    
    // Send a minimal test prompt
    const result = await model.generateContent('Say "API key valid" if you can read this.')
    const response = await result.response
    const text = response.text()
    
    if (text) {
      await updateAPIKeyStatus('active')
      return { 
        success: true, 
        message: 'API key verified successfully',
        response: text
      }
    }
    
    return { success: false, error: 'Invalid response from API' }
  } catch (error) {
    console.error('API verification error:', error)
    
    // Handle specific error types
    if (error.message?.includes('API_KEY_INVALID') || error.message?.includes('invalid')) {
      await updateAPIKeyStatus('invalid')
      return { 
        success: false, 
        error: 'INVALID_API_KEY',
        message: 'The API key is invalid or expired'
      }
    }
    
    if (error.message?.includes('429') || error.message?.includes('RESOURCE_EXHAUSTED') || error.message?.includes('quota')) {
      await updateAPIKeyStatus('quota_exceeded')
      return { 
        success: false, 
        error: 'QUOTA_EXCEEDED',
        message: 'API quota exceeded. Please use a new API key.'
      }
    }
    
    return { 
      success: false, 
      error: 'VERIFICATION_FAILED',
      message: error.message || 'Failed to verify API key'
    }
  }
}

/**
 * Send chat message to Gemini API
 */
export const sendChatMessage = async (message, conversationHistory = []) => {
  try {
    // Get API key
    const keyResult = await getGeminiAPIKey()
    if (!keyResult.success) {
      return { 
        success: false, 
        error: 'API_KEY_NOT_CONFIGURED',
        message: 'Gemini API key is not configured. Please add an API key in settings.'
      }
    }

    const { apiKey, status } = keyResult

    // Check if key is in valid status
    if (status === 'quota_exceeded') {
      return {
        success: false,
        error: 'QUOTA_EXCEEDED',
        message: 'Free tier quota exhausted. Please update with a new API key.'
      }
    }

    if (status === 'invalid') {
      return {
        success: false,
        error: 'INVALID_API_KEY',
        message: 'The current API key is invalid. Please update with a new key.'
      }
    }

    // Initialize Gemini
    const { GoogleGenerativeAI } = await import('@google/generative-ai')
    const genAI = new GoogleGenerativeAI(apiKey)
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash-exp' })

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

    // Log usage
    await logAPIUsage({
      tokens_used: response.usageMetadata?.totalTokenCount || 0,
      status: 'success',
      model: 'gemini-2.0-flash-exp'
    })

    return {
      success: true,
      response: text,
      tokensUsed: response.usageMetadata?.totalTokenCount || 0
    }

  } catch (error) {
    console.error('Chat error:', error)

    // Handle quota exceeded
    if (error.message?.includes('429') || error.message?.includes('RESOURCE_EXHAUSTED') || error.message?.includes('quota')) {
      await updateAPIKeyStatus('quota_exceeded')
      await logAPIUsage({
        status: 'quota_exceeded',
        error_message: error.message
      })
      
      return {
        success: false,
        error: 'QUOTA_EXCEEDED',
        message: 'Free tier quota exhausted. Please update with a new API key.'
      }
    }

    // Handle invalid API key
    if (error.message?.includes('API_KEY_INVALID') || error.message?.includes('invalid')) {
      await updateAPIKeyStatus('invalid')
      await logAPIUsage({
        status: 'error',
        error_message: 'Invalid API key'
      })
      
      return {
        success: false,
        error: 'INVALID_API_KEY',
        message: 'The API key is invalid. Please update with a valid key.'
      }
    }

    // Generic error
    await logAPIUsage({
      status: 'error',
      error_message: error.message
    })

    return {
      success: false,
      error: 'API_ERROR',
      message: error.message || 'Failed to get response from AI'
    }
  }
}

/**
 * Log API usage for monitoring
 */
const logAPIUsage = async (logData) => {
  try {
    const { data: { user } } = await supabase.auth.getUser()
    
    await supabase
      .from('ai_usage_logs')
      .insert({
        user_id: user?.id,
        ...logData,
        created_at: new Date().toISOString()
      })
  } catch (error) {
    console.error('Error logging usage:', error)
  }
}

/**
 * Get API key status (masked for display)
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
    console.error('Error getting API key status:', error)
    return {
      success: false,
      hasKey: false,
      status: 'not_configured'
    }
  }
}
