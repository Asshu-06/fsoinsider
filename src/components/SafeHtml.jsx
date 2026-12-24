import { useMemo } from 'react'
import DOMPurify from 'dompurify'

/**
 * SafeHtml Component
 * 
 * Safely renders HTML content from the database while:
 * - Sanitizing against XSS attacks
 * - Preserving formatting (paragraphs, lists, tables, etc.)
 * - Making tables responsive
 * - Handling both HTML and plain text content
 */
const SafeHtml = ({ content, className = '' }) => {
  const sanitizedContent = useMemo(() => {
    if (!content) return ''
    
    // If content doesn't contain HTML tags, return as-is
    if (!/<[^>]*>/g.test(content)) {
      return content
    }
    
    // Configure DOMPurify to allow safe HTML elements
    const config = {
      ALLOWED_TAGS: [
        'p', 'br', 'strong', 'em', 'u', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
        'ul', 'ol', 'li', 'blockquote', 'a', 'img', 'table', 'thead', 'tbody',
        'tr', 'th', 'td', 'span', 'div', 'code', 'pre'
      ],
      ALLOWED_ATTR: [
        'href', 'src', 'alt', 'title', 'class', 'id', 'style', 'target',
        'rel', 'width', 'height'
      ],
      ALLOW_DATA_ATTR: false,
      // Remove all event handlers and scripts
      FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed'],
      FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover']
    }
    
    return DOMPurify.sanitize(content, config)
  }, [content])

  if (!sanitizedContent) {
    return null
  }

  return (
    <div 
      className={`safe-html-content prose prose-sm md:prose-base max-w-none ${className}`}
      dangerouslySetInnerHTML={{ __html: sanitizedContent }}
      style={{
        // Ensure tables are responsive
        '--tw-prose-body': 'inherit',
        '--tw-prose-headings': 'inherit'
      }}
    />
  )
}

export default SafeHtml
