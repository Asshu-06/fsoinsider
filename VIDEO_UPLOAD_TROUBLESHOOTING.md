# Video Upload Troubleshooting Guide

## 🔴 Error: `ERR_HTTP2_PROTOCOL_ERROR` or `Failed to fetch`

This error typically occurs when uploading large video files to Supabase Storage. Here are the solutions:

---

## 📋 Quick Fixes

### 1. Check Storage Bucket Exists
**Go to Supabase Dashboard:**
1. Navigate to **Storage** section
2. Check if bucket named **"courses"** exists
3. If not, create it:
   - Click **"New bucket"**
   - Name: `courses`
   - **Make it PUBLIC** ✅ (required for video streaming)
   - File size limit: 50MB (free tier) or higher (Pro)

**OR run the SQL script:**
```bash
# Run in Supabase SQL Editor
setup-courses-storage-bucket.sql
```

---

### 2. File Size Limits

#### Supabase Free Tier:
- **Maximum file size: 50MB per file**
- **Storage limit: 1GB total**

#### Supabase Pro:
- **Maximum file size: 5GB per file**
- **Storage limit: 100GB+ (expandable)**

#### Current Solutions:

**Option A: Compress Your Videos**
Use free tools to compress videos:
- **HandBrake** (desktop app) - https://handbrake.fr/
- **FFmpeg** (command line):
  ```bash
  ffmpeg -i input.mp4 -vcodec h264 -acodec aac -crf 28 output.mp4
  ```
- **Online compressors**:
  - https://www.freeconvert.com/video-compressor
  - https://www.videosmaller.com/

**Target Settings for Web:**
- Resolution: 1280x720 (720p) or 1920x1080 (1080p)
- Bitrate: 2-4 Mbps for 720p, 4-8 Mbps for 1080p
- Format: MP4 (H.264 codec)
- Audio: AAC 128kbps

**Option B: Use External Video Hosting**
Instead of uploading to Supabase, use:
- **YouTube** (unlisted videos)
- **Vimeo** (privacy controls available)
- **Cloudflare Stream** (video streaming service)
- **AWS S3 + CloudFront** (for more control)

Then store just the video URL in your database.

**Option C: Upgrade to Supabase Pro**
- Cost: $25/month
- 5GB file uploads
- 100GB storage included
- Better performance

---

### 3. Configure Upload Settings

The updated code now includes:
- ✅ File size warnings
- ✅ Better error messages
- ✅ Resumable upload support
- ✅ Upload configuration optimization

---

## 🎥 Recommended Video Workflow

### For Small Courses (< 50MB total):
1. Compress videos to under 50MB each
2. Upload directly to Supabase Storage
3. Use the built-in upload feature

### For Large Courses (> 50MB total):
1. Host videos on YouTube/Vimeo
2. Set videos as "Unlisted" for privacy
3. Store YouTube/Vimeo URLs in `course_videos.video_url`
4. Videos will embed and stream normally

### For Professional Courses:
1. Use Cloudflare Stream or AWS S3
2. Configure CDN for fast delivery
3. Add video DRM if needed
4. Store CDN URLs in database

---

## 🔧 Manual Bucket Creation Steps

If SQL script doesn't work, create manually:

1. **Go to Supabase Dashboard**
2. Click **Storage** in left sidebar
3. Click **"New bucket"** button
4. Enter details:
   - **Name**: `courses`
   - **Public bucket**: ✅ **YES** (required!)
   - **File size limit**: 50000000 (50MB) or higher
   - **Allowed MIME types**: 
     ```
     video/mp4
     video/webm
     video/ogg
     image/jpeg
     image/png
     ```
5. Click **"Create bucket"**
6. Go to **Policies** tab
7. Add policy for public read access:
   ```sql
   CREATE POLICY "Public Access"
   ON storage.objects FOR SELECT
   TO public
   USING (bucket_id = 'courses');
   ```

---

## 📊 Storage Usage Monitoring

### Check Current Usage:
```sql
-- Run in Supabase SQL Editor
SELECT 
  bucket_id,
  COUNT(*) as file_count,
  SUM((metadata->>'size')::bigint) / 1024 / 1024 as total_size_mb
FROM storage.objects
WHERE bucket_id = 'courses'
GROUP BY bucket_id;
```

---

## 🌐 Using YouTube as Video Host

If you want to avoid storage issues entirely:

### Upload to YouTube:
1. Upload videos to YouTube
2. Set visibility to **"Unlisted"**
3. Copy video URL (e.g., `https://www.youtube.com/watch?v=VIDEO_ID`)
4. In admin panel, paste URL directly into "Video URL" field

### YouTube Embed Format:
The video player will automatically handle YouTube URLs. Just make sure to convert them to embed format in your code:

```javascript
// Convert YouTube URL to embed URL
const getEmbedUrl = (url) => {
  const videoId = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&]+)/)?.[1]
  return videoId ? `https://www.youtube.com/embed/${videoId}` : url
}
```

---

## ✅ Verification Steps

After fixing:
1. ✅ Bucket "courses" exists in Storage
2. ✅ Bucket is set to PUBLIC
3. ✅ Policies allow public read access
4. ✅ Video file is under size limit
5. ✅ Video is in supported format (MP4, WebM)
6. ✅ Test upload with small file first

---

## 🆘 Still Having Issues?

### Check Browser Console:
- Press **F12** to open DevTools
- Go to **Console** tab
- Look for detailed error messages
- Share the full error for better diagnosis

### Common Additional Errors:

**"Bucket not found"**
- Solution: Create the bucket manually (see steps above)

**"Row Level Security policy violation"**
- Solution: Run the storage policies SQL script

**"File type not allowed"**
- Solution: Ensure allowed MIME types include video formats

**"Payload too large"**
- Solution: Compress video or use external hosting

---

## 💡 Best Practice Recommendations

1. **For Demo/Testing**: Use small compressed videos (< 10MB)
2. **For Production**: Use YouTube/Vimeo for free hosting
3. **For Enterprise**: Use Cloudflare Stream or AWS S3 + CloudFront
4. **Always**: Compress videos before uploading
5. **Store**: Thumbnails in Supabase, videos externally

---

**Current Status**: Updated code with better error handling and file size warnings ✅
