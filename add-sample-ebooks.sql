-- Add Sample Ebooks for Testing Bundle Feature
-- Run this in your Supabase SQL Editor

-- First, make sure we have an ebook category
INSERT INTO ebook_categories (id, name, description, slug)
VALUES 
  ('11111111-1111-1111-1111-111111111111', 'FSO Study Material', 'Food Safety Officer study resources', 'fso-study-material')
ON CONFLICT (id) DO NOTHING;

-- Add sample ebooks
INSERT INTO ebooks (
  id,
  category_id,
  title,
  description,
  short_description,
  original_price,
  sale_price,
  cover_image_url,
  pdf_url,
  file_size,
  pages,
  language,
  published,
  is_free,
  access_permission,
  preview_type,
  preview_pages
) VALUES 
  (
    '22222222-2222-2222-2222-222222222222',
    '11111111-1111-1111-1111-111111111111',
    'FSO Complete Study Guide 2024',
    'Comprehensive study material covering all topics for Food Safety Officer examination. Includes theory, examples, and practice questions.',
    'Complete FSO exam preparation guide',
    599.00,
    499.00,
    'https://via.placeholder.com/400x600/6366f1/ffffff?text=FSO+Guide+2024',
    'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    '15.5 MB',
    350,
    'English',
    true,
    false,
    'read_download',
    'pages',
    '10'
  ),
  (
    '33333333-3333-3333-3333-333333333333',
    '11111111-1111-1111-1111-111111111111',
    'Food Safety Laws & Regulations',
    'Detailed coverage of all food safety laws, FSSAI regulations, and legal frameworks. Essential for FSO exam preparation.',
    'Complete guide to food safety laws',
    449.00,
    349.00,
    'https://via.placeholder.com/400x600/8b5cf6/ffffff?text=Food+Laws',
    'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    '10.2 MB',
    250,
    'English',
    true,
    false,
    'read_download',
    'pages',
    '10'
  ),
  (
    '44444444-4444-4444-4444-444444444444',
    '11111111-1111-1111-1111-111111111111',
    'Food Microbiology Handbook',
    'In-depth coverage of microbiology topics relevant to food safety. Includes diagrams, tables, and practice questions.',
    'Essential microbiology for FSO',
    399.00,
    299.00,
    'https://via.placeholder.com/400x600/ec4899/ffffff?text=Microbiology',
    'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    '12.8 MB',
    280,
    'English',
    true,
    false,
    'read_download',
    'pages',
    '10'
  ),
  (
    '55555555-5555-5555-5555-555555555555',
    '11111111-1111-1111-1111-111111111111',
    'FREE: FSO Quick Revision Notes',
    'Quick revision notes covering key topics. Perfect for last-minute preparation. Available for free!',
    'Free quick revision guide',
    0.00,
    0.00,
    'https://via.placeholder.com/400x600/10b981/ffffff?text=Free+Notes',
    'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    '5.5 MB',
    120,
    'English',
    true,
    true,
    'read_download',
    'pages',
    '20'
  )
ON CONFLICT (id) DO NOTHING;

-- Verify the ebooks were created
SELECT id, title, original_price, sale_price, is_free, published 
FROM ebooks 
ORDER BY created_at DESC;
