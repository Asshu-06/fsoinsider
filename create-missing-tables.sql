-- Create missing tables only (skips if they already exist)
-- Safe to run multiple times

-- Enable UUID extension (safe to run if already exists)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Course Categories (if not exists)
CREATE TABLE IF NOT EXISTS course_categories (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- Courses (if not exists)
CREATE TABLE IF NOT EXISTS courses (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  category_id UUID REFERENCES course_categories(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  price DECIMAL(10, 2) NOT NULL DEFAULT 0,
  image_url TEXT,
  published BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- Ebooks (if not exists)
CREATE TABLE IF NOT EXISTS ebooks (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  price DECIMAL(10, 2) NOT NULL DEFAULT 0,
  cover_image_url TEXT,
  pdf_url TEXT,
  published BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- Vacancy Alerts (if not exists)
CREATE TABLE IF NOT EXISTS vacancy_alerts (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  organization TEXT NOT NULL,
  location TEXT NOT NULL,
  qualification TEXT NOT NULL,
  last_date DATE NOT NULL,
  notification_pdf_url TEXT,
  application_link TEXT,
  published BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- FSSAI Updates (if not exists)
CREATE TABLE IF NOT EXISTS fssai_updates (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  image_url TEXT,
  pdf_url TEXT,
  official_link TEXT,
  update_date DATE NOT NULL,
  published BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- Free Resources (if not exists)
CREATE TABLE IF NOT EXISTS free_resources (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  resource_type TEXT NOT NULL,
  file_url TEXT NOT NULL,
  visible BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- YouTube Previews (if not exists)
CREATE TABLE IF NOT EXISTS youtube_previews (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  title TEXT NOT NULL,
  video_url TEXT NOT NULL,
  thumbnail_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- Testimonials (if not exists)
CREATE TABLE IF NOT EXISTS testimonials (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  student_name TEXT NOT NULL,
  student_photo_url TEXT,
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  description TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- Purchases (if not exists)
CREATE TABLE IF NOT EXISTS purchases (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  purchase_type TEXT NOT NULL CHECK (purchase_type IN ('course', 'ebook')),
  item_id UUID NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  payment_status TEXT DEFAULT 'pending' CHECK (payment_status IN ('pending', 'completed', 'failed')),
  access_granted BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- Support Tickets (if not exists)
CREATE TABLE IF NOT EXISTS support_tickets (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT DEFAULT 'open' CHECK (status IN ('open', 'closed', 'pending')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- Support Ticket Replies (if not exists)
CREATE TABLE IF NOT EXISTS support_replies (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  ticket_id UUID REFERENCES support_tickets(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  is_admin BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- One-to-One Sessions (if not exists)
CREATE TABLE IF NOT EXISTS one_to_one_sessions (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  session_date DATE NOT NULL,
  session_time TIME NOT NULL,
  duration INTEGER NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  available BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- Session Bookings (if not exists)
CREATE TABLE IF NOT EXISTS session_bookings (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  session_id UUID REFERENCES one_to_one_sessions(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled', 'completed')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- FAQ (if not exists)
CREATE TABLE IF NOT EXISTS faq (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- Blogs (if not exists)
CREATE TABLE IF NOT EXISTS blogs (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  content TEXT NOT NULL,
  featured_image_url TEXT,
  published BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- Website Settings (if not exists)
CREATE TABLE IF NOT EXISTS website_settings (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  logo_url TEXT,
  hero_badge TEXT,
  hero_heading TEXT,
  hero_highlight TEXT,
  hero_features JSONB,
  founder_name TEXT,
  founder_experience TEXT,
  founder_education TEXT,
  founder_description TEXT,
  founder_image_url TEXT,
  whatsapp_link TEXT,
  telegram_link TEXT,
  contact_email TEXT,
  contact_phone TEXT,
  about_content TEXT,
  footer_content TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- Insert default website settings (if not exists)
INSERT INTO website_settings (
  hero_badge,
  hero_heading,
  hero_highlight,
  hero_features,
  founder_name,
  founder_experience,
  founder_education,
  founder_description
)
SELECT
  'FSO INSIDER',
  'Your Trusted Resource for FSO Exam Preparation',
  'FSO Exam Preparation',
  '["Study Material", "Exam Updates", "Syllabus & Exam Pattern", "FSSAI Updates"]'::jsonb,
  'Dr. John Doe',
  '15+ Years of Experience',
  'PhD in Food Science & Technology',
  'Dedicated to helping students achieve their dreams of becoming Food Safety Officers through comprehensive guidance and expert knowledge.'
WHERE NOT EXISTS (SELECT 1 FROM website_settings);

-- Disable RLS on course_categories for development (temporary fix)
ALTER TABLE course_categories DISABLE ROW LEVEL SECURITY;

-- Create update_updated_at function if it doesn't exist
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = TIMEZONE('utc', NOW());
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers (will skip if already exist - safe to run)
DO $$ 
BEGIN
  -- Course Categories
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_course_categories_updated_at') THEN
    CREATE TRIGGER update_course_categories_updated_at BEFORE UPDATE ON course_categories
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;

  -- Courses
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_courses_updated_at') THEN
    CREATE TRIGGER update_courses_updated_at BEFORE UPDATE ON courses
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;

  -- Ebooks
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_ebooks_updated_at') THEN
    CREATE TRIGGER update_ebooks_updated_at BEFORE UPDATE ON ebooks
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;

  -- Vacancy Alerts
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_vacancy_alerts_updated_at') THEN
    CREATE TRIGGER update_vacancy_alerts_updated_at BEFORE UPDATE ON vacancy_alerts
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;

  -- FSSAI Updates
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_fssai_updates_updated_at') THEN
    CREATE TRIGGER update_fssai_updates_updated_at BEFORE UPDATE ON fssai_updates
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;

  -- Free Resources
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_free_resources_updated_at') THEN
    CREATE TRIGGER update_free_resources_updated_at BEFORE UPDATE ON free_resources
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;

  -- YouTube Previews
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_youtube_previews_updated_at') THEN
    CREATE TRIGGER update_youtube_previews_updated_at BEFORE UPDATE ON youtube_previews
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;

  -- Testimonials
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_testimonials_updated_at') THEN
    CREATE TRIGGER update_testimonials_updated_at BEFORE UPDATE ON testimonials
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;

  -- Purchases
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_purchases_updated_at') THEN
    CREATE TRIGGER update_purchases_updated_at BEFORE UPDATE ON purchases
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;

  -- Support Tickets
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_support_tickets_updated_at') THEN
    CREATE TRIGGER update_support_tickets_updated_at BEFORE UPDATE ON support_tickets
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;

  -- One-to-One Sessions
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_one_to_one_sessions_updated_at') THEN
    CREATE TRIGGER update_one_to_one_sessions_updated_at BEFORE UPDATE ON one_to_one_sessions
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;

  -- Session Bookings
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_session_bookings_updated_at') THEN
    CREATE TRIGGER update_session_bookings_updated_at BEFORE UPDATE ON session_bookings
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;

  -- FAQ
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_faq_updated_at') THEN
    CREATE TRIGGER update_faq_updated_at BEFORE UPDATE ON faq
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;

  -- Blogs
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_blogs_updated_at') THEN
    CREATE TRIGGER update_blogs_updated_at BEFORE UPDATE ON blogs
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;

  -- Website Settings
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_website_settings_updated_at') THEN
    CREATE TRIGGER update_website_settings_updated_at BEFORE UPDATE ON website_settings
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;
END $$;

-- Success message
SELECT 'All missing tables created successfully! RLS disabled on course_categories for development.' as status;
