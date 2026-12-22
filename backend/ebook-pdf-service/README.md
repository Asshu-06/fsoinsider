# Protected ebook PDF download service

This service authenticates a Supabase user, verifies ebook download access, watermarks every page with the authenticated user's name and email, encrypts the generated PDF with a fresh random password, emails that password through Resend, and returns a short-lived signed download URL. Passwords are never returned to the client or written to the audit table.

## Edge Function setup

Protected downloads and previews use the Supabase Edge Function at `supabase/functions/protected-ebook-pdf/index.ts`. It applies a fresh AES-256 password to every download, emails the password through Resend, adds `Authorized User: <name> | <registered email>` to each page, and returns a private 15-minute download link only after email delivery succeeds. Passwords are never returned to the client or written to the audit table.

Run `setup.sql` in the Supabase SQL Editor. It creates the private `ebook-pdfs` source bucket and `ebook-downloads` output bucket, limits private source uploads to administrators whose `profiles.role` is `admin`, and creates a service-only audit table. The existing `ebooks` bucket remains available for public covers and gallery images.

From the repository root, deploy with the Supabase CLI: `supabase functions deploy protected-ebook-pdf`. The checked-in `supabase/config.toml` disables platform JWT prevalidation for this one function because anonymous limited previews remain supported. The function validates any supplied session itself and enforces access rules for downloads, full previews, migration, and administrator-only preview of private originals.

Set Edge Function secrets `RESEND_API_KEY` and `RESEND_FROM` (a sender verified in Resend). Supabase supplies `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` in the project runtime. Never place the service-role key or Resend API key in frontend variables.

## Migrating existing PDFs and preserving previews

After applying the SQL and deploying the Edge Function, open the admin ebook manager and choose **Secure Existing PDFs**. Confirm the migration. It copies each PDF referenced by ebook `pdf_urls` or `pdf_url` into private storage, removes obsolete `combined_url` metadata, and updates records. It intentionally retains legacy objects during the batch copy, so shared source files remain available and failed migrations can be retried. If any referenced file fails, final cleanup is skipped. Once every record is verified free of public PDF references, cleanup recursively removes all `.pdf` objects left in the legacy public `ebooks` bucket, including orphaned/combined PDFs; cover and gallery images remain unchanged. Migration runs in small batches and reports failures. New admin uploads go directly to `ebook-pdfs`.

The existing public `ebooks` bucket remains for image assets and is not made private. The old public PDF links are replaced by short-lived generated preview files. Anonymous users keep configured limited previews; authorized ebook/course users keep full online reading, and the current multi-PDF course reader remains supported. The function fails closed when a record still points to the old public bucket.

## Verification checklist

Test with a small multi-page PDF and a real test account after deployment. Verify the watermark on multiple pages, confirm each download produces a different password, and open the PDF using the password delivered to the account's registered email. Test anonymous limited previews, purchased and course-linked full previews, read-only download denial, unauthenticated download denial, public-source fail-closed behavior, Resend failure cleanup, signed-link expiry, rate limiting, and admin-only migration. Runtime email and PDF-reader compatibility cannot be confirmed until the function is deployed in the connected Supabase/Resend project.

The function uses Deno-compatible `pdf-lib` 1.17.1 and `@pdfsmaller/pdf-encrypt` 1.2.0 imports. The latter uses Web Crypto and implements AES-256/PDF revision 6; `pdf-lib` alone does not encrypt PDFs. Source files are limited to 40 MiB. This feature discourages casual sharing but cannot prevent screenshots or a recipient sharing both the PDF and its password.
