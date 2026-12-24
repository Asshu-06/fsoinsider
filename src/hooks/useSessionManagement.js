import { useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { v4 as uuidv4 } from 'uuid'

export const useSessionManagement = () => {
  useEffect(() => {
    const initializeSession = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        
        if (!user) return

        // Get or create session token
        let sessionToken = localStorage.getItem('session_token')
        
        if (!sessionToken) {
          sessionToken = uuidv4()
          localStorage.setItem('session_token', sessionToken)
        }

        // Get device info
        const deviceInfo = {
          userAgent: navigator.userAgent,
          platform: navigator.platform,
          language: navigator.language,
          screenResolution: `${window.screen.width}x${window.screen.height}`
        }

        // Create or update session in database
        const { error: sessionError } = await supabase
          .from('user_sessions')
          .upsert({
            user_id: user.id,
            session_token: sessionToken,
            device_info: deviceInfo,
            last_active: new Date().toISOString(),
            is_active: true
          }, {
            onConflict: 'session_token'
          })

        if (sessionError) {
          console.error('Error creating session:', sessionError)
          return
        }

        // Invalidate other sessions for this user
        await supabase.rpc('invalidate_old_user_sessions', {
          p_user_id: user.id,
          p_current_session_token: sessionToken
        })

      } catch (error) {
        console.error('Session initialization error:', error)
      }
    }

    // Initialize session on mount
    initializeSession()

    // Update session activity every 5 minutes
    const activityInterval = setInterval(async () => {
      const sessionToken = localStorage.getItem('session_token')
      if (sessionToken) {
        await supabase
          .from('user_sessions')
          .update({ last_active: new Date().toISOString() })
          .eq('session_token', sessionToken)
      }
    }, 5 * 60 * 1000) // 5 minutes

    // Cleanup on unmount
    return () => {
      clearInterval(activityInterval)
    }
  }, [])

  const logout = async () => {
    const sessionToken = localStorage.getItem('session_token')
    
    if (sessionToken) {
      // Mark session as inactive
      await supabase
        .from('user_sessions')
        .update({ is_active: false })
        .eq('session_token', sessionToken)
    }

    // Clear local storage
    localStorage.removeItem('session_token')
    
    // Sign out from Supabase
    await supabase.auth.signOut()
  }

  return { logout }
}
