import { useState, useEffect, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Calendar, MapPin, Building2, FileText, ExternalLink, Download } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import SafeHtml from '../../components/SafeHtml'

const VacancyDetails = () => {
  const { id } = useParams()
  const [vacancy, setVacancy] = useState(null)
  const [loading, setLoading] = useState(true)

  const fetchVacancy = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('vacancy_alerts')
        .select('*')
        .eq('id', id)
        .single()

      if (error) throw error
      setVacancy(data)
    } catch (error) {
      console.error('Error fetching vacancy:', error)
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    const timer = setTimeout(fetchVacancy, 0)
    return () => clearTimeout(timer)
  }, [fetchVacancy])

  const formatDate = (dateString) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-IN', { 
      day: 'numeric', 
      month: 'long', 
      year: 'numeric' 
    })
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading vacancy details...</div>
      </div>
    )
  }

  if (!vacancy) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-xl text-gray-600 mb-4">Vacancy not found</div>
          <Link
            to="/vacancy-alerts"
            className="text-purple-600 hover:underline"
          >
            Back to Vacancy Alerts
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Breadcrumb */}
      <section className="bg-white border-b">
        <div className="container mx-auto px-4 py-4">
          <p className="text-gray-600 text-sm">
            <Link to="/" className="hover:text-purple-600">HOME</Link>
            <span className="mx-2">/</span>
            <Link to="/vacancy-alerts" className="hover:text-purple-600">VACANCY ALERTS</Link>
            <span className="mx-2">/</span>
            <span className="text-purple-600 font-medium">DETAILS</span>
          </p>
        </div>
      </section>

      {/* Vacancy Details */}
      <section className="container mx-auto px-4 py-12">
        <div className="bg-white rounded-2xl shadow-lg p-8">
          {/* Title */}
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-6">
            {vacancy.title}
          </h1>

          {/* Info Grid */}
          <div className="grid md:grid-cols-2 gap-4 mb-8">
            <div className="flex items-center gap-3 bg-blue-50 px-4 py-3 rounded-lg">
              <Building2 className="w-5 h-5 text-blue-600" />
              <div>
                <div className="text-xs text-gray-500">Organization</div>
                <div className="font-medium text-gray-900">{vacancy.organization}</div>
              </div>
            </div>

            <div className="flex items-center gap-3 bg-green-50 px-4 py-3 rounded-lg">
              <MapPin className="w-5 h-5 text-green-600" />
              <div>
                <div className="text-xs text-gray-500">Location</div>
                <div className="font-medium text-gray-900">{vacancy.location}</div>
              </div>
            </div>

            <div className="flex items-center gap-3 bg-red-50 px-4 py-3 rounded-lg">
              <Calendar className="w-5 h-5 text-red-600" />
              <div>
                <div className="text-xs text-gray-500">Last Date to Apply</div>
                <div className="font-medium text-gray-900">{formatDate(vacancy.last_date)}</div>
              </div>
            </div>

            <div className="flex items-center gap-3 bg-purple-50 px-4 py-3 rounded-lg">
              <FileText className="w-5 h-5 text-purple-600" />
              <div>
                <div className="text-xs text-gray-500">Qualification</div>
                <div className="font-medium text-gray-900">{vacancy.qualification}</div>
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Description</h2>
            <SafeHtml
              content={vacancy.description}
              className="text-gray-700"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-4">
            {vacancy.notification_pdf_url && (
              <a
                href={vacancy.notification_pdf_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition"
              >
                <Download className="w-5 h-5" />
                Download Notification
              </a>
            )}

            {vacancy.application_link && (
              <a
                href={vacancy.application_link}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-600 to-blue-600 text-white font-medium rounded-lg hover:opacity-90 transition"
              >
                <ExternalLink className="w-5 h-5" />
                Apply Online
              </a>
            )}
          </div>

          {/* Back Button */}
          <div className="mt-8 pt-6 border-t">
            <Link
              to="/vacancy-alerts"
              className="text-purple-600 hover:underline font-medium"
            >
              ← Back to All Vacancies
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}

export default VacancyDetails
