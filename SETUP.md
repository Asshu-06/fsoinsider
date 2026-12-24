# FSO Insider - Setup Instructions

## Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- Supabase account

## 1. Supabase Setup

### Create a Supabase Project

1. Go to [https://supabase.com](https://supabase.com)
2. Create a new project
3. Wait for the project to be fully initialized

### Run Database Migration

1. Go to the **SQL Editor** in your Supabase dashboard
2. Create a new query
3. Copy and paste the entire contents of `supabase-schema.sql`
4. Click **Run** to execute the migration
5. Verify that all tables have been created successfully

### Configure Storage Buckets

1. Go to **Storage** in your Supabase dashboard
2. Create the following buckets (all should be **public**):
   - `courses` - For course images
   - `ebooks` - For ebook covers and PDF files
   - `vacancies` - For vacancy notification PDFs
   - `fssai` - For FSSAI update images and PDFs
   - `resources` - For free resource files
   - `testimonials` - For student photos
   - `blogs` - For blog featured images
   - `settings` - For founder photo and logo

### Enable Email Authentication

1. Go to **Authentication** > **Settings**
2. Enable **Email** provider
3. Configure email templates if needed

## 2. Environment Configuration

1. Copy `.env.example` to `.env`
2. Update the following variables with your Supabase credentials:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

You can find these credentials in your Supabase project settings under **API**.

## 3. Install Dependencies

```bash
npm install
```

## 4. Run Development Server

```bash
npm run dev
```

The application will be available at `http://localhost:5173`

## 5. Create Admin User

### Method 1: Via SQL

1. Register a new user through the application
2. Go to Supabase SQL Editor
3. Run this query to make the user an admin:

```sql
UPDATE profiles 
SET role = 'admin' 
WHERE email = 'your_email@example.com';
```

### Method 2: Via Supabase Dashboard

1. Register a new user through the application
2. Go to **Table Editor** > **profiles**
3. Find your user and change the `role` field to `admin`

## 6. Build for Production

```bash
npm run build
```

The build output will be in the `dist` folder.

## Project Structure

```
fso-insider/
├── public/                 # Static assets
├── src/
│   ├── components/
│   │   ├── admin/         # Admin components
│   │   └── public/        # Public-facing components
│   ├── pages/
│   │   ├── admin/         # Admin pages
│   │   ├── auth/          # Authentication pages
│   │   └── public/        # Public pages
│   ├── lib/
│   │   └── supabase.js    # Supabase client
│   ├── App.jsx            # Main app component with routing
│   ├── main.jsx           # Entry point
│   └── index.css          # Global styles
├── supabase-schema.sql    # Database schema
├── .env.example           # Environment variables template
└── README.md              # This file
```

## Features Implemented

### Public Website
- ✅ Homepage with editable hero section
- ✅ Vacancy Alerts listing and details
- ✅ Responsive header and navigation
- ✅ User authentication (Login/Register)
- ✅ Footer with links

### Admin Dashboard
- ✅ Dashboard with statistics cards
- ✅ Sales analytics charts (Course & Ebook)
- ✅ Collapsible sidebar
- ✅ Protected admin routes
- ✅ Admin layout with top header

### Database
- ✅ Complete Supabase schema
- ✅ Row Level Security policies
- ✅ User profiles and roles
- ✅ All required tables created

## Next Steps

To complete the full implementation, you need to add:

1. **Admin CRUD Pages** for:
   - Course Categories
   - Courses
   - Ebooks
   - FSSAI Updates
   - Free Resources
   - YouTube Previews
   - Testimonials
   - Users Management
   - Purchases
   - Support Tickets
   - One-to-One Sessions
   - FAQ
   - Blogs
   - Website Settings

2. **Public Pages**:
   - Courses listing and details
   - Ebooks listing and details
   - FSSAI Updates listing and details
   - Free Resources
   - Blogs listing and details
   - About page
   - Book 1:1 Session page
   - User Dashboard

3. **Additional Features**:
   - File upload functionality for images and PDFs
   - Payment integration
   - Email notifications
   - Search functionality across all modules

## Support

For any issues or questions, please contact the development team.
