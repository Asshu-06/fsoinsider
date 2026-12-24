# Migrate PDFs to Private Storage

## The Issue
The error "This PDF is still in the old public storage location" means your e-book PDFs are in the public `ebooks` bucket and need to be moved to the private `ebook-pdfs` bucket for password protection to work.

## Solution: Run the Migration

### Method 1: Using the Edge Function (Recommended)

The edge function has a built-in migration feature. Run this in your browser console while logged in as admin:

```javascript
// Open: http://localhost:5173/admin
// Open Browser Console (F12)
// Paste and run:

async function migratePDFs() {
  const { data: { session } } = await supabase.auth.getSession();
  
  let page = 0;
  let done = false;
  
  while (!done) {
    console.log(`Migrating page ${page}...`);
    
    const response = await fetch(
      'https://xchkvfqjhwciviceuvxv.supabase.co/functions/v1/protected-ebook-pdf',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`
        },
        body: JSON.stringify({
          action: 'migrate',
          page: page
        })
      }
    );
    
    const result = await response.json();
    console.log('Migration result:', result);
    
    if (result.done) {
      done = true;
      console.log('✅ Migration complete!');
      console.log(`Migrated ${result.migratedFiles} files in ${result.migratedBooks} books`);
      if (result.failedFiles > 0) {
        console.warn(`⚠️ ${result.failedFiles} files failed to migrate`);
      }
    } else {
      page = result.nextPage;
    }
  }
}

migratePDFs();
```

### Method 2: Manual Migration via SQL

If the above doesn't work, manually update the ebook records:

1. **Go to Supabase Dashboard → Storage**
2. **Create `ebook-pdfs` bucket** (if not exists):
   - Click "New bucket"
   - Name: `ebook-pdfs`
   - Public: **OFF** (private)
   - Click "Create bucket"

3. **Upload PDFs to private bucket:**
   - Go to `ebooks` bucket (old public bucket)
   - Download all PDF files
   - Upload them to `ebook-pdfs` bucket

4. **Update database records:**
   ```sql
   -- Update pdf_url to point to new bucket
   UPDATE ebooks 
   SET pdf_url = 'ebook-pdfs/' || split_part(pdf_url, '/', 2)
   WHERE pdf_url LIKE 'ebooks/%';
   
   -- Or if pdf_url is a full URL
   UPDATE ebooks 
   SET pdf_url = 'ebook-pdfs/' || regexp_replace(pdf_url, '.*ebooks/', '')
   WHERE pdf_url LIKE '%ebooks/%';
   ```

## Verify Migration

After migration, check that PDFs work:

1. Go to: http://localhost:5173/my-books
2. Try downloading an e-book
3. Should work without the "old public storage" error

## Troubleshooting

### "ebook-pdfs bucket does not exist"
Create it in Supabase Dashboard → Storage → New Bucket
- Name: `ebook-pdfs`
- Public: OFF
- File size limit: 50MB

### PDFs still showing error
Check the database:
```sql
SELECT id, title, pdf_url FROM ebooks LIMIT 5;
```

The `pdf_url` should start with `ebook-pdfs/` not `ebooks/`

### Migration script fails
You need to be logged in as admin. Check:
```sql
SELECT role FROM profiles WHERE id = auth.uid();
```
Should return 'admin'
