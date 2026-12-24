# PDF library validation notes

Checked 2026-12-20 while choosing an Edge Function-compatible PDF encryption approach.

- `@pdfsmaller/pdf-encrypt` 1.2.0 publishes AES-256 (PDF V=5/R=6), user/owner passwords, Web Crypto use, and Deno/edge runtime support. It lists `pdf-lib` as a peer dependency. Its README warns that 1.0.x had a PDF-literal-string escaping bug and recommends 1.1.0+; use 1.2.0 or newer.
  - Source: https://www.npmjs.com/package/@pdfsmaller/pdf-encrypt
- `pdf-lib` itself does not create encrypted PDFs, according to the maintainer response in its encryption feature request. It can still be used for page stamping, with a separate encryption library.
  - Source: https://github.com/Hopding/pdf-lib/issues/243
- A `pdfnative` package search result describes Deno support and PDF encryption, but its broader API surface is less familiar; not selected for this existing project.
  - Source: https://www.npmjs.com/package/pdfnative
