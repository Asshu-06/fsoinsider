import { useState, useEffect } from 'react'
import { Save } from 'lucide-react'
import { supabase } from '../../lib/supabase'

const DEFAULT_ABOUT_EDITOR = {
  intro: '',
  experience: '',
  story: '',
  closing: '',
  cta_label: 'Let’s Connect',
  cta_url: '/contact',
  primary_image_url: '',
  secondary_image_url: '',
  cards: [
    { icon: 'book', label: 'MY EXPERTISE', text: '' },
    { icon: 'target', label: 'VISION', text: '' },
    { icon: 'users', label: 'MISSION', text: '' },
  ],
}

const parseAboutEditor = (value) => {
  if (!value) return DEFAULT_ABOUT_EDITOR
  try {
    const parsed = typeof value === 'string' ? JSON.parse(value) : value
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('legacy content')
    return {
      ...DEFAULT_ABOUT_EDITOR,
      ...parsed,
      cards: Array.isArray(parsed.cards) && parsed.cards.length ? parsed.cards : DEFAULT_ABOUT_EDITOR.cards,
    }
  } catch {
    return { ...DEFAULT_ABOUT_EDITOR, intro: value }
  }
}

const WebsiteSettings = () => {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const [uploadingFounderImage, setUploadingFounderImage] = useState(false)
  const [uploadingAboutImage, setUploadingAboutImage] = useState(false)
  const [aboutEditor, setAboutEditor] = useState(DEFAULT_ABOUT_EDITOR)
  const [formData, setFormData] = useState({
    logo_url: '',
    hero_badge: '',
    hero_heading: '',
    hero_highlight: '',
    hero_features: ['Study Material', 'Mock Tests', 'Exam Updates', 'Syllabus & Exam Pattern', 'FSSAI Updates'],
    founder_name: '',
    founder_experience: '',
    founder_education: '',
    founder_description: '',
    founder_image_url: '',
    whatsapp_link: '',
    telegram_link: '',
    contact_email: '',
    contact_phone: '',
    about_content: '',
    footer_content: '',
    razorpay_key_id: '',
    razorpay_key_secret: '',
    razorpay_enabled: true
  })

  useEffect(() => {
    fetchSettings()
  }, [])

  const fetchSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('website_settings')
        .select('*')
        .single()

      if (error && error.code !== 'PGRST116') throw error

      if (data) {
        setFormData({
          logo_url: data.logo_url || '',
          hero_badge: data.hero_badge || '',
          hero_heading: data.hero_heading || '',
          hero_highlight: data.hero_highlight || '',
          hero_features: data.hero_features 
            ? (typeof data.hero_features === 'string' 
                ? JSON.parse(data.hero_features) 
                : (Array.isArray(data.hero_features) 
                    ? data.hero_features 
                    : []))
            : [],
          founder_name: data.founder_name || '',
          founder_experience: data.founder_experience || '',
          founder_education: data.founder_education || '',
          founder_description: data.founder_description || '',
          founder_image_url: data.founder_image_url || '',
          whatsapp_link: data.whatsapp_link || '',
          telegram_link: data.telegram_link || '',
          contact_email: data.contact_email || '',
          contact_phone: data.contact_phone || '',
          about_content: data.about_content || '',
          footer_content: data.footer_content || '',
          razorpay_key_id: data.razorpay_key_id || '',
          razorpay_key_secret: data.razorpay_key_secret || '',
          razorpay_enabled: data.razorpay_enabled !== undefined ? data.razorpay_enabled : true
        })
        setAboutEditor(parseAboutEditor(data.about_content))
      }
    } catch (error) {
      console.error('Error fetching settings:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleLogoUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return

    setUploadingLogo(true)
    try {
      const fileExt = file.name.split('.').pop()
      const fileName = `logo-${Date.now()}.${fileExt}`
      const filePath = `${fileName}`

      const { error: uploadError } = await supabase.storage
        .from('settings')
        .upload(filePath, file, { upsert: true })

      if (uploadError) throw uploadError

      const { data: { publicUrl } } = supabase.storage
        .from('settings')
        .getPublicUrl(filePath)

      // Update state
      const updatedForm = { ...formData, logo_url: publicUrl }
      setFormData(updatedForm)

      // Auto-save logo_url to DB immediately
      const { data: existing } = await supabase
        .from('website_settings')
        .select('id')
        .single()

      if (existing) {
        await supabase
          .from('website_settings')
          .update({ logo_url: publicUrl })
          .eq('id', existing.id)
      } else {
        await supabase
          .from('website_settings')
          .insert([{ logo_url: publicUrl }])
      }

      alert('Logo uploaded and saved successfully!')
    } catch (error) {
      console.error('Error uploading logo:', error)
      alert(`Error uploading logo: ${error.message}`)
    } finally {
      setUploadingLogo(false)
    }
  }

  const handleFounderImageUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return

    setUploadingFounderImage(true)
    try {
      const fileExt = file.name.split('.').pop()
      const fileName = `founder-${Date.now()}.${fileExt}`
      const filePath = `${fileName}`

      const { error: uploadError } = await supabase.storage
        .from('settings')
        .upload(filePath, file, { upsert: true })

      if (uploadError) throw uploadError

      const { data: { publicUrl } } = supabase.storage
        .from('settings')
        .getPublicUrl(filePath)

      const updatedForm = { ...formData, founder_image_url: publicUrl }
      setFormData(updatedForm)

      // Auto-save to DB
      const { data: existing } = await supabase
        .from('website_settings')
        .select('id')
        .single()

      if (existing) {
        await supabase
          .from('website_settings')
          .update({ founder_image_url: publicUrl })
          .eq('id', existing.id)
      } else {
        await supabase
          .from('website_settings')
          .insert([{ founder_image_url: publicUrl }])
      }

      alert('Founder image uploaded and saved successfully!')
    } catch (error) {
      console.error('Error uploading founder image:', error)
      alert(`Error uploading founder image: ${error.message}`)
    } finally {
      setUploadingFounderImage(false)
    }
  }

  const handleFeatureChange = (index, value) => {
    const newFeatures = [...formData.hero_features]
    newFeatures[index] = value
    setFormData({ ...formData, hero_features: newFeatures })
  }

  const addFeature = () => {
    setFormData({ ...formData, hero_features: [...formData.hero_features, ''] })
  }

  const removeFeature = (index) => {
    const newFeatures = formData.hero_features.filter((_, i) => i !== index)
    setFormData({ ...formData, hero_features: newFeatures })
  }

  const updateAboutField = (field, value) => {
    setAboutEditor(prev => ({ ...prev, [field]: value }))
  }

  const updateAboutCard = (index, field, value) => {
    setAboutEditor(prev => ({
      ...prev,
      cards: prev.cards.map((card, cardIndex) => cardIndex === index ? { ...card, [field]: value } : card),
    }))
  }

  const handleAboutImageUpload = async (e, field) => {
    const file = e.target.files[0]
    if (!file) return
    setUploadingAboutImage(true)
    try {
      const fileExt = file.name.split('.').pop()
      const filePath = `about-${field}-${Date.now()}.${fileExt}`
      const { error: uploadError } = await supabase.storage.from('settings').upload(filePath, file, { upsert: true })
      if (uploadError) throw uploadError
      const { data: { publicUrl } } = supabase.storage.from('settings').getPublicUrl(filePath)
      updateAboutField(field, publicUrl)
      alert('About image uploaded. Save Settings to publish it.')
    } catch (error) {
      console.error('Error uploading About image:', error)
      alert(`Error uploading About image: ${error.message}`)
    } finally {
      setUploadingAboutImage(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)

    try {
      const settingsData = {
        ...formData,
        hero_features: JSON.stringify(formData.hero_features.filter(f => f.trim())),
        about_content: JSON.stringify(aboutEditor),
      }

      // Check if settings exist
      const { data: existing } = await supabase
        .from('website_settings')
        .select('id')
        .single()

      if (existing) {
        const { error } = await supabase
          .from('website_settings')
          .update(settingsData)
          .eq('id', existing.id)

        if (error) throw error
      } else {
        const { error } = await supabase
          .from('website_settings')
          .insert([settingsData])

        if (error) throw error
      }

      alert('Settings saved successfully!')
    } catch (error) {
      console.error('Error saving settings:', error)
      alert('Error saving settings')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-xl text-gray-600">Loading settings...</div>
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Website Settings</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Branding Section */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Branding</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-gray-700 font-medium mb-2">
                Website Logo
              </label>
              <div className="flex gap-3">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  disabled={uploadingLogo}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                {uploadingLogo && (
                  <div className="px-4 py-2 text-gray-500">Uploading...</div>
                )}
              </div>
              {formData.logo_url && (
                <img
                  src={formData.logo_url}
                  alt="Logo"
                  className="mt-2 h-16 object-contain"
                />
              )}
            </div>

            <div>
              <label className="block text-gray-700 font-medium mb-2">
                WhatsApp Link
              </label>
              <input
                type="url"
                value={formData.whatsapp_link}
                onChange={(e) => setFormData({ ...formData, whatsapp_link: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="https://wa.me/1234567890"
              />
            </div>

            <div>
              <label className="block text-gray-700 font-medium mb-2">
                Telegram Link
              </label>
              <input
                type="url"
                value={formData.telegram_link}
                onChange={(e) => setFormData({ ...formData, telegram_link: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="https://t.me/username"
              />
            </div>
          </div>
        </div>

        {/* Hero Section */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Hero Section</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-gray-700 font-medium mb-2">
                Hero Badge
              </label>
              <input
                type="text"
                value={formData.hero_badge}
                onChange={(e) => setFormData({ ...formData, hero_badge: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="FSO INSIDER"
              />
            </div>

            <div>
              <label className="block text-gray-700 font-medium mb-2">
                Hero Heading
              </label>
              <input
                type="text"
                value={formData.hero_heading}
                onChange={(e) => setFormData({ ...formData, hero_heading: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Your Trusted Resource for FSO Exam Preparation"
              />
            </div>

            <div>
              <label className="block text-gray-700 font-medium mb-2">
                Hero Highlight Text (will be shown in purple)
              </label>
              <input
                type="text"
                value={formData.hero_highlight}
                onChange={(e) => setFormData({ ...formData, hero_highlight: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="FSO Exam Preparation"
              />
            </div>

            <div>
              <label className="block text-gray-700 font-medium mb-2">
                Hero Features
              </label>
              {formData.hero_features.map((feature, index) => (
                <div key={index} className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={feature}
                    onChange={(e) => handleFeatureChange(index, e.target.value)}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder={`Feature ${index + 1}`}
                  />
                  <button
                    type="button"
                    onClick={() => removeFeature(index)}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                  >
                    Remove
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={addFeature}
                className="mt-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
              >
                Add Feature
              </button>
            </div>
          </div>
        </div>

        {/* Founder Section */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Founder Information</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-gray-700 font-medium mb-2">
                Founder Name
              </label>
              <input
                type="text"
                value={formData.founder_name}
                onChange={(e) => setFormData({ ...formData, founder_name: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Dr. John Doe"
              />
            </div>

            <div>
              <label className="block text-gray-700 font-medium mb-2">
                Founder Experience
              </label>
              <input
                type="text"
                value={formData.founder_experience}
                onChange={(e) => setFormData({ ...formData, founder_experience: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="15+ Years of Experience"
              />
            </div>

            <div>
              <label className="block text-gray-700 font-medium mb-2">
                Founder Education
              </label>
              <input
                type="text"
                value={formData.founder_education}
                onChange={(e) => setFormData({ ...formData, founder_education: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="PhD in Food Science & Technology"
              />
            </div>

            <div>
              <label className="block text-gray-700 font-medium mb-2">
                Founder Description
              </label>
              <textarea
                value={formData.founder_description}
                onChange={(e) => setFormData({ ...formData, founder_description: e.target.value })}
                rows="4"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Dedicated to helping students achieve their dreams..."
              />
            </div>

            <div>
              <label className="block text-gray-700 font-medium mb-2">
                Founder Image
              </label>
              <div className="flex gap-3">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFounderImageUpload}
                  disabled={uploadingFounderImage}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                {uploadingFounderImage && (
                  <div className="px-4 py-2 text-gray-500">Uploading...</div>
                )}
              </div>
              {formData.founder_image_url && (
                <img
                  src={formData.founder_image_url}
                  alt="Founder"
                  className="mt-2 w-32 h-32 object-cover rounded"
                />
              )}
            </div>
          </div>
        </div>

        {/* Contact Section */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Contact Information</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-gray-700 font-medium mb-2">
                Contact Email
              </label>
              <input
                type="email"
                value={formData.contact_email}
                onChange={(e) => setFormData({ ...formData, contact_email: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="info@fsoinsider.com"
              />
            </div>

            <div>
              <label className="block text-gray-700 font-medium mb-2">
                Contact Phone
              </label>
              <input
                type="tel"
                value={formData.contact_phone}
                onChange={(e) => setFormData({ ...formData, contact_phone: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="+91 1234567890"
              />
            </div>
          </div>
        </div>

        {/* About Page Section */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-1">About Page</h2>
          <p className="text-sm text-gray-500 mb-5">Edit the content shown on the redesigned About Me page. Changes publish to the website when you save.</p>
          <div className="space-y-4">
            {[
              ['intro', 'Introduction', 'Short biography shown beside the main image.'],
              ['experience', 'Experience statement', 'One-sentence statement below the introduction.'],
              ['story', 'FSO Insider story', 'Explain what you teach and who the platform helps.'],
              ['closing', 'Closing paragraph', 'The final paragraph before the CTA button.'],
            ].map(([field, label, placeholder]) => (
              <div key={field}>
                <label className="block text-gray-700 font-medium mb-2">{label}</label>
                <textarea
                  value={aboutEditor[field]}
                  onChange={(e) => updateAboutField(field, e.target.value)}
                  rows={field === 'intro' || field === 'story' ? 4 : 2}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder={placeholder}
                />
              </div>
            ))}

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="block text-gray-700 font-medium mb-2">CTA button label</label>
                <input type="text" value={aboutEditor.cta_label} onChange={(e) => updateAboutField('cta_label', e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg" placeholder="Let’s Connect" />
              </div>
              <div>
                <label className="block text-gray-700 font-medium mb-2">CTA link</label>
                <input type="text" value={aboutEditor.cta_url} onChange={(e) => updateAboutField('cta_url', e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg" placeholder="/contact" />
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {[
                ['primary_image_url', 'Main portrait'],
                ['secondary_image_url', 'Secondary portrait'],
              ].map(([field, label]) => (
                <div key={field}>
                  <label className="block text-gray-700 font-medium mb-2">{label}</label>
                  <input type="url" value={aboutEditor[field]} onChange={(e) => updateAboutField(field, e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg mb-2" placeholder="Image URL or upload below" />
                  <input type="file" accept="image/*" onChange={(e) => handleAboutImageUpload(e, field)} disabled={uploadingAboutImage} className="w-full text-sm" />
                  {aboutEditor[field] && <img src={aboutEditor[field]} alt={label} className="mt-2 h-24 w-full rounded-lg object-cover" />}
                </div>
              ))}
            </div>

            <div className="border-t border-gray-100 pt-5">
              <h3 className="text-lg font-bold text-gray-900 mb-3">About cards</h3>
              <div className="space-y-4">
                {aboutEditor.cards.map((card, index) => (
                  <div key={index} className="rounded-lg border border-gray-200 p-4">
                    <div className="grid gap-3 md:grid-cols-[140px_1fr]">
                      <div>
                        <label className="block text-sm text-gray-600 mb-1">Label</label>
                        <input type="text" value={card.label || ''} onChange={(e) => updateAboutCard(index, 'label', e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
                      </div>
                      <div>
                        <label className="block text-sm text-gray-600 mb-1">Card copy</label>
                        <textarea value={card.text || ''} onChange={(e) => updateAboutCard(index, 'text', e.target.value)} rows="3" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-gray-700 font-medium mb-2">
                Footer Content
              </label>
              <textarea
                value={formData.footer_content}
                onChange={(e) => setFormData({ ...formData, footer_content: e.target.value })}
                rows="4"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Footer content..."
              />
            </div>
          </div>
        </div>

        {/* Razorpay Configuration Section */}
        <div className="bg-white rounded-lg shadow p-6 border-l-4 border-blue-500">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900">Razorpay Payment Configuration</h2>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">Enable Payments</span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.razorpay_enabled}
                  onChange={(e) => setFormData({ ...formData, razorpay_enabled: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>
          </div>
          
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
            <p className="text-sm text-blue-800">
              <strong>Important:</strong> These are your Razorpay API keys. Keep them secure and never share them publicly.
              Get your keys from <a href="https://dashboard.razorpay.com/app/keys" target="_blank" rel="noopener noreferrer" className="underline font-medium">Razorpay Dashboard</a>.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-gray-700 font-medium mb-2">
                Razorpay Key ID <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.razorpay_key_id}
                onChange={(e) => setFormData({ ...formData, razorpay_key_id: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
                placeholder="rzp_live_XXXXXXXXXXXXX or rzp_test_XXXXXXXXXXXXX"
              />
              <p className="text-xs text-gray-500 mt-1">
                Your public Razorpay Key ID (starts with rzp_live_ or rzp_test_)
              </p>
            </div>

            <div>
              <label className="block text-gray-700 font-medium mb-2">
                Razorpay Key Secret <span className="text-red-500">*</span>
              </label>
              <input
                type="password"
                value={formData.razorpay_key_secret}
                onChange={(e) => setFormData({ ...formData, razorpay_key_secret: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
                placeholder="Enter your Razorpay Key Secret"
              />
              <p className="text-xs text-gray-500 mt-1">
                Your secret Razorpay Key (keep this confidential)
              </p>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <p className="text-sm text-yellow-800">
                <strong>Note:</strong> After updating Razorpay keys, make sure to:
                <ul className="list-disc ml-5 mt-2 space-y-1">
                  <li>Restart your development server for changes to take effect</li>
                  <li>Test payments in a safe environment before going live</li>
                  <li>Use test keys (rzp_test_) for testing and live keys (rzp_live_) for production</li>
                </ul>
              </p>
            </div>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
          >
            <Save className="w-5 h-5" />
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default WebsiteSettings
