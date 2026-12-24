import { Link } from 'react-router-dom'
import { ArrowRight, Mail, MessageCircle, Phone } from 'lucide-react'
import { useSettings } from '../../context/SettingsContext'

const Contact = () => {
  const { settings } = useSettings()
  const hasContactDetails = settings?.contact_email || settings?.contact_phone || settings?.whatsapp_link

  return (
    <main className="min-h-screen bg-gray-50">
      <section className="bg-gradient-to-r from-[#062C45] to-[#10445C] px-4 py-16 text-white md:py-20">
        <div className="container mx-auto max-w-5xl text-center">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-orange-200">We’re here to help</p>
          <h1 className="mb-4 text-4xl font-bold text-white md:text-5xl">Contact Us</h1>
          <p className="mx-auto max-w-2xl text-base leading-relaxed text-blue-100 md:text-lg">
            Have a question about courses, study materials, or your FSO preparation? Reach out and our team will be happy to assist.
          </p>
        </div>
      </section>

      <section className="container mx-auto max-w-5xl px-4 py-10 md:py-14">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm md:p-8">
            <h2 className="mb-2 text-2xl font-bold text-gray-900">Get in touch</h2>
            <p className="mb-6 text-gray-600">Choose whichever contact method works best for you.</p>
            <div className="space-y-4">
              {settings?.contact_email && (
                <a href={`mailto:${settings.contact_email}`} className="flex items-start gap-4 rounded-xl border border-gray-100 p-4 transition hover:border-blue-200 hover:bg-blue-50">
                  <span className="rounded-lg bg-blue-100 p-3 text-blue-700"><Mail className="h-5 w-5" /></span>
                  <span className="min-w-0">
                    <span className="block font-semibold text-gray-900">Email us</span>
                    <span className="break-all text-sm text-gray-600">{settings.contact_email}</span>
                  </span>
                </a>
              )}
              {settings?.contact_phone && (
                <a href={`tel:${settings.contact_phone}`} className="flex items-start gap-4 rounded-xl border border-gray-100 p-4 transition hover:border-green-200 hover:bg-green-50">
                  <span className="rounded-lg bg-green-100 p-3 text-green-700"><Phone className="h-5 w-5" /></span>
                  <span>
                    <span className="block font-semibold text-gray-900">Call us</span>
                    <span className="text-sm text-gray-600">{settings.contact_phone}</span>
                  </span>
                </a>
              )}
              {settings?.whatsapp_link && (
                <a href={settings.whatsapp_link} target="_blank" rel="noopener noreferrer" className="flex items-start gap-4 rounded-xl border border-gray-100 p-4 transition hover:border-emerald-200 hover:bg-emerald-50">
                  <span className="rounded-lg bg-emerald-100 p-3 text-emerald-700"><MessageCircle className="h-5 w-5" /></span>
                  <span>
                    <span className="block font-semibold text-gray-900">Message us on WhatsApp</span>
                    <span className="text-sm text-gray-600">Chat with our team</span>
                  </span>
                </a>
              )}
              {!hasContactDetails && (
                <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
                  Contact details are not available right now. Please use the session booking page and our team will follow up.
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl bg-gradient-to-br from-orange-50 to-blue-50 p-6 md:p-8">
            <div>
              <span className="mb-4 inline-flex rounded-xl bg-white p-3 text-orange-600 shadow-sm"><MessageCircle className="h-6 w-6" /></span>
              <h2 className="mb-3 text-2xl font-bold text-gray-900">Need one-on-one guidance?</h2>
              <p className="leading-relaxed text-gray-600">
                Book a 1:1 session to discuss your preparation plan, clear doubts, and get personalized FSO exam guidance.
              </p>
            </div>
            <Link to="/book-session" className="mt-8 inline-flex w-fit items-center gap-2 rounded-lg bg-[#FF6B35] px-5 py-3 font-semibold text-white transition hover:bg-[#e95a28]">
              Book 1:1 Session <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </main>
  )
}

export default Contact
