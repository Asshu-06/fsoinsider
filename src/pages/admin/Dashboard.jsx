import { useState, useEffect } from 'react'
import { Users, ShoppingCart, BookOpen, Book, TrendingUp, FileText, Briefcase, FolderOpen, HelpCircle, Rss, GraduationCap, IndianRupee, UserCheck, Package } from 'lucide-react'
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { supabase } from '../../lib/supabase'
import StatCard from '../../components/admin/StatCard'
import AdminCard from '../../components/admin/AdminCard'
import PageHeader from '../../components/admin/PageHeader'

const createMonthlyData = (now = new Date()) => Array.from({ length: 12 }, (_, index) => {
  const date = new Date(now.getFullYear(), now.getMonth() - 11 + index, 1)
  return {
    month: date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
    year: date.getFullYear(),
    monthIndex: date.getMonth(),
    revenue: 0,
    sales: 0
  }
})

const Dashboard = () => {
  const [stats, setStats] = useState({
    courses: 0,
    ebooks: 0,
    fssaiUpdates: 0,
    vacancyAlerts: 0,
    freeResources: 0,
    users: 0,
    purchasedUsers: 0,
    faq: 0,
    blogs: 0,
    totalPurchases: 0,
    ebookPurchases: 0,
    coursePurchases: 0,
    totalRevenue: 0
  })
  
  // Initialize with the trailing 12 months so the axes match the fetched range.
  const [courseSales, setCourseSales] = useState(() => createMonthlyData())
  const [ebookSales, setEbookSales] = useState(() => createMonthlyData())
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
        supabase.from('purchases').select('id, amount, purchase_type, user_id').eq('payment_status', 'completed')
      ])

      // Calculate purchase statistics
      const purchases = purchasesRes.data || []
      
      const ebookPurchases = purchases.filter(p => p.purchase_type === 'ebook')
      const coursePurchases = purchases.filter(p => p.purchase_type === 'course')
      
      const totalRevenue = purchases.reduce((sum, p) => sum + (Number(p.amount) || 0), 0)

      // Calculate unique users who made purchases
      const { data: uniqueUsersData } = await supabase
        .from('purchases')
        .select('user_id')
        .eq('payment_status', 'completed')
      
      const uniquePurchasedUsers = new Set(uniqueUsersData?.map(p => p.user_id) || []).size

      console.log('Dashboard Stats:', {
        totalPurchases: purchases.length,
        ebookPurchases: ebookPurchases.length,
        coursePurchases: coursePurchases.length,
        totalRevenue,
        uniquePurchasedUsers
      })

      setStats({
        courses: coursesRes.count || 0,
        ebooks: ebooksRes.count || 0,
        fssaiUpdates: fssaiRes.count || 0,
        vacancyAlerts: vacanciesRes.count || 0,
        freeResources: resourcesRes.count || 0,
        users: usersRes.count || 0,
        purchasedUsers: uniquePurchasedUsers,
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
      const now = new Date()
      const monthlyData = createMonthlyData(now)
      const firstMonth = new Date(now.getFullYear(), now.getMonth() - 11, 1)

      let { data: allPurchases, error } = await supabase
        .from('purchases')
        .select('amount, created_at, purchase_type')
        .eq('payment_status', 'completed')
        .gte('created_at', firstMonth.toISOString())
      let purchaseDateColumn = 'created_at'

      if (error) {
        const fallback = await supabase
          .from('purchases')
          .select('amount, purchased_at, purchase_type')
          .eq('payment_status', 'completed')
          .gte('purchased_at', firstMonth.toISOString())
        allPurchases = fallback.data
        error = fallback.error
        purchaseDateColumn = 'purchased_at'
      }

      if (error) {
        console.error('Error fetching purchases:', error)
        setCourseSales(monthlyData.map(({ month, revenue, sales }) => ({ month, revenue, sales })))
        setEbookSales(monthlyData.map(({ month, revenue, sales }) => ({ month, revenue, sales })))
        return
      }

      const courseMonthlyData = createMonthlyData(now)
      const ebookMonthlyData = createMonthlyData(now)
      const courseBuckets = new Map(courseMonthlyData.map(row => [`${row.year}-${row.monthIndex}`, row]))
      const ebookBuckets = new Map(ebookMonthlyData.map(row => [`${row.year}-${row.monthIndex}`, row]))
      ;(allPurchases || []).forEach(purchase => {
        const purchaseDate = new Date(purchase[purchaseDateColumn])
        if (Number.isNaN(purchaseDate.getTime())) return

        const key = `${purchaseDate.getFullYear()}-${purchaseDate.getMonth()}`
        const target = purchase.purchase_type === 'course'
          ? courseBuckets.get(key)
          : purchase.purchase_type === 'ebook'
            ? ebookBuckets.get(key)
            : null
        if (!target) return

        target.revenue += Number(purchase.amount) || 0
        target.sales += 1
      })

      setCourseSales(courseMonthlyData.map(({ month, revenue, sales }) => ({ month, revenue, sales })))
      setEbookSales(ebookMonthlyData.map(({ month, revenue, sales }) => ({ month, revenue, sales })))
    } catch (error) {
      console.error('Error fetching sales data:', error)
      const monthlyData = createMonthlyData()
      setCourseSales(monthlyData.map(({ month, revenue, sales }) => ({ month, revenue, sales })))
      setEbookSales(monthlyData.map(({ month, revenue, sales }) => ({ month, revenue, sales })))
    }
  }

  const statCards = [
    { name: 'Total Users',       value: stats.users,                              icon: Users,         color: 'blue' },
    { name: 'Purchased Users',   value: stats.purchasedUsers,                     icon: UserCheck,     color: 'green' },
    { name: 'Courses',           value: stats.courses,                            icon: GraduationCap, color: 'purple' },
    { name: 'Ebooks',            value: stats.ebooks,                             icon: Book,          color: 'teal' },
    { name: 'Course Purchases',  value: stats.coursePurchases,                    icon: ShoppingCart,  color: 'orange' },
    { name: 'Ebook Purchases',   value: stats.ebookPurchases,                     icon: BookOpen,      color: 'pink' },
    { name: 'Total Revenue',     value: `₹${stats.totalRevenue.toLocaleString()}`, icon: IndianRupee,  color: 'gold' },
    { name: 'FSSAI Updates',     value: stats.fssaiUpdates,                       icon: FileText,      color: 'red' },
    { name: 'Vacancy Alerts',    value: stats.vacancyAlerts,                      icon: Briefcase,     color: 'indigo' },
    { name: 'Free Resources',    value: stats.freeResources,                      icon: FolderOpen,    color: 'cyan' },
    { name: 'FAQ',               value: stats.faq,                                icon: HelpCircle,    color: 'violet' },
    { name: 'Blogs',             value: stats.blogs,                              icon: Rss,           color: 'rose' },
  ]

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-xl text-[#64748B] font-['DM_Sans']">Loading dashboard...</div>
      </div>
    )
  }

  return (
    <div className="max-w-full">
      {/* Welcome Header */}
      <PageHeader 
        title="Welcome, Admin"
        description="Manage your FSO Insider platform"
      />

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mb-6">
        {statCards.map((stat) => (
          <StatCard
            key={stat.name}
            title={stat.name}
            value={stat.value}
            icon={stat.icon}
            color={stat.color}
          />
        ))}
      </div>

      {/* Sales Analytics */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Course Sales */}
        <AdminCard>
          <h2 className="text-lg md:text-xl font-bold text-[#062C45] font-['Merriweather'] mb-4">
            Course Sales Analytics
          </h2>
          <div className="w-full overflow-x-auto">
            <div className="min-w-[300px]">
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={courseSales}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" style={{ fontSize: '12px' }} />
                  <YAxis style={{ fontSize: '12px' }} />
                  <Tooltip formatter={(value) => `₹${value.toLocaleString()}`} />
                  <Area 
                    type="monotone" 
                    dataKey="revenue" 
                    stroke="#168C91" 
                    fill="#168C91" 
                    fillOpacity={0.2}
                    name="Revenue"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </AdminCard>

        {/* Ebook Sales */}
        <AdminCard>
          <h2 className="text-lg md:text-xl font-bold text-[#062C45] font-['Merriweather'] mb-4">
            Ebook Sales Analytics
          </h2>
          <div className="w-full overflow-x-auto">
            <div className="min-w-[300px]">
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={ebookSales}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" style={{ fontSize: '12px' }} />
                  <YAxis style={{ fontSize: '12px' }} />
                  <Tooltip formatter={(value) => `₹${value.toLocaleString()}`} />
                  <Bar 
                    dataKey="revenue" 
                    fill="#F5C542" 
                    name="Revenue"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </AdminCard>
      </div>
    </div>
  )
}

export default Dashboard
