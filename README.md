# FSO Insider - Complete Educational Platform

A fully functional, dynamic website for FSO Exam Preparation built with React.js, Vite, and Supabase.

## 🚀 Features

### Admin Dashboard
- **Real-time Statistics** - Dashboard with 8 stat cards showing actual counts from database
- **Sales Analytics** - Course and Ebook sales charts with monthly data
- **Complete CRUD Operations** for all modules:
  - Course Categories & Courses
  - Ebooks with cover images and PDF uploads
  - Vacancy Alerts with notification PDFs
  - FSSAI Updates with images and documents
  - Free Resources
  - Blogs with featured images
  - FAQ with custom ordering
  - Website Settings (Homepage content management)

### Public Website
- **Dynamic Homepage** - Hero section content managed through admin
- **Courses Listing** - Browse courses by category with search
- **Ebooks Listing** - View all published ebooks
- **Vacancy Alerts** - Search and view job vacancies
- **Responsive Design** - Mobile-friendly across all pages

### Authentication
- User registration and login via Supabase Auth
- Role-based access control (Admin/User)
- Protected routes
- Secure logout

## 📦 Tech Stack

- **Frontend:** React.js 19.3.1 + Vite 8.4.0
- **Styling:** Tailwind CSS 4.3.5
- **Database:** Supabase (PostgreSQL)
- **Storage:** Supabase Storage
- **Authentication:** Supabase Auth
- **Routing:** React Router DOM 7.18.7
- **Icons:** Lucide React 1.87.0
- **Charts:** Recharts 3.11.3

## 🛠️ Setup Instructions

### 1. Prerequisites
- Node.js (v18 or higher)
- npm or yarn
- Supabase account

### 2. Clone & Install
```bash
cd fso-insider
npm install
```

### 3. Supabase Setup

