import { useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Book, Download, Eye, ArrowLeft, Loader2, CheckCircle } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import EbookFlipbookReader from '../../components/EbookFlipbookReader'
import { showToast } from '../../utils/toast'

const MyBooks = () => {
  const [searchParams] = useSearchParams()
  const paymentSuccess = searchParams.get('payment') === 'success'
  
  const [purchases, setPurchases] = useState([])
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState(null)
  const [downloading, setDownloading] = useState({})
  const [viewingPDF, setViewingPDF] = useState(null) // For protected viewer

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
            language,
            preview_pages,
            preview_type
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
      showToast.error(`Error loading your books: ${error.message}`)
    } finally {
      setLoading(false)
    }
  }

  // Removed handleDownload - downloads are disabled for protection

  const handleViewPDF = async (purchase) => {
    if (!purchase.ebook.pdf_url) {
      showToast.error('PDF file not available for this ebook')
      return
    }

    try {
      // Extract the file path from the URL
      let pdfPath = purchase.ebook.pdf_url
      
      // If it's a Supabase storage URL, extract the path
      if (pdfPath.includes('/storage/v1/object/public/ebooks/')) {
        pdfPath = pdfPath.split('/storage/v1/object/public/ebooks/')[1]
      } else if (pdfPath.includes('ebooks/')) {
        pdfPath = pdfPath.split('ebooks/').pop()
      }

      console.log('Generating signed URL for path:', pdfPath)

      // Generate a signed URL for secure access (valid for 1 hour)
      const { data, error } = await supabase.storage
        .from('ebooks')
        .createSignedUrl(pdfPath, 3600) // 1 hour expiry

      if (error) {
        console.error('Error generating signed URL:', error)
        // Fall back to direct URL if signed URL fails
        setViewingPDF({
          pdfUrl: purchase.ebook.pdf_url,
          title: purchase.ebook.title,
          ebookId: purchase.ebook.id,
          purchaseId: purchase.id
        })
      } else {
        console.log('Signed URL generated:', data.signedUrl)
        // Open in flipbook reader with signed URL
        setViewingPDF({
          pdfUrl: data.signedUrl,
          title: purchase.ebook.title,
          ebookId: purchase.ebook.id,
          purchaseId: purchase.id
        })
      }
    } catch (error) {
      console.error('Error preparing PDF:', error)
      showToast.error('Error loading PDF')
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
                        onClick={() => handleViewPDF(purchase)}
                        className="w-full px-4 py-2 bg-gradient-to-r from-purple-600 to-blue-600 text-white font-medium rounded-lg hover:opacity-90 transition flex items-center justify-center gap-2"
                      >
                        <Eye className="w-4 h-4" />
                        Read Now (Flipbook)
                      </button>

                      <p className="text-xs text-center text-gray-500">
                        📖 Interactive flipbook reader with bookmarks
                      </p>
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

      {/* Flipbook Reader */}
      {viewingPDF && (
        <EbookFlipbookReader
          ebookId={viewingPDF.ebookId}
          pdfUrl={viewingPDF.pdfUrl}
          title={viewingPDF.title}
          userEmail={user?.email}
          isPurchased={true}
          onClose={() => setViewingPDF(null)}
        />
      )}
    </div>
  )
}

export default MyBooks
