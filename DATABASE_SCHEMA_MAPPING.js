/**
 * DATABASE SCHEMA MAPPING
 * 
 * This file documents the ACTUAL column names in the migrated Supabase database
 * compared to what the frontend code expects.
 * 
 * Based on the old Hostinger MariaDB schema that was migrated.
 * Use this as the source of truth when fixing frontend queries.
 */

export const SCHEMA_MAPPING = {
  // BLOGS TABLE
  blogs: {
    actual_columns: [
      'id', 'blog_uuid', 'category_id', 'blog_title', 'blog_slug', 'blog_desc',
      'blog_img', 'blog_meta_description', 'blog_meta_keywords', 'blog_meta_title',
      'created_by', 'updated_by', 'blog_status', 'created_at', 'updated_at'
    ],
    fixes_needed: {
      'title': 'blog_title',
      'slug': 'blog_slug',
      'content': 'blog_desc',
      'description': 'blog_desc',
      'featured_image_url': 'blog_img',
      'published': 'Use (blog_status = 1) instead'
    },
    html_columns: ['blog_desc'],
    image_columns: ['blog_img']
  },

  // EBOOKS TABLE
  ebooks: {
    actual_columns: [
      'id', 'ebook_uuid', 'category_id', 'ebook_title', 'ebook_slug', 'ebook_author',
      'publisher', 'publication_year', 'isbn', 'short_description', 'description',
      'featured_image', 'gallery_images', 'ebook_file', 'pages', 'file_size', 'language',
      'original_price', 'sale_price', 'is_featured', 'is_downloadable', 'ebook_status',
      'meta_description', 'meta_keywords', 'meta_title', 'created_by', 'updated_by',
      'created_at', 'updated_at'
    ],
    fixes_needed: {
      'title': 'ebook_title',
      'slug': 'ebook_slug',
      'author': 'ebook_author',
      'featured_image_url': 'featured_image',
      'pdf_url': 'ebook_file',
      'published': 'Use (ebook_status = 1) OR (ebook_status = 0 AND is_free = 1) for free ebooks'
    },
    html_columns: ['short_description', 'description'],
    image_columns: ['featured_image', 'gallery_images'],
    file_columns: ['ebook_file']
  },

  // Add other tables as discovered...
  courses: {
    actual_columns: [], // Pattern likely: course_title, course_desc, course_status, etc.
    fixes_needed: {},
    html_columns: [],
    image_columns: []
  }
}

/**
 * Helper function to check if a column contains HTML
 */
export function needsSafeHtml(tableName, columnName) {
  const table = SCHEMA_MAPPING[tableName]
  return table && table.html_columns.includes(columnName)
}

/**
 * Helper function to check if a column contains old image paths
 */
export function needsImagePathFix(tableName, columnName) {
  const table = SCHEMA_MAPPING[tableName]
  return table && table.image_columns.includes(columnName)
}

/**
 * Fix old Hostinger image paths to work with current setup
 */
export function fixImagePath(path) {
  if (!path) return ''
  
  // If it's already a full URL, return as-is
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path
  }
  
  // If it starts with 'uploads/', prepend with /
  if (path.startsWith('uploads/')) {
    return `/${path}`
  }
  
  return path
}
