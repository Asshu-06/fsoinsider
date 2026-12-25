import { useState } from 'react'
import { CheckCircle2, ExternalLink, Mail, Phone, Send, Share2, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useSettings } from '../../context/SettingsContext'
import { supabase } from '../../lib/supabase'
import { parseAboutContent, safeExternalUrl } from '../../utils/aboutContent'

const Contact = () => {
  const { settings } = useSettings()
  const aboutContent = parseAboutContent(settings?.about_content, settings?.founder_image_url)
  const instagramUrl = safeExternalUrl(aboutContent.social_links.instagram)
  const linkedinUrl = safeExternalUrl(aboutContent.social_links.linkedin)
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [formData, setFormData] = useState({ name: '', email: '', phone: '', subject: '', message: '' })
  const [honeypot, setHoneypot] = useState('')

  const updateField = (field, value) => setFormData(prev => ({ ...prev, [field]: value }))

  const handleSubmit = async (event) => {
    event.preventDefault()
    setLoading(true)
    try {
      const { data, error } = await supabase.functions.invoke('contact-message', {
        body: { ...formData, companyWebsite: honeypot },
      })
      if (error) {
        let message = error.message || 'Please try again.'
        try {
          const response = error.context
          if (response && typeof response.json === 'function') {
            const responseBody = await response.json()
            if (responseBody?.error) message = responseBody.error
          }
        } catch {
          // Keep the SDK message if the response body is unavailable.
        }
        throw new Error(message)
      }
      if (!data?.success) throw new Error(data?.error || 'Could not send your message. Please try again.')
      setSubmitted(true)
      setFormData({ name: '', email: '', phone: '', subject: '', message: '' })
      setHoneypot('')
    } catch (error) {
      console.error('Error sending contact message:', error)
      alert(`Could not send your message: ${error.message || 'Please try again.'}`)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="contact-page min-h-screen bg-[#fbfbfd] text-[#526071]">
      <section className="border-b border-[#eef0f5] bg-white px-4 pb-8 pt-7 text-center sm:pb-10 sm:pt-10">
        <h1 className="font-[Merriweather] text-[25px] font-bold tracking-[-0.03em] text-[#111827] sm:text-[30px]">Contact</h1>
        <p className="mt-2 text-[9px] font-semibold tracking-[0.12em] text-[#c3c7cf]">
          <Link to="/" className="text-[#d16d82] transition hover:text-[#6246EA]">HOME</Link>
          <span className="mx-2 text-[#d7d9df]">/</span>
          <span>CONTACT</span>
        </p>
      </section>

      <section className="mx-auto max-w-[1000px] px-5 py-9 sm:px-8 sm:py-12 lg:px-12">
        <div className="grid items-start gap-8 md:grid-cols-[1fr_0.92fr] md:gap-12">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d9e0f0] bg-[#f2f4fb] px-3 py-1 text-[8px] font-bold tracking-[0.1em] text-[#5d5b9d]">
              <Mail className="h-3 w-3" /> GET IN TOUCH
            </span>
            <h2 className="mt-4 max-w-[390px] font-[Merriweather] text-[31px] font-bold leading-[0.98] tracking-[-0.06em] text-[#0c1524] sm:text-[39px]">
              Let’s build<br />something clear,<br />helpful, and<br />premium
            </h2>
            <p className="mt-3 max-w-[390px] text-[10px] leading-[1.65] text-[#667085] sm:text-[11px]">
              Reach out for questions, collaborations, or support. We keep the experience friendly, fast, and professional from the first message.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {instagramUrl && <a href={instagramUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-md border border-[#e6e8ef] bg-white px-2.5 py-1.5 text-[8px] font-semibold text-[#3d4655] shadow-sm transition hover:border-[#c9c6fa] hover:text-[#6246EA]"><Share2 className="h-3 w-3" /> Instagram</a>}
              {linkedinUrl && <a href={linkedinUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-md border border-[#e6e8ef] bg-white px-2.5 py-1.5 text-[8px] font-semibold text-[#3d4655] shadow-sm transition hover:border-[#c9c6fa] hover:text-[#6246EA]"><Users className="h-3 w-3" /> LinkedIn</a>}
            </div>
            <div className="mt-6 flex flex-wrap items-start gap-3">
              <a href={`mailto:${settings?.contact_email || 'kfst986@gmail.com'}`} className="flex w-fit items-start gap-3 rounded-[12px] border border-[#edf0f5] bg-white px-4 py-3 shadow-[0_10px_25px_rgba(73,91,135,0.08)] transition hover:-translate-y-0.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#7549e8] to-[#ee6e9b] text-white"><Mail className="h-3.5 w-3.5" /></span>
                <span><span className="block text-[9px] font-bold text-[#172033]">Email</span><span className="block text-[9px] text-[#667085]">{settings?.contact_email || 'kfst986@gmail.com'}</span><span className="mt-1 block text-[8px] font-semibold text-[#6246EA]">Send email →</span></span>
              </a>
              <a href={`tel:${(settings?.contact_phone || '+91 1234567890').replace(/\s+/g, '')}`} className="flex w-fit items-start gap-3 rounded-[12px] border border-[#edf0f5] bg-white px-4 py-3 shadow-[0_10px_25px_rgba(73,91,135,0.08)] transition hover:-translate-y-0.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#7549e8] to-[#ee6e9b] text-white"><Phone className="h-3.5 w-3.5" /></span>
                <span><span className="block text-[9px] font-bold text-[#172033]">Phone</span><span className="block text-[9px] text-[#667085]">{settings?.contact_phone || '+91 1234567890'}</span><span className="mt-1 block text-[8px] font-semibold text-[#6246EA]">Call now →</span></span>
              </a>
            </div>
          </div>

          <div className="overflow-hidden rounded-[14px] border-[5px] border-white bg-[#0d8998] shadow-[0_13px_30px_rgba(73,91,135,0.15)]">
            <div className="relative aspect-[1.12] overflow-hidden bg-[repeating-linear-gradient(90deg,#087d8e_0,#087d8e_3px,#0794a0_3px,#0794a0_6px)]">
              <img src={settings?.founder_image_url || '/images/founder.png'} alt="FSO Insider founder" className="absolute inset-0 h-full w-full object-contain object-bottom" />
              <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-md bg-gradient-to-r from-[#5144e5] to-[#ee6f98] px-2 py-1 text-[8px] font-bold text-white shadow-md"><CheckCircle2 className="h-3 w-3" /> RESPONSE READY</span>
            </div>
          </div>
        </div>

        <div className="mt-8 grid items-start gap-7 md:grid-cols-[0.88fr_1.12fr] md:gap-8">
          <article className="rounded-[14px] border border-[#edf0f5] bg-white p-5 shadow-[0_11px_28px_rgba(73,91,135,0.08)] sm:p-6">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d9e0f0] bg-[#f2f4fb] px-3 py-1 text-[8px] font-bold tracking-[0.1em] text-[#5d5b9d]"><CheckCircle2 className="h-3 w-3" /> QUICK NOTE</span>
            <h3 className="mt-4 font-[Merriweather] text-[19px] font-bold leading-[1.08] text-[#172033]">Every message gets a thoughtful reply.</h3>
            <p className="mt-3 text-[10px] leading-[1.65] text-[#667085]">Tell us what you need and we’ll guide you to the right next step, whether it’s support, collaboration, or a general question.</p>
          </article>

          <article className="rounded-[14px] border border-[#edf0f5] bg-white p-5 shadow-[0_11px_28px_rgba(73,91,135,0.08)] sm:p-6">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d9e0f0] bg-[#f2f4fb] px-3 py-1 text-[8px] font-bold tracking-[0.1em] text-[#5d5b9d]"><Send className="h-3 w-3" /> CONTACT FORM</span>
            <h3 className="mt-3 font-[Merriweather] text-[21px] font-bold leading-[1.05] text-[#172033]">Send a message</h3>
            <p className="mt-1 text-[9px] text-[#8896ab]">Use the form below and we’ll get back to you soon.</p>
            {submitted ? (
              <div className="mt-7 rounded-xl bg-[#f0fbf5] p-5 text-center text-sm text-[#218653]"><CheckCircle2 className="mx-auto mb-2 h-8 w-8" /><strong>Message sent.</strong><p className="mt-1 text-xs">Thank you. We’ll get back to you soon.</p><button type="button" onClick={() => setSubmitted(false)} className="mt-3 text-xs font-semibold underline">Send another message</button></div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-4 space-y-3">
                <input type="text" name="companyWebsite" value={honeypot} onChange={(event) => setHoneypot(event.target.value)} tabIndex="-1" autoComplete="off" aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden" />
                <ContactField label="Full Name" value={formData.name} onChange={(value) => updateField('name', value)} placeholder="Enter your full name" required />
                <ContactField label="Email" type="email" value={formData.email} onChange={(value) => updateField('email', value)} placeholder="Enter your email" required />
                <ContactField label="Phone" type="tel" value={formData.phone} onChange={(value) => updateField('phone', value)} placeholder="Enter your phone number" />
                <ContactField label="Subject" value={formData.subject} onChange={(value) => updateField('subject', value)} placeholder="What is this regarding?" required />
                <label className="block text-[8px] font-bold text-[#172033]">Message<textarea value={formData.message} onChange={(event) => updateField('message', event.target.value)} required rows="4" placeholder="Write your message here" className="mt-1 w-full resize-y rounded-lg border border-[#e1e5ef] px-3 py-2 text-[10px] font-normal text-[#526071] outline-none transition placeholder:text-[#a8afbb] focus:border-[#6246EA] focus:ring-2 focus:ring-[#6246EA]/10" /></label>
                <button type="submit" disabled={loading} className="inline-flex items-center gap-1 rounded-md bg-gradient-to-r from-[#5144e5] to-[#ee6f98] px-3 py-2 text-[9px] font-bold text-white shadow-[0_5px_12px_rgba(98,70,234,0.2)] transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60">{loading ? 'Sending...' : 'Send Message'} <ExternalLink className="h-3 w-3" /></button>
              </form>
            )}
          </article>
        </div>
      </section>
    </main>
  )
}

const ContactField = ({ label, type = 'text', value, onChange, placeholder, required = false }) => (
  <label className="block text-[8px] font-bold text-[#172033]">{label}<input type={type} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} required={required} className="mt-1 w-full rounded-lg border border-[#e1e5ef] px-3 py-2 text-[10px] font-normal text-[#526071] outline-none transition placeholder:text-[#a8afbb] focus:border-[#6246EA] focus:ring-2 focus:ring-[#6246EA]/10" /></label>
)

export default Contact
