import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Search, Book } from 'lucide-react'
import { supabase } from '../../lib/supabase'

const Ebooks = () => {
  const [ebooks, setEbooks] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    fetchEbooks()
  }, [])

  const fetchEbooks = async () => {
    try {
      let query = supabase
        .from('ebooks')
        .select(`
          *,
          category:ebook_categories(id, name)
        `)
        .eq('published', true)
        .order('created_at', { ascending: false })

      if (searchQuery.trim()) {
        query = query.ilike('title', `%${searchQuery}%`)
      }

      const { data, error } = await query

      if (error) throw error
      setEbooks(data || [])
    } catch (error) {
      console.error('Error fetching ebooks:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchEbooks()
  }, [searchQuery])

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Page Banner */}
      <section className="bg-gradient-to-r from-purple-100 via-blue-100 to-pink-100 py-16">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              Ebooks
            </h1>
            <p className="text-gray-600">
              <Link to="/" className="hover:text-purple-600">HOME</Link>
              <span className="mx-2">/</span>
              <span className="text-purple-600 font-medium">EBOOKS</span>
            </p>
          </div>
        </div>
      </section>

      {/* Search */}
      <section className="container mx-auto px-4 -mt-8 relative z-20">
        <div className="bg-white rounded-2xl shadow-xl p-6">
          <div className="relative max-w-2xl mx-auto">
            <input
              type="text"
              placeholder="Search ebooks..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-4 py-3 pr-10 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
          </div>
        </div>
      </section>

      {/* Ebooks Grid */}
      <section className="container mx-auto px-4 py-12">
        {loading ? (
          <div className="text-center py-12">
            <div className="text-xl text-gray-600">Loading ebooks...</div>
          </div>
        ) : ebooks.length === 0 ? (
          <div className="text-center py-12">
            <Book className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <div className="text-xl text-gray-600">No ebooks found</div>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {ebooks.map((ebook) => (
              <div
                key={ebook.id}
                className="bg-white rounded-2xl shadow-lg hover:shadow-xl transition overflow-hidden"
              >
                {(ebook.featured_image_url || ebook.cover_image_url) ? (
                  <img
                    src={ebook.featured_image_url || ebook.cover_image_url}
                    alt={ebook.title}
                    className="w-full h-64 object-cover"
                  />
                ) : (
                  <div className="w-full h-64 bg-gradient-to-br from-purple-200 to-blue-200 flex items-center justify-center">
                    <Book className="w-16 h-16 text-white" />
                  </div>
                )}

                <div className="p-6">
                  {ebook.category && (
                    <div className="mb-2">
                      <span className="text-xs font-semibold text-purple-600 bg-purple-100 px-2 py-1 rounded">
                        {ebook.category.name}
                      </span>
                    </div>
                  )}

                  <h3 className="text-lg font-bold text-gray-900 mb-2 line-clamp-2">
                    {ebook.title}
                  </h3>

                  <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                    {ebook.short_description || ebook.description}
                  </p>

                  {ebook.pages && (
                    <div className="text-xs text-gray-500 mb-2">
                      📄 {ebook.pages} pages
                      {ebook.language && ` • ${ebook.language}`}
                    </div>
                  )}

                  <div className="flex items-center justify-between mb-4">
                    {ebook.original_price && ebook.sale_price && ebook.original_price > ebook.sale_price ? (
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-gray-400 line-through">
                          ₹{ebook.original_price.toLocaleString()}
                        </span>
                        <span className="text-2xl font-bold text-purple-600">
                          ₹{ebook.sale_price.toLocaleString()}
                        </span>
                      </div>
                    ) : (
                      <span className="text-2xl font-bold text-purple-600">
                        ₹{(ebook.sale_price || ebook.price || 0).toLocaleString()}
                      </span>
                    )}
                  </div>

                  <Link
                    to={`/ebooks/${ebook.id}`}
                    className="block text-center w-full px-6 py-2 bg-gradient-to-r from-purple-600 to-blue-600 text-white font-medium rounded-lg hover:opacity-90 transition"
                  >
                    View Details
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default Ebooks
