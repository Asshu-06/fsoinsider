import { Outlet } from 'react-router-dom'
import Header from './Header'
import Navigation from './Navigation'
import Footer from './Footer'

const PublicLayout = () => {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <Navigation />
      <div className="flex-1">
        <Outlet />
      </div>
      <Footer />
    </div>
  )
}

export default PublicLayout
