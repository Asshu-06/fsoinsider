/**
 * Upload Files from uploads.zip to Supabase Storage
 * 
 * This script:
 * 1. Extracts uploads.zip
 * 2. Uploads all files to Supabase Storage
 * 3. Updates database URLs to point to Supabase
 * 
 * Usage: node upload-files-to-supabase.js
 */

import { createClient } from '@supabase/supabase-js'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { dirname } from 'path'
import AdmZip from 'adm-zip'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

// Supabase setup
const SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://xchkvfqjhwciviceuvxv.supabase.co'
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhjaGt2ZnFqaHdjaXZpY2V1dnh2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU0MjkyNTcsImV4cCI6MjExMTAwNTI1N30.Z8vfGN2ShAT1vfga1VFaCf7gBrsnCCRUUk97tVTJw28'

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

// Storage bucket name
const BUCKET_NAME = 'uploads'

const stats = {
  filesExtracted: 0,
  filesUploaded: 0,
  filesSkipped: 0,
  errors: 0
}

/**
 * Extract uploads.zip
 */
function extractZipFile(zipPath, extractPath) {
  console.log('📦 Extracting uploads.zip...')
  
  try {
    const zip = new AdmZip(zipPath)
    zip.extractAllTo(extractPath, true)
    console.log(`✅ Extracted to: ${extractPath}\n`)
    return true
  } catch (error) {
    console.error('❌ Failed to extract zip:', error.message)
    return false
  }
}

/**
 * Get all files recursively
 */
function getAllFiles(dirPath, arrayOfFiles = []) {
  const files = fs.readdirSync(dirPath)

  files.forEach(file => {
    const filePath = path.join(dirPath, file)
    
    if (fs.statSync(filePath).isDirectory()) {
      arrayOfFiles = getAllFiles(filePath, arrayOfFiles)
    } else {
      arrayOfFiles.push(filePath)
    }
  })

  return arrayOfFiles
}

/**
 * Get MIME type from file extension
 */
