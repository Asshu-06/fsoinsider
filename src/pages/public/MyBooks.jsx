import { useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Book, Download, Eye, ArrowLeft, Loader2, CheckCircle } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import PDFPreview from '../../components/PDFPreview'
import { showToast } from '../../utils/toast'

const MyBooks = () => {
  const [searchParams] = useSearchParams()
  const paymentSuccess = searchParams.get('payment') === 'success'
  
  console.log('MyBooks component rendering, paymentSuccess:', paymentSuccess)
  
  const [purchases, setPurchases] = useState([])
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState(null)
  const [downloading, setDownloading] = useState({})
  const [viewingPDF, setViewingPDF] = useState(null) // For protected viewer
  const [errorState, setErrorState] = useState(null) // Track errors to display on page

  useEffect(() => {
    console.log('MyBooks useEffect running')
    checkUserAndFetchPurchases()
  }, [])

  const checkUserAndFetchPurchases = async () => {
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser()
      
      if (authError) {
        console.error('Auth error:', authError)
        setErrorState('Authentication error. Please try logging in again.')
        setLoading(false)
        // Redirect after showing error briefly
        setTimeout(() => {
          window.location.href = '/login?redirect=/my-books'
        }, 2000)
        return
      }
      
      if (!user) {
        // Keep loading state while redirecting to prevent white page
        window.location.href = '/login?redirect=/my-books'
        return
      }
      
      setUser(user)
      await fetchPurchases(user.id)
    } catch (error) {
      console.error('Error:', error)
      setErrorState(`Error loading your books: ${error.message}`)
      setLoading(false)
      showToast.error('Error loading your books. Please try again.')
    }
  }

  const fetchPurchases = async (userId) => {
    try {
      console.log('Fetching purchases for user:', userId)
      
      // Fetch both purchased ebooks AND free ebooks
      const [purchasedData, freeEbooksData] = await Promise.all([
        // Purchased ebooks
        supabase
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
              pdf_urls,
              pages,
              language,
              preview_pages,
              preview_type,
              access_permission,
              is_free
            ),
            course:courses(
              id,
              title,
              description,
              image_url,
              price,
              published
            )
          `)
          .eq('user_id', userId)
          .eq('payment_status', 'completed')
          .order('purchased_at', { ascending: false }),
        
        // Free ebooks
        supabase
          .from('ebooks')
          .select('*')
          .eq('is_free', true)
          .eq('published', true)
      ])

      console.log('Purchases query result:', { data: purchasedData.data, error: purchasedData.error })
      console.log('Free ebooks query result:', { data: freeEbooksData.data, error: freeEbooksData.error })

      if (purchasedData.error) {
        console.error('Error fetching purchases:', purchasedData.error)
        throw purchasedData.error
      }

      if (freeEbooksData.error) {
        console.error('Error fetching free ebooks:', freeEbooksData.error)
        throw freeEbooksData.error
      }
      
      // Filter to show only ebooks from purchases
      const ebookPurchases = purchasedData.data?.filter(p => p.ebook_id !== null) || []
      
      // Convert free ebooks to purchase-like format
      const freeEbooksPurchaseFormat = (freeEbooksData.data || []).map(ebook => ({
        id: `free-${ebook.id}`,
        ebook_id: ebook.id,
        user_id: userId,
        payment_status: 'free',
        purchased_at: ebook.created_at,
        ebook: ebook
      }))
      
      // Merge purchased and free ebooks, removing duplicates (if user purchased a free ebook)
      const purchasedEbookIds = new Set(ebookPurchases.map(p => p.ebook_id))
      const uniqueFreeEbooks = freeEbooksPurchaseFormat.filter(
        freeBook => !purchasedEbookIds.has(freeBook.ebook_id)
      )
      
      const allEbooks = [...ebookPurchases, ...uniqueFreeEbooks].sort((a, b) => 
        new Date(b.purchased_at) - new Date(a.purchased_at)
      )
      
      console.log('Total ebooks (purchased + free):', allEbooks.length)
      
      setPurchases(allEbooks)
    } catch (error) {
      console.error('Error fetching purchases:', error)
      showToast.error(`Error loading your books: ${error.message}`)
      // Set purchases to empty array so the page renders with the empty state
      setPurchases([])
    } finally {
      setLoading(false)
    }
  }

  // Removed handleDownload - downloads are disabled for protection

  const handleDownloadPDF = async (purchase, pdfIndex = 0) => {
    // Get PDF URLs - support both new (pdf_urls) and old (pdf_url) format
    const pdfUrls = purchase.ebook.pdf_urls && purchase.ebook.pdf_urls.length > 0 
      ? purchase.ebook.pdf_urls 
      : (purchase.ebook.pdf_url ? [{ url: purchase.ebook.pdf_url, name: 'PDF File' }] : [])

    if (pdfUrls.length === 0) {
      showToast.error('PDF file not available for this ebook')
      return
    }

    const pdfToDownload = pdfUrls[pdfIndex]

    // Check if download is allowed
    if (purchase.ebook.access_permission === 'read_only') {
      showToast.error('Download is not available for this eBook. You can only read it online.')
      return
    }

    try {
      setDownloading({ ...downloading, [`${purchase.id}-${pdfIndex}`]: true })
      
      // Extract the file path from the URL
      let pdfPath = pdfToDownload.url
      
      // If it's a Supabase storage URL, extract the path
      if (pdfPath.includes('/storage/v1/object/public/ebooks/')) {
        pdfPath = pdfPath.split('/storage/v1/object/public/ebooks/')[1]
      } else if (pdfPath.includes('ebooks/')) {
        pdfPath = pdfPath.split('ebooks/').pop()
      }

      console.log('Generating download URL for path:', pdfPath)

      // Generate a signed URL for secure download (valid for 1 hour)
      const { data, error } = await supabase.storage
        .from('ebooks')
        .createSignedUrl(pdfPath, 3600)

      if (error) {
        console.error('Error generating download URL:', error)
        throw error
      }

      console.log('Download URL generated:', data.signedUrl)

      // Create a temporary link and trigger download
      const link = document.createElement('a')
      link.href = data.signedUrl
      link.download = `${purchase.ebook.title}${pdfUrls.length > 1 ? ` - ${pdfToDownload.name}` : ''}.pdf`
      link.target = '_blank'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)

      showToast.success('Download started!')
    } catch (error) {
      console.error('Error downloading PDF:', error)
      showToast.error('Error downloading PDF. Please try again.')
    } finally {
      setDownloading({ ...downloading, [`${purchase.id}-${pdfIndex}`]: false })
    }
  }

  const handleViewPDF = async (purchase, pdfIndex = 0) => {
    // Get PDF URLs - support both new (pdf_urls) and old (pdf_url) format
    const pdfUrls = purchase.ebook.pdf_urls && purchase.ebook.pdf_urls.length > 0 
      ? purchase.ebook.pdf_urls 
      : (purchase.ebook.pdf_url ? [{ url: purchase.ebook.pdf_url, name: 'PDF File' }] : [])

    if (pdfUrls.length === 0) {
      showToast.error('PDF file not available for this ebook')
      return
    }

    const pdfToView = pdfUrls[pdfIndex]

    try {
      // Extract the file path from the URL
      let pdfPath = pdfToView.url
      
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
          pdfUrl: pdfToView.url,
          title: `${purchase.ebook.title}${pdfUrls.length > 1 ? ` - ${pdfToView.name}` : ''}`,
          ebookId: purchase.ebook.id,
          purchaseId: purchase.id
        })
      } else {
        console.log('Signed URL generated:', data.signedUrl)
        // Open in flipbook reader with signed URL
        setViewingPDF({
          pdfUrl: data.signedUrl,
          title: `${purchase.ebook.title}${pdfUrls.length > 1 ? ` - ${pdfToView.name}` : ''}`,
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
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-[#062C45] mx-auto mb-4 animate-spin" />
          <div className="text-xl text-gray-600">Loading your books...</div>
        </div>
      </div>
    )
  }

  // Show error state if there's an error
  if (errorState) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
        <div className="text-center max-w-md px-4">
          <div className="text-red-600 text-6xl mb-4">⚠️</div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Something went wrong</h2>
          <p className="text-gray-600 mb-6">{errorState}</p>
          <div className="flex gap-4 justify-center">
            <Link
              to="/ebooks"
              className="px-6 py-3 bg-[#062C45] text-white rounded-lg hover:bg-[#032235] transition font-medium"
            >
              Browse Ebooks
            </Link>
            <button
              onClick={() => window.location.reload()}
              className="px-6 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition font-medium"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      {/* Compact Header with Breadcrumbs */}
      <section className="bg-white border-b border-[#E2E8F0] py-4 md:py-6">
        <div className="container mx-auto px-4">
          {/* Breadcrumbs */}
          <div className="text-sm text-gray-600 mb-2">
            <Link to="/" className="hover:text-[#062C45]">Home</Link>
            <span className="mx-2">/</span>
            <span className="text-[#062C45] font-medium">My Books</span>
          </div>
          
          {/* Heading with Count */}
          <h1 className="text-2xl md:text-3xl font-bold text-[#062C45] font-['Merriweather']">
            Your Library {purchases.length > 0 && (
              <span className="text-lg md:text-xl text-gray-500 font-normal">({purchases.length})</span>
            )}
          </h1>
        </div>
      </section>

      {/* Success Message */}
      {paymentSuccess && (
        <div className="container mx-auto px-4 mt-4">
          <div className="max-w-2xl mx-auto bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex items-center gap-3">
              <CheckCircle className="w-6 h-6 text-green-600 flex-shrink-0" />
              <div>
                <h3 className="font-semibold text-green-900">Payment Successful!</h3>
                <p className="text-green-700 text-sm">Your ebooks are now available below.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Books Grid */}
      <section className="container mx-auto px-4 py-6 md:py-8">
        {purchases.length === 0 ? (
          <div className="text-center py-16">
            <Book className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">No books purchased yet</h2>
            <p className="text-gray-600 mb-6">Start building your library by purchasing ebooks</p>
            <Link
              to="/ebooks"
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#062C45] text-white rounded-lg hover:bg-[#032235] transition font-medium"
            >
              Browse Ebooks
            </Link>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
            {purchases.map((purchase) => (
              <div
                key={purchase.id}
                className="bg-white rounded-xl shadow-sm hover:shadow-md transition overflow-hidden border border-[#E2E8F0]"
              >
                {/* Cover Image - 16:9 aspect ratio */}
                <div className="relative aspect-[16/9] bg-gradient-to-br from-gray-100 to-gray-200 overflow-hidden">
                  {(purchase.ebook.featured_image_url || purchase.ebook.cover_image_url) ? (
                    <img
                      src={purchase.ebook.featured_image_url || purchase.ebook.cover_image_url}
                      alt={purchase.ebook.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Book className="w-16 h-16 text-gray-300" />
                    </div>
                  )}
                </div>

                <div className="p-4">
                  {/* Title */}
                  <h3 className="text-base font-bold text-gray-900 mb-2 line-clamp-2 leading-snug">
                    {purchase.ebook.title}
                  </h3>

                  {/* Description */}
                  {(purchase.ebook.short_description || purchase.ebook.description) && (
                    <p className="text-gray-600 text-sm mb-3 line-clamp-2 leading-relaxed">
                      {purchase.ebook.short_description || purchase.ebook.description}
                    </p>
                  )}

                  {/* Meta Information */}
                  <div className="flex items-center gap-3 text-xs text-gray-500 mb-3">
                    {purchase.ebook.pages && (
                      <span className="flex items-center gap-1">
                        📄 {purchase.ebook.pages}
                      </span>
                    )}
                    {purchase.ebook.language && (
                      <span>{purchase.ebook.language}</span>
                    )}
                  </div>

                  {/* Purchase Date or Free Badge */}
                  <div className="text-xs mb-4">
                    {purchase.payment_status === 'free' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-100 text-green-700 rounded-full font-medium">
                        🎁 Free eBook
                      </span>
                    ) : (
                      <span className="text-gray-500">
                        Purchased {new Date(purchase.purchased_at).toLocaleDateString('en-US', { 
                          year: 'numeric', 
                          month: 'short', 
                          day: 'numeric' 
                        })}
                      </span>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="space-y-2">
                    {/* Check if multiple PDFs exist */}
                    {(() => {
                      const pdfUrls = purchase.ebook.pdf_urls && purchase.ebook.pdf_urls.length > 0 
                        ? purchase.ebook.pdf_urls 
                        : (purchase.ebook.pdf_url ? [{ url: purchase.ebook.pdf_url, name: 'PDF File' }] : [])
                      
                      if (pdfUrls.length > 1) {
                        // Multiple PDFs - show dropdown
                        return (
                          <>
                            <div className="text-xs text-gray-600 font-medium mb-1">Select Chapter:</div>
                            {pdfUrls.map((pdf, index) => (
                              <div key={index} className="flex gap-2">
                                <button
                                  onClick={() => handleViewPDF(purchase, index)}
                                  className="flex-1 px-3 py-2 bg-[#062C45] text-white text-sm font-medium rounded-lg hover:bg-[#032235] transition flex items-center justify-center gap-2"
                                >
                                  <Eye className="w-4 h-4" />
                                  {pdf.name}
                                </button>
                                {purchase.ebook.access_permission === 'read_download' && (
                                  <button
                                    onClick={() => handleDownloadPDF(purchase, index)}
                                    disabled={downloading[`${purchase.id}-${index}`]}
                                    className="px-3 py-2 bg-green-600 text-white font-medium rounded-lg hover:bg-green-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                                    title="Download"
                                  >
                                    <Download className="w-4 h-4" />
                                  </button>
                                )}
                              </div>
                            ))}
                          </>
                        )
                      } else {
                        // Single PDF - show normal buttons
                        return (
                          <>
                            <button
                              onClick={() => handleViewPDF(purchase)}
                              className="w-full px-4 py-2.5 bg-[#062C45] text-white font-medium rounded-lg hover:bg-[#032235] transition flex items-center justify-center gap-2"
                            >
                              <Eye className="w-4 h-4" />
                              Read Now
                            </button>
                            {purchase.ebook.access_permission === 'read_download' && (
                              <button
                                onClick={() => handleDownloadPDF(purchase)}
                                disabled={downloading[`${purchase.id}-0`]}
                                className="w-full px-4 py-2.5 bg-green-600 text-white font-medium rounded-lg hover:bg-green-700 transition flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                <Download className="w-4 h-4" />
                                {downloading[`${purchase.id}-0`] ? 'Downloading...' : 'Download PDF'}
                              </button>
                            )}
                          </>
                        )
                      }
                    })()}

                    {/* Read Only Notice */}
                    {purchase.ebook.access_permission === 'read_only' && (
                      <div className="text-xs text-gray-500 text-center py-2 bg-gray-50 rounded-lg">
                        📖 Read-only access • Download not available
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Back to Ebooks */}
      {purchases.length > 0 && (
        <section className="container mx-auto px-4 pb-8">
          <div className="text-center">
            <Link
              to="/ebooks"
              className="inline-flex items-center gap-2 text-[#062C45] hover:text-[#032235] font-medium"
            >
              <ArrowLeft className="w-4 h-4" />
              Browse More Ebooks
            </Link>
          </div>
        </section>
      )}

      {/* Same ebook reader used by the ebook detail page */}
      {viewingPDF && (
        <PDFPreview
          pdfUrl={viewingPDF.pdfUrl}
          fileName={`${viewingPDF.title}.pdf`}
          isOpen
          previewMode="full"
          onClose={() => setViewingPDF(null)}
        />
      )}
    </div>
  )
}

export default MyBooks
