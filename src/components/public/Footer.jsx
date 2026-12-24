import { Link } from 'react-router-dom'
import { Mail, Phone, Share2, Users } from 'lucide-react'
import { useSettings } from '../../context/SettingsContext'
import { parseAboutContent, safeExternalUrl } from '../../utils/aboutContent'

const Footer = () => {
  const { settings } = useSettings()
  const aboutContent = parseAboutContent(settings.about_content, settings.founder_image_url)
  const instagramUrl = safeExternalUrl(aboutContent.social_links.instagram)
  const linkedinUrl = safeExternalUrl(aboutContent.social_links.linkedin)

  return (
    <footer className="bg-navy text-white mt-16">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* About */}
          <div>
            <h3 className="text-xl font-bold mb-4">FSO INSIDER</h3>
            <p className="text-gray-300 text-sm">
              {settings.footer_content || 'Your trusted resource for FSO exam preparation with comprehensive study materials, courses, and updates.'}
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-semibold mb-4">Quick Links</h4>
            <ul className="space-y-2">
              <li><Link to="/courses" className="text-gray-300 hover:text-white text-sm">Courses</Link></li>
              <li><Link to="/ebooks" className="text-gray-300 hover:text-white text-sm">Ebooks</Link></li>
              <li><Link to="/vacancy-alerts" className="text-gray-300 hover:text-white text-sm">Vacancy Alerts</Link></li>
              <li><Link to="/blogs" className="text-gray-300 hover:text-white text-sm">Blogs</Link></li>
            </ul>
          </div>

          {/* Resources */}
          <div>
            <h4 className="font-semibold mb-4">Resources</h4>
            <ul className="space-y-2">
              <li><Link to="/free-resources" className="text-gray-300 hover:text-white text-sm">Free Resources</Link></li>
              <li><Link to="/fssai-updates" className="text-gray-300 hover:text-white text-sm">FSSAI Updates</Link></li>
              <li><Link to="/contact" className="text-gray-300 hover:text-white text-sm">Contact Us</Link></li>
              <li><Link to="/about" className="text-gray-300 hover:text-white text-sm">About Us</Link></li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-semibold mb-4">Contact Us</h4>
            <ul className="space-y-2">
              {settings.contact_email && (
                <li className="flex items-center gap-2 text-gray-300 text-sm">
                  <Mail className="w-4 h-4 flex-shrink-0" />
                  <a href={`mailto:${settings.contact_email}`} className="min-w-0 flex-1 break-all hover:text-white transition">
                    {settings.contact_email}
                  </a>
                </li>
              )}
              {settings.contact_phone && (
                <li className="flex items-center gap-2 text-gray-300 text-sm">
                  <Phone className="w-4 h-4 flex-shrink-0" />
                  <a href={`tel:${settings.contact_phone}`} className="min-w-0 flex-1 break-words hover:text-white transition">
                    {settings.contact_phone}
                  </a>
                </li>
              )}
            </ul>

            {/* Social Links */}
            <div className="flex items-center gap-3 mt-4">
              {instagramUrl && (
                <a href={instagramUrl} target="_blank" rel="noopener noreferrer" aria-label="Instagram" title="Instagram"
                  className="bg-gradient-to-tr from-yellow-400 via-pink-500 to-purple-600 p-2 rounded-full transition hover:opacity-80">
                  <Share2 className="w-4 h-4 text-white" />
                </a>
              )}
              {linkedinUrl && (
                <a href={linkedinUrl} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" title="LinkedIn"
                  className="bg-[#0A66C2] p-2 rounded-full transition hover:bg-[#084f98]">
                  <Users className="w-4 h-4 text-white" />
                </a>
              )}
              {settings.whatsapp_link && (
                <a href={settings.whatsapp_link} target="_blank" rel="noopener noreferrer"
                  className="bg-green-600 p-2 rounded-full hover:bg-green-700 transition" title="WhatsApp">
                  <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                  </svg>
                </a>
              )}
              {settings.telegram_link && (
                <a href={settings.telegram_link} target="_blank" rel="noopener noreferrer"
                  className="bg-blue-500 p-2 rounded-full hover:bg-blue-600 transition" title="Telegram">
                  <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>
                  </svg>
                </a>
              )}
            </div>
          </div>
        </div>

        <section className="mt-10 flex flex-col items-start justify-between gap-6 rounded-2xl border border-white/15 bg-white/10 p-6 shadow-lg sm:p-8 md:flex-row md:items-center">
          <div className="max-w-3xl">
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-orange-300">Premium Support</p>
            <h2 className="mb-2 text-xl font-bold text-white sm:text-2xl">Need a one-on-one session?</h2>
            <p className="text-sm leading-relaxed text-gray-200 sm:text-base">
              Click below to open the booking form, share your topic, preferred date and time, and we’ll handle the rest.
            </p>
          </div>
          <Link
            to="/book-session"
            className="inline-flex shrink-0 items-center justify-center rounded-lg bg-[#FF6B35] px-6 py-3 text-sm font-bold text-white shadow-md transition hover:bg-[#e95a28] focus:outline-none focus:ring-2 focus:ring-orange-300 focus:ring-offset-2 focus:ring-offset-navy"
          >
            Book One-on-One Session
          </Link>
        </section>

        {/* Bottom Bar */}
        <div className="border-t border-gray-700 mt-8 pt-6 text-center text-gray-400 text-sm">
          <p>&copy; {new Date().getFullYear()} FSO Insider. All rights reserved.</p>
        </div>
      </div>
    </footer>
  )
}

export default Footer
