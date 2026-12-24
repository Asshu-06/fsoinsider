import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Award, CheckCircle, Clock, FileText, Play, Users } from 'lucide-react'
import { supabase } from '../../lib/supabase'

const MockTestDetail = () => {
  const { examId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const [exam, setExam] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchExam = async () => {
      setLoading(true)
      try {
        const { data, error } = await supabase
          .from('examinations')
          .select('*, exam_categories(name), exam_subcategories(name), exam_questions(count)')
          .eq('id', examId)
          .eq('published', true)
          .maybeSingle()
        if (error) throw error
        setExam(data || null)
      } catch (error) {
        console.error('Error loading mock-test details:', error)
        setExam(null)
      } finally {
        setLoading(false)
      }
    }
    fetchExam()
  }, [examId])

  if (loading) {
    return <div className="min-h-[60vh] flex items-center justify-center text-gray-600">Loading mock test details...</div>
  }

  if (!exam) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 text-center">
        <h1 className="text-2xl font-bold text-gray-900 mb-3">Mock test not found</h1>
        <Link to="/examinations" className="text-purple-700 hover:underline">Back to mock tests</Link>
      </div>
    )
  }

  const questionCount = exam.exam_questions?.[0]?.count || 0
  const outcomes = Array.isArray(exam.what_you_learn) ? exam.what_you_learn.filter(Boolean) : []
  const includes = Array.isArray(exam.includes) ? exam.includes.filter(Boolean) : []

  return (
    <div className="min-h-screen bg-gray-50">
      <section className="bg-gradient-to-r from-indigo-100 via-blue-100 to-purple-100 py-12 md:py-16">
        <div className="container mx-auto px-4 max-w-6xl">
          <button onClick={() => navigate('/examinations')} className="inline-flex items-center gap-2 text-gray-700 hover:text-purple-700 mb-6">
            <ArrowLeft className="w-5 h-5" /> Back to Mock Tests
          </button>
          <div className="flex flex-wrap gap-2 mb-4">
            {exam.exam_categories?.name && <span className="px-3 py-1 rounded-full bg-purple-700 text-white text-sm">{exam.exam_categories.name}</span>}
            {exam.exam_subcategories?.name && <span className="px-3 py-1 rounded-full bg-blue-700 text-white text-sm">{exam.exam_subcategories.name}</span>}
          </div>
          <h1 className="text-3xl md:text-5xl font-bold text-gray-900 mb-4">{exam.title}</h1>
          {exam.description && <p className="text-lg md:text-xl text-gray-700 max-w-4xl whitespace-pre-line">{exam.description}</p>}
          <div className="flex flex-wrap gap-x-6 gap-y-3 mt-6 text-gray-700">
            <span className="inline-flex items-center gap-2"><FileText className="w-5 h-5 text-purple-700" />{questionCount} Questions</span>
            <span className="inline-flex items-center gap-2"><Clock className="w-5 h-5 text-orange-600" />{exam.duration_minutes} Minutes</span>
            <span className="inline-flex items-center gap-2"><Award className="w-5 h-5 text-amber-600" />{exam.total_marks} Marks</span>
          </div>
        </div>
      </section>

      <section className="container mx-auto px-4 py-10 max-w-6xl">
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            {outcomes.length > 0 && (
              <div className="bg-white rounded-2xl shadow-sm p-6 md:p-8">
                <h2 className="text-2xl font-bold text-gray-900 mb-5">Benefits and What You'll Learn</h2>
                <ul className="grid md:grid-cols-2 gap-4">
                  {outcomes.map((item, index) => <li key={`${index}-${item}`} className="flex items-start gap-3 text-gray-700"><CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" /><span>{item}</span></li>)}
                </ul>
              </div>
            )}
            {exam.target_audience && (
              <div className="bg-white rounded-2xl shadow-sm p-6 md:p-8">
                <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-2"><Users className="w-6 h-6 text-purple-700" />Who Is This Mock Test For?</h2>
                <p className="text-gray-700 whitespace-pre-line leading-relaxed">{exam.target_audience}</p>
              </div>
            )}
            {includes.length > 0 && (
              <div className="bg-white rounded-2xl shadow-sm p-6 md:p-8">
                <h2 className="text-2xl font-bold text-gray-900 mb-5">What This Mock Test Includes</h2>
                <ul className="space-y-3">
                  {includes.map((item, index) => <li key={`${index}-${item}`} className="flex items-start gap-3 text-gray-700"><CheckCircle className="w-5 h-5 text-purple-700 flex-shrink-0 mt-0.5" /><span>{item}</span></li>)}
                </ul>
              </div>
            )}
            {exam.instructions && (
              <div className="bg-white rounded-2xl shadow-sm p-6 md:p-8">
                <h2 className="text-2xl font-bold text-gray-900 mb-4">Test Format and Instructions</h2>
                <p className="text-gray-700 whitespace-pre-line leading-relaxed">{exam.instructions}</p>
              </div>
            )}
            {outcomes.length === 0 && !exam.target_audience && includes.length === 0 && !exam.instructions && (
              <div className="bg-white rounded-2xl shadow-sm p-6 md:p-8">
                <h2 className="text-2xl font-bold text-gray-900 mb-3">About This Mock Test</h2>
                <p className="text-gray-700">Review the test length, question count, and marks above. More details will be added by the administrator.</p>
              </div>
            )}
          </div>

          <aside>
            <div className="bg-white rounded-2xl shadow-sm p-6 sticky top-6">
              <div className="text-center pb-5 mb-5 border-b">
                {exam.is_free ? <div className="text-3xl font-bold text-green-700">FREE</div> : <div className="text-3xl font-bold text-purple-700">₹{Number(exam.price || 0).toLocaleString('en-IN')}</div>}
                <p className="text-gray-500 mt-1">{exam.access_duration_days ? `${exam.access_duration_days} days access` : 'Access terms are shown before starting'}</p>
              </div>
              <div className="space-y-3 mb-6 text-gray-700">
                <div className="flex justify-between"><span>Questions</span><strong>{questionCount}</strong></div>
                <div className="flex justify-between"><span>Duration</span><strong>{exam.duration_minutes} min</strong></div>
                <div className="flex justify-between"><span>Total marks</span><strong>{exam.total_marks}</strong></div>
                {exam.passing_marks != null && <div className="flex justify-between"><span>Passing marks</span><strong>{exam.passing_marks}</strong></div>}
              </div>
              <button onClick={() => navigate(`/examinations/${exam.id}`, { state: location.state })} className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-gradient-to-r from-purple-700 to-blue-700 text-white font-semibold hover:opacity-90 transition">
                <Play className="w-5 h-5" />View Access Options / Start Test
              </button>
              <p className="text-xs text-gray-500 text-center mt-3">Login and access eligibility are checked before the test begins.</p>
            </div>
          </aside>
        </div>
      </section>
    </div>
  )
}

export default MockTestDetail
