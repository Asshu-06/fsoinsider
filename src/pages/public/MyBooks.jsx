import { useState, useEffect } from 'react'
import { Link, useSearchParams, useNavigate } from 'react-router-dom'
import { Book, Download, ArrowLeft, Loader2, CheckCircle, Key, Copy, Trash2, Eye, FileText } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import PDFPreview from '../../components/PDFPreview'
import { showToast } from '../../utils/toast'
import { toast } from 'react-toastify'
import EbookCourseTag from '../../components/public/EbookCourseTag'
import { enrichEbooksWithCourses } from '../../utils/ebookCourses'
import { getEbookPdfFiles } from '../../utils/ebookPdfs'
import EbookPdfButtons from '../../components/public/EbookPdfButtons'
import { invokeEbookPdfFunction } from '../../utils/ebookPdfProtection'

const MyBooks = () => {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const paymentSuccess = searchParams.get('payment') === 'success'
  
  console.log('MyBooks component rendering, paymentSuccess:', paymentSuccess)
  
  const [purchases, setPurchases] = useState([])
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState(null)
  const [downloading, setDownloading] = useState({})
  const [viewingPDF, setViewingPDF] = useState(null) // For protected viewer
  const [errorState, setErrorState] = useState(null) // Track errors to display on page
  const [passwords, setPasswords] = useState({}) // Store passwords for each ebook
  const [loadingPasswords, setLoadingPasswords] = useState({}) // Track password loading state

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
      
      const enrichedEbooks = await enrichEbooksWithCourses(allEbooks.map((purchase) => purchase.ebook).filter(Boolean))
      const ebooksById = new Map(enrichedEbooks.map((ebook) => [ebook.id, ebook]))
      setPurchases(allEbooks.map((purchase) => ({ ...purchase, ebook: ebooksById.get(purchase.ebook?.id) || purchase.ebook })))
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

  const fetchPassword = async (ebookId, pdfIndex = 0) => {
    const key = `${ebookId}-${pdfIndex}`
    setLoadingPasswords(prev => ({ ...prev, [key]: true }))
    
    try {
      const { data, error } = await supabase.rpc('get_or_create_ebook_password', {
        p_user_id: user.id,
        p_ebook_id: ebookId,
        p_pdf_index: pdfIndex
      })
      
      if (error) throw error
      
      setPasswords(prev => ({ ...prev, [key]: data }))
      return data
    } catch (error) {
      console.error('Error fetching password:', error)
      showToast.error('Failed to fetch download password')
      return null
    } finally {
      setLoadingPasswords(prev => ({ ...prev, [key]: false }))
    }
  }

  const copyPassword = (password, ebookTitle) => {
    navigator.clipboard.writeText(password)
    showToast.success(`Password copied for ${ebookTitle}`)
  }

  const deletePassword = async (ebookId, pdfIndex = 0, ebookTitle) => {
    const key = `${ebookId}-${pdfIndex}`
    
    try {
      const { error } = await supabase
        .from('ebook_download_passwords')
        .delete()
        .eq('user_id', user.id)
        .eq('ebook_id', ebookId)
        .eq('pdf_index', pdfIndex)
      
      if (error) throw error
      
      setPasswords(prev => {
        const newPasswords = { ...prev }
        delete newPasswords[key]
        return newPasswords
      })
      
      showToast.success(`Password deleted for ${ebookTitle}. A new one will be generated on next download.`)
    } catch (error) {
      console.error('Error deleting password:', error)
      showToast.error('Failed to delete password')
    }
  }

  const handleDownloadPDF = async (purchase, pdfFile) => {
    // Check if download is allowed
    if (purchase.ebook.access_permission === 'read_only') {
      showToast.error('Download is not available for this eBook. You can only read it online.')
      return
    }

    try {
      const downloadKey = `${purchase.id}-${pdfFile.index}`
      setDownloading(prev => ({ ...prev, [downloadKey]: true }))

      if (purchase.payment_status === 'free' || purchase.ebook.is_free) {
        const result = await invokeEbookPdfFunction('free-download', {
          ebookId: purchase.ebook.id,
          pdfIndex: pdfFile.index,
        })
        const link = document.createElement('a')
        link.href = result.downloadUrl
        link.download = pdfFile.name || `${purchase.ebook.title}.pdf`
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        showToast.success('Download started')
        return
      }
      
      // Reuse a displayed password; generate one only when none is cached.
      const passwordKey = `${purchase.ebook.id}-${pdfFile.index}`
      const password = passwords[passwordKey] || await fetchPassword(purchase.ebook.id, pdfFile.index)
      
      if (!password) {
        throw new Error('Failed to generate download password')
      }
      
      // Show password prominently before download
      toast.success(
        <div className="font-mono">
          <div className="font-bold mb-1">📋 PDF Password</div>
          <div className="text-lg bg-blue-100 px-3 py-2 rounded font-bold">{password}</div>
          <div className="text-xs mt-2 text-gray-600">Copy this password now! You'll need it to open the PDF.</div>
        </div>,
        { 
          position: 'top-center',
          autoClose: 15000,
          hideProgressBar: false,
          closeOnClick: true,
          pauseOnHover: true,
          draggable: true,
        }
      )
      
      // Prepare the password-protected PDF using the stored password.
      const result = await invokeEbookPdfFunction('download', {
        ebookId: purchase.ebook.id,
        pdfIndex: pdfFile.index,
        useStoredPassword: true, // Use password from our database
      })

      // Download the prepared PDF
      const link = document.createElement('a')
      link.href = result.downloadUrl
      link.download = pdfFile.name || `${purchase.ebook.title}.pdf`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)

      // Show success with password again
      toast.success(
        <div>
          <div className="font-bold">✅ Download Started!</div>
          <div className="text-sm mt-1">
            Password: <code className="bg-blue-100 px-2 py-0.5 rounded font-mono font-bold">{password}</code>
          </div>
          <div className="text-xs mt-1 text-gray-600">
            Check your email for the password, or copy it from the section above
          </div>
        </div>,
        { 
          position: 'top-center',
          autoClose: 12000,
          hideProgressBar: false,
          closeOnClick: true,
          pauseOnHover: true,
          draggable: true,
        }
      )
    } catch (error) {
      console.error('Error downloading PDF:', error)
      showToast.error(error.message || 'Error downloading PDF. Please try again.')
    } finally {
      const downloadKey = `${purchase.id}-${pdfFile.index}`
      setDownloading(prev => ({ ...prev, [downloadKey]: false }))
    }
  }

  const handleViewPDF = async (purchase, pdfFile) => {
    try {
      setViewingPDF({
        pdfUrl: pdfFile.url,
        title: pdfFile.name || purchase.ebook.title,
        ebookId: purchase.ebook.id,
        purchaseId: purchase.id,
        originalPageCount: pdfFile.originalPageCount,
      })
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
            {purchases.map((purchase) => {
              const pdfFiles = getEbookPdfFiles(purchase.ebook)
              const hasMultiplePDFs = pdfFiles.length > 1
              
              return (
              <div
                key={purchase.id}
                className="bg-white rounded-xl shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden border border-[#E2E8F0]"
              >
                {/* Cover Image - 16:9 aspect ratio - Clickable for multi-PDF ebooks */}
                <div 
                  className={`relative aspect-[16/9] bg-gradient-to-br from-gray-100 to-gray-200 overflow-hidden ${hasMultiplePDFs ? 'cursor-pointer' : ''}`}
                  onClick={() => hasMultiplePDFs && navigate(`/my-books/${purchase.id}`)}
                >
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
                  
                  {/* Multi-PDF Badge - Top Right Corner */}
                  {hasMultiplePDFs && (
                    <div className="absolute top-3 right-3">
                      <div className="bg-indigo-600 text-white px-3 py-1.5 rounded-full text-xs font-bold shadow-lg flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5" />
                        {pdfFiles.length} PDFs
                      </div>
                    </div>
                  )}
                </div>

                <div className="p-4">
                  {/* Title */}
                  <EbookCourseTag courseNames={purchase.ebook.courseNames} className="mb-2" />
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

                  {/* Show View Details button for multi-PDF ebooks, or Preview for single PDF */}
                  {hasMultiplePDFs ? (
                    <button
                      onClick={() => navigate(`/my-books/${purchase.id}`)}
                      className="w-full px-4 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold rounded-lg hover:from-indigo-700 hover:to-purple-700 transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2"
                    >
                      <Eye className="w-4 h-4" />
                      View All {pdfFiles.length} PDFs
                    </button>
                  ) : (
                    <div className="space-y-2">
                      <EbookPdfButtons
                        ebook={purchase.ebook}
                        previewMode="full"
                        onPreview={(pdf) => handleViewPDF(purchase, pdf)}
                        hidePreview={purchase.ebook.access_permission !== 'read_only'}
                      />
                      
                      {/* Download section for single PDF */}
                      {purchase.ebook.access_permission !== 'read_only' && pdfFiles.length === 1 && (
                        <div className="space-y-2">
                          {pdfFiles.map((pdfFile) => {
                            const passwordKey = `${purchase.ebook.id}-${pdfFile.index}`
                            const hasPassword = passwords[passwordKey]
                            
                            return (
                              <div key={`download-section-${purchase.id}-${pdfFile.index}`} className="border border-gray-200 rounded-lg p-3 bg-gray-50">
                                {/* Password Display Section */}
                                {hasPassword && (
                                  <div className="mb-2 p-2 bg-white rounded border border-blue-200">
                                    <div className="flex items-center justify-between">
                                      <div className="flex items-center gap-2">
                                        <Key className="w-4 h-4 text-blue-600" />
                                        <span className="text-xs text-gray-600">Password:</span>
                                        <code className="text-sm font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded">
                                          {passwords[passwordKey]}
                                        </code>
                                      </div>
                                      <div className="flex items-center gap-1">
                                        <button
                                          onClick={() => copyPassword(passwords[passwordKey], purchase.ebook.title)}
                                          className="p-1 hover:bg-gray-100 rounded transition"
                                          title="Copy password"
                                        >
                                          <Copy className="w-3 h-3 text-gray-600" />
                                        </button>
                                        <button
                                          onClick={() => deletePassword(purchase.ebook.id, pdfFile.index, purchase.ebook.title)}
                                          className="p-1 hover:bg-red-100 rounded transition"
                                          title="Delete and regenerate password"
                                        >
                                          <Trash2 className="w-3 h-3 text-red-600" />
                                        </button>
                                      </div>
                                    </div>
                                    <p className="text-xs text-gray-500 mt-1">
                                      🔒 Use this password to open the downloaded PDF
                                    </p>
                                  </div>
                                )}
                                
                                {/* Download Button */}
                                <button
                                  onClick={() => handleDownloadPDF(purchase, pdfFile)}
                                  disabled={downloading[`${purchase.id}-${pdfFile.index}`] || loadingPasswords[passwordKey]}
                                  className="w-full px-4 py-2.5 bg-green-600 text-white font-medium rounded-lg hover:bg-green-700 transition flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                  <Download className="w-4 h-4" />
                                  {downloading[`${purchase.id}-${pdfFile.index}`] 
                                    ? 'Preparing PDF...'
                                    : loadingPasswords[passwordKey]
                                    ? 'Generating password...'
                                    : `Download PDF`}
                                </button>
                                
                                {/* Show/Generate Password Button */}
                                {!hasPassword && (
                                  <button
                                    onClick={() => fetchPassword(purchase.ebook.id, pdfFile.index)}
                                    disabled={loadingPasswords[passwordKey]}
                                    className="w-full mt-2 px-4 py-2 bg-blue-50 text-blue-700 font-medium rounded-lg hover:bg-blue-100 transition flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                                  >
                                    <Eye className="w-4 h-4" />
                                    {loadingPasswords[passwordKey] ? 'Loading...' : 'Show Password'}
                                  </button>
                                )}
                                
                              </div>
                            )
                          })}
                        </div>
                      )}

                      {/* Read Only Notice */}
                      {purchase.ebook.access_permission === 'read_only' && (
                        <div className="text-xs text-gray-500 text-center py-2 bg-gray-50 rounded-lg">
                          Read-only access • Download not available
                        </div>
                      )}
                      {purchase.ebook.access_permission !== 'read_only' && (
                        <div className="text-xs text-gray-500 text-center py-2 bg-gray-50 rounded-lg">
                          Download-only access • Online reading is not available
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )})}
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
