import { useEffect, useState } from 'react'
import { Check } from 'lucide-react'
import { supabase } from '../../lib/supabase'

const Home = () => {
  const [settings, setSettings] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchSettings()
  }, [])

  const fetchSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('website_settings')
        .select('*')
        .single()

      if (error) throw error
      setSettings(data)
    } catch (error) {
      console.error('Error fetching settings:', error)
      // Set default values if no settings found
      setSettings({
        hero_badge: 'FSO INSIDER',
        hero_heading: 'Your Trusted Resource for FSO Exam Preparation',
        hero_highlight: 'FSO Exam Preparation',
        hero_features: JSON.stringify([
          'Study Material',
          'Exam Updates',
          'Syllabus & Exam Pattern',
          'FSSAI Updates'
        ]),
        founder_name: 'Dr. John Doe',
        founder_experience: '15+ Years of Experience',
        founder_education: 'PhD in Food Science & Technology',
        founder_description: 'Dedicated to helping students achieve their dreams of becoming Food Safety Officers through comprehensive guidance and expert knowledge.',
        founder_image_url: '/placeholder-founder.jpg'
      })
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading...</div>
      </div>
    )
  }

  const features = settings?.hero_features 
    ? (typeof settings.hero_features === 'string' 
        ? JSON.parse(settings.hero_features) 
        : settings.hero_features)
    : ['Study Material', 'Exam Updates', 'Syllabus & Exam Pattern', 'FSSAI Updates']

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="container mx-auto px-4 py-12">
        <div className="bg-gradient-to-br from-white via-gray-50 to-blue-50 rounded-3xl p-8 md:p-12 shadow-lg">
          <div className="grid md:grid-cols-2 gap-8 items-center">
            {/* Left Content */}
            <div>
              {/* Badge */}
              <div className="inline-block bg-gradient-to-r from-purple-600 to-blue-600 text-white px-4 py-1 rounded-full text-sm font-medium mb-6">
                {settings?.hero_badge || 'FSO INSIDER'}
              </div>

              {/* Heading */}
              <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6 leading-tight">
                {settings?.hero_heading?.replace(settings?.hero_highlight || 'FSO Exam Preparation', '')}
                <span className="text-purple-600">
                  {settings?.hero_highlight || 'FSO Exam Preparation'}
                </span>
              </h1>

              {/* Features */}
              <div className="space-y-3 mb-8">
                {features.map((feature, index) => (
                  <div key={index} className="flex items-center gap-3">
                    <div className="bg-green-500 rounded-full p-1">
                      <Check className="w-4 h-4 text-white" />
                    </div>
                    <span className="text-gray-700 font-medium">{feature}</span>
                  </div>
                ))}
              </div>

              {/* Founder Info */}
              <div className="bg-white rounded-xl p-6 shadow-md">
                <h3 className="text-xl font-bold text-gray-900 mb-2">
                  {settings?.founder_name || 'Dr. John Doe'}
                </h3>
                <p className="text-purple-600 font-medium mb-1">
                  {settings?.founder_experience || '15+ Years of Experience'}
                </p>
                <p className="text-gray-600 text-sm mb-3">
                  {settings?.founder_education || 'PhD in Food Science & Technology'}
                </p>
                <p className="text-gray-700 text-sm">
                  {settings?.founder_description || 'Dedicated to helping students achieve their dreams.'}
                </p>
              </div>
            </div>

            {/* Right Image */}
            <div className="flex justify-center">
              <div className="relative">
                <div className="w-full max-w-md aspect-square rounded-3xl overflow-hidden shadow-2xl bg-gradient-to-br from-purple-200 to-blue-200">
                  {settings?.founder_image_url ? (
                    <img
                      src={settings.founder_image_url}
                      alt={settings?.founder_name || 'Founder'}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-400">
                      <span>Founder Image</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Additional Sections can be added here */}
      <section className="container mx-auto px-4 py-12">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">
            Why Choose FSO Insider?
          </h2>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Comprehensive resources and expert guidance for your FSO exam preparation journey
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          <div className="bg-white rounded-xl p-6 shadow-lg hover:shadow-xl transition">
            <div className="bg-blue-100 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
              <span className="text-2xl">📚</span>
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Quality Content</h3>
            <p className="text-gray-600">
              Comprehensive study materials curated by experts with years of experience
            </p>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-lg hover:shadow-xl transition">
            <div className="bg-green-100 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
              <span className="text-2xl">🎯</span>
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Exam Focused</h3>
            <p className="text-gray-600">
              All materials aligned with latest FSO exam pattern and syllabus
            </p>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-lg hover:shadow-xl transition">
            <div className="bg-purple-100 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
              <span className="text-2xl">👨‍🏫</span>
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Expert Guidance</h3>
            <p className="text-gray-600">
              One-on-one sessions with experienced mentors for personalized support
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}

export default Home
