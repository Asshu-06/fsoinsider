import { useEffect, useState } from 'react'
import { BookOpen, FileText, ClipboardCheck, Folder, Beaker, Briefcase, ArrowRight, Video } from 'lucide-react'
import { Link } from 'react-router-dom'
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
        hero_heading: 'Your Trusted Resource for',
        hero_highlight: 'FSO Exam Preparation',
        hero_subtitle: 'Comprehensive study materials, mock tests, and expert guidance for Food Safety Officers',
      })
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-sm font-body">Loading...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      {/* Hero Section - Compact Design */}
      <section className="bg-gradient-to-br from-[#126b91] via-[#0d5173] to-navy relative overflow-hidden">
        <div className="container mx-auto px-4 md:px-6 lg:px-8 max-w-[1280px]">
          <div className="grid md:grid-cols-[55%_45%] gap-6 md:gap-8 items-center py-8 md:py-12">
            {/* Left Content */}
            <div className="text-white">
              <h1 className="text-[26px] sm:text-[28px] md:text-[32px] lg:text-[36px] font-heading font-bold mb-2 leading-tight">
                <span className="text-white">{settings?.hero_heading || 'Your Trusted Resource for'} </span>
                <span className="text-golden">{settings?.hero_highlight || 'FSO Exam Preparation'}</span>
              </h1>
              <p className="text-[13px] sm:text-[14px] md:text-[15px] text-gray-300 font-body mb-4 md:mb-5 leading-relaxed">
                {settings?.hero_subtitle || 'Comprehensive study materials, mock tests, and expert guidance for Food Safety Officers'}
              </p>
              <Link
                to="/ebooks"
                className="inline-block px-5 py-2.5 md:px-6 md:py-3 bg-golden text-navy text-[13px] md:text-[14px] font-semibold rounded-lg hover:bg-golden-light transition font-body"
              >
                Explore Resources
              </Link>
            </div>

            {/* Right Image - 16:9 Ratio */}
            <div className="relative">
              {/* Golden Curved Separator - Desktop Only */}
              <div className="absolute -left-6 md:-left-8 top-0 bottom-0 w-12 md:w-16 bg-golden rounded-l-full opacity-70 hidden md:block"></div>
              
              {/* Image Container */}
              <div className="relative aspect-video rounded-xl overflow-hidden shadow-xl bg-gray-800">
                <img
                  src={settings?.hero_image_url || settings?.founder_image_url || '/src/assets/hero.png'}
                  alt="FSO Exam Preparation"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.target.src = 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=1280&h=720&fit=crop'
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Explore Learning Resources Section - Compact Horizontal Cards */}
      <section className="py-6 md:py-10 bg-[#F8FAFC]">
        <div className="container mx-auto px-4 md:px-6 lg:px-8 max-w-[1280px]">
          <div className="flex items-center gap-2 mb-5 md:mb-6">
            <BookOpen className="w-5 h-5 md:w-6 md:h-6 text-teal flex-shrink-0" />
            <h2 className="text-[20px] md:text-[22px] lg:text-[24px] font-heading font-bold text-navy">
              Explore learning resources
            </h2>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
            {/* Ebooks Card - Compact Horizontal */}
            <Link to="/ebooks" className="group">
              <div className="bg-white rounded-xl p-3 md:p-4 shadow-sm hover:shadow-md transition-all border border-[#E2E8F0] flex items-center gap-3 md:gap-4 min-h-[88px] md:min-h-[100px]">
                <div className="bg-purple-100 p-2.5 md:p-3 rounded-lg flex-shrink-0">
                  <BookOpen className="w-10 h-10 md:w-11 md:h-11 text-purple-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-[16px] md:text-[17px] font-heading font-bold text-navy mb-1 leading-tight">
                    Ebooks
                  </h3>
                  <p className="text-[13px] md:text-[14px] text-gray-600 font-body leading-snug line-clamp-2">
                    Digital books and study materials
                  </p>
                </div>
                <div className="flex-shrink-0">
                  <div className="w-7 h-7 md:w-8 md:h-8 rounded-full bg-navy group-hover:bg-purple-600 transition flex items-center justify-center">
                    <ArrowRight className="w-4 h-4 text-white" />
                  </div>
                </div>
              </div>
            </Link>

            {/* Mock Tests Card - Compact Horizontal */}
            <Link to="/examinations" className="group">
              <div className="bg-white rounded-xl p-3 md:p-4 shadow-sm hover:shadow-md transition-all border border-[#E2E8F0] flex items-center gap-3 md:gap-4 min-h-[88px] md:min-h-[100px]">
                <div className="bg-blue-100 p-2.5 md:p-3 rounded-lg flex-shrink-0">
                  <ClipboardCheck className="w-10 h-10 md:w-11 md:h-11 text-blue-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-[16px] md:text-[17px] font-heading font-bold text-navy mb-1 leading-tight">
                    Mock Tests
                  </h3>
                  <p className="text-[13px] md:text-[14px] text-gray-600 font-body leading-snug line-clamp-2">
                    Practice exams and test series
                  </p>
                </div>
                <div className="flex-shrink-0">
                  <div className="w-7 h-7 md:w-8 md:h-8 rounded-full bg-navy group-hover:bg-blue-600 transition flex items-center justify-center">
                    <ArrowRight className="w-4 h-4 text-white" />
                  </div>
                </div>
              </div>
            </Link>

            {/* Video Courses Card - Compact Horizontal */}
            <Link to="/courses" className="group">
              <div className="bg-white rounded-xl p-3 md:p-4 shadow-sm hover:shadow-md transition-all border border-[#E2E8F0] flex items-center gap-3 md:gap-4 min-h-[88px] md:min-h-[100px]">
                <div className="bg-green-100 p-2.5 md:p-3 rounded-lg flex-shrink-0">
                  <Video className="w-10 h-10 md:w-11 md:h-11 text-green-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-[16px] md:text-[17px] font-heading font-bold text-navy mb-1 leading-tight">
                    Video Courses
                  </h3>
                  <p className="text-[13px] md:text-[14px] text-gray-600 font-body leading-snug line-clamp-2">
                    Interactive video lessons
                  </p>
                </div>
                <div className="flex-shrink-0">
                  <div className="w-7 h-7 md:w-8 md:h-8 rounded-full bg-navy group-hover:bg-green-600 transition flex items-center justify-center">
                    <ArrowRight className="w-4 h-4 text-white" />
                  </div>
                </div>
              </div>
            </Link>

            {/* Free Resources Card - Compact Horizontal */}
            <Link to="/free-resources" className="group">
              <div className="bg-white rounded-xl p-3 md:p-4 shadow-sm hover:shadow-md transition-all border border-[#E2E8F0] flex items-center gap-3 md:gap-4 min-h-[88px] md:min-h-[100px]">
                <div className="bg-orange-100 p-2.5 md:p-3 rounded-lg flex-shrink-0">
                  <Folder className="w-10 h-10 md:w-11 md:h-11 text-orange-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-[16px] md:text-[17px] font-heading font-bold text-navy mb-1 leading-tight">
                    Free Resources
                  </h3>
                  <p className="text-[13px] md:text-[14px] text-gray-600 font-body leading-snug line-clamp-2">
                    Free study materials and guides
                  </p>
                </div>
                <div className="flex-shrink-0">
                  <div className="w-7 h-7 md:w-8 md:h-8 rounded-full bg-navy group-hover:bg-orange-600 transition flex items-center justify-center">
                    <ArrowRight className="w-4 h-4 text-white" />
                  </div>
                </div>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* Latest Resources and Updates Section - Compact Horizontal Cards */}
      <section className="py-6 md:py-10 bg-white">
        <div className="container mx-auto px-4 md:px-6 lg:px-8 max-w-[1280px]">
          <div className="flex items-center gap-2 mb-5 md:mb-6">
            <span className="text-[20px] md:text-[24px]">📢</span>
            <h2 className="text-[20px] md:text-[22px] lg:text-[24px] font-heading font-bold text-navy">
              Latest resources and updates
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-3 md:gap-4">
            {/* Food Technology Card - Compact Horizontal */}
            <Link to="/courses" className="group">
              <div className="bg-[#F8FAFC] rounded-xl p-3 md:p-4 shadow-sm hover:shadow-md transition-all border border-[#E2E8F0] flex items-center gap-3 md:gap-4 min-h-[88px] md:min-h-[100px]">
                <div className="bg-teal/10 p-2.5 md:p-3 rounded-lg flex-shrink-0">
                  <Beaker className="w-10 h-10 md:w-11 md:h-11 text-teal" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-[16px] md:text-[17px] font-heading font-bold text-navy mb-1 leading-tight">
                    Food Technology
                  </h3>
                  <p className="text-[13px] md:text-[14px] text-gray-600 font-body leading-snug line-clamp-2">
                    Learning material and resources
                  </p>
                </div>
                <div className="flex-shrink-0">
                  <div className="w-7 h-7 md:w-8 md:h-8 rounded-full bg-navy group-hover:bg-teal transition flex items-center justify-center">
                    <ArrowRight className="w-4 h-4 text-white" />
                  </div>
                </div>
              </div>
            </Link>

            {/* FSSAI Updates Card - Compact Horizontal */}
            <Link to="/fssai-updates" className="group">
              <div className="bg-[#F8FAFC] rounded-xl p-3 md:p-4 shadow-sm hover:shadow-md transition-all border border-[#E2E8F0] flex items-center gap-3 md:gap-4 min-h-[88px] md:min-h-[100px]">
                <div className="bg-teal/10 p-2.5 md:p-3 rounded-lg flex-shrink-0">
                  <Briefcase className="w-10 h-10 md:w-11 md:h-11 text-teal" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-[16px] md:text-[17px] font-heading font-bold text-navy mb-1 leading-tight">
                    FSSAI Updates
                  </h3>
                  <p className="text-[13px] md:text-[14px] text-gray-600 font-body leading-snug line-clamp-2">
                    Regulatory notices and alerts
                  </p>
                </div>
                <div className="flex-shrink-0">
                  <div className="w-7 h-7 md:w-8 md:h-8 rounded-full bg-navy group-hover:bg-teal transition flex items-center justify-center">
                    <ArrowRight className="w-4 h-4 text-white" />
                  </div>
                </div>
              </div>
            </Link>

            {/* Free Resources Card - Compact Horizontal */}
            <Link to="/free-resources" className="group">
              <div className="bg-[#F8FAFC] rounded-xl p-3 md:p-4 shadow-sm hover:shadow-md transition-all border border-[#E2E8F0] flex items-center gap-3 md:gap-4 min-h-[88px] md:min-h-[100px]">
                <div className="bg-golden/10 p-2.5 md:p-3 rounded-lg flex-shrink-0">
                  <Folder className="w-10 h-10 md:w-11 md:h-11 text-golden" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-[16px] md:text-[17px] font-heading font-bold text-navy mb-1 leading-tight">
                    Free Resources
                  </h3>
                  <p className="text-[13px] md:text-[14px] text-gray-600 font-body leading-snug line-clamp-2">
                    Accessible preparation material
                  </p>
                </div>
                <div className="flex-shrink-0">
                  <div className="w-7 h-7 md:w-8 md:h-8 rounded-full bg-navy group-hover:bg-teal transition flex items-center justify-center">
                    <ArrowRight className="w-4 h-4 text-white" />
                  </div>
                </div>
              </div>
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}

export default Home
