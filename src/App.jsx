import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { supabase } from './lib/supabase'
import { ToastContainer } from 'react-toastify'
import { Toaster } from 'react-hot-toast'
import 'react-toastify/dist/ReactToastify.css'
import './App.css'

// Global Modal Components
import ConfirmModal from './components/ConfirmModal'

// Scroll to top component
function ScrollToTop() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return null
}

// Layouts
import PublicLayout from './components/public/PublicLayout'
import AdminLayout from './components/admin/AdminLayout'

// Public Pages
import Home from './pages/public/Home'
import VacancyAlerts from './pages/public/VacancyAlerts'
import VacancyDetails from './pages/public/VacancyDetails'
import PublicCourses from './pages/public/Courses'
import CourseDetail from './pages/public/CourseDetail'
import PublicEbooks from './pages/public/Ebooks'
import EbookDetail from './pages/public/EbookDetail'
import Cart from './pages/public/Cart'
import Checkout from './pages/public/Checkout'
import MyBooks from './pages/public/MyBooks'
import EbookBundleDetail from './pages/public/EbookBundleDetail'
import MyCourses from './pages/public/MyCourses'
import AccountProfile from './pages/public/AccountProfile'
import CourseViewer from './pages/public/CourseViewer'
import MyChatbot from './pages/public/MyChatbot'
import MyChatbotSettings from './pages/public/MyChatbotSettings'
import PublicFreeResources from './pages/public/FreeResources'
import PublicExaminations from './pages/public/Examinations'
import MockTestDetail from './pages/public/MockTestDetail'
import PurchasedExams from './pages/public/PurchasedExams'
import PublicExaminationBundles from './pages/public/ExaminationBundles'
import ExaminationBundleDetail from './pages/public/ExaminationBundleDetail'
import MyExaminationPapers from './pages/public/MyExaminationPapers'
import ExaminationInstructions from './pages/public/ExaminationInstructions'
import ExaminationInterface from './pages/public/ExaminationInterface'
import ExaminationResults from './pages/public/ExaminationResults'
import ExaminationSolutions from './pages/public/ExaminationSolutions'
import PublicFSSAIUpdates from './pages/public/FSSAIUpdates'
import PublicBlogs from './pages/public/Blogs'
import BlogDetail from './pages/public/BlogDetail'
import About from './pages/public/About'
import VideoPreviews from './pages/public/VideoPreviews'
import BookSession from './pages/public/BookSession'
import Contact from './pages/public/Contact'
import DocumentPreview from './pages/DocumentPreview'
import Login from './pages/auth/Login'
import Register from './pages/auth/Register'
import ForgotPassword from './pages/auth/ForgotPassword'
import ResetPassword from './pages/auth/ResetPassword'
import LoginModal from './components/public/LoginModal'

// Admin Pages
import Dashboard from './pages/admin/Dashboard'
import CourseCategories from './pages/admin/CourseCategories'
import AdminCourses from './pages/admin/Courses'
import VacancyAlertsManagement from './pages/admin/VacancyAlertsManagement'
import FSSAIUpdates from './pages/admin/FSSAIUpdates'
import AdminEbooks from './pages/admin/Ebooks'
import EbookCategories from './pages/admin/EbookCategories'
import FreeResources from './pages/admin/FreeResources'
import Blogs from './pages/admin/Blogs'
import FAQ from './pages/admin/FAQ'
import WebsiteSettings from './pages/admin/WebsiteSettings'
import AdminExaminations from './pages/admin/Examinations'
import CreateExamination from './pages/admin/CreateExamination'
import BulkUploadExams from './pages/admin/BulkUploadExams'
import PreviewQuestions from './pages/admin/PreviewQuestions'
import ManageExamQuestions from './pages/admin/ManageExamQuestions'
import AdminExaminationResults from './pages/admin/ExaminationResults'
import ExamCategories from './pages/admin/ExamCategories'
import YouTubePreviews from './pages/admin/YouTubePreviews'
import Testimonials from './pages/admin/Testimonials'
import Users from './pages/admin/Users'
import Purchases from './pages/admin/Purchases'
import ManualProductAssignment from './pages/admin/ManualProductAssignment'
import SupportTickets from './pages/admin/SupportTickets'
import Sessions from './pages/admin/Sessions'
import AdminExaminationBundles from './pages/admin/ExaminationBundles'
import CreateExaminationBundle from './pages/admin/CreateExaminationBundle'
import ManageBundleExams from './pages/admin/ManageBundleExams'
import BundleCategories from './pages/admin/BundleCategories'
import CourseVideos from './pages/admin/CourseVideos'
import CourseContent from './pages/admin/CourseContent'
import Coupons from './pages/admin/Coupons'
import AISettings from './pages/admin/AISettings'
import AIAssistant from './pages/admin/AIAssistant'
import MigratePDFs from './pages/admin/MigratePDFs'

