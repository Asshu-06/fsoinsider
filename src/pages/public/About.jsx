import { Link } from 'react-router-dom'
import { BookOpen, CheckCircle2, ExternalLink, GraduationCap, Lightbulb, Target, Users } from 'lucide-react'
import { useSettings } from '../../context/SettingsContext'

const FALLBACK_ABOUT = {
  intro: 'I’m Kalpana, a Food Technology professional, educator, and mentor. I hold a B.Tech in Food Technology and M.Tech in Food Engineering, and I’ve also qualified GATE (XL). I began my career as a Food Safety Officer with the Government of West Bengal, where I spent years on the ground conducting inspections, enforcing FSSAI regulations, and navigating the real-world administration of food safety laws.',
  experience: 'That experience is the foundation of everything I teach.',
  story: 'Through FSO Insider, I bring together reliable study resources, exam-focused mentorship, and regulatory updates for aspirants preparing to become Food Safety Officers, Food Analysts, and other Food Technology related exams. For Food Business Operators, I break down complex regulations and compliance requirements into guidance you can actually act on.',
  closing: 'Whether you’re here to crack an exam or simply want to understand the laws shaping the food industry, I hope FSO Insider becomes the place you come back to, again and again.',
  cta_label: 'Let’s Connect',
  cta_url: '/contact',
  primary_image_url: '',
  secondary_image_url: '',
  cards: [
    { icon: 'book', label: 'MY EXPERTISE', text: 'My expertise lies in Food Safety, FSSAI regulations, Food Laws, and Food Technology, backed by academic training and hands-on experience as a Government Food Safety Officer. I specialise in simplifying complex food regulations, exam-oriented learning, regulatory updates, and guidance for FSO, Food Analyst, and other Food Technology examinations. I also help food business Operators better understand applicable food safety and compliance requirements.' },
    { icon: 'target', label: 'VISION', text: 'To become the most trusted knowledge platform for Food Technology, Food Safety, and Food Regulatory Compliance.' },
    { icon: 'users', label: 'MISSION', text: 'To empower students to achieve their academic and career goals, while helping food business operators navigate regulatory requirements, achieve compliance, and grow their businesses with confidence.' },
  ],
}

const iconMap = { book: BookOpen, target: Target, users: Users, lightbulb: Lightbulb, graduation: GraduationCap }

const parseAboutContent = (value, founderImageUrl) => {
  if (!value) return { ...FALLBACK_ABOUT, primary_image_url: founderImageUrl || '' }
  try {
    const parsed = typeof value === 'string' ? JSON.parse(value) : value
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('legacy content')
    return {
      ...FALLBACK_ABOUT,
      ...parsed,
      primary_image_url: parsed.primary_image_url || founderImageUrl || '',
      cards: Array.isArray(parsed.cards) && parsed.cards.length ? parsed.cards : FALLBACK_ABOUT.cards,
    }
  } catch {
    return { ...FALLBACK_ABOUT, intro: value, primary_image_url: founderImageUrl || '' }
  }
}

const About = () => {
  const { settings } = useSettings()
  const content = parseAboutContent(settings.about_content, settings.founder_image_url)
  const primaryImage = content.primary_image_url || '/images/founder.png'
  const secondaryImage = content.secondary_image_url || primaryImage

  return (
    <main className="about-page min-h-screen bg-[#fbfbfd] text-[#526071]">
      <section className="border-b border-[#eef0f5] bg-white px-4 pb-8 pt-7 text-center sm:pb-10 sm:pt-10">
        <h1 className="font-[Merriweather] text-[25px] font-bold tracking-[-0.03em] text-[#111827] sm:text-[30px]">About Me</h1>
        <p className="mt-2 text-[9px] font-semibold tracking-[0.12em] text-[#c3c7cf]">
          <Link to="/" className="text-[#d16d82] transition hover:text-[#6246EA]">HOME</Link>
          <span className="mx-2 text-[#d7d9df]">/</span>
          <span>ABOUT ME</span>
        </p>
      </section>

      <section className="mx-auto max-w-[980px] px-5 py-9 sm:px-8 sm:py-12 lg:px-12">
        <div className="grid items-center gap-7 md:grid-cols-[minmax(240px,0.82fr)_minmax(0,1.18fr)] md:gap-9">
          <div className="overflow-hidden rounded-[14px] border-[5px] border-white bg-white shadow-[0_13px_30px_rgba(73,91,135,0.15)]">
            <img src={primaryImage} alt="Kalpana, founder of FSO Insider" className="aspect-[0.78] w-full object-cover" />
          </div>
          <div className="text-[11px] leading-[1.65] text-[#667085] sm:text-[12px]">
            <span className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-[#d9e0f0] bg-[#f2f4fb] px-3 py-1 text-[8px] font-bold tracking-[0.12em] text-[#5d5b9d]">
              <GraduationCap className="h-3 w-3" /> ABOUT ME
            </span>
            <p>{content.intro}</p>
            <p className="mt-3">{content.experience}</p>
            <p className="mt-3">{content.story}</p>
            <p className="mt-3">{content.closing}</p>
            <Link to={content.cta_url || '/contact'} className="mt-3 inline-flex items-center gap-1 rounded-md bg-gradient-to-r from-[#4e43df] to-[#f07b8b] px-3 py-2 text-[9px] font-bold text-white shadow-[0_5px_12px_rgba(98,70,234,0.2)] transition hover:-translate-y-0.5">
              {content.cta_label || 'Let’s Connect'} <ExternalLink className="h-3 w-3" />
            </Link>
          </div>
        </div>

        <div className="mt-8 grid gap-7 md:grid-cols-2 md:gap-8">
          <AboutCard card={content.cards[0]} />
          <div className="overflow-hidden rounded-[14px] border-[5px] border-white bg-white shadow-[0_13px_30px_rgba(73,91,135,0.12)]">
            <img src={secondaryImage} alt="Founder of FSO Insider" className="aspect-[1.7] w-full object-cover" />
          </div>
          <AboutCard card={content.cards[1]} />
          <AboutCard card={content.cards[2]} />
        </div>
      </section>
    </main>
  )
}

const AboutCard = ({ card }) => {
  const Icon = iconMap[card?.icon] || CheckCircle2
  return (
    <article className="rounded-[14px] border border-[#edf0f5] bg-white p-5 shadow-[0_11px_28px_rgba(73,91,135,0.08)] sm:p-6">
      <div className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-[#d9e0f0] bg-[#f2f4fb] px-3 py-1 text-[8px] font-bold tracking-[0.1em] text-[#5d5b9d]">
        <Icon className="h-3 w-3" /> {card?.label || 'ABOUT FSO INSIDER'}
      </div>
      <p className="text-[10px] leading-[1.65] text-[#667085] sm:text-[11px]">{card?.text || ''}</p>
    </article>
  )
}

export default About
