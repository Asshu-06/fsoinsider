import { useEffect, useState } from 'react'
import { BookOpen, FileText, ClipboardCheck, Folder, Beaker, Briefcase, ArrowRight, Video, GraduationCap, Package, PlayCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useSettings } from '../../context/SettingsContext'

const CATEGORY_ICONS = [Beaker, BookOpen, FileText, ClipboardCheck, Briefcase, Folder, Video]

const Home = () => {
  const { settings } = useSettings()
  const [courseCategories, setCourseCategories] = useState([])
  const [ebooks, setEbooks] = useState([])
  const [courses, setCourses] = useState([])
  const [exams, setExams] = useState({ free: [], bundles: [] })
  const [freeResources, setFreeResources] = useState([])
  const [videos, setVideos] = useState([])

  useEffect(() => {
    fetchCourseCategories()
    fetchGlimpseData()
  }, [])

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
      const [ebooksRes, coursesRes, freeExamsRes, bundlesRes, resourcesRes, videosRes] = await Promise.all([
        supabase.from('ebooks').select('id, title, sale_price, original_price, price, featured_image_url, cover_image_url').eq('published', true).order('created_at', { ascending: false }).limit(4),
        supabase.from('courses').select('id, title, price, image_url').eq('published', true).order('created_at', { ascending: false }).limit(4),
        supabase.from('examinations').select('id, title, duration_minutes, total_marks, is_free').eq('published', true).eq('is_free', true).order('created_at', { ascending: false }).limit(4),
        supabase.from('exam_bundles').select('id, title, price, original_price, thumbnail_url').eq('status', 'published').order('created_at', { ascending: false }).limit(4),
        supabase.from('free_resources').select('id, title, resource_type, thumbnail_url').eq('visible', true).order('created_at', { ascending: false }).limit(4),
        supabase.from('youtube_previews').select('id, title, description, video_url').eq('published', true).order('created_at', { ascending: false }).limit(4),
      ])
      setEbooks(ebooksRes.data || [])
      setCourses(coursesRes.data || [])
      setExams({ free: freeExamsRes.data || [], bundles: bundlesRes.data || [] })
      setFreeResources(resourcesRes.data || [])
      setVideos(videosRes.data || [])
    } catch (error) {
      console.error('Error fetching glimpse data:', error)
    }
  }

  if (!settings) return null

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="bg-white relative overflow-hidden py-4 md:py-6 lg:py-8">
        <div className="container mx-auto px-4 md:px-6 lg:px-8 max-w-[1280px]">
          {/* Floating Rounded Rectangle Container */}
          <div className="bg-white rounded-[24px] md:rounded-[30px] shadow-xl border border-[#E2E8F0] p-6 md:p-8 lg:p-10">
            <div className="grid md:grid-cols-[55%_45%] gap-6 md:gap-8 lg:gap-10 items-center">
            {/* Left Content */}
            <div className="text-[#172033]">
              {/* FSO INSIDER Badge in Light Pastel Box */}
              {settings.hero_badge && (
                <div className="inline-block bg-[#F0F7FF] px-4 py-2 rounded-lg mb-6">
                  <span className="text-[11px] font-bold tracking-widest uppercase text-[#172033]">
                    {settings.hero_badge}
                  </span>
                </div>
              )}
              
              <h1 className="text-[28px] sm:text-[32px] md:text-[36px] lg:text-[42px] font-heading font-bold mb-5 leading-tight">
                <span className="text-[#172033]">{settings.hero_heading} </span>
                <span className="text-[#6246EA]">{settings.hero_highlight}</span>
              </h1>
              
              {/* Hero Features with Checkmarks */}
              {settings.hero_features && settings.hero_features.length > 0 && (
                <div className="flex flex-wrap gap-3 mb-6">
                  {settings.hero_features.map((feature, i) => (
                    <div key={i} className="flex items-center gap-2 text-[13px] font-medium text-[#172033]">
                      <div className="w-5 h-5 rounded-full bg-[#EFEAFE] flex items-center justify-center flex-shrink-0">
                        <svg className="w-3 h-3 text-[#6246EA]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                      <span>{feature}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Author Credentials */}
              {settings.founder_name && (
                <div className="mb-6 text-[14px] text-[#667085] space-y-1">
                  <p className="font-semibold text-[#172033]">By {settings.founder_name}</p>
                  {settings.founder_designation && <p>{settings.founder_designation}</p>}
                  {settings.founder_experience && <p>{settings.founder_experience}</p>}
                  {settings.founder_qualification && <p>{settings.founder_qualification}</p>}
                  {settings.founder_qualification_2 && <p>{settings.founder_qualification_2}</p>}
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-3">
                <Link
                  to="/ebooks"
                  className="inline-flex items-center gap-3 pl-6 pr-2 py-2 bg-[#6246EA] text-white text-[14px] font-semibold rounded-full hover:bg-[#5235D8] transition shadow-lg"
                >
                  Explore Ebooks
                  <div className="w-9 h-9 rounded-full bg-white flex items-center justify-center">
                    <svg className="w-4 h-4 text-[#6246EA]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </Link>
                
                <a
                  href={settings.youtube_channel_url || "https://www.youtube.com/@kalpana_FSO"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-white text-[#172033] text-[14px] font-semibold rounded-full border border-[#E2E8F0] hover:shadow-md transition shadow-sm"
                >
                  Visit YouTube Channel
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                  </svg>
                </a>
              </div>
            </div>

            {/* Right Image */}
            <div className="relative">
              {(settings.founder_image_url || settings.hero_image_url) && (
                <div className="relative aspect-[3/4] rounded-2xl overflow-hidden shadow-2xl bg-gray-100 max-w-sm mx-auto p-4">
                  <div className="relative w-full h-full rounded-xl overflow-hidden shadow-lg">
                    <img
                      src={settings.founder_image_url || settings.hero_image_url}
                      alt="FSO Exam Preparation"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
          </div> {/* End of Floating Rounded Rectangle Container */}
        </div>
      </section>

      {/* Explore Learning Resources Section - Compact Horizontal Cards */}
      <section className="py-6 md:py-10 bg-[#E0E7FF]">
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

      {/* ── Complete Study Guides & E-books ── */}
      {ebooks.length > 0 && (
        <section className="py-8 md:py-12 bg-[#FFF0F5]">
          <div className="container mx-auto px-4 md:px-6 lg:px-8 max-w-[1280px]">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-purple-600" />
                <h2 className="text-[20px] md:text-[22px] font-heading font-bold text-navy">Complete Study Guides & E-books</h2>
              </div>
              <Link to="/ebooks" className="text-sm font-semibold text-purple-600 hover:text-purple-700 flex items-center gap-1">
                View All <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {ebooks.map((ebook) => (
                <Link to={`/ebooks/${ebook.id}`} key={ebook.id} className="group bg-white rounded-xl shadow-sm hover:shadow-md transition border border-[#E2E8F0] overflow-hidden">
                  <div className="aspect-[3/4] bg-gray-100 overflow-hidden">
                    {ebook.featured_image_url || ebook.cover_image_url ? (
                      <img src={ebook.featured_image_url || ebook.cover_image_url} alt={ebook.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-purple-50">
                        <BookOpen className="w-12 h-12 text-purple-300" />
                      </div>
                    )}
                  </div>
                  <div className="p-3">
                    <h3 className="text-[13px] font-semibold text-navy line-clamp-2 mb-1 leading-snug">{ebook.title}</h3>
                    <p className="text-[14px] font-bold text-purple-600">₹{(ebook.sale_price || ebook.price || 0).toLocaleString()}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── Mock Tests Section ── */}
      {(exams.free.length > 0 || exams.bundles.length > 0) && (
        <section className="py-8 md:py-12 bg-[#F0FDF4]">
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
                    
                    return (
                      <Link to={`/examination-bundles/${bundle.id}`} key={bundle.id}
                        className="group bg-white rounded-xl shadow-sm hover:shadow-md transition border border-[#E2E8F0] overflow-hidden">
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
                        </div>
                      </Link>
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
        <section className="py-8 md:py-12 bg-[#FEF9C3]">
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
              {courses.map((course) => (
                <Link to={`/courses/${course.id}`} key={course.id}
                  className="group bg-white rounded-xl shadow-sm hover:shadow-md transition border border-[#E2E8F0] overflow-hidden">
                  <div className="aspect-video bg-gray-100 overflow-hidden">
                    {course.image_url ? (
                      <img src={course.image_url} alt={course.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-green-50">
                        <GraduationCap className="w-10 h-10 text-green-300" />
                      </div>
                    )}
                  </div>
                  <div className="p-3">
                    <h3 className="text-[13px] font-semibold text-navy line-clamp-2 mb-1 leading-snug">{course.title}</h3>
                    <p className="text-[14px] font-bold text-green-600">₹{(course.price || 0).toLocaleString()}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── GLIMPSE: Free Resources ── */}
      {freeResources.length > 0 && (
        <section className="py-8 md:py-12 bg-[#FFFBEB]">
          <div className="container mx-auto px-4 md:px-6 lg:px-8 max-w-[1280px]">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <Folder className="w-5 h-5 text-orange-500" />
                <h2 className="text-[20px] md:text-[22px] font-heading font-bold text-navy">Free Resources</h2>
              </div>
              <Link to="/free-resources" className="text-sm font-semibold text-orange-500 hover:text-orange-600 flex items-center gap-1">
                View All <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {freeResources.map((resource) => (
                <Link to="/free-resources" key={resource.id}
                  className="group bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] hover:border-orange-300 hover:shadow-md transition overflow-hidden">
                  <div className="aspect-video bg-orange-50 overflow-hidden">
                    {resource.thumbnail_url ? (
                      <img src={resource.thumbnail_url} alt={resource.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Folder className="w-10 h-10 text-orange-300" />
                      </div>
                    )}
                  </div>
                  <div className="p-3">
                    <span className="text-[11px] font-semibold uppercase text-orange-500 bg-orange-50 px-2 py-0.5 rounded">
                      {resource.resource_type}
                    </span>
                    <h3 className="text-[13px] font-semibold text-navy line-clamp-2 mt-1 leading-snug">{resource.title}</h3>
                    <p className="text-[12px] text-green-600 font-semibold mt-1">Free</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
      {/* ── GLIMPSE: Video Previews ── */}
      {videos.length > 0 && (
        <section className="py-8 md:py-12 bg-[#FDF4FF]">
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
    </div>
  )
}

export default Home
