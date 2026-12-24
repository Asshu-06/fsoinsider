import { useEffect, useState } from 'react'
import { BookOpen, FileText, ClipboardCheck, Folder, Beaker, Briefcase, ArrowRight, Video, GraduationCap, Package, PlayCircle, ShoppingCart, Star } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import EbookCourseTag from '../../components/public/EbookCourseTag'
import { enrichEbooksWithCourses } from '../../utils/ebookCourses'
import { useSettings } from '../../context/SettingsContext'
import { useAuth } from '../../context/AuthContext'

const CATEGORY_ICONS = [Beaker, BookOpen, FileText, ClipboardCheck, Briefcase, Folder, Video]

const Home = () => {
  const { settings } = useSettings()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [courseCategories, setCourseCategories] = useState([])
  const [ebooks, setEbooks] = useState([])
  const [courses, setCourses] = useState([])
  const [exams, setExams] = useState({ free: [], bundles: [] })
  const [freeResources, setFreeResources] = useState([])
  const [purchasedBundleIds, setPurchasedBundleIds] = useState(new Set())
  const [testimonials, setTestimonials] = useState([])
  const [feedbackForm, setFeedbackForm] = useState({ name: '', role: '', content: '', rating: 5 })
  const [feedbackMessage, setFeedbackMessage] = useState(null)
  const [submittingFeedback, setSubmittingFeedback] = useState(false)
  
  // Calculate discount percentage
  const getDiscountPercentage = (original, selling) => {
    if (!original || original <= selling) return 0
    return Math.round(((original - selling) / original) * 100)
  }
  const [videos, setVideos] = useState([])

  useEffect(() => {
    fetchCourseCategories()
    fetchGlimpseData()
  }, [])

  useEffect(() => {
    if (!user) {
      setPurchasedBundleIds(new Set())
      return
    }

    const fetchPurchasedBundles = async () => {
      const { data, error } = await supabase
        .from('purchases')
        .select('bundle_id')
        .eq('user_id', user.id)
        .eq('payment_status', 'completed')
        .not('bundle_id', 'is', null)

      if (error) {
        console.error('Error fetching homepage bundle access:', error)
        return
      }

      setPurchasedBundleIds(new Set((data || []).map(({ bundle_id }) => bundle_id)))
    }

    fetchPurchasedBundles()
  }, [user])

  const getVideoId = (url) => {
    if (!url) return null
    const match = url.match(/^.*(youtu\.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/)
    return match && match[2].length === 11 ? match[2] : null
  }

  const fetchCourseCategories = async () => {
    try {
      const { data, error } = await supabase.from('course_categories').select('id, name').order('name')
      if (error) throw error
      setCourseCategories(data || [])
    } catch (error) {
      console.error('Error fetching course categories:', error)
    }
  }

  const fetchGlimpseData = async () => {
    try {
      const [ebooksRes, coursesRes, freeExamsRes, bundlesRes, resourcesRes, videosRes, testimonialsRes] = await Promise.all([
        supabase.from('ebooks').select('id, title, sale_price, original_price, price, is_free, featured_image_url, cover_image_url, pdf_url, pdf_urls, preview_pages, preview_type').eq('published', true).order('created_at', { ascending: false }).limit(4),
        supabase.from('courses').select('*').eq('published', true).order('created_at', { ascending: false }).limit(4),
        supabase.from('examinations').select('id, title, duration_minutes, total_marks, is_free').eq('published', true).eq('is_free', true).order('created_at', { ascending: false }).limit(4),
        supabase.from('exam_bundles').select('id, title, description, price, original_price, thumbnail_url, validity_days').eq('status', 'published').order('created_at', { ascending: false }).limit(4),
        supabase.from('free_resources').select('id, title, resource_type, thumbnail_url').eq('visible', true).order('created_at', { ascending: false }).limit(4),
        supabase.from('youtube_previews').select('id, title, description, video_url, created_at').eq('published', true).order('created_at', { ascending: false }).limit(4),
        supabase.from('testimonials').select('id, name, role, content, rating').eq('published', true).order('created_at', { ascending: false }).limit(6),
      ])
      
      console.log('Courses query result:', coursesRes)
      console.log('Courses data:', coursesRes.data)
      console.log('Courses error:', coursesRes.error)
      if (videosRes.error) console.error('Error fetching YouTube previews:', videosRes.error)
      
      setEbooks(await enrichEbooksWithCourses(ebooksRes.data || []))
      setCourses(coursesRes.data || [])
      setExams({ free: freeExamsRes.data || [], bundles: bundlesRes.data || [] })
      setFreeResources(resourcesRes.data || [])
      setVideos(videosRes.data || [])
      if (testimonialsRes.error) console.error('Error fetching published testimonials:', testimonialsRes.error)
      setTestimonials(testimonialsRes.data || [])
    } catch (error) {
      console.error('Error fetching glimpse data:', error)
    }
  }

  const handleBundleAction = (bundle) => {
    if (purchasedBundleIds.has(bundle.id)) {
      navigate('/my-examination-papers')
      return
    }
    navigate(`/examination-bundles/${bundle.id}`)
  }

  const handleFeedbackSubmit = async (event) => {
    event.preventDefault()
    setSubmittingFeedback(true)
    setFeedbackMessage(null)

    try {
      const { error } = await supabase.from('testimonials').insert([{
        name: feedbackForm.name.trim(),
        role: feedbackForm.role.trim(),
        content: feedbackForm.content.trim(),
        rating: Number(feedbackForm.rating),
        published: false,
      }])

      if (error) throw error
      setFeedbackForm({ name: '', role: '', content: '', rating: 5 })
      setFeedbackMessage({ type: 'success', text: 'Thank you! Your feedback has been sent for review and will appear here after approval.' })
    } catch (error) {
      console.error('Error submitting homepage feedback:', error)
      setFeedbackMessage({ type: 'error', text: 'We could not submit your feedback. Please try again in a moment.' })
    } finally {
      setSubmittingFeedback(false)
    }
  }

  if (!settings) return null

  return (
    <div className="min-h-screen">
      {/* Hero Section - Enhanced with Curved Pattern Background */}
      <section className="bg-white relative overflow-hidden py-0">
        {/* Curved Background Pattern - Blue and Orange Waves */}
        <div className="absolute inset-0 overflow-hidden">
          {/* Base warm white */}
          <div className="absolute inset-0 bg-gradient-to-br from-orange-50 via-white to-blue-50"></div>
          <div className="pointer-events-none absolute -right-20 top-20 h-64 w-64 rounded-full bg-blue-100/50 blur-3xl md:hidden"></div>
          <div className="pointer-events-none absolute -left-24 bottom-0 h-56 w-72 rounded-full bg-orange-100/60 blur-3xl md:hidden"></div>

          {/* Top Left Blue Curve */}
          <svg className="absolute top-0 left-0 hidden h-full w-full md:block" viewBox="0 0 1440 500" preserveAspectRatio="none">
            <path d="M0,0 L0,350 Q360,250 720,320 T1440,280 L1440,0 Z" fill="#DBEAFE" opacity="0.5"/>
          </svg>

          {/* Bottom Right Orange Curve */}
          <svg className="absolute bottom-0 right-0 hidden h-full w-full md:block" viewBox="0 0 1440 500" preserveAspectRatio="none">
            <path d="M1440,500 L1440,150 Q1080,250 720,180 T0,220 L0,500 Z" fill="#FFEDD5" opacity="0.7"/>
          </svg>

          {/* Middle flowing orange wave */}
          <svg className="absolute inset-0 hidden h-full w-full md:block" viewBox="0 0 1440 500" preserveAspectRatio="none">
            <path d="M0,400 Q200,320 400,360 T800,330 T1200,350 T1440,300 L1440,500 L0,500 Z" fill="#FED7AA" opacity="0.35"/>
          </svg>

          {/* Top right blue swoosh */}
          <svg className="absolute inset-0 hidden h-full w-full md:block" viewBox="0 0 1440 500" preserveAspectRatio="none">
            <path d="M900,0 Q1050,80 1200,40 T1440,60 L1440,0 Z" fill="#BFDBFE" opacity="0.5"/>
          </svg>

          {/* Left side blue arc */}
          <svg className="absolute inset-0 hidden h-full w-full md:block" viewBox="0 0 1440 500" preserveAspectRatio="none">
            <path d="M0,0 Q120,100 80,220 T100,400 L0,400 Z" fill="#BAE6FD" opacity="0.3"/>
          </svg>

          {/* Center-right soft orange blob */}
          <svg className="absolute inset-0 hidden h-full w-full md:block" viewBox="0 0 1440 500" preserveAspectRatio="none">
            <ellipse cx="1100" cy="250" rx="280" ry="220" fill="#FDE68A" opacity="0.2"/>
          </svg>

          {/* Small decorative blue circle top-left */}
          <div className="absolute top-6 left-[40%] hidden h-16 w-16 rounded-full bg-blue-100 opacity-40 md:block"></div>
          <div className="absolute top-12 left-[42%] hidden h-8 w-8 rounded-full bg-blue-200 opacity-30 md:block"></div>

          {/* Small decorative orange dots */}
          <div className="absolute bottom-10 left-[30%] hidden h-12 w-12 rounded-full bg-orange-100 opacity-50 md:block"></div>
          <div className="absolute bottom-6 left-[32%] hidden h-6 w-6 rounded-full bg-orange-200 opacity-40 md:block"></div>

          {/* Diagonal thin accent line - orange */}
          <svg className="absolute inset-0 hidden h-full w-full md:block" viewBox="0 0 1440 500" preserveAspectRatio="none">
            <path d="M600,0 Q800,150 700,300 T800,500" stroke="#FB923C" strokeWidth="2" fill="none" opacity="0.15"/>
            <path d="M500,0 Q700,150 600,300 T700,500" stroke="#FB923C" strokeWidth="1.5" fill="none" opacity="0.1"/>
          </svg>

          {/* Diagonal thin accent line - blue */}
          <svg className="absolute inset-0 hidden h-full w-full md:block" viewBox="0 0 1440 500" preserveAspectRatio="none">
            <path d="M1100,0 Q1000,150 1100,300 T1000,500" stroke="#60A5FA" strokeWidth="2" fill="none" opacity="0.15"/>
            <path d="M1200,0 Q1100,150 1200,300 T1100,500" stroke="#60A5FA" strokeWidth="1.5" fill="none" opacity="0.1"/>
          </svg>
        </div>

        <div className="container mx-auto px-4 md:px-6 lg:px-8 max-w-[1400px] relative z-10">
          <div className="grid md:grid-cols-[48%_52%] gap-0 items-center min-h-[420px] md:min-h-[500px]">
            {/* Left Content */}
            <div className="py-8 md:py-12 pr-0 md:pr-6 z-10">
              {/* Yellow Badge */}
              <div className="inline-block bg-gradient-to-r from-yellow-400 to-orange-400 px-5 py-2.5 rounded-full mb-5 shadow-lg">
                <span className="text-[11px] md:text-[12px] font-bold text-white tracking-wide">
                  FSO INSIDER
                </span>
              </div>
              
              {/* Main Heading */}
              <h1 className="mb-4 leading-tight">
                <div className="text-[38px] sm:text-[44px] md:text-[50px] lg:text-[56px] font-black text-[#003366] leading-[1.15]">
                  Your Trusted Resource for <span className="text-[#FF6B35]">FSO</span> Examination Preparation
                </div>
              </h1>
              
              {/* Subheading */}
              <p className="text-[16px] md:text-[18px] lg:text-[19px] font-bold text-[#003366] mb-6">
                Study Smarter. Prepare Better. Achieve Your Goal.
              </p>
              
              {/* Features Grid - Horizontal Layout like Reference */}
              <div className="flex flex-wrap gap-x-8 gap-y-3 mb-7">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-[#FF6B35] flex items-center justify-center flex-shrink-0">
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <span className="text-[14px] md:text-[15px] font-bold text-[#003366]">Study Material</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-[#FF6B35] flex items-center justify-center flex-shrink-0">
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <span className="text-[14px] md:text-[15px] font-bold text-[#003366]">Mock Tests</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-[#FF6B35] flex items-center justify-center flex-shrink-0">
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <span className="text-[14px] md:text-[15px] font-bold text-[#003366]">Exam Updates</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-[#FF6B35] flex items-center justify-center flex-shrink-0">
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <span className="text-[14px] md:text-[15px] font-bold text-[#003366]">Syllabus & Exam Pattern</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-[#FF6B35] flex items-center justify-center flex-shrink-0">
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <span className="text-[14px] md:text-[15px] font-bold text-[#003366]">FSSAI Updates</span>
                </div>
              </div>

              {/* CTA Buttons */}
              <div className="flex flex-wrap gap-4">
                <Link
                  to="/courses"
                  className="inline-flex items-center gap-2 px-7 md:px-8 py-3.5 md:py-4 bg-[#FF6B35] text-white text-[14px] md:text-[15px] font-bold rounded-full hover:bg-[#FF5722] transition shadow-lg hover:shadow-xl"
                >
                  Explore Courses
                  <ArrowRight className="w-5 h-5" />
                </Link>
                
                <a
                  href={settings.youtube_channel_url || "https://www.youtube.com/@kalpana_FSO"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 md:px-7 py-3.5 md:py-4 bg-white border-2 border-gray-300 text-gray-700 text-[14px] md:text-[15px] font-bold rounded-full hover:border-red-500 hover:text-red-500 transition shadow-md"
                >
                  Visit YouTube Channel
                  <svg className="w-5 h-5 text-red-600" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                  </svg>
                </a>
              </div>
            </div>

            {/* Right Image Section - Image Left-Center of Circle */}
            <div className="relative flex w-full flex-col items-center justify-center gap-4 overflow-visible py-5 md:h-full md:w-auto md:flex-row md:gap-0 md:py-0">
              {/* Large Yellow Circle Background - Reduced Opacity */}
              <div className="absolute left-1/2 top-8 h-[290px] w-[290px] -translate-x-1/2 rounded-full bg-gradient-to-br from-[#FFE082] to-[#FFDB6D] opacity-35 md:left-auto md:right-[10%] md:top-1/2 md:h-[420px] md:w-[420px] md:translate-x-0 md:-translate-y-1/2 md:opacity-40 lg:h-[460px] lg:w-[460px]"></div>
              
              {/* Founder Image - Original Colors */}
              {(settings.founder_image_url || settings.hero_image_url) && (
                <div className="relative z-10 flex h-[340px] w-full items-end justify-center sm:h-[390px] md:h-full md:w-auto md:-ml-16">
                  <img
                    src={settings.founder_image_url || settings.hero_image_url}
                    alt="Kalpana Yadav - FSO Educator & Founder"
                    className="relative h-[330px] max-w-full object-contain object-bottom sm:h-[380px] md:h-[500px] md:object-cover md:object-top lg:h-[540px]"
                    style={{
                      filter: 'drop-shadow(0 30px 60px rgba(0, 0, 0, 0.15))',
                      maskImage: 'linear-gradient(to bottom, black 92%, transparent 100%)',
                      WebkitMaskImage: 'linear-gradient(to bottom, black 92%, transparent 100%)'
                    }}
                  />
                </div>
              )}
              
              {/* Founder details stack below the portrait on mobile; retain the desktop overlay. */}
              <div className="relative z-20 w-full max-w-md rounded-2xl bg-white/90 p-4 text-center shadow-lg backdrop-blur-sm md:absolute md:right-4 md:top-8 md:w-auto md:max-w-[240px] md:rounded-none md:bg-transparent md:p-0 md:text-left md:shadow-none md:backdrop-blur-none lg:right-8">
                <h3 className="mb-2 text-[22px] font-bold leading-tight text-[#2C3E50] md:mb-3 md:text-[32px]">
                  {settings.founder_name || 'Kalpana Yadav'}
                </h3>
                <p className="text-[12px] font-semibold leading-relaxed text-[#2C3E50] md:text-[13px]">
                  Former Govt. Food Safety Officer
                </p>
                <p className="text-[12px] font-semibold leading-relaxed text-[#2C3E50] md:text-[13px]">
                  6+ Years of Experience
                </p>
                <p className="text-[12px] font-semibold leading-relaxed text-[#2C3E50] md:text-[13px]">
                  B.Tech Food Technology|DU
                </p>
                <p className="text-[12px] font-semibold leading-relaxed text-[#2C3E50] md:text-[13px]">
                  M.tech Food Engineering|NIFTEM
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Explore Learning Resources Section - Compact Horizontal Cards */}
      <section className="py-6 md:py-10 bg-white">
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
            <Link to="/examination-bundles" className="group">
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

      {/* ── Ebooks ── */}
      {ebooks.length > 0 && (
        <section className="py-8 md:py-12 bg-blue-50">
          <div className="container mx-auto px-4 md:px-6 lg:px-8 max-w-[1280px]">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-purple-600" />
                <h2 className="text-[20px] md:text-[22px] font-heading font-bold text-navy">Ebooks</h2>
              </div>
              <Link to="/ebooks" className="text-sm font-semibold text-purple-600 hover:text-purple-700 flex items-center gap-1">
                View All <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {ebooks.map((ebook) => {
                const discount = getDiscountPercentage(ebook.original_price, ebook.sale_price || ebook.price)
                
                return (
                <div key={ebook.id} className="group bg-white rounded-xl shadow-sm hover:shadow-md transition border border-[#E2E8F0] overflow-hidden flex flex-col">
                  <Link to={`/ebooks/${ebook.id}`} className="relative">
                    <div className="aspect-video bg-gray-100 overflow-hidden">
                      {ebook.featured_image_url || ebook.cover_image_url ? (
                        <img src={ebook.featured_image_url || ebook.cover_image_url} alt={ebook.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-purple-50">
                          <BookOpen className="w-12 h-12 text-purple-300" />
                        </div>
                      )}
                    </div>
                  </Link>
                  
                  {/* Discount Badge - Below Image */}
                  {discount > 0 && !ebook.is_free && (
                    <div className="px-3 pt-2">
                      <span className="inline-block bg-red-500 text-white px-2 py-1 rounded-full text-xs font-bold shadow-md">
                        {discount}% OFF
                      </span>
                    </div>
                  )}
                  
                  <div className="p-3 flex flex-col flex-1">
                    <Link to={`/ebooks/${ebook.id}`}>
                      <EbookCourseTag courseNames={ebook.courseNames} className="mb-2" />
                      <h3 className="text-[13px] font-semibold text-navy line-clamp-2 mb-3 leading-snug hover:text-purple-600 transition">{ebook.title}</h3>
                    </Link>
                    
                    {/* Pricing and Buy Now Button - Single Line */}
                    {ebook.is_free ? (
                      <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <span className="inline-block px-2 py-1 bg-green-100 text-green-700 text-xs font-bold rounded">FREE</span>
                        <Link 
                          to={`/ebooks/${ebook.id}`}
                          className="w-full sm:w-auto justify-center px-4 py-1.5 bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-600 hover:to-orange-600 text-white text-xs font-semibold rounded-lg transition flex items-center gap-1 shadow-md"
                        >
                          View <ArrowRight className="w-3 h-3" />
                        </Link>
                      </div>
                    ) : (
                      <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex flex-col">
                          <div className="text-[16px] font-bold text-purple-600">
                            ₹{(ebook.sale_price || ebook.price || 0).toLocaleString()}
                          </div>
                          {discount > 0 && ebook.original_price && (
                            <div className="text-[11px] text-gray-400 line-through">
                              ₹{ebook.original_price.toLocaleString()}
                            </div>
                          )}
                        </div>
                        <Link 
                          to={`/ebooks/${ebook.id}`}
                          className="w-full sm:w-auto justify-center px-4 py-1.5 bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-600 hover:to-orange-600 text-white text-xs font-semibold rounded-lg transition flex items-center gap-1 shadow-md whitespace-nowrap"
                        >
                          Buy Now <ArrowRight className="w-3 h-3" />
                        </Link>
                      </div>
                    )}
                  </div>
                </div>
              )})}
            </div>
          </div>
        </section>
      )}

      {/* ── Mock Tests Section ── */}
      {(exams.free.length > 0 || exams.bundles.length > 0) && (
        <section className="py-8 md:py-12 bg-white">
          <div className="container mx-auto px-4 md:px-6 lg:px-8 max-w-[1280px]">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <ClipboardCheck className="w-5 h-5 text-blue-600" />
                <h2 className="text-[20px] md:text-[22px] font-heading font-bold text-navy">Mock Tests</h2>
              </div>
            </div>

            {/* Free Mock Tests */}
            {exams.free.length > 0 && (
              <div className="mb-8">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-[18px] md:text-[20px] font-heading font-bold text-navy flex items-center gap-2">
                    <span className="px-3 py-1 bg-green-100 text-green-700 text-sm font-semibold rounded-full">Free</span>
                    Free Mock Tests
                  </h3>
                  <Link to="/examinations" className="text-sm font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1">
                    Take Test <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {exams.free.map((exam) => (
                    <Link to={`/examinations/${exam.id}`} key={exam.id}
                      className="group bg-white rounded-xl p-4 border border-[#E2E8F0] hover:border-green-300 hover:shadow-md transition">
                      <div className="flex items-center justify-between mb-3">
                        <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                          <ClipboardCheck className="w-5 h-5 text-green-600" />
                        </div>
                        <span className="px-2 py-1 bg-green-500 text-white text-xs font-bold rounded-full">FREE</span>
                      </div>
                      <h3 className="text-[14px] font-semibold text-navy line-clamp-2 mb-2 leading-snug">{exam.title}</h3>
                      <div className="flex items-center gap-3 text-[12px] text-gray-500">
                        {exam.duration_minutes && <span>⏱ {exam.duration_minutes} min</span>}
                        {exam.total_marks && <span>📊 {exam.total_marks} marks</span>}
                      </div>
                      <div className="mt-3">
                        <span className="inline-block px-3 py-1.5 bg-[#6246EA] text-white text-xs font-semibold rounded-lg hover:bg-[#5235D8] transition">
                          Attempt Now
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Test Series (Bundles) */}
            {exams.bundles.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-[18px] md:text-[20px] font-heading font-bold text-navy flex items-center gap-2">
                    <Package className="w-5 h-5 text-purple-600" />
                    Test Series (Bundles)
                  </h3>
                  <Link to="/examination-bundles" className="text-sm font-semibold text-purple-600 hover:text-purple-700 flex items-center gap-1">
                    Unlock Test Series <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {exams.bundles.map((bundle) => {
                    const discount = bundle.original_price && bundle.original_price > bundle.price
                      ? Math.round(((bundle.original_price - bundle.price) / bundle.original_price) * 100)
                      : 0;
                    const purchased = purchasedBundleIds.has(bundle.id)
                    
                    return (
                      <div key={bundle.id}
                        onClick={() => navigate(`/examination-bundles/${bundle.id}`)}
                        onKeyDown={(event) => {
                          if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
                            event.preventDefault()
                            navigate(`/examination-bundles/${bundle.id}`)
                          }
                        }}
                        role="link"
                        tabIndex={0}
                        className="group cursor-pointer bg-white rounded-xl shadow-sm hover:shadow-md transition border border-[#E2E8F0] overflow-hidden focus:outline-none focus:ring-2 focus:ring-purple-500">
                        <div className="aspect-video bg-gradient-to-br from-purple-100 to-blue-100 overflow-hidden flex items-center justify-center relative">
                          {bundle.thumbnail_url ? (
                            <img src={bundle.thumbnail_url} alt={bundle.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                          ) : (
                            <Package className="w-12 h-12 text-purple-400" />
                          )}
                        </div>
                        <div className="p-3">
                          {/* Promotional Badges Below Banner */}
                          {discount > 0 && (
                            <div className="mb-2">
                              <span className="inline-block bg-red-500 text-white px-2 py-0.5 rounded-full text-xs font-bold shadow-sm">
                                {discount}% OFF
                              </span>
                            </div>
                          )}
                          <h3 className="text-[13px] font-semibold text-navy line-clamp-2 mb-1 leading-snug">{bundle.title}</h3>
                          <div className="flex items-baseline gap-2">
                            <p className="text-[14px] font-bold text-purple-600">₹{(bundle.price || 0).toLocaleString()}</p>
                            {bundle.original_price && bundle.original_price > bundle.price && (
                              <p className="text-[11px] text-gray-400 line-through">₹{bundle.original_price.toLocaleString()}</p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation()
                              handleBundleAction(bundle)
                            }}
                            className={`mt-3 w-full flex items-center justify-center gap-2 px-3 py-2 text-white rounded-lg shadow-sm transition ${purchased ? 'bg-green-600 hover:bg-green-700' : 'bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-600 hover:to-orange-600'}`}
                          >
                            <span className="text-xs font-bold">{purchased ? 'Access' : 'Buy Now'}</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* ── GLIMPSE: Courses ── */}
      {courses.length > 0 && (
        <section className="py-8 md:py-12 bg-blue-50">
          <div className="container mx-auto px-4 md:px-6 lg:px-8 max-w-[1280px]">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-green-600" />
                <h2 className="text-[20px] md:text-[22px] font-heading font-bold text-navy">Courses</h2>
              </div>
              <Link to="/courses" className="text-sm font-semibold text-green-600 hover:text-green-700 flex items-center gap-1">
                View All <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {courses.map((course) => {
                const discount = getDiscountPercentage(course.original_price, course.price)
                
                return (
                <div key={course.id} className="group bg-white rounded-xl shadow-sm hover:shadow-md transition border border-[#E2E8F0] overflow-hidden flex flex-col">
                  <Link to={`/courses/${course.id}`} className="relative">
                    <div className="aspect-video bg-gray-100 overflow-hidden">
                      {course.image_url ? (
                        <img src={course.image_url} alt={course.title}
                          className="w-full h-full object-contain" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-green-50">
                          <GraduationCap className="w-10 h-10 text-green-300" />
                        </div>
                      )}
                    </div>
                  </Link>
                  
                  {/* Discount Badge - Below Image */}
                  {discount > 0 && (
                    <div className="px-3 pt-2">
                      <span className="inline-block bg-red-500 text-white px-2 py-1 rounded-full text-xs font-bold shadow-md">
                        {discount}% OFF
                      </span>
                    </div>
                  )}
                  
                  <div className="p-3 flex flex-col flex-1">
                    <Link to={`/courses/${course.id}`}>
                      <h3 className="text-[13px] font-semibold text-navy line-clamp-2 mb-3 leading-snug hover:text-green-600 transition">{course.title}</h3>
                    </Link>
                    
                    {/* Pricing and Buy Now Button - Single Line */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-col">
                        <div className="text-[16px] font-bold text-green-600">
                          ₹{(course.price || 0).toLocaleString()}
                        </div>
                        {discount > 0 && course.original_price && (
                          <div className="text-[11px] text-gray-400 line-through">
                            ₹{course.original_price.toLocaleString()}
                          </div>
                        )}
                      </div>
                      <Link 
                        to={`/courses/${course.id}`}
                        className="px-4 py-1.5 bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-600 hover:to-orange-600 text-white text-xs font-semibold rounded-lg transition flex items-center gap-1 shadow-md whitespace-nowrap"
                      >
                        Buy Now <ArrowRight className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>
                </div>
              )})}
            </div>
          </div>
        </section>
      )}

      {/* ── GLIMPSE: Video Previews ── */}
      {videos.length > 0 && (
        <section className="py-8 md:py-12 bg-white">
          <div className="container mx-auto px-4 md:px-6 lg:px-8 max-w-[1280px]">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <PlayCircle className="w-5 h-5 text-purple-600" />
                <h2 className="text-[20px] md:text-[22px] font-heading font-bold text-navy">Video Previews</h2>
              </div>
              <Link to="/video-previews" className="text-sm font-semibold text-purple-600 hover:text-purple-700 flex items-center gap-1">
                View All <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {videos.map((video) => {
                const videoId = getVideoId(video.video_url)
                return (
                  <div key={video.id} className="bg-white rounded-xl shadow-sm hover:shadow-md transition border border-[#E2E8F0] overflow-hidden group">
                    {/* Thumbnail */}
                    <div className="relative aspect-video bg-gray-900">
                      {videoId ? (
                        <img
                          src={`https://img.youtube.com/vi/${videoId}/mqdefault.jpg`}
                          alt={video.title}
                          className="w-full h-full object-cover group-hover:opacity-90 transition"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-purple-50">
                          <Video className="w-10 h-10 text-purple-300" />
                        </div>
                      )}
                      {/* Play button overlay */}
                      <a
                        href={video.video_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="absolute inset-0 flex items-center justify-center"
                      >
                        <div className="w-12 h-12 bg-red-600 rounded-full flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                          <PlayCircle className="w-7 h-7 text-white" />
                        </div>
                      </a>
                    </div>
                    {/* Info */}
                    <div className="p-3">
                      <h3 className="text-[13px] font-semibold text-navy line-clamp-2 leading-snug">{video.title}</h3>
                      {video.description && (
                        <p className="text-[12px] text-gray-500 line-clamp-1 mt-1">{video.description}</p>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </section>
      )}

      <section className="bg-gradient-to-br from-blue-50 via-white to-orange-50 py-10 md:py-14">
        <div className="container mx-auto max-w-[1280px] px-4 md:px-6 lg:px-8">
          <div className="mb-8 text-center">
            <p className="mb-2 text-sm font-bold uppercase tracking-wider text-orange-600">Student stories & feedback</p>
            <h2 className="text-2xl font-heading font-bold text-navy md:text-3xl">What our learners say</h2>
            <p className="mx-auto mt-2 max-w-2xl text-gray-600">Share your experience with FSO Insider. Feedback is reviewed before it appears publicly.</p>
          </div>

          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
            <div>
              {testimonials.length > 0 ? (
                <div>
                  <p className="mb-2 text-xs font-medium text-gray-500">Swipe left or right to read more stories</p>
                  <div className="scrollbar-hide flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 pr-2">
                  {testimonials.map((testimonial) => (
                    <article key={testimonial.id} className="flex min-h-[235px] w-[min(86vw,340px)] flex-shrink-0 snap-start flex-col rounded-2xl border border-blue-100 bg-white p-5 shadow-sm md:w-[340px]">
                      <div className="mb-4 flex items-center gap-1" aria-label={`${testimonial.rating || 5} out of 5 stars`}>
                        {[...Array(5)].map((_, index) => (
                          <Star key={index} className={`h-4 w-4 ${index < (testimonial.rating || 5) ? 'fill-amber-400 text-amber-400' : 'text-gray-300'}`} />
                        ))}
                      </div>
                      <p className="flex-1 whitespace-pre-line text-gray-700">“{testimonial.content}”</p>
                      <div className="mt-5 border-t border-gray-100 pt-4">
                        <p className="font-semibold text-navy">{testimonial.name}</p>
                        {testimonial.role && <p className="mt-1 text-sm text-gray-500">{testimonial.role}</p>}
                      </div>
                    </article>
                  ))}
                  </div>
                </div>
              ) : (
                <div className="flex h-full min-h-48 items-center justify-center rounded-2xl border border-dashed border-blue-200 bg-white/70 p-8 text-center text-gray-600">
                  Be the first to share your experience. Approved feedback will appear here.
                </div>
              )}
            </div>

            <form onSubmit={handleFeedbackSubmit} className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm sm:p-6">
              <h3 className="mb-1 text-lg font-bold text-navy">Share Your Feedback</h3>
              <p className="mb-4 text-xs text-gray-600">Feedback is reviewed before it is displayed.</p>

              <div className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="feedback-name" className="mb-1 block text-xs font-medium text-gray-700">Your name</label>
                    <input id="feedback-name" type="text" required maxLength={100} value={feedbackForm.name}
                    onChange={(event) => setFeedbackForm({ ...feedbackForm, name: event.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100" />
                  </div>
                  <div>
                    <label htmlFor="feedback-role" className="mb-1 block text-xs font-medium text-gray-700">Role or designation</label>
                    <input id="feedback-role" type="text" required maxLength={120} placeholder="e.g. FSO aspirant"
                    value={feedbackForm.role} onChange={(event) => setFeedbackForm({ ...feedbackForm, role: event.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100" />
                  </div>
                </div>
                <div>
                  <label htmlFor="feedback-rating" className="mb-1 block text-xs font-medium text-gray-700">Rating</label>
                  <select id="feedback-rating" value={feedbackForm.rating} onChange={(event) => setFeedbackForm({ ...feedbackForm, rating: Number(event.target.value) })}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100">
                    {[5, 4, 3, 2, 1].map((rating) => <option key={rating} value={rating}>{rating} {rating === 1 ? 'star' : 'stars'}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="feedback-content" className="mb-1 block text-xs font-medium text-gray-700">Your feedback</label>
                  <textarea id="feedback-content" required rows={3} maxLength={1500} value={feedbackForm.content}
                    onChange={(event) => setFeedbackForm({ ...feedbackForm, content: event.target.value })}
                    placeholder="Tell us how FSO Insider has helped with your preparation..."
                    className="w-full resize-y rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100" />
                </div>
              </div>

              {feedbackMessage && (
                <p role="status" className={`mt-3 rounded-lg px-3 py-2 text-xs ${feedbackMessage.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-700'}`}>
                  {feedbackMessage.text}
                </p>
              )}
              <button type="submit" disabled={submittingFeedback}
                className="mt-3 inline-flex items-center justify-center gap-2 rounded-lg bg-[#FF6B35] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#e95a28] disabled:cursor-not-allowed disabled:opacity-60">
                {submittingFeedback ? 'Submitting…' : 'Send Feedback for Review'}
              </button>
            </form>
          </div>
        </div>
      </section>
    </div>
  )
}

export default Home
