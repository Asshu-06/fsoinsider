import { useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Book, Download, Eye, ArrowLeft, Loader2, CheckCircle } from 'lucide-react'
import { supabase } from '../../lib/supabase'

const MyBooks = () => {
  const [searchParams] = useSearchParams()
  const paymentSuccess = searchParams.get('payment') === 'success'
  
  const [purchases, setPurchases] = useState([])
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState(null)
  const [downloading, setDownloading] = useState({})

  useEffect(() => {
    checkUserAndFetchPurchases()
  }, [])

  const checkUserAndFetchPurchases = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        window.location.href = '/login?redirect=/my-books'
        return
      }
      
      setUser(user)
      await fetchPurchases(user.id)
    } catch (error) {
      console.error('Error:', error)
    }
  }

  const fetchPurchases = async (userId) => {
    try {
      console.log('Fetching purchases for user:', userId)
      
      const { data, error } = await supabase
        .from('purchases')
        .select(`
          *,
          ebook:ebooks(
            id,
            title,
            description,
            short_description,
            featured_image_url,
            cover_image_url,
            pdf_url,
            pages,
            language
          )
        `)
        .eq('user_id', userId)
        .eq('payment_status', 'completed')
        .order('purchased_at', { ascending: false })

      console.log('Purchases query result:', { data, error })

      if (error) {
        console.error('Error fetching purchases:', error)
        throw error
      }
      
      console.log('Fetched purchases:', data?.length || 0)
      setPurchases(data || [])
    } catch (error) {
      console.error('Error fetching purchases:', error)
      alert(`Error loading your books: ${error.message}`)
    } finally {
      setLoading(false)
    }
  }

  const handleDownload = async (purchase) => {
    if (!purchase.ebook.pdf_url) {
      alert('PDF file not available for this ebook')
      return
    }

    setDownloading(prev => ({ ...prev, [purchase.id]: true }))

    try {
      let downloadUrl = purchase.ebook.pdf_url

      // Check if it's a storage path or full URL
      if (!downloadUrl.startsWith('http')) {
        // It's a storage path, get signed URL
        const { data, error } = await supabase.storage
          .from('ebooks')
          .createSignedUrl(downloadUrl, 60) // 60 seconds expiry

        if (error) throw error
        downloadUrl = data.signedUrl
      }

      // Create a temporary link and trigger download
      const link = document.createElement('a')
      link.href = downloadUrl
      link.download = `${purchase.ebook.title}.pdf`
      link.target = '_blank'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)

    } catch (error) {
      console.error('Download error:', error)
      alert('Failed to download. Please try again.')
    } finally {
      setDownloading(prev => ({ ...prev, [purchase.id]: false }))
    }
  }

  const handleViewPDF = async (purchase) => {
    if (!purchase.ebook.pdf_url) {
      alert('PDF file not available for this ebook')
      return
    }

    try {
      let viewUrl = purchase.ebook.pdf_url

      // Check if it's a storage path or full URL
      if (!viewUrl.startsWith('http')) {
        // It's a storage path, get public URL
        const { data } = supabase.storage
          .from('ebooks')
          .getPublicUrl(viewUrl)

        viewUrl = data.publicUrl
      }

      // Open in new tab
      window.open(viewUrl, '_blank')
    } catch (error) {
      console.error('View error:', error)
      alert('Failed to open PDF. Please try again.')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-purple-600 mx-auto mb-4 animate-spin" />
          <div className="text-xl text-gray-600">Loading your books...</div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <section className="bg-gradient-to-r from-purple-100 via-blue-100 to-pink-100 py-16">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              My Books
            </h1>
            <p className="text-gray-600">
              <Link to="/" className="hover:text-purple-600">HOME</Link>
              <span className="mx-2">/</span>
              <span className="text-purple-600 font-medium">MY BOOKS</span>
            </p>
          </div>
        </div>
      </section>

      {/* Success Message */}
      {paymentSuccess && (
        <div className="container mx-auto px-4 mt-8">
          <div className="max-w-2xl mx-auto bg-green-50 border border-green-200 rounded-lg p-6">
            <div className="flex items-center gap-3">
              <CheckCircle className="w-6 h-6 text-green-600" />
              <div>
                <h3 className="font-semibold text-green-900">Payment Successful!</h3>
                <p className="text-green-700 text-sm">Your ebooks are now available for download below.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Books Grid */}
      <section className="container mx-auto px-4 py-12">
        {purchases.length === 0 ? (
          <div className="text-center py-12">
            <Book className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">No books purchased yet</h2>
            <p className="text-gray-600 mb-6">Start building your library by purchasing ebooks</p>
            <Link
              to="/ebooks"
              className="inline-flex items-center gap-2 px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition"
            >
              Browse Ebooks
            </Link>
          </div>
        ) : (
          <>
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-gray-900">
                Your Library ({purchases.length} {purchases.length === 1 ? 'book' : 'books'})
              </h2>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {purchases.map((purchase) => (
                <div
                  key={purchase.id}
                  className="bg-white rounded-2xl shadow-lg hover:shadow-xl transition overflow-hidden"
                >
                  {/* Cover Image */}
                  {(purchase.ebook.featured_image_url || purchase.ebook.cover_image_url) ? (
                    <img
                      src={purchase.ebook.featured_image_url || purchase.ebook.cover_image_url}
                      alt={purchase.ebook.title}
                      className="w-full h-64 object-cover"
                    />
                  ) : (
                    <div className="w-full h-64 bg-gradient-to-br from-purple-100 to-blue-100 flex items-center justify-center">
                      <Book className="w-20 h-20 text-purple-300" />
                    </div>
                  )}

                  <div className="p-6">
                    <h3 className="text-lg font-bold text-gray-900 mb-2 line-clamp-2">
                      {purchase.ebook.title}
                    </h3>

                    {purchase.ebook.author && (
                      <p className="text-sm text-gray-600 mb-2">
                        by {purchase.ebook.author}
                      </p>
                    )}

                    <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                      {purchase.ebook.short_description || purchase.ebook.description}
                    </p>

                    {purchase.ebook.pages && (
                      <div className="text-xs text-gray-500 mb-4">
                        📄 {purchase.ebook.pages} pages
                        {purchase.ebook.language && ` • ${purchase.ebook.language}`}
                      </div>
                    )}

                    <div className="text-xs text-gray-500 mb-4">
                      Purchased on {new Date(purchase.purchased_at).toLocaleDateString()}
                    </div>

                    {/* Action Buttons */}
                    <div className="space-y-2">
                      <button
                        onClick={() => handleDownload(purchase)}
                        disabled={downloading[purchase.id]}
                        className="w-full px-4 py-2 bg-gradient-to-r from-purple-600 to-blue-600 text-white font-medium rounded-lg hover:opacity-90 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                      >
                        {downloading[purchase.id] ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Downloading...
                          </>
                        ) : (
                          <>
                            <Download className="w-4 h-4" />
                            Download PDF
                          </>
                        )}
                      </button>

                      <button
                        onClick={() => handleViewPDF(purchase)}
                        className="w-full px-4 py-2 border border-purple-600 text-purple-600 font-medium rounded-lg hover:bg-purple-50 transition flex items-center justify-center gap-2"
                      >
                        <Eye className="w-4 h-4" />
                        View Online
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      {/* Back to Ebooks */}
      <section className="container mx-auto px-4 pb-12">
        <div className="text-center">
          <Link
            to="/ebooks"
            className="inline-flex items-center gap-2 text-purple-600 hover:text-purple-700 font-medium"
          >
            <ArrowLeft className="w-4 h-4" />
            Browse More Ebooks
          </Link>
        </div>
      </section>
    </div>
  )
}

export default MyBooks