// Protected Route Component
const ProtectedRoute = ({ children, requiredRole }) => {
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState(null)
  const [userRole, setUserRole] = useState(null)

  useEffect(() => {
    checkUser()
  }, [])

  const checkUser = async () => {
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser()
      if (userError) throw userError
      if (!user) return

      setUser(user)
      if (requiredRole) {
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', user.id)
          .maybeSingle()
        if (profileError) throw profileError
        setUserRole(profile?.role ?? null)
      }
    } catch (error) {
      console.error('Error checking user:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading...</div>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" />
  }

  if (requiredRole && userRole !== requiredRole) {
    return <Navigate to="/" />
  }

  return children
}

function App() {
  return (
    <Router>
      <ScrollToTop />
      <ToastContainer />
      <Toaster position="top-right" />
      <LoginModal />
      <ConfirmModal />
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<PublicLayout />}>
          <Route index element={<Home />} />
          <Route path="courses" element={<PublicCourses />} />
          <Route path="courses/:id" element={<CourseDetail />} />
          <Route path="ebooks" element={<PublicEbooks />} />
          <Route path="ebooks/:id" element={<EbookDetail />} />
          <Route path="cart" element={<Cart />} />
          <Route path="checkout" element={<Checkout />} />
          <Route path="my-books" element={<MyBooks />} />
          <Route path="my-books/:purchaseId" element={<EbookBundleDetail />} />
          <Route path="my-courses" element={<MyCourses />} />
          <Route path="profile" element={<ProtectedRoute><AccountProfile /></ProtectedRoute>} />
          <Route path="course-viewer/:id" element={<CourseViewer />} />
          <Route path="my-chatbot" element={<MyChatbot />} />
          <Route path="my-chatbot-settings" element={<MyChatbotSettings />} />
          <Route path="free-resources" element={<PublicFreeResources />} />
          <Route path="examinations" element={<PublicExaminations />} />
          <Route path="mock-tests/:examId" element={<MockTestDetail />} />
          <Route path="purchased-exams" element={<PurchasedExams />} />
          <Route path="examination-bundles" element={<PublicExaminationBundles />} />
          <Route path="examination-bundles/:bundleId" element={<ExaminationBundleDetail />} />
          <Route path="my-examination-papers" element={<MyExaminationPapers />} />
          <Route path="vacancy-alerts" element={<VacancyAlerts />} />
          <Route path="vacancy-alerts/:id" element={<VacancyDetails />} />
          <Route path="fssai-updates" element={<PublicFSSAIUpdates />} />
          <Route path="blogs" element={<PublicBlogs />} />
          <Route path="blogs/:id" element={<BlogDetail />} />
          <Route path="video-previews" element={<VideoPreviews />} />
          <Route path="book-session" element={<BookSession />} />
          <Route path="contact" element={<Contact />} />
          <Route path="document-preview" element={<DocumentPreview />} />
          <Route path="about" element={<About />} />
        </Route>

        {/* Examination Routes (outside PublicLayout for full-screen experience) */}
        <Route path="/examinations/:examId" element={<ExaminationInstructions />} />
        <Route path="/examinations/:examId/attempt/:attemptId" element={<ExaminationInterface />} />
        <Route path="/examinations/:examId/results/:attemptId" element={<ExaminationResults />} />
        <Route path="/examinations/:examId/attempt/:attemptId/solutions" element={<ExaminationSolutions />} />

        {/* Auth Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        {/* Admin Routes */}
        {/* Signed-in users can manage course content; all other admin routes remain admin-only. */}
        <Route
          path="/admin/courses/:courseId/content"
          element={
            <ProtectedRoute>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<CourseContent />} />
        </Route>
        <Route
          path="/admin/*"
          element={
            <ProtectedRoute requiredRole="admin">
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="course-categories" element={<CourseCategories />} />
          <Route path="courses" element={<AdminCourses />} />
          <Route path="courses/:courseId/videos" element={<CourseVideos />} />
          <Route path="vacancy-alerts" element={<VacancyAlertsManagement />} />
          <Route path="fssai-updates" element={<FSSAIUpdates />} />
          <Route path="ebook-categories" element={<EbookCategories />} />
          <Route path="ebooks/create" element={<AdminEbooks createOnly />} />
          <Route path="ebooks" element={<AdminEbooks />} />
          <Route path="free-resources" element={<FreeResources />} />
          <Route path="blogs" element={<Blogs />} />
          <Route path="faq" element={<FAQ />} />
          <Route path="examinations" element={<AdminExaminations />} />
          <Route path="examinations/create" element={<CreateExamination />} />
          <Route path="examinations/bulk-upload" element={<BulkUploadExams />} />
          <Route path="examinations/edit/:id" element={<CreateExamination />} />
          <Route path="examinations/:id/preview" element={<PreviewQuestions />} />
          <Route path="examinations/:examId/questions" element={<ManageExamQuestions />} />
          <Route path="examinations/results" element={<AdminExaminationResults />} />
          <Route path="exam-categories" element={<ExamCategories />} />
          <Route path="examination-bundles" element={<AdminExaminationBundles />} />
          <Route path="examination-bundles/create" element={<CreateExaminationBundle />} />
          <Route path="examination-bundles/edit/:id" element={<CreateExaminationBundle />} />
          <Route path="examination-bundles/:bundleId/manage" element={<ManageBundleExams />} />
          <Route path="bundle-categories" element={<BundleCategories />} />
          <Route path="coupons" element={<Coupons />} />
          <Route path="youtube-previews" element={<YouTubePreviews />} />
          <Route path="testimonials" element={<Testimonials />} />
          <Route path="users" element={<Users />} />
          <Route path="purchases" element={<Purchases />} />
          <Route path="manual-assignments" element={<ManualProductAssignment />} />
          <Route path="support-tickets" element={<SupportTickets />} />
          <Route path="sessions" element={<Sessions />} />
          <Route path="settings" element={<WebsiteSettings />} />
          <Route path="ai-settings" element={<AISettings />} />
          <Route path="ai-assistant" element={<AIAssistant />} />
          <Route path="migrate-pdfs" element={<MigratePDFs />} />
        </Route>

        {/* Catch all */}
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Router>
  )
}

export default App
