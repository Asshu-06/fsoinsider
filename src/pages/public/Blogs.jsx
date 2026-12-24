import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { FileText, Calendar, User, ArrowRight } from 'lucide-react'
import { supabase } from '../../lib/supabase'

const Blogs = () => {
  const [blogs, setBlogs] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchBlogs()
  }, [])

  const fetchBlogs = async () => {
    try {
      const { data, error} = await supabase
        .from('blogs')
        .select('*')
        .eq('blog_status', 1) // blog_status = 1 means Active/Published
        .order('created_at', { ascending: false })

      if (error) throw error
      setBlogs(data || [])
    } catch (error) {
      console.error('Error fetching blogs:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <section className="bg-gradient-to-r from-purple-100 via-blue-100 to-pink-100 py-16">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              Blogs
            </h1>
            <p className="text-gray-600">
              <Link to="/" className="hover:text-purple-600">HOME</Link>
              <span className="mx-2">/</span>
              <span className="text-purple-600 font-medium">BLOGS</span>
            </p>
          </div>
        </div>
      </section>

      {/* Blogs Grid */}
      <section className="container mx-auto px-4 py-12">
        {loading ? (
          <div className="text-center py-12">
            <div className="text-xl text-gray-600">Loading blogs...</div>
          </div>
        ) : blogs.length === 0 ? (
          <div className="text-center py-12">
            <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <div className="text-xl text-gray-600">No blogs available</div>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {blogs.map((blog) => (
              <div
                key={blog.id}
                className="bg-white rounded-2xl shadow-lg hover:shadow-xl transition overflow-hidden"
              >
                {blog.blog_img && (
                  <img
                    src={blog.blog_img.startsWith('http') ? blog.blog_img : `/${blog.blog_img}`}
                    alt={blog.blog_title}
                    className="w-full h-48 object-cover"
                    onError={(e) => { e.target.style.display = 'none' }}
                  />
                )}

                <div className="p-6">
                  {blog.category && (
                    <span className="px-2 py-1 bg-purple-100 text-purple-600 rounded-lg text-xs font-medium mb-3 inline-block">
                      {blog.category}
                    </span>
                  )}

                  <h3 className="text-xl font-bold text-gray-900 mb-2 line-clamp-2">
                    {blog.blog_title}
                  </h3>

                  <div className="flex items-center gap-4 text-sm text-gray-500 mb-3">
                    {blog.author && (
                      <div className="flex items-center gap-1">
                        <User className="w-4 h-4" />
                        {blog.author}
                      </div>
                    )}
                    <div className="flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      {new Date(blog.created_at).toLocaleDateString()}
                    </div>
                  </div>

                  <p className="text-gray-600 mb-4 line-clamp-3">
                    {blog.blog_meta_description || blog.blog_desc?.replace(/<[^>]*>/g, '').substring(0, 150) + '...'}
                  </p>

                  <Link
                    to={`/blogs/${blog.id}`}
                    className="inline-flex items-center gap-2 text-purple-600 hover:text-purple-700 font-medium"
                  >
                    Read More
                    <ArrowRight className="w-4 h-4" />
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

export default Blogs