#### Create Project
1. Go to [https://supabase.com](https://supabase.com)
2. Create a new project
3. Wait for initialization

#### Run Database Migration
1. Go to **SQL Editor** in Supabase dashboard
2. Copy contents of `supabase-schema.sql`
3. Click **Run** to create all tables

#### Create Storage Buckets
Create the following **public** buckets in Supabase Storage:
- `courses` - Course images
- `ebooks` - Ebook covers and PDFs
- `vacancies` - Vacancy notification PDFs
- `fssai` - FSSAI update images and PDFs
- `resources` - Free resource files
- `blogs` - Blog featured images
- `settings` - Logo and founder photo
- `testimonials` - Student photos (for future use)

### 4. Environment Variables

Create `.env` file in root:
```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

Get these from: Supabase Dashboard → Project Settings → API

### 5. Create Admin User

**Option A: Via SQL**
```sql
-- First register through the app, then run:
UPDATE profiles 
SET role = 'admin' 
WHERE email = 'your_email@example.com';
```

**Option B: Via Supabase Dashboard**
1. Register through the application
2. Go to Table Editor → profiles
3. Find your user and change `role` to `admin`

### 6. Run Development Server
```bash
npm run dev
```

Access at: `http://localhost:5173`

### 7. Build for Production
```bash
npm run build
npm run preview
```

## 📁 Project Structure

```
fso-insider/
├── public/                    # Static assets
├── src/
│   ├── components/
│   │   ├── admin/
│   │   │   └── AdminLayout.jsx     # Admin sidebar & header
│   │   └── public/
│   │       ├── Header.jsx          # Public header
│   │       ├── Navigation.jsx      # Main navigation
│   │       ├── Footer.jsx          # Footer
│   │       └── PublicLayout.jsx    # Public layout wrapper
│   ├── pages/
│   │   ├── admin/                  # All admin pages
│   │   │   ├── Dashboard.jsx
│   │   │   ├── CourseCategories.jsx
│   │   │   ├── Courses.jsx
│   │   │   ├── Ebooks.jsx
│   │   │   ├── VacancyAlertsManagement.jsx
│   │   │   ├── FSSAIUpdates.jsx
│   │   │   ├── FreeResources.jsx
│   │   │   ├── Blogs.jsx
│   │   │   ├── FAQ.jsx
│   │   │   └── WebsiteSettings.jsx
│   │   ├── auth/                   # Authentication pages
│   │   │   ├── Login.jsx
│   │   │   └── Register.jsx
│   │   └── public/                 # Public-facing pages
│   │       ├── Home.jsx
│   │       ├── Courses.jsx
│   │       ├── Ebooks.jsx
│   │       ├── VacancyAlerts.jsx
│   │       └── VacancyDetails.jsx
│   ├── lib/
│   │   └── supabase.js            # Supabase client
│   ├── App.jsx                    # Main app with routing
│   ├── main.jsx                   # Entry point
│   └── index.css                  # Global styles
├── supabase-schema.sql           # Complete database schema
├── SETUP.md                      # Detailed setup guide
├── IMPLEMENTATION_STATUS.md      # What's completed vs remaining
├── .env.example                  # Environment variables template
└── package.json
```

## 🔐 Security Features

- Row Level Security (RLS) policies on all tables
- Role-based access control
- Protected admin routes
- Secure file uploads
- Authentication via Supabase Auth
- Environment variables for sensitive data

## 📊 Database Schema

The application uses 17 main tables:

**Core Tables:**
- `profiles` - User accounts with roles
- `website_settings` - Homepage content

**Content Tables:**
- `course_categories` & `courses`
- `ebooks`
- `vacancy_alerts`
- `fssai_updates`
- `free_resources`
- `blogs`
- `faq`

**Engagement Tables:**
- `testimonials`
- `youtube_previews`
- `one_to_one_sessions` & `session_bookings`
- `support_tickets` & `support_replies`
- `purchases`

## 🎯 Key Features Implemented

### Admin Dashboard
✅ Real-time statistics cards
✅ Sales analytics with charts
✅ Complete CRUD for 10 modules
✅ File upload functionality
✅ Search in all modules
✅ Publish/unpublish toggle
✅ Collapsible sidebar
✅ Responsive design

### Public Website
✅ Dynamic homepage from database
✅ Courses listing with filters
✅ Ebooks listing
✅ Vacancy alerts with search
✅ Vacancy details page
✅ Responsive navigation
✅ SEO-friendly structure

### Authentication
✅ User registration
✅ Secure login
✅ Role-based access
✅ Protected routes
✅ Profile management

## 🔄 Admin Workflow

1. **Login** as admin
2. **Dashboard** shows real-time stats
3. **Manage Content** via sidebar modules
4. **Upload Files** (images, PDFs)
5. **Publish/Unpublish** content
6. **Search & Filter** records
7. **Edit Website Settings** for homepage

All changes reflect immediately on the public website.

## 🌐 Public User Flow

1. **Visit Homepage** - See dynamic hero content
2. **Browse Courses** - Filter by category
3. **View Ebooks** - Search available ebooks
4. **Check Vacancies** - Search job alerts
5. **Register/Login** - Create account
6. **(Future) Purchase** - Buy courses/ebooks
7. **(Future) Access Content** - View purchased items

## 📝 Development Notes

### Code Style
- Functional React components with hooks
- Consistent naming conventions
- Reusable component patterns
- Error handling in all async operations

### Database Operations
- All queries use Supabase client
- Proper error handling
- Loading states
- Empty states

### File Uploads
- Direct upload to Supabase Storage
- Public bucket configuration
- Progress indicators
- File type validation

## 🐛 Troubleshooting

### Build Errors
```bash
# Clear node modules and reinstall
rm -rf node_modules package-lock.json
npm install
```

### Supabase Connection
- Check `.env` file exists and has correct values
- Verify Supabase project is not paused
- Check network connection

### Storage Upload Issues
- Ensure buckets are created and public
- Verify bucket names match code
- Check file size limits

## 📄 License

This project is proprietary software.

## 👥 Support

For issues or questions, contact the development team.

---

**Built with ❤️ for FSO Exam Aspirants**
