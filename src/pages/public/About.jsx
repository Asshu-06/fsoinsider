import { Link } from 'react-router-dom'
import { BookOpen, CheckCircle2, ExternalLink, GraduationCap, Lightbulb, Share2, Target, Users } from 'lucide-react'
import { useSettings } from '../../context/SettingsContext'
import { parseAboutContent, safeExternalUrl } from '../../utils/aboutContent'

const iconMap = { book: BookOpen, target: Target, users: Users, lightbulb: Lightbulb, graduation: GraduationCap }

const About = () => {
  const { settings } = useSettings()
  const content = parseAboutContent(settings.about_content, settings.founder_image_url)
  const primaryImage = content.primary_image_url || '/images/founder.png'
  const secondaryImage = content.secondary_image_url || primaryImage
  const instagramUrl = safeExternalUrl(content.social_links.instagram)
  const linkedinUrl = safeExternalUrl(content.social_links.linkedin)
  const ctaHref = content.cta_url || '/contact'
  const externalCtaHref = safeExternalUrl(ctaHref)
  const ctaContent = (
    <>
      {content.cta_label || 'Let’s Connect'} <ExternalLink className="h-3 w-3" />
    </>
  )
  const ctaClassName = 'mt-3 inline-flex items-center gap-1 rounded-md bg-gradient-to-r from-[#4e43df] to-[#f07b8b] px-3 py-2 text-[9px] font-bold text-white shadow-[0_5px_12px_rgba(98,70,234,0.2)] transition hover:-translate-y-0.5'

  return (
    <main className="about-page min-h-screen bg-[#fbfbfd] text-[#526071]">
      <section className="border-b border-[#eef0f5] bg-white px-4 pb-8 pt-7 text-center sm:pb-10 sm:pt-10">
        <h1 className="font-[Merriweather] text-[25px] font-bold tracking-[-0.03em] text-[#111827] sm:text-[30px]">{content.page_title || 'About Me'}</h1>
        <p className="mt-2 text-[9px] font-semibold tracking-[0.12em] text-[#c3c7cf]">
          <Link to="/" className="text-[#d16d82] transition hover:text-[#6246EA]">{content.home_breadcrumb_label || 'HOME'}</Link>
          <span className="mx-2 text-[#d7d9df]">/</span>
          <span>{content.breadcrumb_label || content.page_title || 'ABOUT ME'}</span>
        </p>
      </section>

      <section className="mx-auto max-w-[980px] px-5 py-9 sm:px-8 sm:py-12 lg:px-12">
        <div className="grid items-center gap-7 md:grid-cols-[minmax(240px,0.82fr)_minmax(0,1.18fr)] md:gap-9">
          <div className="overflow-hidden rounded-[14px] border-[5px] border-white bg-white shadow-[0_13px_30px_rgba(73,91,135,0.15)]">
            <img src={primaryImage} alt={content.primary_image_alt} className="aspect-[0.78] w-full object-cover" />
          </div>
          <div className="text-[11px] leading-[1.65] text-[#667085] sm:text-[12px]">
            <span className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-[#d9e0f0] bg-[#f2f4fb] px-3 py-1 text-[8px] font-bold tracking-[0.12em] text-[#5d5b9d]">
              <GraduationCap className="h-3 w-3" /> {content.eyebrow || 'ABOUT ME'}
            </span>
            <p>{content.intro}</p>
            <p className="mt-3">{content.experience}</p>
            <p className="mt-3">{content.story}</p>
            <p className="mt-3">{content.closing}</p>
            {externalCtaHref ? (
              <a href={externalCtaHref} target="_blank" rel="noopener noreferrer" className={ctaClassName}>{ctaContent}</a>
            ) : (
              <Link to={ctaHref} className={ctaClassName}>{ctaContent}</Link>
            )}
            {(instagramUrl || linkedinUrl) && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {instagramUrl && (
                  <a href={instagramUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-[#e7e9f2] bg-white px-3 py-1.5 text-[9px] font-semibold text-[#596273] transition hover:border-[#d6c8f6] hover:text-[#6246EA]">
                    <Share2 className="h-3.5 w-3.5" /> Instagram
                  </a>
                )}
                {linkedinUrl && (
                  <a href={linkedinUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-[#e7e9f2] bg-white px-3 py-1.5 text-[9px] font-semibold text-[#596273] transition hover:border-[#d6c8f6] hover:text-[#6246EA]">
                    <Users className="h-3.5 w-3.5" /> LinkedIn
                  </a>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="mt-8 grid gap-7 md:grid-cols-2 md:gap-8">
          {content.cards.slice(0, 1).map((card, index) => <AboutCard key={`about-card-${index}`} card={card} />)}
          {content.show_secondary_image && (
            <div className="overflow-hidden rounded-[14px] border-[5px] border-white bg-white shadow-[0_13px_30px_rgba(73,91,135,0.12)]">
              <img src={secondaryImage} alt={content.secondary_image_alt} className="aspect-[1.7] w-full object-cover" />
            </div>
          )}
          {content.cards.slice(1).map((card, index) => <AboutCard key={`about-card-${index + 1}`} card={card} />)}
        </div>
      </section>
    </main>
  )
}

const AboutCard = ({ card }) => {
  const Icon = iconMap[card?.icon] || CheckCircle2
  return (
    <article className="min-w-0 rounded-[14px] border border-[#edf0f5] bg-white p-5 shadow-[0_11px_28px_rgba(73,91,135,0.08)] sm:p-6">
      <div className="mb-4 inline-flex max-w-full items-center gap-1.5 rounded-full border border-[#d9e0f0] bg-[#f2f4fb] px-3 py-1 text-[8px] font-bold tracking-[0.1em] text-[#5d5b9d]" style={{ overflowWrap: 'anywhere', wordBreak: 'break-word' }}>
        <Icon className="h-3 w-3" /> {card?.label || 'ABOUT FSO INSIDER'}
      </div>
      <p className="break-words text-[10px] leading-[1.65] text-[#667085] sm:text-[11px]" style={{ overflowWrap: 'anywhere', wordBreak: 'break-word' }}>{card?.text || ''}</p>
    </article>
  )
}

export default About
