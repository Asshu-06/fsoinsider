import { useState, useEffect, useCallback } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Book, FileText, Languages, ShoppingCart, Download, Eye, CheckCircle, Users, PackageCheck } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useCart } from '../../context/CartContext'
import PDFPreview from '../../components/PDFPreview'
import { showToast } from '../../utils/toast'
import EbookCourseTag from '../../components/public/EbookCourseTag'
import { enrichEbooksWithCourses } from '../../utils/ebookCourses'
import { getEbookPdfFiles } from '../../utils/ebookPdfs'
import EbookPdfButtons from '../../components/public/EbookPdfButtons'

const EbookDetail = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { addToCart, isInCart } = useCart()
  const [ebook, setEbook] = useState(null)
  const [loading, setLoading] = useState(true)
  const [selectedImage, setSelectedImage] = useState(null)
  const [showPDFPreview, setShowPDFPreview] = useState(false)
  const [selectedPdf, setSelectedPdf] = useState(null)
  const [addingToCart, setAddingToCart] = useState(false)
  const [hasFullAccess, setHasFullAccess] = useState(false)

  const fetchEbook = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('ebooks')
        .select(`
          *,
          category:ebook_categories(id, name)
        `)
        .eq('id', id)
        .eq('published', true)
        .single()

      if (error) throw error
      
      // Keep every source PDF independent. Legacy single-file records are normalized here.
      data.pdf_urls = getEbookPdfFiles(data)
      data.pdf_url = data.pdf_urls[0]?.url || null

      const [ebookWithCourses] = await enrichEbooksWithCourses([data])
      setEbook(ebookWithCourses)
      data.courseNames = ebookWithCourses?.courseNames || []
      const coverImage = data.featured_image_url || data.cover_image_url || data.featured_image
      setSelectedImage(coverImage ? (coverImage.startsWith('http') ? coverImage : `/${coverImage}`) : null)
      setSelectedPdf(data.pdf_urls[0] || null)

      // Free ebooks (sale_price = 0) and completed purchases can open the complete PDF
      if (data.is_free || Number(data.sale_price ?? data.price ?? 0) <= 0) {
        setHasFullAccess(true)
      } else {
        const { data: { user } } = await supabase.auth.getUser()
        if (user) {
          const { data: access, error: accessError } = await supabase.rpc('user_has_ebook_access', {
            p_user_id: user.id,
            p_ebook_id: data.id,
          })

          let hasAccess = !accessError && Boolean(access)

          if (!hasAccess) {
            const { data: purchase } = await supabase
              .from('purchases')
              .select('id')
              .eq('user_id', user.id)
              .eq('ebook_id', data.id)
              .eq('payment_status', 'completed')
              .maybeSingle()
            hasAccess = Boolean(purchase)
          }

          // Course purchases also unlock ebooks directly attached to that course.
          if (!hasAccess) {
            const { data: courseLinks } = await supabase
              .from('course_ebooks')
              .select('course_id')
              .eq('ebook_id', data.id)

            const courseIds = (courseLinks || []).map(link => link.course_id)
            if (courseIds.length > 0) {
              const { data: coursePurchase } = await supabase
                .from('purchases')
                .select('id')
                .eq('user_id', user.id)
                .in('course_id', courseIds)
                .eq('payment_status', 'completed')
                .limit(1)
                .maybeSingle()
              hasAccess = Boolean(coursePurchase)
            }
          }

          setHasFullAccess(hasAccess)
        }
      }
    } catch (error) {
      console.error('Error fetching ebook:', error)
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    const timer = setTimeout(fetchEbook, 0)
    return () => clearTimeout(timer)
  }, [fetchEbook])

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-xl text-gray-600">Loading...</div>
      </div>
    )
  }

  if (!ebook) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Book className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <div className="text-xl text-gray-600 mb-4">Ebook not found</div>
          <Link
            to="/ebooks"
            className="inline-flex items-center gap-2 px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Ebooks
          </Link>
        </div>
      </div>
    )
  }

  const gallery = ebook.gallery || []
  const allImages = [
    ebook.featured_image_url,
    ebook.cover_image_url,
    ...gallery
  ].filter(Boolean)

  const handleAddToCart = () => {
    setAddingToCart(true)
    try {
      const salePrice = Number(ebook.sale_price)
      const listedPrice = Number(ebook.price)
      const effectivePrice = Number.isFinite(salePrice) && salePrice > 0
        ? salePrice
        : Number.isFinite(listedPrice) ? listedPrice : 0
      const added = addToCart({
        id: ebook.id,
        title: ebook.title,
        price: effectivePrice,
        sale_price: effectivePrice,
        original_price: Number(ebook.original_price) || 0,
        featured_image_url: ebook.featured_image_url || ebook.cover_image_url,
        type: 'ebook',
        courseNames: ebook.courseNames || []
      })

      if (added) {
        showToast.success('✅ Added to cart successfully!')
      }
      // If added === false, login modal is already open — do nothing else
    } catch (error) {
      console.error('Error adding to cart:', error)
      showToast.error('Failed to add to cart. Please try again.')
    } finally {
      setTimeout(() => {
        setAddingToCart(false)
      }, 500)
    }
  }

  const handleBuyNow = () => {
    const salePrice = Number(ebook.sale_price)
    const listedPrice = Number(ebook.price)
    const effectivePrice = Number.isFinite(salePrice) && salePrice > 0
      ? salePrice
      : Number.isFinite(listedPrice) ? listedPrice : 0
    const added = addToCart({
      id: ebook.id,
      title: ebook.title,
      price: effectivePrice,
      sale_price: effectivePrice,
      original_price: Number(ebook.original_price) || 0,
      featured_image_url: ebook.featured_image_url || ebook.cover_image_url,
      type: 'ebook'
    })

    if (added) {
      showToast.success('✅ Added to cart successfully!')
      setTimeout(() => navigate('/cart'), 800)
    }
    // If added === false, login modal is open — stay on page
  }

  const inCart = isInCart(ebook?.id)

  return (
    <div className="min-h-screen min-w-0 overflow-x-hidden bg-gray-50">
      {/* Breadcrumb */}
      <section className="bg-white border-b">
        <div className="container mx-auto min-w-0 px-4 py-4">
          <div className="flex min-w-0 flex-wrap items-center gap-2 text-sm">
            <Link to="/" className="text-gray-600 hover:text-purple-600">Home</Link>
            <span className="text-gray-400">/</span>
            <Link to="/ebooks" className="text-gray-600 hover:text-purple-600">Ebooks</Link>
            <span className="text-gray-400">/</span>
            <span className="min-w-0 break-words text-purple-600 font-medium [overflow-wrap:anywhere]">{ebook.title}</span>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="container mx-auto min-w-0 px-4 py-8">
        <button
          onClick={() => navigate('/ebooks')}
          className="inline-flex items-center gap-2 text-purple-600 hover:text-purple-700 mb-6"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Ebooks
        </button>

        <div className="grid min-w-0 lg:grid-cols-2 gap-8">
          {/* Left: Images */}
          <div className="min-w-0">
            <div className="bg-white rounded-2xl shadow-lg p-6 mb-4">
              <img
                src={selectedImage || '/placeholder-ebook.jpg'}
                alt={ebook.title}
                className="w-full h-96 object-contain rounded-lg"
              />
            </div>

            {allImages.length > 1 && (
              <div className="grid grid-cols-4 gap-2">
                {allImages.map((img, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedImage(img)}
                    className={`rounded-lg overflow-hidden border-2 transition ${
                      selectedImage === img ? 'border-purple-600' : 'border-gray-200'
                    }`}
                  >
                    <img
                      src={img}
                      alt={`Preview ${index + 1}`}
                      className="w-full h-20 object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            {Array.isArray(ebook.what_you_learn) && ebook.what_you_learn.length > 0 && (
              <div className="mt-6 min-w-0 bg-white rounded-2xl shadow-lg p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Benefits and What You'll Learn</h2>
                <ul className="space-y-3">
                  {ebook.what_you_learn.map((item, index) => (
                    <li key={`${index}-${item}`} className="flex items-start gap-3 text-gray-700">
                      <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {ebook.target_audience && (
              <div className="mt-6 min-w-0 bg-white rounded-2xl shadow-lg p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2"><Users className="w-5 h-5 text-purple-600" />Who Should Read This eBook?</h2>
                <div className="break-words text-gray-700 whitespace-pre-line [overflow-wrap:anywhere]">{ebook.target_audience}</div>
              </div>
            )}

            {Array.isArray(ebook.includes) && ebook.includes.length > 0 && (
              <div className="mt-6 min-w-0 bg-white rounded-2xl shadow-lg p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2"><PackageCheck className="w-5 h-5 text-purple-600" />What This eBook Includes</h2>
                <ul className="space-y-3">
                  {ebook.includes.map((item, index) => (
                    <li key={`${index}-${item}`} className="flex items-start gap-3 text-gray-700">
                      <CheckCircle className="w-5 h-5 text-purple-600 flex-shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Right: Details */}
          <div className="min-w-0">
            <div className="bg-white rounded-2xl shadow-lg p-6">
              {ebook.category && (
                <div className="mb-3">
                  <span className="inline-block text-sm font-semibold text-purple-600 bg-purple-100 px-3 py-1 rounded-full">
                    {ebook.category.name}
                  </span>
                </div>
              )}

              <EbookCourseTag courseNames={ebook.courseNames} className="mb-3" />

              <h1 className="min-w-0 break-words text-3xl font-bold text-gray-900 mb-4 [overflow-wrap:anywhere]">
                {ebook.title}
              </h1>

              {ebook.short_description && (
                <p className="break-words text-gray-700 text-lg mb-6 [overflow-wrap:anywhere]">
                  {ebook.short_description}
                </p>
              )}

              {/* Pricing */}
              <div className="mb-6 pb-6 border-b">
                {ebook.is_free ? (
                  <div className="inline-flex items-center gap-2 px-4 py-2 bg-green-100 border-2 border-green-500 rounded-lg">
                    <span className="text-2xl font-bold text-green-700">FREE</span>
                    <span className="text-sm text-green-600">No purchase required</span>
                  </div>
                ) : ebook.original_price && ebook.sale_price && ebook.original_price > ebook.sale_price ? (
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <span className="text-2xl text-gray-400 line-through">
                        ₹{ebook.original_price.toLocaleString()}
                      </span>
                      <span className="text-4xl font-bold text-purple-600">
                        ₹{ebook.sale_price.toLocaleString()}
                      </span>
                    </div>
                    <div className="inline-block px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-semibold">
                      Save ₹{(ebook.original_price - ebook.sale_price).toLocaleString()}
                    </div>
                  </div>
                ) : (
                  <div className="text-4xl font-bold text-purple-600">
                    ₹{(ebook.sale_price || ebook.price || 0).toLocaleString()}
                  </div>
                )}
              </div>

              {/* Quick Info */}
              <div className="grid min-w-0 grid-cols-2 gap-4 mb-6">
                {ebook.pages && (
                  <div className="flex min-w-0 items-center gap-2 text-gray-700">
                    <FileText className="w-5 h-5 text-purple-600" />
                    <span className="min-w-0 break-words [overflow-wrap:anywhere]">{ebook.pages} Pages</span>
                  </div>
                )}
                {ebook.language && (
                  <div className="flex min-w-0 items-center gap-2 text-gray-700">
                    <Languages className="w-5 h-5 text-purple-600" />
                    <span className="min-w-0 break-words [overflow-wrap:anywhere]">{ebook.language}</span>
                  </div>
                )}
                {ebook.file_size && (
                  <div className="flex min-w-0 items-center gap-2 text-gray-700">
                    <Download className="w-5 h-5 text-purple-600" />
                    <span className="min-w-0 break-words [overflow-wrap:anywhere]">{ebook.file_size}</span>
                  </div>
                )}
              </div>

              {/* Access Permission Badge */}
              {ebook.access_permission && (
                <div className="mb-6 p-3 rounded-lg bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200">
                  <div className="flex items-center gap-2">
                    {ebook.access_permission !== 'read_only' ? (
                      <>
                        <Download className="w-5 h-5 text-blue-600" />
                        <div>
                          <div className="font-semibold text-blue-900 text-sm">Download-only Access</div>
                          <div className="text-xs text-blue-700">Download the PDF; online reading is not available after purchase</div>
                        </div>
                      </>
                    ) : (
                      <>
                        <Eye className="w-5 h-5 text-purple-600" />
                        <div>
                          <div className="font-semibold text-purple-900 text-sm">Read-only Access</div>
                          <div className="text-xs text-purple-700">Online reading only, download not available</div>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* CTA Buttons */}
              <div className="space-y-3">
                <EbookPdfButtons
                  ebook={ebook}
                  previewMode={hasFullAccess || ebook.is_free ? 'full' : 'limited'}
                  previewPages={ebook.preview_pages || 0}
                  previewType={ebook.preview_type || 'pages'}
                  onPreview={(pdf) => {
                    setSelectedPdf(pdf)
                    setShowPDFPreview(true)
                  }}
                />
                
                {!ebook.is_free && (
                  <>
                    <button
                      onClick={handleAddToCart}
                      disabled={addingToCart || inCart}
                      className={`w-full px-6 py-3 ${
                        inCart
                          ? 'bg-gray-400 cursor-not-allowed'
                          : 'bg-gradient-to-r from-purple-600 to-blue-600 hover:opacity-90'
                      } text-white font-semibold rounded-lg transition flex items-center justify-center gap-2`}
                    >
                      <ShoppingCart className="w-5 h-5" />
                      {addingToCart ? 'Adding...' : inCart ? 'In Cart' : 'Add to Cart'}
                    </button>
                    
                    <button
                      onClick={handleBuyNow}
                      className="w-full px-6 py-3 bg-white border-2 border-purple-600 text-purple-600 font-semibold rounded-lg hover:bg-purple-50 transition"
                    >
                      Buy Now
                    </button>
                  </>
                )}
                
                {ebook.is_free && (
                  <div className="text-center py-2 text-green-600 font-medium">
                    🎉 This eBook is completely free to read!
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Description */}
        {ebook.description && (
          <div className="mt-8 min-w-0 bg-white rounded-2xl shadow-lg p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">About This Ebook</h2>
            <div className="break-words text-gray-700 whitespace-pre-line [overflow-wrap:anywhere]">
              {ebook.description}
            </div>
          </div>
        )}

        {/* FAQ */}
        {ebook.faq && ebook.faq.length > 0 && (
          <div className="mt-8 min-w-0 bg-white rounded-2xl shadow-lg p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Frequently Asked Questions</h2>
            <div className="space-y-4">
              {ebook.faq.map((faq, index) => (
                <div key={index} className="border-b pb-4 last:border-b-0">
                  <h3 className="break-words font-semibold text-gray-900 mb-2 [overflow-wrap:anywhere]">{faq.title}</h3>
                  <p className="break-words text-gray-600 [overflow-wrap:anywhere]">{faq.description}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* PDF Preview Modal */}
      {ebook && selectedPdf?.url && (
        <PDFPreview
          pdfUrl={selectedPdf.url}
          fileName={selectedPdf.name || ebook.title}
          isOpen={showPDFPreview}
          onClose={() => setShowPDFPreview(false)}
          previewMode={hasFullAccess ? "full" : "limited"}
          previewPages={ebook.preview_pages || 0}
          previewType={ebook.preview_type || 'pages'}
          originalPageCount={selectedPdf.originalPageCount}
        />
      )}
    </div>
  )
}

export default EbookDetail
