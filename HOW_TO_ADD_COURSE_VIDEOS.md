# How to Add Videos to Courses

## 📹 Steps to Add Course Videos

### 1. Run Database Setup (One-time)
If you haven't already, run this SQL in Supabase SQL Editor:
```bash
setup-course-videos-and-progress.sql
```

This creates the `course_videos` table for storing course videos.

---

### 2. Access Video Management

1. **Login to Admin Panel**: Go to `/admin/courses`
2. **Find your course** in the list
3. **Click the purple Video icon** (📹) next to the course
4. This opens the **Course Videos Management** page

---

### 3. Add Videos to Course

On the Course Videos page, click **"Add Video"** button:

#### Fill in Video Details:

**Required Fields:**
- **Video Title**: Name of the video lesson (e.g., "Introduction to Food Safety")
- **Video URL**: Either:
  - YouTube URL (e.g., `https://youtube.com/watch?v=...`) ✅ Recommended
  - Vimeo URL
  - Direct video file URL from storage
  - OR click "Upload Video File" to upload directly

**Optional Fields:**
- **Description**: What the video covers
- **Thumbnail Image**: Upload a preview image
- **Duration**: Video length in seconds (e.g., 300 for 5 minutes)
- **Order**: Position in the course (0 = first video, 1 = second, etc.)
- **Published**: Check to make video visible to students

#### Click "Add Video" to save!

---

### 4. Using YouTube (Recommended)

YouTube hosting is the easiest solution:

1. **Upload your video to YouTube**
2. Set visibility to **"Unlisted"** (private to link holders)
3. Copy the YouTube URL
4. Paste it in the "Video URL" field
5. Done! ✅

**Benefits:**
- No storage limits
- No upload errors
- Fast streaming worldwide
- Automatic quality adaptation
- Mobile-friendly

---

### 5. Uploading Directly (Small Files Only)

If you want to upload video files directly:

**Limitations:**
- Free tier: Max 50MB per file
- Must compress videos first
- May fail with large files

**Compression Guide:**
- Use HandBrake or FFmpeg
- Target: 720p, 2-4 Mbps bitrate
- Format: MP4 (H.264)

---

### 6. Managing Videos

After adding videos, you can:

- ✏️ **Edit**: Update video details
- 🗑️ **Delete**: Remove video from course
- 👁️ **Publish/Unpublish**: Control visibility
- ↕️ **Reorder**: Change video sequence (by order number)

---

### 7. Student View

Once videos are added and published:

1. Students see **"Start Learning"** button on purchased courses
2. Clicking it opens the **Course Viewer** with:
   - Video player
   - Video list sidebar
   - Progress tracking (auto-saves every 5 seconds)
   - Completion checkmarks
   - Overall course progress

---

## 🎯 Quick Start Example

### Add Your First Video:

1. Go to `/admin/courses`
2. Click 📹 (Video icon) on your course
3. Click **"Add Video"**
4. Enter:
   - Title: "Welcome to the Course"
   - Video URL: `https://youtube.com/watch?v=YOUR_VIDEO_ID`
   - Duration: 180 (for 3 minutes)
   - Order: 0
   - ✅ Check "Published"
5. Click **"Add Video"**

Done! Students can now watch the video! 🎉

---

## 🔍 Troubleshooting

### "No Videos Available" shows in Course Viewer?

**Check:**
1. ✅ Are videos added in `/admin/courses/:id/videos`?
2. ✅ Are videos marked as "Published"?
3. ✅ Is the `course_videos` table created? (run SQL script)
4. ✅ Refresh the page

### Upload Fails?

**Solution:** Use YouTube instead!
- YouTube = No upload limits, no errors
- Perfect for large video files

### Video Not Playing?

**Check:**
- YouTube URLs work best
- Direct video files must be MP4 format
- Video URL must be accessible (not private)

---

## 📊 Database Structure

Videos are stored in the `course_videos` table:

```
course_videos
├── id (UUID)
├── course_id (UUID) → links to courses table
├── title (TEXT)
├── description (TEXT)
├── video_url (TEXT) ← YouTube or file URL
├── thumbnail_url (TEXT)
├── duration (INTEGER) ← in seconds
├── order_index (INTEGER) ← video sequence
└── is_published (BOOLEAN)
```

Progress tracked in `course_video_progress`:
```
course_video_progress
├── user_id (UUID)
├── video_id (UUID)
├── watch_time (INTEGER) ← saved every 5 seconds
├── completed (BOOLEAN) ← 90% watched = complete
└── last_watched_at (TIMESTAMP)
```

---

**Happy teaching! 🎓**
