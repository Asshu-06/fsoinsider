import { createContext, useContext, useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

const SettingsContext = createContext()

export const useSettings = () => {
  const context = useContext(SettingsContext)
  if (!context) throw new Error('useSettings must be used within a SettingsProvider')
  return context
}

const DEFAULTS = {
  hero_badge: 'FSO INSIDER',
  hero_heading: 'Your Trusted Resource for',
  hero_highlight: 'FSO Exam Preparation',
  hero_subtitle: 'Comprehensive study materials, mock tests, and expert guidance for Food Safety Officers',
  hero_features: ['Study Material', 'Mock Tests', 'Exam Updates', 'Syllabus & Exam Pattern', 'FSSAI Updates'],
  founder_name: '',
  founder_experience: '',
  founder_education: '',
  founder_description: '',
  founder_image_url: '',
  whatsapp_link: 'https://wa.me/YOUR_WHATSAPP_NUMBER',
  telegram_link: 'https://t.me/YOUR_TELEGRAM',
  contact_email: 'kfst986@gmail.com',
  contact_phone: '+91 1234567890',
  about_content: '',
  footer_content: '',
  logo_url: '',
}

export const SettingsProvider = ({ children }) => {
  const [settings, setSettings] = useState(DEFAULTS)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const { data, error } = await supabase
          .from('website_settings')
          .select('*')
          .maybeSingle()

        if (error) {
          console.error('Error fetching site settings:', error)
          // Continue with defaults even if there's an error
        }

        if (data) {
          // Parse hero_features if stored as JSON string
          let features = data.hero_features
          if (typeof features === 'string') {
            try { features = JSON.parse(features) } catch { features = DEFAULTS.hero_features }
          }
          if (!Array.isArray(features)) features = DEFAULTS.hero_features

          setSettings({ ...DEFAULTS, ...data, hero_features: features })
        }
      } catch (error) {
        console.error('Error fetching site settings:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchSettings()

    const channel = supabase
      .channel('website-settings-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'website_settings' }, (payload) => {
        const next = payload.new
        if (!next) return
        let features = next.hero_features
        if (typeof features === 'string') {
          try { features = JSON.parse(features) } catch { features = DEFAULTS.hero_features }
        }
        if (!Array.isArray(features)) features = DEFAULTS.hero_features
        setSettings({ ...DEFAULTS, ...next, hero_features: features })
      })
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  return (
    <SettingsContext.Provider value={{ settings, loading }}>
      {children}
    </SettingsContext.Provider>
  )
}
