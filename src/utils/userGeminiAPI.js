/**
 * User Personal Gemini API Integration Utility
 * Handles individual user API keys for personal chatbot conversations
 * Completely separate from admin API keys used for platform features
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
 * Save user's personal Gemini API key securely
 */
export const saveUserAPIKey = async (apiKey) => {
  try {
    // Get current user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      throw new Error('User not authenticated')
    }

    // Encrypt the API key
    const encryptedKey = encryptAPIKey(apiKey)
    
    // Store in database
    const { data, error } = await supabase
      .from('user_api_keys')
      .upsert({
        user_id: user.id,
        api_key_encrypted: encryptedKey,
        api_provider: 'gemini',
        status: 'active', // Set to active after successful verification
        last_verified_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'user_id,api_provider'
      })
      .select()
      .single()

    if (error) throw error
    return { success: true, data }
  } catch (error) {
    console.error('Error saving user API key:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Get user's stored Gemini API key (decrypted)
 */
export const getUserAPIKey = async () => {
  try {
    // Get current user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return { success: false, error: 'User not authenticated' }
    }

    const { data, error } = await supabase
      .from('user_api_keys')
      .select('api_key_encrypted, status')
      .eq('user_id', user.id)
      .eq('api_provider', 'gemini')
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        // No API key found
        return { success: false, error: 'API key not configured' }
      }
      throw error
    }
    
    if (!data || !data.api_key_encrypted) {
      return { success: false, error: 'API key not configured' }
    }

    // Decrypt the API key
    const apiKey = decryptAPIKey(data.api_key_encrypted)
    
    return { 
      success: true, 
      apiKey,
      status: data.status
    }
  } catch (error) {
    console.error('Error retrieving user API key:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Update user's API key status
 */
export const updateUserAPIKeyStatus = async (status) => {
  try {
    // Get current user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      throw new Error('User not authenticated')
    }

    const { error } = await supabase
      .from('user_api_keys')
      .update({ 
        status,
        last_verified_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('user_id', user.id)
      .eq('api_provider', 'gemini')

    if (error) throw error
    return { success: true }
  } catch (error) {
    console.error('Error updating user API key status:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Delete user's API key
 */
export const deleteUserAPIKey = async () => {
  try {
    // Get current user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      throw new Error('User not authenticated')
    }

    const { error } = await supabase
      .from('user_api_keys')
      .delete()
      .eq('user_id', user.id)
      .eq('api_provider', 'gemini')

    if (error) throw error
    return { success: true }
  } catch (error) {
    console.error('Error deleting user API key:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Verify user's Gemini API key by making a test request
 * Can accept an API key parameter for initial verification, or use stored key
 */
export const verifyUserAPIKey = async (apiKey = null) => {
  try {
    let keyToVerify = apiKey

    // If no key provided, get the stored one
    if (!keyToVerify) {
      const keyResult = await getUserAPIKey()
      if (!keyResult.success) {
        return keyResult
      }
      keyToVerify = keyResult.apiKey
    }

    // Use dynamic import to avoid bundling Gemini SDK on client
    const { GoogleGenerativeAI } = await import('@google/generative-ai')
    
    const genAI = new GoogleGenerativeAI(keyToVerify)
    const model = genAI.getGenerativeModel({ model: 'gemini-3.8-flash' })
    
    // Send a minimal test prompt
    const result = await model.generateContent('Say "API key valid" if you can read this.')
    const response = await result.response
    const text = response.text()
    
    if (text) {
      // Only update status if verifying stored key
      if (!apiKey) {
        await updateUserAPIKeyStatus('active')
      }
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
      if (!apiKey) {
        await updateUserAPIKeyStatus('invalid')
      }
      return { 
        success: false, 
        error: 'INVALID_API_KEY',
        message: 'The API key is invalid or expired'
      }
    }
    
    if (error.message?.includes('429') || error.message?.includes('RESOURCE_EXHAUSTED') || error.message?.includes('quota')) {
      if (!apiKey) {
        await updateUserAPIKeyStatus('quota_exceeded')
      }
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
 * Send chat message to Gemini API using user's personal API key
 */
export const sendUserChatMessage = async (message, conversationHistory = []) => {
  try {
    // Get user's API key
    const keyResult = await getUserAPIKey()
    if (!keyResult.success) {
      return { 
        success: false, 
        error: 'API_KEY_NOT_CONFIGURED',
        message: 'Please configure your personal API key in Chatbot Settings to use this feature.'
      }
    }

    const { apiKey, status } = keyResult

    // Check if key is in valid status
    if (status === 'quota_exceeded') {
      return {
        success: false,
        error: 'QUOTA_EXCEEDED',
        message: 'Your API quota is exhausted. Please update with a new API key in Chatbot Settings.'
      }
    }

    if (status === 'invalid') {
      return {
        success: false,
        error: 'INVALID_API_KEY',
        message: 'Your API key is invalid. Please update with a new key in Chatbot Settings.'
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

    // Log usage
    await logUserAPIUsage({
      tokens_used: response.usageMetadata?.totalTokenCount || 0,
      status: 'success',
      model: 'gemini-3.8-flash',
      context: 'user_chatbot'
    })

    // Save to chat history
    await saveUserChatHistory(message, text, response.usageMetadata?.totalTokenCount || 0)

    return {
      success: true,
      response: text,
      tokensUsed: response.usageMetadata?.totalTokenCount || 0
    }

  } catch (error) {
    console.error('User chat error:', error)

    // Handle quota exceeded
    if (error.message?.includes('429') || error.message?.includes('RESOURCE_EXHAUSTED') || error.message?.includes('quota')) {
      await updateUserAPIKeyStatus('quota_exceeded')
      await logUserAPIUsage({
        status: 'quota_exceeded',
        error_message: error.message,
        context: 'user_chatbot'
      })
      
      return {
        success: false,
        error: 'QUOTA_EXCEEDED',
        message: 'Your API quota is exhausted. Please update with a new API key in Chatbot Settings.'
      }
    }

    // Handle invalid API key
    if (error.message?.includes('API_KEY_INVALID') || error.message?.includes('invalid')) {
      await updateUserAPIKeyStatus('invalid')
      await logUserAPIUsage({
        status: 'error',
        error_message: 'Invalid API key',
        context: 'user_chatbot'
      })
      
      return {
        success: false,
        error: 'INVALID_API_KEY',
        message: 'Your API key is invalid. Please update with a valid key in Chatbot Settings.'
      }
    }

    // Generic error
    await logUserAPIUsage({
      status: 'error',
      error_message: error.message,
      context: 'user_chatbot'
    })

    return {
      success: false,
      error: 'API_ERROR',
      message: error.message || 'Failed to get response from AI'
    }
  }
}

/**
 * Save user chat history
 */
const saveUserChatHistory = async (userMessage, assistantMessage, tokensUsed) => {
  try {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const sessionId = crypto.randomUUID()

    // Save user message
    await supabase.from('ai_chat_history').insert({
      user_id: user.id,
      session_id: sessionId,
      role: 'user',
      content: userMessage,
      model: 'gemini-3.8-flash',
      tokens_used: 0,
      context: 'user_chatbot'
    })

    // Save assistant message
    await supabase.from('ai_chat_history').insert({
      user_id: user.id,
      session_id: sessionId,
      role: 'assistant',
      content: assistantMessage,
      model: 'gemini-3.8-flash',
      tokens_used: tokensUsed,
      context: 'user_chatbot'
    })
  } catch (error) {
    console.error('Error saving chat history:', error)
  }
}

/**
 * Log user API usage for monitoring
 */
const logUserAPIUsage = async (logData) => {
  try {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    
    await supabase
      .from('ai_usage_logs')
      .insert({
        user_id: user.id,
        ...logData,
        created_at: new Date().toISOString()
      })
  } catch (error) {
    console.error('Error logging user usage:', error)
  }
}

/**
 * Get user's API key status (for display)
 */
export const getUserAPIKeyStatus = async () => {
  try {
    // Get current user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return {
        success: false,
        hasKey: false,
        status: 'not_configured'
      }
    }

    const { data, error } = await supabase
      .from('user_api_keys')
      .select('status, last_verified_at, updated_at')
      .eq('user_id', user.id)
      .eq('api_provider', 'gemini')
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        // No API key found
        return {
          success: true,
          hasKey: false,
          status: 'not_configured',
          lastVerified: null,
          lastUpdated: null
        }
      }
      throw error
    }

    // Check if API key exists
    const hasKey = data && data.status !== 'not_verified'

    return {
      success: true,
      hasKey,
      status: data?.status || 'not_configured',
      lastVerified: data?.last_verified_at,
      lastUpdated: data?.updated_at
    }
  } catch (error) {
    console.error('Error getting user API key status:', error)
    return {
      success: false,
      hasKey: false,
      status: 'not_configured'
    }
  }
}

/**
 * Check if user has configured their API key
 */
export const hasUserAPIKey = async () => {
  const status = await getUserAPIKeyStatus()
  return status.hasKey && status.status === 'active'
}

