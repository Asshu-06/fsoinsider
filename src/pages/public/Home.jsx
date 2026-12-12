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
  const [exams, setExams] = useState([])
  const [freeResources, setFreeResources] = useState([])
  const [videos, setVideos] = useState([])
  const [latestUpdates, setLatestUpdates] = useState([])

  useEffect(() => {
    fetchCourseCategories()
    fetchGlimpseData()
    fetchLatestUpdates()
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

  const fetchLatestUpdates = async () => {
    try {
      const [fssaiRes, vacancyRes] = await Promise.all([
        supabase.from('fssai_updates').select('id, title, update_date, description').eq('published', true).order('update_date', { ascending: false }).limit(3),
        supabase.from('vacancy_alerts').select('id, title, last_date, organization').eq('published', true).order('created_at', { ascending: false }).limit(3),
      ])
      const fssai = (fssaiRes.data || []).map(u => ({ ...u, _type: 'fssai' }))
      const vacancy = (vacancyRes.data || []).map(u => ({ ...u, _type: 'vacancy' }))
      // Interleave and take top 6
      const merged = []
      const max = Math.max(fssai.length, vacancy.length)
      for (let i = 0; i < max; i++) {
        if (fssai[i]) merged.push(fssai[i])
        if (vacancy[i]) merged.push(vacancy[i])
      }
      setLatestUpdates(merged.slice(0, 6))
    } catch (error) {
      console.error('Error fetching latest updates:', error)
    }
  }

  const fetchGlimpseData = async () => {
    try {
      const [ebooksRes, coursesRes, examsRes, resourcesRes, videosRes] = await Promise.all([
        supabase.from('ebooks').select('id, title, sale_price, original_price, price, featured_image_url, cover_image_url').eq('published', true).order('created_at', { ascending: false }).limit(4),
        supabase.from('courses').select('id, title, price, image_url').eq('published', true).order('created_at', { ascending: false }).limit(4),
        supabase.from('examinations').select('id, title, duration_minutes, total_marks').eq('published', true).order('created_at', { ascending: false }).limit(4),
        supabase.from('free_resources').select('id, title, resource_type, thumbnail_url').eq('visible', true).order('created_at', { ascending: false }).limit(4),
        supabase.from('youtube_previews').select('id, title, description, video_url').eq('published', true).order('created_at', { ascending: false }).limit(4),
      ])
      setEbooks(ebooksRes.data || [])
      setCourses(coursesRes.data || [])
      setExams(examsRes.data || [])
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
      <section className="bg-gradient-to-br from-[#062C45] to-[#10445C] relative overflow-hidden">
        <div className="container mx-auto px-4 md:px-6 lg:px-8 max-w-[1280px]">
          <div className="grid md:grid-cols-[55%_45%] gap-6 md:gap-8 lg:gap-10 items-center py-10 md:py-14 lg:py-16 min-h-[420px] md:min-h-[450px] lg:min-h-[480px]">
            {/* Left Content */}
            <div className="text-white">
              {settings.hero_badge && (
                <span className="inline-block text-[12px] font-semibold tracking-widest uppercase text-golden bg-golden/10 border border-golden/30 px-3 py-1 rounded-full mb-4">
                  {settings.hero_badge}
                </span>
              )}
              <h1 className="text-[28px] sm:text-[32px] md:text-[36px] lg:text-[42px] font-heading font-bold mb-3 md:mb-4 leading-tight">
                <span className="text-white">{settings.hero_heading} </span>
                <span className="text-golden">{settings.hero_highlight}</span>
              </h1>
              <p className="text-[14px] sm:text-[15px] md:text-[16px] text-gray-200 font-body mb-5 md:mb-6 leading-relaxed max-w-xl">
                {settings.hero_subtitle}
              </p>
              {/* Hero Features */}
              {settings.hero_features && settings.hero_features.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-6">
                  {settings.hero_features.map((feature, i) => (
                    <span key={i} className="text-[12px] font-medium text-white bg-white/10 border border-white/20 px-3 py-1 rounded-full">
                      ✓ {feature}
                    </span>
                  ))}
                </div>
              )}
              <Link
                to="/ebooks"
                className="inline-block px-6 py-3 md:px-7 md:py-3.5 bg-golden text-navy text-[14px] md:text-[15px] font-semibold rounded-lg hover:bg-[#e5b532] transition font-body shadow-lg"
              >
                Explore Resources
              </Link>
            </div>

            {/* Right Image */}
            <div className="relative">
              <div className="relative aspect-[3/4] rounded-2xl overflow-hidden shadow-2xl bg-gray-800 max-w-sm mx-auto border-4 border-white/10">
                <img
                  src={settings.founder_image_url || settings.hero_image_url || '/src/assets/hero.png'}
                  alt="FSO Exam Preparation"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.target.src = 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=600&h=800&fit=crop'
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

      {/* Latest Updates Section */}
      <section className="py-6 md:py-10 bg-white">
        <div className="container mx-auto px-4 md:px-6 lg:px-8 max-w-[1280px]">
          <div className="flex items-center justify-between mb-5 md:mb-6">
            <div className="flex items-center gap-2">
              <span className="text-[20px] md:text-[24px]">📢</span>
              <h2 className="text-[20px] md:text-[22px] lg:text-[24px] font-heading font-bold text-navy">
                Latest Updates
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <Link to="/fssai-updates" className="text-sm font-semibold text-teal hover:underline hidden md:block">FSSAI</Link>
              <Link to="/vacancy-alerts" className="text-sm font-semibold text-teal hover:underline hidden md:block">Vacancies</Link>
            </div>
          </div>

          {latestUpdates.length === 0 ? (
            <div className="grid md:grid-cols-3 gap-3 md:gap-4">
              {/* Static fallbacks if no data */}
              <Link to="/fssai-updates" className="group">
                <div className="bg-[#F8FAFC] rounded-xl p-3 md:p-4 shadow-sm hover:shadow-md transition-all border border-[#E2E8F0] flex items-center gap-3 md:gap-4 min-h-[88px] md:min-h-[100px]">
                  <div className="bg-teal/10 p-2.5 md:p-3 rounded-lg flex-shrink-0">
                    <Briefcase className="w-10 h-10 md:w-11 md:h-11 text-teal" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-[16px] md:text-[17px] font-heading font-bold text-navy mb-1">FSSAI Updates</h3>
                    <p className="text-[13px] md:text-[14px] text-gray-600 font-body leading-snug">Regulatory notices and alerts</p>
                  </div>
                  <div className="flex-shrink-0">
                    <div className="w-7 h-7 md:w-8 md:h-8 rounded-full bg-navy group-hover:bg-teal transition flex items-center justify-center">
                      <ArrowRight className="w-4 h-4 text-white" />
                    </div>
                  </div>
                </div>
              </Link>
              <Link to="/vacancy-alerts" className="group">
                <div className="bg-[#F8FAFC] rounded-xl p-3 md:p-4 shadow-sm hover:shadow-md transition-all border border-[#E2E8F0] flex items-center gap-3 md:gap-4 min-h-[88px] md:min-h-[100px]">
                  <div className="bg-golden/10 p-2.5 md:p-3 rounded-lg flex-shrink-0">
                    <Folder className="w-10 h-10 md:w-11 md:h-11 text-golden" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-[16px] md:text-[17px] font-heading font-bold text-navy mb-1">Vacancy Alerts</h3>
                    <p className="text-[13px] md:text-[14px] text-gray-600 font-body leading-snug">Latest government job openings</p>
                  </div>
                  <div className="flex-shrink-0">
                    <div className="w-7 h-7 md:w-8 md:h-8 rounded-full bg-navy group-hover:bg-teal transition flex items-center justify-center">
                      <ArrowRight className="w-4 h-4 text-white" />
                    </div>
                  </div>
                </div>
              </Link>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
              {latestUpdates.map((item) => {
                const isFssai = item._type === 'fssai'
                const path = isFssai ? '/fssai-updates' : `/vacancy-alerts/${item.id}`
                const dateStr = isFssai
                  ? item.update_date && new Date(item.update_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
                  : item.last_date && `Last date: ${new Date(item.last_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`
                return (
                  <Link to={path} key={`${item._type}-${item.id}`} className="group">
                    <div className="bg-[#F8FAFC] rounded-xl p-3 md:p-4 shadow-sm hover:shadow-md transition-all border border-[#E2E8F0] flex items-start gap-3 min-h-[88px]">
                      <div className={`p-2 rounded-lg flex-shrink-0 mt-0.5 ${isFssai ? 'bg-teal/10' : 'bg-golden/10'}`}>
                        {isFssai
                          ? <FileText className="w-7 h-7 text-teal" />
                          : <Briefcase className="w-7 h-7 text-golden" />
                        }
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className={`text-[11px] font-semibold uppercase tracking-wide ${isFssai ? 'text-teal' : 'text-golden'}`}>
                          {isFssai ? 'FSSAI Update' : 'Vacancy Alert'}
                        </span>
                        <h3 className="text-[14px] md:text-[15px] font-heading font-bold text-navy leading-snug line-clamp-2 mt-0.5">
                          {item.title}
                        </h3>
                        {item.organization && (
                          <p className="text-[12px] text-gray-500 mt-0.5">{item.organization}</p>
                        )}
                        {dateStr && (
                          <p className="text-[12px] text-gray-400 mt-1">{dateStr}</p>
                        )}
                      </div>
                      <div className="flex-shrink-0 mt-1">
                        <div className="w-6 h-6 rounded-full bg-navy/10 group-hover:bg-navy transition flex items-center justify-center">
                          <ArrowRight className="w-3 h-3 text-navy group-hover:text-white" />
                        </div>
                      </div>
                    </div>
                  </Link>
                )
              })}
            </div>
          )}
        </div>
      </section>
      {/* ── GLIMPSE: Latest Ebooks ── */}
      {ebooks.length > 0 && (
        <section className="py-8 md:py-12 bg-[#F8FAFC]">
          <div className="container mx-auto px-4 md:px-6 lg:px-8 max-w-[1280px]">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-purple-600" />
                <h2 className="text-[20px] md:text-[22px] font-heading font-bold text-navy">Latest Ebooks</h2>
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

      {/* ── GLIMPSE: Mock Tests ── */}
      {exams.length > 0 && (
        <section className="py-8 md:py-12 bg-white">
          <div className="container mx-auto px-4 md:px-6 lg:px-8 max-w-[1280px]">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <ClipboardCheck className="w-5 h-5 text-blue-600" />
                <h2 className="text-[20px] md:text-[22px] font-heading font-bold text-navy">Mock Tests</h2>
              </div>
              <Link to="/examinations" className="text-sm font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1">
                View All <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {exams.map((exam) => (
                <Link to={`/examinations/${exam.id}`} key={exam.id}
                  className="group bg-[#F8FAFC] rounded-xl p-4 border border-[#E2E8F0] hover:border-blue-300 hover:shadow-md transition">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center mb-3">
                    <ClipboardCheck className="w-5 h-5 text-blue-600" />
                  </div>
                  <h3 className="text-[14px] font-semibold text-navy line-clamp-2 mb-2 leading-snug">{exam.title}</h3>
                  <div className="flex items-center gap-3 text-[12px] text-gray-500">
                    {exam.duration_minutes && <span>⏱ {exam.duration_minutes} min</span>}
                    {exam.total_marks && <span>📊 {exam.total_marks} marks</span>}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── GLIMPSE: Courses ── */}
      {courses.length > 0 && (
        <section className="py-8 md:py-12 bg-[#F8FAFC]">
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
        <section className="py-8 md:py-12 bg-white">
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
        <section className="py-8 md:py-12 bg-[#F8FAFC]">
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
