import { useState, useEffect } from 'react'
import { FileText, Book, Briefcase, Files, Users, HelpCircle, Rss, BookOpen } from 'lucide-react'
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { supabase } from '../../lib/supabase'

const Dashboard = () => {
  const [stats, setStats] = useState({
    courses: 0,
    ebooks: 0,
    fssaiUpdates: 0,
    vacancyAlerts: 0,
    freeResources: 0,
    users: 0,
    faq: 0,
    blogs: 0,
    totalPurchases: 0,
    ebookPurchases: 0,
    coursePurchases: 0,
    totalRevenue: 0
  })
  const [courseSales, setCourseSales] = useState([])
  const [ebookSales, setEbookSales] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    try {
      // Fetch counts
      const [
        coursesRes,
        ebooksRes,
        fssaiRes,
        vacanciesRes,
        resourcesRes,
        usersRes,
        faqRes,
        blogsRes,
        purchasesRes
      ] = await Promise.all([
        supabase.from('courses').select('id', { count: 'exact', head: true }),
        supabase.from('ebooks').select('id', { count: 'exact', head: true }),
        supabase.from('fssai_updates').select('id', { count: 'exact', head: true }),
        supabase.from('vacancy_alerts').select('id', { count: 'exact', head: true }),
        supabase.from('free_resources').select('id', { count: 'exact', head: true }),
        supabase.from('profiles').select('id', { count: 'exact', head: true }),
        supabase.from('faq').select('id', { count: 'exact', head: true }),
        supabase.from('blogs').select('id', { count: 'exact', head: true }),
        supabase.from('purchases').select('id, amount, purchase_type').eq('payment_status', 'completed')
      ])

      // Calculate purchase statistics
      const purchases = purchasesRes.data || []
      const ebookPurchases = purchases.filter(p => p.purchase_type === 'ebook')
      const coursePurchases = purchases.filter(p => p.purchase_type === 'course')
      const totalRevenue = purchases.reduce((sum, p) => sum + (p.amount || 0), 0)

      setStats({
        courses: coursesRes.count || 0,
        ebooks: ebooksRes.count || 0,
        fssaiUpdates: fssaiRes.count || 0,
        vacancyAlerts: vacanciesRes.count || 0,
        freeResources: resourcesRes.count || 0,
        users: usersRes.count || 0,
        faq: faqRes.count || 0,
        blogs: blogsRes.count || 0,
        totalPurchases: purchases.length,
        ebookPurchases: ebookPurchases.length,
        coursePurchases: coursePurchases.length,
        totalRevenue: totalRevenue
      })

      // Fetch sales data for charts
      await fetchSalesData()
    } catch (error) {
      console.error('Error fetching dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchSalesData = async () => {
    try {
      // Fetch course sales
      const { data: coursePurchases } = await supabase
        .from('purchases')
        .select('amount, created_at')
        .eq('purchase_type', 'course')
        .gte('created_at', new Date(new Date().getFullYear(), 0, 1).toISOString())

      // Fetch ebook sales
      const { data: ebookPurchases } = await supabase
        .from('purchases')
        .select('amount, created_at')
        .eq('purchase_type', 'ebook')
        .gte('created_at', new Date(new Date().getFullYear(), 0, 1).toISOString())

      // Process data by month
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
      
      const courseData = months.map((month, index) => ({
        month,
        revenue: 0
      }))

      const ebookData = months.map((month, index) => ({
        month,
        revenue: 0
      }))

      coursePurchases?.forEach(purchase => {
        const month = new Date(purchase.created_at).getMonth()
        courseData[month].revenue += purchase.amount
      })

      ebookPurchases?.forEach(purchase => {
        const month = new Date(purchase.created_at).getMonth()
        ebookData[month].revenue += purchase.amount
      })

      setCourseSales(courseData)
      setEbookSales(ebookData)
    } catch (error) {
      console.error('Error fetching sales data:', error)
    }
  }

  const statCards = [
    { name: 'Courses', value: stats.courses, icon: BookOpen, color: 'bg-blue-500' },
    { name: 'Ebooks', value: stats.ebooks, icon: Book, color: 'bg-blue-500' },
    { name: 'Course Purchases', value: stats.coursePurchases, icon: BookOpen, color: 'bg-green-500' },
    { name: 'Ebook Purchases', value: stats.ebookPurchases, icon: Book, color: 'bg-green-500' },
    { name: 'Total Revenue', value: `₹${stats.totalRevenue.toLocaleString()}`, icon: BookOpen, color: 'bg-purple-500' },
    { name: 'FSSAI Updates', value: stats.fssaiUpdates, icon: FileText, color: 'bg-blue-500' },
    { name: 'Vacancy Alerts', value: stats.vacancyAlerts, icon: Briefcase, color: 'bg-blue-500' },
    { name: 'Free Resources', value: stats.freeResources, icon: Files, color: 'bg-blue-500' },
    { name: 'Users', value: stats.users, icon: Users, color: 'bg-blue-500' },
    { name: 'FAQ', value: stats.faq, icon: HelpCircle, color: 'bg-blue-500' },
    { name: 'Blogs', value: stats.blogs, icon: Rss, color: 'bg-blue-500' },
  ]

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-xl text-gray-600">Loading dashboard...</div>
      </div>
    )
  }

  return (
    <div>
      {/* Welcome Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Welcome, Admin</h1>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {statCards.map((stat) => (
          <div
            key={stat.name}
            className="bg-blue-500 text-white rounded-lg p-6 shadow-lg relative overflow-hidden"
          >
            <div className="flex items-start justify-between">
              <div>
                <div className="text-4xl font-bold mb-2">{stat.value}</div>
                <div className="text-blue-100 font-medium">{stat.name}</div>
              </div>
              <div className="bg-white bg-opacity-20 p-3 rounded-lg">
                <stat.icon className="w-8 h-8" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Sales Analytics */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Course Sales */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-6">Course Sales Analytics</h2>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={courseSales}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip formatter={(value) => `₹${value.toLocaleString()}`} />
              <Area 
                type="monotone" 
                dataKey="revenue" 
                stroke="#f97316" 
                fill="#fed7aa" 
                name="Revenue"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Ebook Sales */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-6">Ebook Sales Analytics</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={ebookSales}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip formatter={(value) => `₹${value.toLocaleString()}`} />
              <Bar 
                dataKey="revenue" 
                fill="#3b82f6" 
                name="Revenue"
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}

export default Dashboard
