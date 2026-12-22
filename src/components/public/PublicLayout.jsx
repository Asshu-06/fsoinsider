import { Outlet } from 'react-router-dom'
import Header from './Header'
import Footer from './Footer'

const PublicLayout = () => {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Header />
      <div className="flex-1">
        <Outlet />
      </div>
      <Footer />
    </div>
  )
}

export default PublicLayout