function getMimeType(filename) {
  const ext = path.extname(filename).toLowerCase()
  const mimeTypes = {
    '.pdf': 'application/pdf',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.gif': 'image/gif',
    '.webp': 'image/webp',
    '.svg': 'image/svg+xml',
    '.mp4': 'video/mp4',
    '.doc': 'application/msword',
    '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  }
  return mimeTypes[ext] || 'application/octet-stream'
}

/**
 * Upload file to Supabase Storage
 */
async function uploadFile(localPath, remotePath) {
  try {
    // Read file
    const fileBuffer = fs.readFileSync(localPath)
    const filename = path.basename(localPath)
    const mimeType = getMimeType(filename)

    // Check if file already exists
    const { data: existingFile } = await supabase
      .storage
      .from(BUCKET_NAME)
      .list(path.dirname(remotePath), {
        search: filename
      })

    if (existingFile && existingFile.length > 0) {
      console.log(`   ⏭️  Already exists: ${remotePath}`)
      stats.filesSkipped++
      return { success: true, skipped: true }
    }

    // Upload to Supabase
    const { data, error } = await supabase
      .storage
      .from(BUCKET_NAME)
      .upload(remotePath, fileBuffer, {
        contentType: mimeType,
        upsert: false
      })

    if (error) {
      throw error
    }

    console.log(`   ✅ Uploaded: ${remotePath}`)
    stats.filesUploaded++
    return { success: true, data }

  } catch (error) {
    console.log(`   ❌ Error: ${remotePath} - ${error.message}`)
    stats.errors++
    return { success: false, error: error.message }
  }
}

/**
 * Ensure bucket exists
 */
async function ensureBucketExists() {
  console.log('🪣 Checking if storage bucket exists...')
  
  try {
    // Try to list files in the bucket (this will work if bucket exists)
    const { data, error } = await supabase
      .storage
      .from(BUCKET_NAME)
      .list('', { limit: 1 })

    if (error && error.message.includes('not found')) {
      console.log(`   ⚠️  Bucket "${BUCKET_NAME}" doesn't exist`)
      console.log('   Please create it manually in Supabase Dashboard:')
      console.log('   1. Go to Storage in Supabase Dashboard')
      console.log('   2. Create a new bucket named "uploads"')
      console.log('   3. Make it public')
      console.log('   4. Run this script again')
      return false
    }

    console.log('   ✅ Bucket exists and is accessible')
    return true

  } catch (error) {
    console.error('   ❌ Error checking bucket:', error.message)
    console.log('   Trying to continue anyway...')
    return true // Continue even if check fails
  }
}

/**
 * Main upload function
 */
async function uploadFilesToSupabase() {
  console.log('🚀 Starting File Upload to Supabase Storage...\n')
  console.log('='.repeat(60))

  // Paths
  const zipPath = path.join(__dirname, '..', 'uploads.zip')
  const extractPath = path.join(__dirname, '..', 'uploads_extracted')

  // Check if zip file exists
  if (!fs.existsSync(zipPath)) {
    console.error('❌ uploads.zip not found!')
    console.log('\nExpected location:', zipPath)
    console.log('\nPlease ensure uploads.zip is at:')
    console.log('  c:\\Users\\saile\\Desktop\\fsoooo\\uploads.zip')
    return
  }

  console.log(`✅ Found uploads.zip: ${zipPath}\n`)

  // Extract zip
  const extracted = extractZipFile(zipPath, extractPath)
  if (!extracted) {
    console.error('Failed to extract zip file')
    return
  }

  // Get all files
  console.log('📂 Scanning for files...')
  const uploadsFolderPath = path.join(extractPath, 'uploads')
  
  if (!fs.existsSync(uploadsFolderPath)) {
    console.error('❌ No "uploads" folder found in zip file')
    return
  }

  const allFiles = getAllFiles(uploadsFolderPath)
  console.log(`   Found ${allFiles.length} files\n`)
  stats.filesExtracted = allFiles.length

  // Ensure bucket exists
  const bucketReady = await ensureBucketExists()
  if (!bucketReady) {
    console.error('\n❌ Failed to setup storage bucket')
    console.log('   Please create the bucket manually in Supabase Dashboard')
    return
  }

  // Upload files
  console.log('\n📤 Uploading files to Supabase Storage...\n')

  for (let i = 0; i < allFiles.length; i++) {
    const localPath = allFiles[i]
    
    // Calculate remote path (preserve structure after /uploads/)
    const relativePath = localPath.split('uploads' + path.sep)[1]
    const remotePath = relativePath.replace(/\\/g, '/')

    console.log(`[${i + 1}/${allFiles.length}] ${relativePath}`)

    await uploadFile(localPath, remotePath)

    // Rate limiting
    await new Promise(resolve => setTimeout(resolve, 100))
  }

  // Print summary
  console.log('\n' + '='.repeat(60))
  console.log('📊 Upload Summary')
  console.log('='.repeat(60))
  console.log(`📦 Files extracted: ${stats.filesExtracted}`)
  console.log(`✅ Files uploaded:  ${stats.filesUploaded}`)
  console.log(`⏭️  Files skipped:   ${stats.filesSkipped}`)
  console.log(`❌ Errors:          ${stats.errors}`)
  console.log('='.repeat(60))

  if (stats.filesUploaded > 0) {
    console.log('\n✨ Upload complete!')
    console.log('\n📝 Next Steps:')
    console.log('   1. Verify files in Supabase Dashboard → Storage → uploads')
    console.log('   2. Run: node update-database-urls.js')
    console.log('      (This will update database to use Supabase URLs)')
    console.log('   3. Test images and PDFs on website')
  }

  // Cleanup
  console.log('\n🧹 Cleaning up...')
  try {
    fs.rmSync(extractPath, { recursive: true, force: true })
    console.log('   ✅ Cleaned up temporary files')
  } catch (error) {
    console.log('   ⚠️  Could not clean up temporary files:', error.message)
  }
}

// Run upload
uploadFilesToSupabase().catch(error => {
  console.error('\n❌ Fatal error:', error)
  process.exit(1)
})
