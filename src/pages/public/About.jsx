import { Link } from 'react-router-dom'
import { Users, Target, Award, Heart, GraduationCap, Briefcase } from 'lucide-react'
import { useSettings } from '../../context/SettingsContext'

const About = () => {
  const { settings } = useSettings()

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <section className="bg-gradient-to-r from-purple-100 via-blue-100 to-pink-100 py-16">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">About Us</h1>
            <p className="text-gray-600">
              <Link to="/" className="hover:text-purple-600">HOME</Link>
              <span className="mx-2">/</span>
              <span className="text-purple-600 font-medium">ABOUT</span>
            </p>
          </div>
        </div>
      </section>

      <section className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto space-y-8">

          {/* About Content from settings OR default */}
          <div className="min-w-0 bg-white rounded-2xl shadow-lg p-6 sm:p-8">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Welcome to FSO Insider</h2>
            {settings.about_content ? (
              <p className="min-w-0 text-gray-600 leading-relaxed whitespace-pre-line break-words [overflow-wrap:anywhere]">{settings.about_content}</p>
            ) : (
              <>
                <p className="min-w-0 text-gray-600 mb-4 leading-relaxed break-words [overflow-wrap:anywhere]">
                  FSO Insider is your comprehensive platform for Food Safety Officer exam preparation and career development.
                  We provide top-quality educational resources, study materials, and expert guidance to help you achieve your
                  career goals in food safety.
                </p>
                <p className="min-w-0 text-gray-600 leading-relaxed break-words [overflow-wrap:anywhere]">
                  Our mission is to empower aspiring food safety professionals with the knowledge, skills, and confidence
                  they need to excel in their examinations and build successful careers.
                </p>
              </>
            )}
          </div>

          {/* Founder Section — only shown if founder data is set */}
          {(settings.founder_name || settings.founder_description) && (
            <div className="min-w-0 bg-white rounded-2xl shadow-lg p-6 sm:p-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">Meet Our Founder</h2>
              <div className="flex flex-col md:flex-row gap-8 items-start">
                {settings.founder_image_url && (
                  <div className="flex-shrink-0">
                    <img
                      src={settings.founder_image_url}
                      alt={settings.founder_name || 'Founder'}
                      className="w-40 h-40 object-cover rounded-2xl shadow-md"
                    />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  {settings.founder_name && (
                    <h3 className="text-2xl font-bold text-gray-900 mb-1">{settings.founder_name}</h3>
                  )}
                  <div className="flex flex-wrap gap-3 mb-4">
                    {settings.founder_experience && (
                      <span className="inline-flex items-center gap-1.5 text-sm text-purple-700 bg-purple-50 px-3 py-1 rounded-full font-medium">
                        <Briefcase className="w-4 h-4" />
                        {settings.founder_experience}
                      </span>
                    )}
                    {settings.founder_education && (
                      <span className="inline-flex items-center gap-1.5 text-sm text-blue-700 bg-blue-50 px-3 py-1 rounded-full font-medium">
                        <GraduationCap className="w-4 h-4" />
                        {settings.founder_education}
                      </span>
                    )}
                  </div>
                  {settings.founder_description && (
                    <p className="min-w-0 text-gray-600 leading-relaxed whitespace-pre-line break-words [overflow-wrap:anywhere]">{settings.founder_description}</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Core Values */}
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <div className="w-12 h-12 bg-gradient-to-r from-purple-600 to-blue-600 rounded-lg flex items-center justify-center mb-4">
                <Target className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Our Mission</h3>
              <p className="text-gray-600">
                To provide comprehensive, accessible, and high-quality educational resources
                for FSO exam preparation and professional development.
              </p>
            </div>

            <div className="bg-white rounded-2xl shadow-lg p-6">
              <div className="w-12 h-12 bg-gradient-to-r from-green-600 to-teal-600 rounded-lg flex items-center justify-center mb-4">
                <Award className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Our Vision</h3>
              <p className="text-gray-600">
                To become the leading platform for food safety education, empowering professionals
                to make a positive impact on public health and safety.
              </p>
            </div>

            <div className="bg-white rounded-2xl shadow-lg p-6">
              <div className="w-12 h-12 bg-gradient-to-r from-pink-600 to-rose-600 rounded-lg flex items-center justify-center mb-4">
                <Heart className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Our Values</h3>
              <p className="text-gray-600">
                Excellence, integrity, innovation, and student success are at the core of everything we do.
                We believe in continuous improvement and personalized learning.
              </p>
            </div>

            <div className="bg-white rounded-2xl shadow-lg p-6">
              <div className="w-12 h-12 bg-gradient-to-r from-orange-600 to-yellow-600 rounded-lg flex items-center justify-center mb-4">
                <Users className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Our Community</h3>
              <p className="text-gray-600">
                Join thousands of students and professionals who trust FSO Insider for their
                exam preparation and career advancement needs.
              </p>
            </div>
          </div>

          {/* Contact CTA */}
          {(settings.contact_email || settings.contact_phone) && (
            <div className="bg-gradient-to-r from-[#062C45] to-[#10445C] rounded-2xl shadow-lg p-8 text-center text-white">
              <h2 className="text-2xl font-bold mb-2">Get in Touch</h2>
              <p className="text-gray-300 mb-4">Have questions? We'd love to hear from you.</p>
              <div className="flex flex-wrap justify-center gap-4">
                {settings.contact_email && (
                  <a href={`mailto:${settings.contact_email}`}
                    className="px-5 py-2.5 bg-white text-navy font-semibold rounded-lg hover:bg-gray-100 transition text-sm">
                    ✉ {settings.contact_email}
                  </a>
                )}
                {settings.contact_phone && (
                  <a href={`tel:${settings.contact_phone}`}
                    className="px-5 py-2.5 bg-golden text-navy font-semibold rounded-lg hover:bg-yellow-400 transition text-sm">
                    📞 {settings.contact_phone}
                  </a>
                )}
              </div>
            </div>
          )}

        </div>
      </section>
    </div>
  )
}

export default About
