import { Link } from 'react-router-dom'
import { Users, Target, Award, Heart } from 'lucide-react'

const About = () => {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <section className="bg-gradient-to-r from-purple-100 via-blue-100 to-pink-100 py-16">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              About Us
            </h1>
            <p className="text-gray-600">
              <Link to="/" className="hover:text-purple-600">HOME</Link>
              <span className="mx-2">/</span>
              <span className="text-purple-600 font-medium">ABOUT</span>
            </p>
          </div>
        </div>
      </section>

      {/* About Content */}
      <section className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto">
          {/* Introduction */}
          <div className="bg-white rounded-2xl shadow-lg p-8 mb-8">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Welcome to FSO Insider</h2>
            <p className="text-gray-600 mb-4 leading-relaxed">
              FSO Insider is your comprehensive platform for Food Safety Officer exam preparation and career development. 
              We provide top-quality educational resources, study materials, and expert guidance to help you achieve your 
              career goals in food safety.
            </p>
            <p className="text-gray-600 leading-relaxed">
              Our mission is to empower aspiring food safety professionals with the knowledge, skills, and confidence 
              they need to excel in their examinations and build successful careers.
            </p>
          </div>

          {/* Core Values */}
          <div className="grid md:grid-cols-2 gap-6 mb-8">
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

          {/* What We Offer */}
          <div className="bg-white rounded-2xl shadow-lg p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">What We Offer</h2>
            <ul className="space-y-4">
              <li className="flex items-start gap-3">
                <div className="w-6 h-6 bg-purple-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                  <div className="w-2 h-2 bg-purple-600 rounded-full"></div>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 mb-1">Comprehensive Study Materials</h4>
                  <p className="text-gray-600">Ebooks, courses, and free resources covering all exam topics</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <div className="w-6 h-6 bg-purple-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                  <div className="w-2 h-2 bg-purple-600 rounded-full"></div>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 mb-1">Mock Examinations</h4>
                  <p className="text-gray-600">Practice tests with detailed analysis and performance tracking</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <div className="w-6 h-6 bg-purple-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                  <div className="w-2 h-2 bg-purple-600 rounded-full"></div>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 mb-1">Expert Guidance</h4>
                  <p className="text-gray-600">One-on-one sessions with experienced professionals</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <div className="w-6 h-6 bg-purple-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                  <div className="w-2 h-2 bg-purple-600 rounded-full"></div>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 mb-1">Regular Updates</h4>
                  <p className="text-gray-600">Latest FSSAI updates, vacancy alerts, and industry news</p>
                </div>
              </li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  )
}

export default About
