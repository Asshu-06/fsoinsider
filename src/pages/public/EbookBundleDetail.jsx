import { useState, useEffect } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import { Book, Download, ArrowLeft, Loader2, Key, Copy, Trash2, Eye, FileText, CheckCircle } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import PDFPreview from '../../components/PDFPreview'
import { showToast } from '../../utils/toast'
import { toast } from 'react-toastify'
import EbookCourseTag from '../../components/public/EbookCourseTag'
import { enrichEbooksWithCourses } from '../../utils/ebookCourses'
import { getEbookPdfFiles } from '../../utils/ebookPdfs'
import { invokeEbookPdfFunction } from '../../utils/ebookPdfProtection'

const EbookBundleDetail = () => {
  const { purchaseId } = useParams()
  const navigate = useNavigate()
  
  const [purchase, setPurchase] = useState(null)
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState(null)
  const [downloading, setDownloading] = useState({})
  const [viewingPDF, setViewingPDF] = useState(null)
  const [passwords, setPasswords] = useState({})
  const [loadingPasswords, setLoadingPasswords] = useState({})
  const [loadingPreview, setLoadingPreview] = useState({})

  useEffect(() => {
    checkUserAndFetchPurchase()
  }, [purchaseId])

  const checkUserAndFetchPurchase = async () => {
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser()
      
      if (authError || !user) {
        navigate('/login?redirect=/my-books')
        return
      }
      
      setUser(user)
      await fetchPurchase(user.id)
    } catch (error) {
      console.error('Error:', error)
      showToast.error('Error loading ebook details')
      setLoading(false)
    }
  }

  const fetchPurchase = async (userId) => {
    try {
      // Handle both regular purchase IDs and free ebook IDs (format: "free-{ebookId}")
      const isFreeEbook = purchaseId.startsWith('free-')
      
      if (isFreeEbook) {
        const ebookId = purchaseId.replace('free-', '')
        const { data: ebookData, error: ebookError } = await supabase
          .from('ebooks')
          .select('*')
          .eq('id', ebookId)
          .eq('is_free', true)
          .eq('published', true)
          .single()
        
        if (ebookError) throw ebookError
        
        // Convert to purchase format
        const freePurchase = {
          id: purchaseId,
          ebook_id: ebookData.id,
          user_id: userId,
          payment_status: 'free',
          purchased_at: ebookData.created_at,
          ebook: ebookData
        }
        
        const enriched = await enrichEbooksWithCourses([ebookData])
        freePurchase.ebook = enriched[0]
        setPurchase(freePurchase)
      } else {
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
              pdf_urls,
              pages,
              language,
              preview_pages,
              preview_type,
              access_permission,
              is_free
            )
          `)
          .eq('id', purchaseId)
          .eq('user_id', userId)
          .single()
        
        if (error) throw error
        
        const enriched = await enrichEbooksWithCourses([data.ebook])
        data.ebook = enriched[0]
        setPurchase(data)
      }
    } catch (error) {
      console.error('Error fetching purchase:', error)
      showToast.error('Ebook not found or access denied')
      navigate('/my-books')
    } finally {
      setLoading(false)
    }
  }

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

  const handleDownloadPDF = async (pdfFile) => {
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
      
      const password = await fetchPassword(purchase.ebook.id, pdfFile.index)
      
      if (!password) {
        throw new Error('Failed to generate download password')
      }
      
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
      
      const result = await invokeEbookPdfFunction('download', {
        ebookId: purchase.ebook.id,
        pdfIndex: pdfFile.index,
        useStoredPassword: true,
      })

      const link = document.createElement('a')
      link.href = result.downloadUrl
      link.download = pdfFile.name || `${purchase.ebook.title}.pdf`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)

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

  const handleViewPDF = async (pdfFile) => {
    const previewKey = `${purchase.id}-${pdfFile.index}`
    setLoadingPreview(prev => ({ ...prev, [previewKey]: true }))
    
    try {
      // Prepare the PDF preview using the edge function
      const result = await invokeEbookPdfFunction('preview', {
        ebookId: purchase.ebook.id,
        pdfIndex: pdfFile.index,
      })
      
      setViewingPDF({
        pdfUrl: result.previewUrl,
        title: pdfFile.name || purchase.ebook.title,
        ebookId: purchase.ebook.id,
        purchaseId: purchase.id,
        originalPageCount: result.originalPageCount,
      })
    } catch (error) {
      console.error('Error preparing PDF:', error)
      showToast.error(error.message || 'Error loading PDF')
    } finally {
      setLoadingPreview(prev => ({ ...prev, [previewKey]: false }))
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-[#062C45] mx-auto mb-4 animate-spin" />
          <div className="text-xl text-gray-600">Loading ebook details...</div>
        </div>
      </div>
    )
  }

  if (!purchase) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
        <div className="text-center">
          <Book className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Ebook not found</h2>
          <Link
            to="/my-books"
            className="inline-flex items-center gap-2 text-[#062C45] hover:text-[#032235] font-medium"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to My Books
          </Link>
        </div>
      </div>
    )
  }

  const pdfFiles = getEbookPdfFiles(purchase.ebook)

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      {/* Header with Breadcrumbs */}
      <section className="bg-white border-b border-[#E2E8F0] py-4 md:py-6">
        <div className="container mx-auto px-4">
          <div className="text-sm text-gray-600 mb-2">
            <Link to="/" className="hover:text-[#062C45]">Home</Link>
            <span className="mx-2">/</span>
            <Link to="/my-books" className="hover:text-[#062C45]">My Books</Link>
            <span className="mx-2">/</span>
            <span className="text-[#062C45] font-medium">{purchase.ebook.title}</span>
          </div>
          
          <Link
            to="/my-books"
            className="inline-flex items-center gap-2 text-[#062C45] hover:text-[#032235] font-medium"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to My Books
          </Link>
        </div>
      </section>

      {/* Ebook Header */}
      <section className="bg-gradient-to-br from-[#062C45] via-[#0a4d6e] to-[#062C45] text-white py-12 md:py-16">
        <div className="container mx-auto px-4">
          <div className="max-w-6xl mx-auto">
            <div className="grid md:grid-cols-[300px_1fr] gap-8 items-start">
              {/* Thumbnail - Better aspect ratio and styling */}
              <div className="mx-auto md:mx-0">
                <div className="relative group">
                  {/* Decorative background */}
                  <div className="absolute -inset-4 bg-gradient-to-br from-indigo-500/30 to-purple-500/30 rounded-2xl blur-xl group-hover:blur-2xl transition-all"></div>
                  
                  {/* Image container */}
                  <div className="relative w-full max-w-[450px] aspect-video rounded-xl overflow-hidden shadow-2xl border-4 border-white/20 bg-gradient-to-br from-gray-800 to-gray-900">
                    {(purchase.ebook.featured_image_url || purchase.ebook.cover_image_url) ? (
                      <img
                        src={purchase.ebook.featured_image_url || purchase.ebook.cover_image_url}
                        alt={purchase.ebook.title}
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-white/10 to-white/5">
                        <Book className="w-20 h-20 text-white/40 mb-3" />
                        <span className="text-white/60 text-sm font-medium">No Cover Image</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0 space-y-6">
                {/* Title */}
                <div>
                  <h1 className="text-white text-3xl md:text-4xl lg:text-5xl font-bold mb-3 leading-tight">
                    {purchase.ebook.title}
                  </h1>
                  
                  {purchase.ebook.short_description && (
                    <p className="text-white/90 text-base md:text-lg leading-relaxed">
                      {purchase.ebook.short_description}
                    </p>
                  )}
                </div>
                
                {/* Meta badges */}
                <div className="flex flex-wrap items-center gap-3">
                  {purchase.ebook.pages && (
                    <span className="flex items-center gap-2 bg-white/15 backdrop-blur-sm px-4 py-2 rounded-full text-sm font-medium">
                      <Book className="w-4 h-4" />
                      {purchase.ebook.pages} pages
                    </span>
                  )}
                  {purchase.ebook.language && (
                    <span className="flex items-center gap-2 bg-white/15 backdrop-blur-sm px-4 py-2 rounded-full text-sm font-medium">
                      🌐 {purchase.ebook.language}
                    </span>
                  )}
                  <span className="flex items-center gap-2 bg-indigo-500/60 backdrop-blur-sm px-4 py-2 rounded-full text-sm font-semibold shadow-lg">
                    <FileText className="w-4 h-4" />
                    {pdfFiles.length} PDF {pdfFiles.length === 1 ? 'file' : 'files'}
                  </span>
                </div>

                {/* Purchase Status */}
                <div className="inline-flex items-center gap-3 bg-white/10 backdrop-blur-md px-5 py-3 rounded-xl border border-white/20">
                  {purchase.payment_status === 'free' ? (
                    <div className="flex items-center gap-2">
                      <span className="text-2xl">🎁</span>
                      <span className="font-semibold text-lg">Free eBook</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3">
                      <CheckCircle className="w-6 h-6 text-green-400" />
                      <div>
                        <div className="text-xs text-white/70 uppercase tracking-wide">Purchased</div>
                        <div className="font-medium">
                          {new Date(purchase.purchased_at).toLocaleDateString('en-US', { 
                            year: 'numeric', 
                            month: 'long', 
                            day: 'numeric' 
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Course Tags if available */}
                {purchase.ebook.courseNames && purchase.ebook.courseNames.length > 0 && (
                  <div>
                    <EbookCourseTag courseNames={purchase.ebook.courseNames} />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PDF Files Section */}
      <section className="container mx-auto px-4 py-8 md:py-12">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
            <FileText className="w-7 h-7 text-indigo-600" />
            Available PDF Files
          </h2>
          
          <div className="grid gap-6">
            {pdfFiles.map((pdfFile, idx) => {
              const passwordKey = `${purchase.ebook.id}-${pdfFile.index}`
              const hasPassword = passwords[passwordKey]
              const previewKey = `${purchase.id}-${pdfFile.index}`
              const isLoadingPreview = loadingPreview[previewKey]
              
              return (
                <div 
                  key={`pdf-${pdfFile.index}`} 
                  className="group border-2 border-gray-200 rounded-xl p-6 bg-white hover:border-indigo-300 hover:shadow-xl transition-all duration-300"
                >
                  {/* PDF Header */}
                  <div className="flex items-center justify-between mb-5">
                    <div className="flex items-center gap-4">
                      <div className="bg-gradient-to-br from-indigo-500 to-purple-600 p-4 rounded-xl shadow-md">
                        <FileText className="w-7 h-7 text-white" />
                      </div>
                      <div>
                        <h3 className="font-bold text-xl text-gray-900">
                          {pdfFile.name || `PDF Document ${idx + 1}`}
                        </h3>
                        {pdfFile.originalPageCount && (
                          <p className="text-sm text-gray-500 flex items-center gap-1 mt-1">
                            <Book className="w-4 h-4" />
                            {pdfFile.originalPageCount} pages
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="text-3xl font-bold text-gray-200 group-hover:text-indigo-400 transition-colors">
                      #{idx + 1}
                    </div>
                  </div>

                  {/* Action Buttons Row */}
                  <div className={`grid grid-cols-1 ${purchase.ebook.access_permission === 'read_only' ? 'sm:grid-cols-2' : ''} gap-3 mb-5`}>
                    {/* Preview Button */}
                    {purchase.ebook.access_permission === 'read_only' && <button
                      onClick={() => handleViewPDF(pdfFile)}
                      disabled={isLoadingPreview}
                      className="px-5 py-3 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2 shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isLoadingPreview ? (
                        <>
                          <Loader2 className="w-5 h-5 animate-spin" />
                          Loading...
                        </>
                      ) : (
                        <>
                          <Eye className="w-5 h-5" />
                          Preview PDF
                        </>
                      )}
                    </button>}

                    {/* Download Button */}
                    {purchase.ebook.access_permission !== 'read_only' ? (
                      <button
                        onClick={() => {
                          if (!hasPassword) {
                            fetchPassword(purchase.ebook.id, pdfFile.index)
                          }
                          handleDownloadPDF(pdfFile)
                        }}
                        disabled={downloading[`${purchase.id}-${pdfFile.index}`] || loadingPasswords[passwordKey]}
                        className="px-5 py-3 bg-green-600 text-white font-semibold rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center gap-2 shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <Download className="w-5 h-5" />
                        {downloading[`${purchase.id}-${pdfFile.index}`] 
                          ? 'Preparing...' 
                          : loadingPasswords[passwordKey]
                          ? 'Loading...'
                          : 'Download PDF'}
                      </button>
                    ) : (
                      <div className="px-5 py-3 bg-gray-100 text-gray-500 font-medium rounded-lg flex items-center justify-center gap-2">
                        <Book className="w-5 h-5" />
                        Read Only
                      </div>
                    )}
                  </div>

                  {/* Password Section */}
                  {purchase.ebook.access_permission !== 'read_only' && (
                    <div className="space-y-3">
                      {/* Password Display */}
                      {hasPassword ? (
                        <div className="p-5 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border-2 border-blue-200">
                          <div className="flex items-center justify-between mb-3">
                            <span className="text-xs font-semibold text-blue-900 uppercase tracking-wide flex items-center gap-1.5">
                              <Key className="w-4 h-4" />
                              Download Password
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => copyPassword(passwords[passwordKey], purchase.ebook.title)}
                                className="p-2 hover:bg-blue-100 rounded-lg transition-colors"
                                title="Copy password"
                              >
                                <Copy className="w-4 h-4 text-blue-600" />
                              </button>
                              <button
                                onClick={() => deletePassword(purchase.ebook.id, pdfFile.index, purchase.ebook.title)}
                                className="p-2 hover:bg-red-100 rounded-lg transition-colors"
                                title="Delete and regenerate"
                              >
                                <Trash2 className="w-4 h-4 text-red-600" />
                              </button>
                            </div>
                          </div>
                          <code className="block text-center text-2xl font-mono font-bold text-blue-700 bg-white px-5 py-4 rounded-lg border-2 border-blue-300 select-all">
                            {passwords[passwordKey]}
                          </code>
                          <p className="text-sm text-blue-700 mt-3 text-center font-medium">
                            🔒 You'll need this password to open the PDF
                          </p>
                        </div>
                      ) : (
                        <button
                          onClick={() => fetchPassword(purchase.ebook.id, pdfFile.index)}
                          disabled={loadingPasswords[passwordKey]}
                          className="w-full px-5 py-3 bg-blue-50 text-blue-700 font-medium rounded-lg hover:bg-blue-100 transition-colors flex items-center justify-center gap-2 border border-blue-200 disabled:opacity-50"
                        >
                          <Key className="w-5 h-5" />
                          {loadingPasswords[passwordKey] ? 'Generating...' : 'Show Download Password'}
                        </button>
                      )}

                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Description Section */}
      {purchase.ebook.description && purchase.ebook.description !== purchase.ebook.short_description && (
        <section className="container mx-auto px-4 pb-8 md:pb-12">
          <div className="max-w-5xl mx-auto p-8 bg-white rounded-xl border border-gray-200 shadow-sm">
            <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Book className="w-6 h-6 text-gray-600" />
              About This eBook
            </h2>
            <p className="text-gray-700 leading-relaxed whitespace-pre-line text-base">
              {purchase.ebook.description}
            </p>
          </div>
        </section>
      )}

      {/* PDF Viewer */}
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

export default EbookBundleDetail
