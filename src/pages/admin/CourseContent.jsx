import { useEffect, useState } from 'react'
import { ArrowLeft, BookOpen, FileText, Link2, Plus, Trash2, Video } from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { getEbookPdfFiles } from '../../utils/ebookPdfs'

const CourseContent = () => {
  const { courseId } = useParams()
  const navigate = useNavigate()
  const [course, setCourse] = useState(null)
  const [videos, setVideos] = useState([])
  const [ebooks, setEbooks] = useState([])
  const [exams, setExams] = useState([])
  const [availableEbooks, setAvailableEbooks] = useState([])
  const [availableExams, setAvailableExams] = useState([])
  const [loading, setLoading] = useState(true)
  const [videoForm, setVideoForm] = useState({ title: '', video_url: '' })

  useEffect(() => { load() }, [courseId])

  const load = async () => {
    setLoading(true)
    try {
      const [courseResult, videosResult, ebooksResult, examsResult, ebookLibrary, examLibrary] = await Promise.all([
        supabase.from('courses').select('id,title').eq('id', courseId).single(),
        supabase.from('course_videos').select('*').eq('course_id', courseId).order('order_index'),
        supabase.from('course_ebooks').select('id,ebook_id,order_index,ebooks(id,title,description,pdf_url,pdf_urls)').eq('course_id', courseId).order('order_index'),
        supabase.from('course_examinations').select('id,examination_id,order_index,examinations(id,title,description,duration_minutes,total_marks,published)').eq('course_id', courseId).order('order_index'),
        supabase.from('ebooks').select('id,title,description,pdf_url,published').eq('published', true).order('title'),
        supabase.from('examinations').select('id,title,description,duration_minutes,total_marks,published').eq('published', true).order('title')
      ])
      if (courseResult.error) throw courseResult.error
      if (videosResult.error) throw videosResult.error
      if (ebooksResult.error) throw ebooksResult.error
      if (examsResult.error) throw examsResult.error
      if (ebookLibrary.error) throw ebookLibrary.error
      if (examLibrary.error) throw examLibrary.error
      setCourse(courseResult.data)
      setVideos(videosResult.data || [])
      setEbooks(ebooksResult.data || [])
      setExams(examsResult.data || [])
      setAvailableEbooks(ebookLibrary.data || [])
      setAvailableExams(examLibrary.data || [])
    } catch (error) {
      console.error('Error loading course content:', error)
      alert('Unable to load course content. Make sure setup-course-resources.sql has been run.')
    } finally { setLoading(false) }
  }

  const addVideo = async (event) => {
    event.preventDefault()
    if (!videoForm.title.trim() || !videoForm.video_url.trim()) return
    const { error } = await supabase.from('course_videos').insert({
      course_id: courseId, title: videoForm.title.trim(), video_url: videoForm.video_url.trim(),
      order_index: videos.length, is_published: true
    })
    if (error) { alert(error.message); return }
    setVideoForm({ title: '', video_url: '' }); load()
  }

  const remove = async (table, id) => {
    if (!confirm('Remove this item from the course?')) return
    const { error } = await supabase.from(table).delete().eq('id', id)
    if (error) alert(error.message); else load()
  }

  const previewEbookPdf = async (ebookId) => {
    const previewTab = window.open('about:blank', '_blank')
    if (!previewTab) { alert('Allow pop-ups to preview this PDF.'); return }
    previewTab.opener = null
    try {
      const { data, error } = await supabase.functions.invoke('protected-ebook-pdf', {
        body: { action: 'admin-preview', ebookId },
      })
      if (error) throw error
      if (!data?.previewUrl) throw new Error(data?.error || 'Could not create a secure preview.')
      previewTab.location.replace(data.previewUrl)
    } catch (error) {
      previewTab.close()
      alert(error.message || 'Could not preview this PDF.')
    }
  }

  const attach = async (table, idField, itemId, currentLength) => {
    const { error } = await supabase.from(table).insert({ course_id: courseId, [idField]: itemId, order_index: currentLength })
    if (error) alert(error.code === '23505' ? 'This item is already attached.' : error.message); else load()
  }

  const attachedEbookIds = new Set(ebooks.map(item => item.ebook_id))
  const attachedExamIds = new Set(exams.map(item => item.examination_id))

  if (loading) return <div className="p-8 text-gray-600">Loading course content...</div>
  if (!course) return <div className="p-8 text-gray-600">Course not found.</div>

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate('/admin/courses')} className="p-2 hover:bg-gray-100 rounded-lg"><ArrowLeft className="w-5 h-5" /></button>
        <div><h1 className="text-2xl font-bold text-gray-900">Course Content</h1><p className="text-gray-600">{course.title}</p></div>
      </div>

      <section className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center gap-2 mb-4"><Video className="w-5 h-5 text-purple-600" /><h2 className="text-xl font-semibold">YouTube lectures</h2></div>
        <form onSubmit={addVideo} className="grid md:grid-cols-[1fr_2fr_auto] gap-3 mb-5">
          <input required value={videoForm.title} onChange={e => setVideoForm({ ...videoForm, title: e.target.value })} placeholder="Lecture title" className="px-3 py-2 border rounded-lg" />
          <input required type="url" value={videoForm.video_url} onChange={e => setVideoForm({ ...videoForm, video_url: e.target.value })} placeholder="https://youtube.com/watch?v=..." className="px-3 py-2 border rounded-lg" />
          <button className="flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg"><Plus className="w-4 h-4" />Add lecture</button>
        </form>
        <div className="space-y-2">{videos.length === 0 ? <p className="text-gray-500">No lectures added yet.</p> : videos.map((video, index) => <div key={video.id} className="flex items-center justify-between border rounded-lg p-3"><div><span className="text-gray-400 mr-3">{index + 1}.</span><span className="font-medium">{video.title}</span><a href={video.video_url} target="_blank" rel="noreferrer" className="ml-3 text-sm text-blue-600 inline-flex items-center gap-1"><Link2 className="w-3 h-3" />Open link</a></div><button onClick={() => remove('course_videos', video.id)} className="text-red-600"><Trash2 className="w-4 h-4" /></button></div>)}</div>
      </section>

      <section className="bg-white rounded-lg shadow p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2"><BookOpen className="w-5 h-5 text-purple-600" /><h2 className="text-xl font-semibold">Attached ebooks / PDFs</h2></div>
          <button type="button" onClick={() => navigate('/admin/ebooks/create', { state: { courseId, orderIndex: ebooks.length } })} className="inline-flex items-center gap-2 rounded-lg bg-purple-600 px-4 py-2 text-sm font-medium text-white hover:bg-purple-700"><Plus className="h-4 w-4" />Create new ebook</button>
        </div>
        <p className="mb-3 text-sm text-gray-500">Create an ebook here and it will be attached to this course automatically. Course purchases include access; non-buyers will see it as paid.</p>
        <div className="grid md:grid-cols-2 gap-3 mb-5">{availableEbooks.filter(item => !attachedEbookIds.has(item.id)).map(item => <button key={item.id} onClick={() => attach('course_ebooks', 'ebook_id', item.id, ebooks.length)} className="text-left border rounded-lg p-3 hover:border-purple-500"><span className="font-medium">{item.title}</span><span className="block text-sm text-gray-500">Attach PDF</span></button>)}</div>
        <div className="space-y-2">{ebooks.length === 0 ? <p className="text-gray-500">No ebooks attached yet.</p> : ebooks.map(item => <div key={item.id} className="flex items-center justify-between border rounded-lg p-3"><div><span className="font-medium">{item.ebooks?.title}</span>{item.ebooks?.description && <p className="text-sm text-gray-500">{item.ebooks.description}</p>}</div><div className="flex items-center gap-3">{getEbookPdfFiles(item.ebooks).length > 0 && <button type="button" onClick={() => previewEbookPdf(item.ebook_id)} className="text-blue-600 text-sm">Preview PDF</button>}<button onClick={() => remove('course_ebooks', item.id)} className="text-red-600"><Trash2 className="w-4 h-4" /></button></div></div>)}</div>
      </section>

      <section className="bg-white rounded-lg shadow p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2"><FileText className="w-5 h-5 text-purple-600" /><h2 className="text-xl font-semibold">Attached mock tests</h2></div>
          <button type="button" onClick={() => navigate('/admin/examinations/create', { state: { courseId, orderIndex: exams.length } })} className="inline-flex items-center gap-2 rounded-lg bg-purple-600 px-4 py-2 text-sm font-medium text-white hover:bg-purple-700"><Plus className="h-4 w-4" />Create new mock test</button>
        </div>
        <p className="mb-3 text-sm text-gray-500">Create a mock test here and it will be attached to this course automatically. It stays paid for non-buyers and is included with course access.</p>
        <div className="grid md:grid-cols-2 gap-3 mb-5">{availableExams.filter(item => !attachedExamIds.has(item.id)).map(item => <button key={item.id} onClick={() => attach('course_examinations', 'examination_id', item.id, exams.length)} className="text-left border rounded-lg p-3 hover:border-purple-500"><span className="font-medium">{item.title}</span><span className="block text-sm text-gray-500">{item.duration_minutes || 0} minutes · {item.total_marks || 0} marks</span></button>)}</div>
        <div className="space-y-2">{exams.length === 0 ? <p className="text-gray-500">No mock tests attached yet.</p> : exams.map(item => <div key={item.id} className="flex items-center justify-between border rounded-lg p-3"><div><span className="font-medium">{item.examinations?.title}</span><p className="text-sm text-gray-500">{item.examinations?.duration_minutes || 0} minutes · {item.examinations?.total_marks || 0} marks</p></div><div className="flex items-center gap-3"><button onClick={() => navigate(`/examinations/${item.examination_id}`)} className="text-blue-600 text-sm">Open test</button><button onClick={() => remove('course_examinations', item.id)} className="text-red-600"><Trash2 className="w-4 h-4" /></button></div></div>)}</div>
      </section>
    </div>
  )
}

export default CourseContent
