import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Calendar, User, ArrowLeft } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import SafeHtml from '../../components/SafeHtml'

const BlogDetail = () => {
  const { id } = useParams()
  const [blog, setBlog] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchBlog()
  }, [id])

  const fetchBlog = async () => {
    try {
      const { data, error } = await supabase
        .from('blogs')
        .select('*')
        .eq('id', id)
        .single()

      if (error) throw error
      setBlog(data)
    } catch (error) {
      console.error('Error fetching blog:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-xl text-gray-600">Loading...</div>
      </div>
    )
  }

  if (!blog) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Blog not found</h2>
          <Link to="/blogs" className="text-purple-600 hover:text-purple-700">
            ← Back to Blogs
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <section className="bg-gradient-to-r from-purple-100 via-blue-100 to-pink-100 py-16">
        <div className="container mx-auto px-4">
          <Link
            to="/blogs"
            className="inline-flex items-center gap-2 text-purple-600 hover:text-purple-700 mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Blogs
          </Link>
          
          <div className="max-w-4xl">
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-gray-900 mb-4">
              {blog.blog_title}
            </h1>
            
            <div className="flex items-center gap-6 text-gray-600">
              {blog.author && (
                <div className="flex items-center gap-2">
                  <User className="w-5 h-5" />
                  <span>{blog.author}</span>
                </div>
              )}
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5" />
                <span>{new Date(blog.created_at).toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Blog Content */}
      <section className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto">
          {/* Featured Image */}
          {blog.blog_img && (
            <div className="mb-8 rounded-2xl overflow-hidden shadow-lg">
              <img
                src={blog.blog_img.startsWith('http') ? blog.blog_img : `/${blog.blog_img}`}
                alt={blog.blog_title}
                className="w-full h-auto object-cover"
                onError={(e) => { e.target.style.display = 'none' }}
              />
            </div>
          )}

          {/* Meta Description */}
          {blog.blog_meta_description && (
            <div className="text-xl text-gray-700 mb-8 leading-relaxed">
              {blog.blog_meta_description}
            </div>
          )}

          {/* Content with SafeHtml */}
          <div className="bg-white rounded-2xl shadow-lg p-8">
            <SafeHtml 
              content={blog.blog_desc}
              className="prose prose-lg max-w-none
                prose-headings:text-gray-900 
                prose-h2:text-2xl prose-h2:font-bold prose-h2:mb-4 prose-h2:mt-8
                prose-h3:text-xl prose-h3:font-semibold prose-h3:mb-3 prose-h3:mt-6
                prose-p:text-gray-700 prose-p:leading-relaxed prose-p:mb-4
                prose-a:text-purple-600 prose-a:no-underline hover:prose-a:text-purple-700
                prose-strong:text-gray-900 prose-strong:font-semibold
                prose-ul:list-disc prose-ul:ml-6 prose-ul:mb-4
                prose-ol:list-decimal prose-ol:ml-6 prose-ol:mb-4
                prose-li:text-gray-700 prose-li:mb-2
                prose-blockquote:border-l-4 prose-blockquote:border-purple-500 prose-blockquote:pl-4 prose-blockquote:italic
                prose-code:text-purple-600 prose-code:bg-purple-50 prose-code:px-1 prose-code:rounded
                prose-img:rounded-lg prose-img:shadow-md
                prose-table:border-collapse prose-table:w-full prose-table:overflow-x-auto
                prose-td:border prose-td:border-gray-300 prose-td:p-2
                prose-th:border prose-th:border-gray-300 prose-th:p-2 prose-th:bg-gray-100"
            />
          </div>

          {/* Back to Blogs Button */}
          <div className="mt-8 text-center">
            <Link
              to="/blogs"
              className="inline-flex items-center gap-2 px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to All Blogs
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}

export default BlogDetail
