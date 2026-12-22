import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { ArrowLeft, PlayCircle, CheckCircle, Clock, Lock, Loader2, BookOpen, FileText, ExternalLink } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import EbookCourseTag from '../../components/public/EbookCourseTag'
import { showToast } from '../../utils/toast'
import PDFPreview from '../../components/PDFPreview'
import { mergePdfSources } from '../../utils/mergePdfs'
import { invokeEbookPdfFunction } from '../../utils/ebookPdfProtection'

const CourseViewer = () => {
  const { id: courseId } = useParams()
  const navigate = useNavigate()
  const videoRef = useRef(null)
  const progressIntervalRef = useRef(null)
  const mergedPdfUrlRef = useRef(null)

  const [course, setCourse] = useState(null)
  const [videos, setVideos] = useState([])
  const [currentVideo, setCurrentVideo] = useState(null)
  const [videoProgress, setVideoProgress] = useState({})
  const [courseProgress, setCourseProgress] = useState(null)
  const [ebooks, setEbooks] = useState([])
  const [examinations, setExaminations] = useState([])
  const [loading, setLoading] = useState(true)
  const [hasPurchased, setHasPurchased] = useState(false)
  const [user, setUser] = useState(null)
  const [selectedPdf, setSelectedPdf] = useState(null)

  useEffect(() => {
    checkUserAndAccess()
  }, [courseId])

  useEffect(() => {
    if (currentVideo && videoRef.current) {
      // Load saved progress for current video
      const savedProgress = videoProgress[currentVideo.id]
      if (savedProgress && savedProgress.watch_time > 0) {
        videoRef.current.currentTime = savedProgress.watch_time
      }

      // Start tracking progress
      startProgressTracking()
    }

    return () => {
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current)
      }
    }
  }, [currentVideo])

  useEffect(() => () => {
    if (mergedPdfUrlRef.current) URL.revokeObjectURL(mergedPdfUrlRef.current)
  }, [])

  const checkUserAndAccess = async () => {
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser()
      
      if (authError || !user) {
        showToast.error('Please login to access this course')
        navigate('/login?redirect=/course-viewer/' + courseId)
        return
      }

      setUser(user)

      // Check if user has purchased this course
      const { data: purchase, error: purchaseError } = await supabase
        .from('purchases')
        .select('id')
        .eq('user_id', user.id)
        .eq('course_id', courseId)
        .eq('payment_status', 'completed')
        .maybeSingle()

      if (purchaseError) throw purchaseError

      if (!purchase) {
        showToast.error('You need to purchase this course first')
        navigate('/courses')
        return
      }

      setHasPurchased(true)

      // Fetch course details and videos
      await Promise.all([
        fetchCourseDetails(),
        fetchCourseVideos(),
        fetchCourseResources(),
        fetchUserProgress(user.id)
      ])
    } catch (error) {
      console.error('Error checking access:', error)
      showToast.error('Error loading course')
    } finally {
      setLoading(false)
    }
  }

  const fetchCourseDetails = async () => {
    try {
      const { data, error } = await supabase
        .from('courses')
        .select('*, course_categories(name)')
        .eq('id', courseId)
        .single()

      if (error) throw error
      setCourse(data)
    } catch (error) {
      console.error('Error fetching course:', error)
      showToast.error('Failed to load course details')
    }
  }

  const fetchCourseVideos = async () => {
    try {
      const { data, error } = await supabase
        .from('course_videos')
        .select('*')
        .eq('course_id', courseId)
        .eq('is_published', true)
        .order('order_index', { ascending: true })

      if (error) throw error
      
      setVideos(data || [])
      
      // Set first video as current if available
      if (data && data.length > 0 && !currentVideo) {
        setCurrentVideo(data[0])
      }
    } catch (error) {
      console.error('Error fetching videos:', error)
      showToast.error('Failed to load course videos')
    }
  }

  const fetchCourseResources = async () => {
    try {
      const [ebooksResult, examinationsResult] = await Promise.all([
        supabase.from('course_ebooks').select('id, order_index, ebooks(id, title, description, cover_image_url, featured_image_url, pdf_url, pdf_urls)').eq('course_id', courseId).order('order_index'),
        supabase.from('course_examinations').select('id, order_index, examinations(id, title, description, duration_minutes, total_marks, published)').eq('course_id', courseId).order('order_index')
      ])
      if (ebooksResult.error) throw ebooksResult.error
      if (examinationsResult.error) throw examinationsResult.error
      setEbooks(ebooksResult.data || [])
      setExaminations(examinationsResult.data || [])
    } catch (error) {
      console.error('Error fetching course resources:', error)
      showToast.error('Failed to load course resources')
    }
  }

  const openCourseEbook = async (ebook) => {
    let pdfFiles = Array.isArray(ebook?.pdf_urls) ? ebook.pdf_urls : []
    if (!pdfFiles.length && typeof ebook?.pdf_urls === 'string') {
      try {
        const parsed = JSON.parse(ebook.pdf_urls)
        if (Array.isArray(parsed)) pdfFiles = parsed
      } catch {
        pdfFiles = []
      }
    }

    if (pdfFiles.length === 0 && ebook?.pdf_url) {
      pdfFiles = [{ url: ebook.pdf_url, name: `${ebook?.title || 'Course resource'}.pdf` }]
    }

    const sourcePdfFiles = pdfFiles.map((pdf, index) => {
      const rawUrl = typeof pdf === 'string' ? pdf : pdf?.url
      if (!rawUrl) return null
      return {
        ...(typeof pdf === 'object' && pdf ? pdf : {}),
        index,
        name: typeof pdf === 'object' && pdf?.name ? pdf.name : `PDF ${index + 1}`
      }
    }).filter(Boolean)

    if (sourcePdfFiles.length === 0) {
      showToast.error('No PDF is attached to this course resource yet')
      return
    }

    try {
      const resolvedPdfFiles = await Promise.all(sourcePdfFiles.map(async (pdf) => {
        const result = await invokeEbookPdfFunction('preview', {
          ebookId: ebook.id,
          pdfIndex: pdf.index,
        })
        return { ...pdf, url: result.previewUrl, originalPageCount: result.originalPageCount }
      }))
      let readerPdf

      if (resolvedPdfFiles.length === 1) {
        readerPdf = {
          url: resolvedPdfFiles[0].url,
          name: resolvedPdfFiles[0].name,
          originalPageCount: resolvedPdfFiles[0].originalPageCount,
        }
      } else {
        const mergedBlob = await mergePdfSources(resolvedPdfFiles)
        if (mergedPdfUrlRef.current) URL.revokeObjectURL(mergedPdfUrlRef.current)
        const mergedUrl = URL.createObjectURL(mergedBlob)
        mergedPdfUrlRef.current = mergedUrl
        readerPdf = {
          url: mergedUrl,
          name: `${ebook?.title || 'Course resource'} - Combined PDF.pdf`
        }
      }

      setSelectedPdf(readerPdf)
    } catch (error) {
      console.error('Could not combine course ebook PDFs:', error)
      showToast.error('Could not combine this ebook’s PDFs. Please check that each file is a valid, unlocked PDF.')
    }
  }

  const fetchUserProgress = async (userId) => {
    try {
      // Fetch video progress
      const { data: videoProgressData, error: vpError } = await supabase
        .from('course_video_progress')
        .select('*')
        .eq('user_id', userId)
        .eq('course_id', courseId)

      if (vpError) throw vpError

      // Convert to object for easy lookup
      const progressMap = {}
      videoProgressData?.forEach(p => {
        progressMap[p.video_id] = p
      })
      setVideoProgress(progressMap)

      // Fetch overall course progress
      const { data: courseProgressData, error: cpError } = await supabase
        .from('course_progress')
        .select('*')
        .eq('user_id', userId)
        .eq('course_id', courseId)
        .maybeSingle()

      if (cpError) throw cpError
      setCourseProgress(courseProgressData)
    } catch (error) {
      console.error('Error fetching progress:', error)
    }
  }

  const getEmbedUrl = (url) => {
    if (!url) return ''
    
    // Check if it's a YouTube URL
    const youtubeMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&?]+)/)
    if (youtubeMatch) {
      return `https://www.youtube.com/embed/${youtubeMatch[1]}`
    }
    
    // Check if it's a Vimeo URL
    const vimeoMatch = url.match(/vimeo\.com\/(\d+)/)
    if (vimeoMatch) {
      return `https://player.vimeo.com/video/${vimeoMatch[1]}`
    }
    
    // Return as-is for direct video files
    return url
  }

  const isEmbedVideo = (url) => {
    return url?.includes('youtube.com') || url?.includes('youtu.be') || url?.includes('vimeo.com')
  }

  const startProgressTracking = () => {
    // Clear any existing interval
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current)
    }

    // Update progress every 5 seconds
    progressIntervalRef.current = setInterval(() => {
      if (videoRef.current && !videoRef.current.paused) {
        const currentTime = Math.floor(videoRef.current.currentTime)
        const duration = Math.floor(videoRef.current.duration)
        
        if (currentTime > 0 && duration > 0) {
          updateVideoProgress(currentTime, duration)
        }
      }
    }, 5000)
  }

  const updateVideoProgress = async (watchTime, totalDuration) => {
    if (!user || !currentVideo) return

    try {
      const isCompleted = watchTime >= totalDuration * 0.9 // 90% watched = completed

      const progressData = {
        user_id: user.id,
        video_id: currentVideo.id,
        course_id: courseId,
        watch_time: watchTime,
        total_duration: totalDuration,
        completed: isCompleted,
        last_watched_at: new Date().toISOString()
      }

      const { data, error } = await supabase
        .from('course_video_progress')
        .upsert(progressData, {
          onConflict: 'user_id,video_id'
        })
        .select()
        .single()

      if (error) throw error

      // Update local state
      setVideoProgress(prev => ({
        ...prev,
        [currentVideo.id]: data
      }))

      // Refresh course progress
      await fetchUserProgress(user.id)
    } catch (error) {
      console.error('Error updating progress:', error)
    }
  }

  const handleVideoEnd = () => {
    if (videoRef.current && currentVideo) {
      const duration = Math.floor(videoRef.current.duration)
      updateVideoProgress(duration, duration)
    }
  }

  const handleVideoSelect = (video) => {
    // Save progress of current video before switching
    if (videoRef.current && currentVideo) {
      const currentTime = Math.floor(videoRef.current.currentTime)
      const duration = Math.floor(videoRef.current.duration)
      if (currentTime > 0 && duration > 0) {
        updateVideoProgress(currentTime, duration)
      }
    }

    setCurrentVideo(video)
  }

  const getVideoProgressPercentage = (videoId, duration) => {
    const progress = videoProgress[videoId]
    if (!progress || !duration) return 0
    return Math.min(100, Math.round((progress.watch_time / duration) * 100))
  }

  const isVideoCompleted = (videoId) => {
    return videoProgress[videoId]?.completed || false
  }

  const formatDuration = (seconds) => {
    if (!seconds) return '0:00'
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-purple-600 animate-spin mx-auto mb-4" />
          <div className="text-xl text-gray-600">Loading course...</div>
        </div>
      </div>
    )
  }

  if (!course || !hasPurchased) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Lock className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Access Denied</h2>
          <p className="text-gray-600 mb-6">You need to purchase this course to access it.</p>
          <Link
            to="/courses"
            className="inline-flex items-center gap-2 px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
          >
            Browse Courses
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b sticky top-0 z-10 shadow-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate('/my-courses')}
                className="flex items-center gap-2 text-gray-700 hover:text-purple-600"
              >
                <ArrowLeft className="w-5 h-5" />
                <span className="hidden md:inline">My Courses</span>
              </button>
              <div>
                <h1 className="text-lg md:text-xl font-bold text-gray-900">{course.title}</h1>
                {courseProgress && (
                  <div className="text-sm text-gray-600">
                    {courseProgress.completed_videos} of {courseProgress.total_videos} videos completed
                    {' '}({courseProgress.completion_percentage}%)
                  </div>
                )}
              </div>
            </div>
            {courseProgress && (
              <div className="hidden md:block">
                <div className="w-48 bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-green-600 h-2 rounded-full transition-all"
                    style={{ width: `${courseProgress.completion_percentage}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-6">
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Video Player */}
          <div className="lg:col-span-2">
            {currentVideo ? (
              <div className="bg-white rounded-lg shadow-lg overflow-hidden">
                <div className="aspect-video bg-black">
                  {isEmbedVideo(currentVideo.video_url) ? (
                    // YouTube/Vimeo embed
                    <iframe
                      src={getEmbedUrl(currentVideo.video_url)}
                      className="w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      title={currentVideo.title}
                    />
                  ) : (
                    // Direct video file
                    <video
                      ref={videoRef}
                      key={currentVideo.id}
                      className="w-full h-full"
                      controls
                      controlsList="nodownload"
                      onEnded={handleVideoEnd}
                      onPause={() => {
                        if (videoRef.current) {
                          const currentTime = Math.floor(videoRef.current.currentTime)
                          const duration = Math.floor(videoRef.current.duration)
                          if (currentTime > 0 && duration > 0) {
                            updateVideoProgress(currentTime, duration)
                          }
                        }
                      }}
                    >
                      <source src={currentVideo.video_url} type="video/mp4" />
                      Your browser does not support the video tag.
                    </video>
                  )}
                </div>
                <div className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h2 className="text-2xl font-bold text-gray-900 mb-2">
                        {currentVideo.title}
                      </h2>
                      {currentVideo.description && (
                        <p className="text-gray-600">{currentVideo.description}</p>
                      )}
                    </div>
                    {isVideoCompleted(currentVideo.id) && (
                      <div className="flex items-center gap-2 text-green-600 bg-green-50 px-3 py-1 rounded-full text-sm font-medium">
                        <CheckCircle className="w-4 h-4" />
                        Completed
                      </div>
                    )}
                  </div>
                  {videoProgress[currentVideo.id] && (
                    <div className="mt-4">
                      <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
                        <span>Your Progress</span>
                        <span>
                          {formatDuration(videoProgress[currentVideo.id].watch_time)} / {formatDuration(currentVideo.duration)}
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-purple-600 h-2 rounded-full transition-all"
                          style={{ width: `${getVideoProgressPercentage(currentVideo.id, currentVideo.duration)}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-lg shadow-lg p-12 text-center">
                <PlayCircle className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-xl font-bold text-gray-900 mb-2">No Videos Available</h3>
                <p className="text-gray-600">
                  This course doesn't have any videos yet. Check back later!
                </p>
              </div>
            )}
          </div>

          {/* Video List Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-lg overflow-hidden sticky top-24">
              <div className="bg-gradient-to-r from-purple-600 to-blue-600 p-4">
                <h3 className="text-lg font-bold text-white">Course Content</h3>
                <p className="text-white/80 text-sm">
                  {videos.length} {videos.length === 1 ? 'video' : 'videos'}
                </p>
              </div>
              <div className="max-h-[600px] overflow-y-auto">
                {videos.length === 0 ? (
                  <div className="p-6 text-center text-gray-500">
                    No videos available yet
                  </div>
                ) : (
                  <div className="divide-y">
                    {videos.map((video, index) => {
                      const isActive = currentVideo?.id === video.id
                      const isComplete = isVideoCompleted(video.id)
                      const progress = getVideoProgressPercentage(video.id, video.duration)

                      return (
                        <button
                          key={video.id}
                          onClick={() => handleVideoSelect(video)}
                          className={`w-full text-left p-4 hover:bg-gray-50 transition ${
                            isActive ? 'bg-purple-50 border-l-4 border-purple-600' : ''
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <div className="flex-shrink-0 mt-1">
                              {isComplete ? (
                                <CheckCircle className="w-5 h-5 text-green-600" />
                              ) : (
                                <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center text-xs ${
                                  isActive ? 'border-purple-600 text-purple-600' : 'border-gray-300 text-gray-400'
                                }`}>
                                  {index + 1}
                                </div>
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <h4 className={`font-semibold mb-1 line-clamp-2 ${
                                isActive ? 'text-purple-600' : 'text-gray-900'
                              }`}>
                                {video.title}
                              </h4>
                              <div className="flex items-center gap-2 text-sm text-gray-500">
                                <Clock className="w-4 h-4" />
                                <span>{formatDuration(video.duration)}</span>
                              </div>
                              {progress > 0 && !isComplete && (
                                <div className="mt-2">
                                  <div className="w-full bg-gray-200 rounded-full h-1">
                                    <div
                                      className="bg-purple-600 h-1 rounded-full"
                                      style={{ width: `${progress}%` }}
                                    />
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {(ebooks.length > 0 || examinations.length > 0) && (
          <div className="mt-6 grid md:grid-cols-2 gap-6">
            {ebooks.length > 0 && (
              <div className="bg-white rounded-lg shadow-lg p-5">
                <div className="flex items-center gap-2 mb-4"><BookOpen className="w-5 h-5 text-purple-600" /><h3 className="text-lg font-bold text-gray-900">Course ebooks / PDFs</h3></div>
                <div className="space-y-3">
                  {ebooks.map(item => (
                    <div key={item.id} className="flex items-center justify-between gap-3 border rounded-lg p-3">
                      <div className="min-w-0"><EbookCourseTag courseNames={[course?.title]} className="mb-1" /><p className="font-medium text-gray-900 truncate">{item.ebooks?.title}</p><p className="text-xs text-gray-500">Included with this course</p></div>
                      <button type="button" onClick={() => openCourseEbook(item.ebooks)} className="flex-shrink-0 inline-flex items-center gap-1 text-sm text-purple-600">Open <ExternalLink className="w-3 h-3" /></button>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {examinations.length > 0 && (
              <div className="bg-white rounded-lg shadow-lg p-5">
                <div className="flex items-center gap-2 mb-4"><FileText className="w-5 h-5 text-blue-600" /><h3 className="text-lg font-bold text-gray-900">Course mock tests</h3></div>
                <div className="space-y-3">
                  {examinations.map(item => (
                    <div key={item.id} className="flex items-center justify-between gap-3 border rounded-lg p-3">
                      <div className="min-w-0"><p className="font-medium text-gray-900 truncate">{item.examinations?.title}</p><p className="text-xs text-gray-500">{item.examinations?.duration_minutes || 0} minutes · {item.examinations?.total_marks || 0} marks</p></div>
                      <Link to={`/examinations/${item.examinations?.id}?fromCourse=true&courseId=${encodeURIComponent(courseId)}`} state={{ fromCourse: true, courseId }} className="flex-shrink-0 inline-flex items-center gap-1 text-sm text-blue-600">Start <ExternalLink className="w-3 h-3" /></Link>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      {selectedPdf && (
        <PDFPreview
          pdfUrl={selectedPdf.url}
          fileName={selectedPdf.name}
          isOpen={Boolean(selectedPdf)}
          onClose={() => setSelectedPdf(null)}
          previewMode="full"
        />
      )}
    </div>
  )
}

export default CourseViewer
