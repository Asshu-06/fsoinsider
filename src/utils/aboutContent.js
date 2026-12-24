export const DEFAULT_ABOUT_CONTENT = {
  page_title: 'About Me',
  eyebrow: 'ABOUT ME',
  home_breadcrumb_label: 'HOME',
  breadcrumb_label: 'ABOUT ME',
  intro: 'I’m Kalpana, a Food Technology professional, educator, and mentor. I hold a B.Tech in Food Technology and M.Tech in Food Engineering, and I’ve also qualified GATE (XL). I began my career as a Food Safety Officer with the Government of West Bengal, where I spent years on the ground conducting inspections, enforcing FSSAI regulations, and navigating the real-world administration of food safety laws.',
  experience: 'That experience is the foundation of everything I teach.',
  story: 'Through FSO Insider, I bring together reliable study resources, exam-focused mentorship, and regulatory updates for aspirants preparing to become Food Safety Officers, Food Analysts, and other Food Technology related exams. For Food Business Operators, I break down complex regulations and compliance requirements into guidance you can actually act on.',
  closing: 'Whether you’re here to crack an exam or simply want to understand the laws shaping the food industry, I hope FSO Insider becomes the place you come back to, again and again.',
  cta_label: 'Let’s Connect',
  cta_url: '/contact',
  primary_image_url: '',
  primary_image_alt: 'Kalpana, founder of FSO Insider',
  secondary_image_url: '',
  secondary_image_alt: 'Founder of FSO Insider',
  show_secondary_image: true,
  social_links: {
    instagram: '',
    linkedin: '',
  },
  cards: [
    { icon: 'book', label: 'MY EXPERTISE', text: 'My expertise lies in Food Safety, FSSAI regulations, Food Laws, and Food Technology, backed by academic training and hands-on experience as a Government Food Safety Officer. I specialise in simplifying complex food regulations, exam-oriented learning, regulatory updates, and guidance for FSO, Food Analyst, and other Food Technology examinations. I also help food business Operators better understand applicable food safety and compliance requirements.' },
    { icon: 'target', label: 'VISION', text: 'To become the most trusted knowledge platform for Food Technology, Food Safety, and Food Regulatory Compliance.' },
    { icon: 'users', label: 'MISSION', text: 'To empower students to achieve their academic and career goals, while helping food business operators navigate regulatory requirements, achieve compliance, and grow their businesses with confidence.' },
  ],
}

const createDefaultAboutContent = () => ({
  ...DEFAULT_ABOUT_CONTENT,
  social_links: { ...DEFAULT_ABOUT_CONTENT.social_links },
  cards: DEFAULT_ABOUT_CONTENT.cards.map(card => ({ ...card })),
})

export const parseAboutContent = (value, founderImageUrl = '') => {
  const defaults = createDefaultAboutContent()
  if (!value) {
    return { ...defaults, primary_image_url: founderImageUrl || '' }
  }

  try {
    const parsed = typeof value === 'string' ? JSON.parse(value) : value
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('legacy content')

    const parsedSocialLinks = parsed.social_links && typeof parsed.social_links === 'object' && !Array.isArray(parsed.social_links)
      ? parsed.social_links
      : {}
    const cards = Array.isArray(parsed.cards)
      ? parsed.cards.filter(card => card && typeof card === 'object' && !Array.isArray(card)).map((card, index) => ({
          ...(defaults.cards[index] || { icon: 'book', label: `ABOUT ${index + 1}`, text: '' }),
          ...card,
        }))
      : defaults.cards

    return {
      ...defaults,
      ...parsed,
      primary_image_url: parsed.primary_image_url || founderImageUrl || '',
      primary_image_alt: parsed.primary_image_alt || defaults.primary_image_alt,
      secondary_image_alt: parsed.secondary_image_alt || defaults.secondary_image_alt,
      show_secondary_image: parsed.show_secondary_image !== false,
      social_links: { ...defaults.social_links, ...parsedSocialLinks },
      cards,
    }
  } catch {
    return {
      ...defaults,
      intro: typeof value === 'string' ? value : defaults.intro,
      primary_image_url: founderImageUrl || '',
    }
  }
}

export const safeExternalUrl = (value) => {
  if (typeof value !== 'string' || !value.trim()) return ''

  try {
    const url = new URL(value.trim())
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : ''
  } catch {
    return ''
  }
}
