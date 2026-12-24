import { useState, useEffect } from 'react'
import { Clock, Calendar, CheckCircle, XCircle, Award } from 'lucide-react'
import { supabase } from '../lib/supabase'

const UserExamAccess = ({ userId }) => {
  const [examAccesses, setExamAccesses] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (userId) {
      fetchExamAccesses()
    }
  }, [userId])

  const fetchExamAccesses = async () => {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('user_exam_access')
        .select(`
          *,
          examinations (
            id,
            title,
            price,
            access_duration_days
          )
        `)
        .eq('user_id', userId)
        .eq('is_active', true)
        .order('access_granted_at', { ascending: false })

      if (error) throw error
      setExamAccesses(data || [])
    } catch (error) {
      console.error('Error fetching exam accesses:', error)
    } finally {
      setLoading(false)
    }
  }

  const getDaysRemaining = (expiresAt) => {
    if (!expiresAt) return 'Lifetime'
    const now = new Date()
    const expiry = new Date(expiresAt)
    const diffTime = expiry - now
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    return diffDays > 0 ? `${diffDays} days remaining` : 'Expired'
  }

  const isExpired = (expiresAt) => {
    if (!expiresAt) return false
    return new Date(expiresAt) < new Date()
  }

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-6">
        <div className="text-center py-8">
          <div className="text-gray-600">Loading your exam accesses...</div>
        </div>
      </div>
    )
  }

  if (examAccesses.length === 0) {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-6">
        <div className="flex items-center gap-2 mb-4">
          <Award className="w-6 h-6 text-purple-600" />
          <h2 className="text-xl font-bold text-gray-900">Your Purchased Mock Tests</h2>
        </div>
        <div className="text-center py-8">
          <Award className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <div className="text-gray-600 mb-2">No purchased mock tests yet</div>
          <p className="text-sm text-gray-500">
            Purchase access to paid mock tests to see them here
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-2xl shadow-lg p-6">
      <div className="flex items-center gap-2 mb-6">
        <Award className="w-6 h-6 text-purple-600" />
        <h2 className="text-xl font-bold text-gray-900">Your Purchased Mock Tests</h2>
        <span className="ml-auto px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm font-medium">
          {examAccesses.length} Active
        </span>
      </div>

      <div className="space-y-4">
        {examAccesses.map((access) => {
          const exam = access.examinations
          const expired = isExpired(access.access_expires_at)
          const daysRemaining = getDaysRemaining(access.access_expires_at)

          return (
            <div
              key={access.id}
              className={`p-4 border-2 rounded-xl transition ${
                expired
                  ? 'border-red-200 bg-red-50'
                  : 'border-purple-200 bg-purple-50/30 hover:border-purple-300'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h3 className="font-bold text-gray-900">{exam?.title}</h3>
                    {expired ? (
                      <span className="px-2 py-1 bg-red-100 text-red-700 rounded-full text-xs font-medium flex items-center gap-1">
                        <XCircle className="w-3 h-3" />
                        Expired
                      </span>
                    ) : (
                      <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium flex items-center gap-1">
                        <CheckCircle className="w-3 h-3" />
                        Active
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-sm">
                    <div className="flex items-center gap-2 text-gray-700">
                      <Calendar className="w-4 h-4 text-blue-600" />
                      <span>
                        Purchased: {new Date(access.access_granted_at).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric'
                        })}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-gray-700">
                      <Clock className="w-4 h-4 text-orange-600" />
                      <span className={expired ? 'text-red-600 font-medium' : ''}>
                        {daysRemaining}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-gray-700">
                      <span className="font-medium">₹{exam?.price || 0}</span>
                    </div>
                  </div>

                  {access.access_expires_at && (
                    <div className="text-xs text-gray-500 mt-2">
                      {expired ? (
                        <span className="text-red-600">
                          Expired on: {new Date(access.access_expires_at).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric'
                          })}
                        </span>
                      ) : (
                        <span>
                          Valid until: {new Date(access.access_expires_at).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric'
                          })}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <div className="flex items-start gap-3">
          <Award className="w-5 h-5 text-blue-600 mt-0.5" />
          <div className="flex-1">
            <h4 className="font-medium text-blue-900 mb-1">Access Information</h4>
            <p className="text-sm text-blue-700">
              Your purchased mock tests are listed above. Active tests show how many days you have
              remaining. Expired tests will need to be repurchased for access.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default UserExamAccess
