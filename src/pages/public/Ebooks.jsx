import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { Search, Book } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import EbookCourseTag from '../../components/public/EbookCourseTag'
import { enrichEbooksWithCourses } from '../../utils/ebookCourses'

const Ebooks = () => {
  const [ebooks, setEbooks] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')

  // Calculate discount percentage
  const getDiscountPercentage = (original, selling) => {
    if (!original || original <= selling) return 0
    return Math.round(((original - selling) / original) * 100)
  }

  const fetchEbooks = useCallback(async (query = '') => {
    setLoading(true)
    try {
      let dbQuery = supabase
        .from('ebooks')
        .select(`
          *,
          category:ebook_categories(id, name)
        `)
        .eq('published', true)
        .order('created_at', { ascending: false })

      if (query.trim()) {
        dbQuery = dbQuery.ilike('title', `%${query}%`)
      }

      const { data, error } = await dbQuery

      if (error) throw error
      setEbooks(await enrichEbooksWithCourses(data || []))
    } catch (error) {
      console.error('Error fetching ebooks:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => fetchEbooks(), 0)
    return () => clearTimeout(timer)
  }, [fetchEbooks])

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchEbooks(searchQuery)
    }, 500) // Debounce search by 500ms

    return () => clearTimeout(timer)
  }, [searchQuery, fetchEbooks])

  return (
    <div className="min-h-screen bg-white">
      {/* Page Banner */}
      <section className="bg-navy py-8 md:py-12">
        <div className="container mx-auto px-4 md:px-6 lg:px-8 max-w-[1280px]">
          <div className="text-center">
            <h1 className="text-[24px] md:text-[28px] lg:text-[32px] font-heading font-bold text-white mb-2">
              Ebooks
            </h1>
            <p className="text-[13px] md:text-[14px] text-gray-300 font-body">
              <Link to="/" className="hover:text-golden transition">HOME</Link>
              <span className="mx-2">/</span>
              <span className="text-golden font-medium">EBOOKS</span>
            </p>
          </div>
        </div>
      </section>

      {/* Search - White Background */}
      <section className="bg-white py-8">
        <div className="container mx-auto px-4 md:px-6 lg:px-8 max-w-[1280px]">
          <div className="bg-white rounded-xl shadow-lg p-4 md:p-5 border border-[#E2E8F0]">
            <div className="relative max-w-2xl mx-auto">
              <input
                type="text"
                placeholder="Search ebooks..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-4 py-2.5 pr-10 rounded-lg border border-[#E2E8F0] focus:outline-none focus:ring-2 focus:ring-teal font-body text-[14px]"
              />
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            </div>
          </div>
        </div>
      </section>

      {/* Ebooks Grid - Light Blue Background */}
      <section className="bg-blue-50 py-6 md:py-10">
        <div className="container mx-auto px-4 md:px-6 lg:px-8 max-w-[1280px]">
          {loading ? (
          <div className="text-center py-12">
            <div className="text-[16px] md:text-[18px] text-gray-600 font-body">Loading ebooks...</div>
          </div>
        ) : ebooks.length === 0 ? (
          <div className="text-center py-12">
            <Book className="w-12 h-12 md:w-16 md:h-16 text-gray-400 mx-auto mb-4" />
            <div className="text-[16px] md:text-[18px] text-gray-600 font-body">No ebooks found</div>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
            {ebooks.map((ebook) => {
              const salePrice = Number(ebook.sale_price ?? ebook.price ?? 0)
              const isFree = ebook.is_free || salePrice <= 0
              const ebookImage = ebook.featured_image_url || ebook.cover_image_url || ebook.featured_image
              const ebookTitle = ebook.title || ebook.ebook_title
              const discount = getDiscountPercentage(ebook.original_price, salePrice)
              
              return (
                <div
                key={ebook.id}
                className="min-w-0 bg-slate-800 rounded-xl shadow-md hover:shadow-lg transition overflow-hidden border border-slate-700"
              >
                {/* 16:9 Image Thumbnail */}
                {ebookImage ? (
                  <div className="relative aspect-video overflow-hidden bg-gray-100">
                    <img
                      src={ebookImage.startsWith('http') ? ebookImage : `/${ebookImage}`}
                      alt={ebookTitle}
                      className="w-full h-full object-cover"
                      onError={(e) => { e.target.style.display = 'none'; e.target.parentElement.classList.add('bg-gradient-to-br', 'from-teal/20', 'to-navy/20'); e.target.parentElement.innerHTML = '<svg class="w-12 h-12 md:w-14 md:h-14 text-teal mx-auto" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>' }}
                    />
                  </div>
                ) : (
                  <div className="relative aspect-video bg-gradient-to-br from-teal/20 to-navy/20 flex items-center justify-center">
                    <Book className="w-12 h-12 md:w-14 md:h-14 text-teal" />
                  </div>
                )}

                <div className="p-4 md:p-5 flex flex-col">
                  {/* Discount Badge - Below Image */}
                  {discount > 0 && !isFree && (
                    <div className="mb-2">
                      <span className="inline-block bg-red-500 text-white px-3 py-1 rounded-full text-sm font-bold shadow-md">
                        {discount}% OFF
                      </span>
                    </div>
                  )}
                  
                  {ebook.category && (
                    <div className="mb-2">
                      <span className="text-[11px] md:text-[12px] font-semibold text-teal-200 bg-slate-700 px-2 py-1 rounded font-body">
                        {ebook.category.name}
                      </span>
                    </div>
                  )}

                  <EbookCourseTag courseNames={ebook.courseNames} className="mb-2" />

                  <h3 className="min-w-0 break-words text-[16px] md:text-[17px] font-heading font-bold text-white mb-2 line-clamp-2 leading-tight [overflow-wrap:anywhere]">
                    {ebookTitle}
                  </h3>

                  <p className="min-w-0 break-words text-[13px] md:text-[14px] text-slate-200 font-body mb-4 line-clamp-2 leading-snug [overflow-wrap:anywhere]">
                    {ebook.short_description?.replace(/<[^>]*>/g, '') || ebook.description?.replace(/<[^>]*>/g, '') || ''}
                  </p>

                  {ebook.pages && (
                    <div className="text-[12px] md:text-[13px] text-slate-300 mb-3 font-body">
                      📄 {ebook.pages} pages
                      {ebook.language && ` • ${ebook.language}`}
                    </div>
                  )}

                  {/* Pricing and CTA */}
                  <div className="mt-auto">
                    {isFree ? (
                      <div className="mb-3">
                        <span className="inline-flex items-center gap-1 px-3 py-1.5 bg-green-100 text-green-700 rounded-lg font-bold text-[16px] border-2 border-green-500">
                          🎁 FREE
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 mb-3 flex-wrap">
                        {ebook.original_price && salePrice && ebook.original_price > salePrice ? (
                          <>
                            <span className="text-[16px] text-slate-400 line-through font-body">
                              ₹{parseFloat(ebook.original_price).toLocaleString()}
                            </span>
                            <span className="text-[24px] font-bold text-green-600 font-heading">
                              ₹{salePrice.toLocaleString()}
                            </span>
                            <span className="ml-auto text-[13px] font-semibold text-green-600 bg-green-50 px-2 py-1 rounded">
                              Save {discount}%
                            </span>
                          </>
                        ) : (
                          <span className="text-[24px] font-bold text-green-600 font-heading">
                              ₹{salePrice.toLocaleString()}
                          </span>
                        )}
                      </div>
                    )}

                    <Link
                      to={`/ebooks/${ebook.id}`}
                      className={`block text-center w-full px-4 py-2.5 font-semibold rounded-lg transition text-[14px] font-body ${
                        isFree
                          ? 'bg-green-600 text-white hover:bg-green-700'
                          : 'bg-gradient-to-r from-red-500 to-orange-500 text-white hover:from-red-600 hover:to-orange-600 shadow-md hover:shadow-lg'
                      }`}
                    >
                      {isFree ? 'Read Free' : 'Buy Now'}
                    </Link>
                  </div>
                </div>
              </div>
              )
            })}
          </div>
        )}
        </div>
      </section>
    </div>
  )
}

export default Ebooks
