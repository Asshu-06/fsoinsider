# FSO Insider PDF and Contact Fix Report

**Date:** December 25, 2026  
**Status:** Local implementation complete; production deployment not performed

## Summary

The local FSO Insider code now routes My E-books downloads through an authenticated, short-lived private PDF link, then applies AES-256 protection in a browser worker. Preview generation creates a separate unencrypted PDF. The Contact form now calls a server-side function that stores the submission and emails the configured Contact address.

Updates and Vacancy download code was not changed. No production database, storage, Edge Function, or secrets were modified.

## Changes made

### My E-books downloads

- Removed the former unprotected free-download bypass. Free and paid My E-books downloads now use the protected download flow.
- The protected Edge Function checks the existing access rules, retrieves the stored password through `get_or_create_ebook_password`, and signs the private source PDF for five minutes.
- The RPC call supplies `user_id`, `ebook_id`, and `pdf_index`, so each PDF is addressed separately for each user and ebook.
- A browser worker adds the existing authorized-user footer and encrypts the PDF with AES-256 using `@pdfsmaller/pdf-encrypt`.
- The password is shown after the browser starts the download and remains available in the My E-books page.
- The browser helper checks the PDF header, enforces a 40 MB source limit, and reports actionable errors for expired links, invalid PDFs, unsupported browsers, and encryption failures.

### My E-books previews

- Preview generation copies the allowed pages into a new PDF, adds the footer, validates the output, uploads it to private storage, and returns a signed link that lasts 15 minutes.
- The preview file is not password-encrypted. My Books prefers an explicit `previewUrl` and falls back to the signed `url` already supplied by the preview button.
- Preview generation and AES encryption remain separate paths; Updates and Vacancy do not use the encryption helper.

### Contact form

- The form submits name, email, phone, subject, and message to the `contact-message` Edge Function.
- The function resolves the recipient from `website_settings.contact_email`, matching the address displayed on the Contact page. It uses `kfst986@gmail.com` as the fallback.
- It stores a support ticket and sends an email with the sender’s details. The sender’s email is used as the reply-to address.
- Input validation, HTML escaping, a honeypot, rate limiting, and provider error responses are included. API credentials stay on the server.

## Files and areas changed

The implementation updates `MyBooks.jsx`, `EbookBundleDetail.jsx`, and `Contact.jsx`, adds the browser download helper and encryption worker under `src/utils`, refactors `supabase/functions/protected-ebook-pdf/index.ts`, adds `supabase/functions/contact-message/index.ts`, registers the Contact function in `supabase/config.toml`, and adds the exact `@pdfsmaller/pdf-encrypt@1.2.0` dependency.

The existing local About-page changes were preserved. Gemini/chatbot code was not modified.

## Local validation

- `npm.cmd run build` completed successfully. Vite reported existing PDF.js warnings and warned that some JavaScript chunks exceed 500 KB.
- Targeted ESLint passed for the Contact form and the new browser encryption/download utilities.
- A broader lint run also reported hook-order/dependency and `window.location.href` findings in existing MyBooks and EbookBundleDetail code, outside the new download-helper logic.
- `git diff --check` passed.
- A password-open PDF smoke test could not be run because no local Node executable was available to the test command. Deno and the Supabase CLI were also unavailable, so the Edge Functions were not locally type-checked or invoked.

## Production prerequisites and limits

The changes are local only. The deployed application will continue using its current production code until the Edge Functions and frontend are deployed with authorization.

The Contact function requires the server-side secrets `RESEND_API_KEY` and `RESEND_FROM`. The sender value must be accepted by the Resend account. No secret values were added to frontend code or this report.

The repository contains references to `get_or_create_ebook_password`, but not its SQL definition or a migration defining its uniqueness constraint. The database implementation must preserve uniqueness for the `(user_id, ebook_id, pdf_index)` tuple. Its deployed definition was not inspected or changed.

The protected function checks that `ebook-pdfs` and `ebook-downloads` exist and are private when relevant actions run. Actual production bucket settings were not inspected. Protected downloads also require legacy PDFs to be migrated into the private `ebook-pdfs` bucket; no files were migrated as part of this local work.

A production release should deploy both Edge Functions, configure the Resend secrets, verify the password RPC and private bucket settings, and test a downloaded PDF with its displayed password, an unencrypted preview, and a Contact message end to end.
