-- Add pdf_urls column to ebooks table to support multiple PDFs
-- This will coexist with pdf_url for backward compatibility

-- Add the new column for multiple PDFs
ALTER TABLE ebooks 
ADD COLUMN IF NOT EXISTS pdf_urls JSONB DEFAULT '[]'::jsonb;

-- Migrate existing pdf_url data to pdf_urls array format
-- Only for ebooks that have a pdf_url but empty pdf_urls
UPDATE ebooks 
SET pdf_urls = jsonb_build_array(
  jsonb_build_object(
    'url', pdf_url,
    'name', 'PDF File',
    'size', ''
  )
)
WHERE pdf_url IS NOT NULL 
  AND pdf_url != '' 
  AND (pdf_urls IS NULL OR pdf_urls = '[]'::jsonb);

-- Add comment to the column
COMMENT ON COLUMN ebooks.pdf_urls IS 'Array of PDF files for the ebook in JSONB format: [{url: string, name: string, size: string}]';

-- Create an index on pdf_urls for better query performance
CREATE INDEX IF NOT EXISTS idx_ebooks_pdf_urls ON ebooks USING GIN (pdf_urls);

-- Note: We're keeping pdf_url for backward compatibility
-- New ebooks will use pdf_urls (array), but old ones will still work with pdf_url
