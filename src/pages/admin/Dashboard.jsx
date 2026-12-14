import { useState, useEffect } from 'react'
import { Users, ShoppingCart, BookOpen, Book, TrendingUp, FileText, Briefcase, FolderOpen, HelpCircle, Rss, GraduationCap, IndianRupee, UserCheck, Package } from 'lucide-react'
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { supabase } from '../../lib/supabase'
import StatCard from '../../components/admin/StatCard'
import AdminCard from '../../components/admin/AdminCard'
import PageHeader from '../../components/admin/PageHeader'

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
  
  // Initialize with empty monthly data to show chart axes
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const initialMonthlyData = months.map(month => ({ month, revenue: 0, sales: 0 }))
  
  const [courseSales, setCourseSales] = useState(initialMonthlyData)
  const [ebookSales, setEbookSales] = useState(initialMonthlyData)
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
        supabase.from('purchases').select('id, amount, purchase_type, ebook_id, course_id, user_id').eq('payment_status', 'completed')
      ])

      // Calculate purchase statistics
      const purchases = purchasesRes.data || []
      
      // Handle both new purchase_type field and legacy ebook_id/course_id fields
      const ebookPurchases = purchases.filter(p => 
        p.purchase_type === 'ebook' || (!p.purchase_type && p.ebook_id)
      )
      const coursePurchases = purchases.filter(p => 
        p.purchase_type === 'course' || (!p.purchase_type && p.course_id)
      )
      
      const totalRevenue = purchases.reduce((sum, p) => sum + (p.amount || 0), 0)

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
      const currentYear = new Date().getFullYear()
      const currentMonth = new Date().getMonth()
      
      // Fetch purchases from last 12 months instead of just current year
      const twelveMonthsAgo = new Date()
      twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 11)
      twelveMonthsAgo.setDate(1)
      twelveMonthsAgo.setHours(0, 0, 0, 0)
      
      console.log('Fetching sales data from:', twelveMonthsAgo.toISOString())
      console.log('Current year:', currentYear, 'Current month:', currentMonth)
      
      // Fetch ALL purchases from last 12 months
      const { data: allPurchases, error } = await supabase
        .from('purchases')
        .select('amount, created_at, course_id, ebook_id, purchase_type')
        .eq('payment_status', 'completed')
        .gte('created_at', twelveMonthsAgo.toISOString())

      if (error) {
        console.error('Error fetching purchases:', error)
        // Return dummy data to show charts even with no purchases
        setCourseSales(getDummyMonthlyData())
        setEbookSales(getDummyMonthlyData())
        return
      }

      console.log('All purchases fetched:', allPurchases?.length || 0, allPurchases)

      // Filter course purchases (has course_id OR purchase_type='course')
      const coursePurchases = (allPurchases || []).filter(p => 
        p.course_id || p.purchase_type === 'course'
      )

      // Filter ebook purchases (has ebook_id OR purchase_type='ebook')
      const ebookPurchases = (allPurchases || []).filter(p => 
        p.ebook_id || p.purchase_type === 'ebook'
      )

      console.log('Course purchases:', coursePurchases.length, coursePurchases)
      console.log('Ebook purchases:', ebookPurchases.length, ebookPurchases)

      // Process data by month (last 12 months)
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
      
      const courseData = months.map((month, index) => ({
        month,
        revenue: 0,
        sales: 0
      }))

      const ebookData = months.map((month, index) => ({
        month,
        revenue: 0,
        sales: 0
      }))

      coursePurchases.forEach(purchase => {
        const purchaseDate = new Date(purchase.created_at)
        const month = purchaseDate.getMonth()
        const year = purchaseDate.getFullYear()
        
        // Only include if it's from current year
        if (year === currentYear) {
          courseData[month].revenue += purchase.amount || 0
          courseData[month].sales += 1
          console.log(`Added course purchase: Month ${month}, Amount: ${purchase.amount}`)
        }
      })

      ebookPurchases.forEach(purchase => {
        const purchaseDate = new Date(purchase.created_at)
        const month = purchaseDate.getMonth()
        const year = purchaseDate.getFullYear()
        
        // Only include if it's from current year
        if (year === currentYear) {
          ebookData[month].revenue += purchase.amount || 0
          ebookData[month].sales += 1
          console.log(`Added ebook purchase: Month ${month}, Amount: ${purchase.amount}`)
        }
      })

      console.log('Final Course Sales Data:', courseData)
      console.log('Final Ebook Sales Data:', ebookData)

      // Always set data even if it's all zeros - this will show the chart axes
      setCourseSales(courseData)
      setEbookSales(ebookData)
    } catch (error) {
      console.error('Error fetching sales data:', error)
      // Set dummy data to show charts
      setCourseSales(getDummyMonthlyData())
      setEbookSales(getDummyMonthlyData())
    }
  }

  // Helper function to generate dummy monthly data
  const getDummyMonthlyData = () => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    return months.map(month => ({
      month,
      revenue: 0,
      sales: 0
    }))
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
