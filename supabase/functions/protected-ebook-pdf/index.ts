import { createClient } from "npm:@supabase/supabase-js@2.120.0";
import { PDFDocument, StandardFonts, rgb } from "npm:pdf-lib@1.17.1";
import { encryptPDF } from "npm:@pdfsmaller/pdf-encrypt@1.2.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const SOURCE_BUCKET = "ebook-pdfs";
const LEGACY_BUCKET = "ebooks";
const OUTPUT_BUCKET = "ebook-downloads";
const MAX_SOURCE_BYTES = 40 * 1024 * 1024;
const SIGNED_LINK_SECONDS = 15 * 60;
const MAX_DOWNLOADS_PER_HOUR = 10;
const MIGRATION_BATCH_SIZE = 3;

class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

type PdfFile = { url: string; name: string; bucket?: string; [key: string]: unknown };
type Ebook = {
  id: string;
  title: string;
  pdf_url: string | null;
  pdf_urls: unknown;
  is_free: boolean;
  published: boolean;
  access_permission: string | null;
  preview_pages: number | null;
  preview_type: string | null;
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function parsePdfFiles(ebook: Ebook): PdfFile[] {
  let raw: unknown = ebook.pdf_urls || [];
  if (typeof raw === "string") {
    const rawString = raw;
    try {
      raw = JSON.parse(rawString);
    } catch {
      raw = rawString.startsWith("http") ? [{ url: rawString }] : [];
    }
  }
  const entries = Array.isArray(raw) ? raw : [];
  const files = entries.flatMap((entry, index) => {
    const item = typeof entry === "string" ? { url: entry } : entry;
    if (!item || typeof item !== "object" || typeof item.url !== "string") return [];
    return [{ ...item, name: String(item.name || `PDF ${index + 1}`) } as PdfFile];
  });
  if (!files.length && ebook.pdf_url) return [{ url: ebook.pdf_url, name: "PDF File" }];
  return files;
}

function getObjectLocation(file: PdfFile): { bucket: string; path: string } {
  let value = decodeURIComponent(file.url.trim());
  let bucket = file.bucket || (value.startsWith(`${SOURCE_BUCKET}/`) ? SOURCE_BUCKET : LEGACY_BUCKET);
  if (!value) throw new HttpError(400, "The selected PDF has no storage path.");
  if (/^https?:\/\//i.test(value)) {
    const url = new URL(value);
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    if (url.host.toLowerCase() !== new URL(supabaseUrl).host.toLowerCase()) {
      throw new HttpError(400, "The PDF source is not in this Supabase project.");
    }
    const match = url.pathname.match(/\/storage\/v1\/object\/(?:public|sign|authenticated)\/([^/]+)\/(.+)$/);
    if (!match) throw new HttpError(400, "The selected PDF does not have a supported storage URL.");
    bucket = match[1];
    value = match[2];
  } else if (value.startsWith(`${SOURCE_BUCKET}/`)) {
    bucket = SOURCE_BUCKET;
    value = value.slice(SOURCE_BUCKET.length + 1);
  } else if (value.startsWith(`${LEGACY_BUCKET}/`)) {
    bucket = LEGACY_BUCKET;
    value = value.slice(LEGACY_BUCKET.length + 1);
  }
  const path = value.replace(/^\/+/, "");
  if (!path || path.split("/").some((part) => part === ".." || part === ".")) {
    throw new HttpError(400, "Invalid PDF storage path.");
  }
  return { bucket, path };
}

function safeFilename(value: string): string {
  const name = value.replace(/[^A-Za-z0-9._-]+/g, "_").replace(/^\.+|\.+$/g, "") || "ebook.pdf";
  return name.toLowerCase().endsWith(".pdf") ? name : `${name}.pdf`;
}

// Resolve the display name from the signed-in user's Supabase Auth metadata.
function getAuthorizedName(user: NonNullable<Awaited<ReturnType<typeof getUser>>>): string {
  const metadata = (user.user_metadata || {}) as Record<string, unknown>;
  const candidate = metadata.full_name || metadata.name || metadata.display_name;
  if (typeof candidate === "string" && candidate.trim()) return candidate.trim();
  return user.email?.split("@")[0] || "Guest";
}

// Add a small, centered footer to every page before the PDF is encrypted.
async function addAuthorizedFooter(
  pdfBytes: Uint8Array,
  authorizedName: string,
  authorizedEmail: string,
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.load(pdfBytes, { ignoreEncryption: false });
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const footerText = `FSO Insider | Authorized User : ${authorizedName} | Email : ${authorizedEmail}`;

  for (const page of pdfDoc.getPages()) {
    const { width } = page.getSize();
    const baseSize = 8.5;
    const measuredWidth = font.widthOfTextAtSize(footerText, baseSize);
    const fontSize = measuredWidth > width - 48 ? baseSize * (width - 48) / measuredWidth : baseSize;
    const textWidth = font.widthOfTextAtSize(footerText, fontSize);

    page.drawLine({
      start: { x: 24, y: 28 },
      end: { x: width - 24, y: 28 },
      thickness: 0.6,
      color: rgb(0.55, 0.55, 0.55),
    });
    page.drawText(footerText, {
      x: (width - textWidth) / 2,
      y: 12,
      size: fontSize,
      font,
      color: rgb(0.32, 0.32, 0.32),
    });
  }

  return await pdfDoc.save({ useObjectStreams: false });
}

function randomPassword(length = 20): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%";
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
}

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char]!);
}

async function requirePrivateBucket(admin: ReturnType<typeof createClient>, bucket: string) {
  const { data, error } = await admin.storage.getBucket(bucket);
  if (error || !data || data.public) {
    throw new HttpError(503, `Protected PDF storage is not ready: the ${bucket} bucket must exist and be private.`);
  }
}

async function getUser(req: Request, url: string, anonKey: string) {
  const header = req.headers.get("Authorization") || "";
  const token = header.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token || token === anonKey) return null;
  const client = createClient(url, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user) throw new HttpError(401, "Your session expired. Please sign in again.");
  return data.user;
}

async function userHasEbookAccess(admin: ReturnType<typeof createClient>, ebook: Ebook, userId: string | null) {
  if (ebook.is_free && ebook.published) return true;
  if (!userId) return false;
  const { data: rpcAccess, error: rpcError } = await admin.rpc("user_has_ebook_access", {
    p_user_id: userId,
    p_ebook_id: ebook.id,
  });
  if (!rpcError && Boolean(rpcAccess)) return true;

  const { data: directPurchase } = await admin.from("purchases").select("id")
    .eq("user_id", userId).eq("ebook_id", ebook.id).eq("payment_status", "completed").limit(1).maybeSingle();
  if (directPurchase) return true;

  const { data: links } = await admin.from("course_ebooks").select("course_id").eq("ebook_id", ebook.id);
  const courseIds = (links || []).map((row: { course_id: string }) => row.course_id);
  if (!courseIds.length) return false;
  const { data: coursePurchase } = await admin.from("purchases").select("id")
    .eq("user_id", userId).in("course_id", courseIds).eq("payment_status", "completed").limit(1).maybeSingle();
  return Boolean(coursePurchase);
}

async function getEbook(admin: ReturnType<typeof createClient>, ebookId: string): Promise<Ebook> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(ebookId)) {
    throw new HttpError(400, "Invalid ebook identifier.");
  }
  const { data, error } = await admin.from("ebooks")
    .select("id,title,pdf_url,pdf_urls,is_free,published,access_permission,preview_pages,preview_type")
    .eq("id", ebookId).maybeSingle();
  if (error) throw new HttpError(502, "Could not verify ebook access.");
  if (!data) throw new HttpError(404, "Ebook not found.");
  return data as Ebook;
}

async function getSource(admin: ReturnType<typeof createClient>, file: PdfFile) {
  const location = getObjectLocation(file);
  if (location.bucket !== SOURCE_BUCKET) {
    throw new HttpError(503, "This PDF is still in the old public storage location. An administrator must migrate it before secure access is enabled.");
  }
  const { data, error } = await admin.storage.from(SOURCE_BUCKET).download(location.path);
  if (error || !data) throw new HttpError(502, "Could not read the private ebook PDF.");
  if (data.size > MAX_SOURCE_BYTES) throw new HttpError(413, "This PDF is too large for protected processing (40 MB maximum).");
  const bytes = new Uint8Array(await data.arrayBuffer());
  if (new TextDecoder().decode(bytes.slice(0, 5)) !== "%PDF-") throw new HttpError(422, "The selected source file is not a valid PDF.");
  return { bytes, location };
}

async function signOutput(admin: ReturnType<typeof createClient>, path: string, filename?: string) {
  const { data, error } = await admin.storage.from(OUTPUT_BUCKET)
    .createSignedUrl(path, SIGNED_LINK_SECONDS, filename ? { download: filename } : undefined);
  if (error || !data?.signedUrl) throw new HttpError(502, "Could not create a temporary PDF link.");
  return data.signedUrl;
}

async function signSource(admin: ReturnType<typeof createClient>, location: { bucket: string; path: string }, filename?: string) {
  const { data, error } = await admin.storage.from(location.bucket)
    .createSignedUrl(location.path, SIGNED_LINK_SECONDS, filename ? { download: filename } : undefined);
  if (error || !data?.signedUrl) throw new HttpError(502, "Could not create a temporary free PDF link.");
  return data.signedUrl;
}

async function sendPasswordEmail(email: string, name: string, title: string, filename: string, password: string) {
  const apiKey = Deno.env.get("RESEND_API_KEY");
  const from = Deno.env.get("RESEND_FROM");
  if (!apiKey || !from) throw new HttpError(503, "Password email delivery is not configured.");
  const safeName = escapeHtml(name);
  const safeTitle = escapeHtml(title);
  const safeFilename = escapeHtml(filename);
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(20_000),
    body: JSON.stringify({
      from,
      to: [email],
      subject: `Your password for ${title}`,
      text: `Hello ${name},\n\nYour protected PDF is ready.\nBook: ${title}\nFile: ${filename}\n\nPDF password: ${password}\n\nEnter this password when your PDF reader asks to open the file. No account watermark is added to the PDF.`,
      html: `<p>Hello ${safeName},</p><p>Your protected PDF is ready.</p><p><strong>Book:</strong> ${safeTitle}<br><strong>File:</strong> ${safeFilename}</p><p><strong>PDF password:</strong> <code>${password}</code></p><p>Enter this password when your PDF reader asks to open the file. No account watermark is added to the PDF.</p>`,
    }),
  });
  if (!response.ok) throw new HttpError(502, "Could not email the PDF password. No download link was issued.");
}

async function cleanupExpired(admin: ReturnType<typeof createClient>) {
  const { data: rows } = await admin.from("ebook_pdf_downloads")
    .select("id,output_object_path")
    .lte("expires_at", new Date().toISOString())
    .not("output_object_path", "is", null)
    .limit(20);
  for (const row of rows || []) {
    if (!row.output_object_path) continue;
    await admin.storage.from(OUTPUT_BUCKET).remove([row.output_object_path]);
    await admin.from("ebook_pdf_downloads").update({ output_object_path: null }).eq("id", row.id);
  }
}

async function checkDownloadLimit(admin: ReturnType<typeof createClient>, userId: string) {
  const cutoff = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { data: recentDownloads, error } = await admin.from("ebook_pdf_downloads")
    .select("id")
    .eq("user_id", userId)
    .eq("delivery_type", "download")
    .gte("created_at", cutoff)
    .limit(MAX_DOWNLOADS_PER_HOUR + 1);
  if (error) {
    console.error("Download limit query failed.", { code: error.code, message: error.message, details: error.details, hint: error.hint });
    throw new HttpError(502, "Could not verify the download limit.");
  }
  if ((recentDownloads || []).length >= MAX_DOWNLOADS_PER_HOUR) throw new HttpError(429, "Download limit reached. Please try again later.");
}

async function hashPreviewRequester(req: Request) {
  const forwarded = req.headers.get("x-forwarded-for")?.split(",").map((value) => value.trim()).filter(Boolean);
  const requester = req.headers.get("x-real-ip") || forwarded?.at(-1) || "unknown";
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(requester));
  return Array.from(new Uint8Array(digest), (value) => value.toString(16).padStart(2, "0")).join("");
}

async function checkPreviewLimit(admin: ReturnType<typeof createClient>, userId: string | null, requestHash: string) {
  const cutoff = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  let query = admin.from("ebook_pdf_downloads").select("id")
    .eq("delivery_type", "preview").gte("created_at", cutoff)
    .limit(61);
  query = userId ? query.eq("user_id", userId) : query.eq("request_hash", requestHash);
  const { data: recentPreviews, error } = await query;
  if (error) {
    console.error("Preview limit query failed.", { code: error.code, message: error.message, details: error.details, hint: error.hint });
    throw new HttpError(502, "Could not verify the preview limit.");
  }
  if ((recentPreviews || []).length >= 60) throw new HttpError(429, "Preview limit reached. Please try again later.");
}

async function handlePreview(admin: ReturnType<typeof createClient>, ebook: Ebook, file: PdfFile, pdfIndex: number, userId: string | null, authorizedName: string, email: string, requestHash: string) {
  if (!ebook.published && !await userHasEbookAccess(admin, ebook, userId)) {
    throw new HttpError(404, "Ebook not found.");
  }
  await checkPreviewLimit(admin, userId, requestHash);
  const hasFullAccess = await userHasEbookAccess(admin, ebook, userId);
  const { bytes } = await getSource(admin, file);
  let previewBytes: Uint8Array;
  try {
    // Preview output is always a newly-created, unencrypted PDF. Allow
    // pdf-lib to read source PDFs that only carry owner-level restrictions so
    // previews never prompt the visitor for a password.
    const input = await PDFDocument.load(bytes, { ignoreEncryption: true });
    const totalPages = input.getPageCount();
    if (!totalPages) throw new HttpError(422, "This PDF contains no pages.");
    const limit = hasFullAccess || !(ebook.preview_pages && ebook.preview_pages > 0)
      ? totalPages
      : ebook.preview_type === "percentage"
        ? Math.max(1, Math.floor((ebook.preview_pages / 100) * totalPages))
        : Math.min(ebook.preview_pages, totalPages);
    const output = await PDFDocument.create();
    const pages = await output.copyPages(input, Array.from({ length: limit }, (_, index) => index));
    pages.forEach((page) => output.addPage(page));
    previewBytes = await output.save({ useObjectStreams: false });
    previewBytes = await addAuthorizedFooter(previewBytes, authorizedName || "Guest", email || "Not available");
    const outputPath = `previews/${userId || "anonymous"}/${crypto.randomUUID()}.pdf`;
    const { error: uploadError } = await admin.storage.from(OUTPUT_BUCKET).upload(outputPath, previewBytes, {
      contentType: "application/pdf", cacheControl: "900", upsert: false,
    });
    if (uploadError) throw new HttpError(502, "Could not prepare this ebook preview.");
    const expiresAt = new Date(Date.now() + SIGNED_LINK_SECONDS * 1000).toISOString();
    const { error: auditError } = await admin.from("ebook_pdf_downloads").insert({
      user_id: userId,
      ebook_id: ebook.id,
      pdf_index: pdfIndex,
      output_object_path: outputPath,
      email: userId && email ? email : null,
      delivery_type: "preview",
      request_hash: requestHash,
      expires_at: expiresAt,
    });
    if (auditError) {
      await admin.storage.from(OUTPUT_BUCKET).remove([outputPath]);
      throw new HttpError(502, "Could not securely record the ebook preview.");
    }
    return { previewUrl: await signOutput(admin, outputPath), fileName: file.name, expiresAt, pageCount: limit, originalPageCount: totalPages };
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(422, "Could not prepare this PDF preview. The source may be malformed or password protected.");
  }
}

async function handleDownload(admin: ReturnType<typeof createClient>, ebook: Ebook, file: PdfFile, user: NonNullable<Awaited<ReturnType<typeof getUser>>>, customPassword?: string) {
  if (ebook.access_permission !== "read_download") {
    throw new HttpError(403, "Download is not available for this ebook. It is read-only.");
  }
  if (!await userHasEbookAccess(admin, ebook, user.id)) {
    throw new HttpError(403, "You do not have download access to this ebook.");
  }
  const email = user.email;
  if (!email) throw new HttpError(403, "A registered email address is required to receive the PDF password.");
  await checkDownloadLimit(admin, user.id);
  const { bytes } = await getSource(admin, file);
  const authorizedName = getAuthorizedName(user);
  let footerBytes = bytes;
  try {
    footerBytes = await addAuthorizedFooter(bytes, authorizedName, email);
  } catch (error) {
    // Some valid PDFs contain structures pdf-lib cannot rewrite. Do not block
    // a purchased download when the optional footer cannot be added; the PDF
    // is still protected by the encryption step below.
    console.warn("Could not add authorization footer; continuing without footer.", error instanceof Error ? error.message : "unknown error");
  }
  
  // Use custom password from database if provided, otherwise generate random one
  const password = typeof customPassword === "string" && customPassword.length > 0
    ? customPassword
    : randomPassword();
  
  let encrypted: Uint8Array;
  try {
    encrypted = await encryptPDF(footerBytes, password, {
      algorithm: "AES-256",
      ownerPassword: randomPassword(48),
      allowPrinting: true,
    });
  } catch (error) {
    const encryptionError = error as Error & { code?: string };
    console.error("PDF encryption failed.", {
      name: encryptionError.name,
      code: encryptionError.code,
      message: encryptionError.message || "unknown error",
    });
    if (encryptionError.code === "ALREADY_ENCRYPTED") {
      throw new HttpError(422, "This source PDF is already password-protected. Ask an administrator to replace it with an unlocked original; download protection is applied automatically.");
    }
    throw new HttpError(422, "Could not encrypt the PDF.");
  }
  const filename = safeFilename(file.name);
  const outputPath = `downloads/${user.id}/${crypto.randomUUID()}/${filename}`;
  const { error: uploadError } = await admin.storage.from(OUTPUT_BUCKET).upload(outputPath, encrypted, {
    contentType: "application/pdf", cacheControl: String(SIGNED_LINK_SECONDS), upsert: false,
  });
  if (uploadError) throw new HttpError(502, "Could not save the protected PDF temporarily.");

  const expiresAt = new Date(Date.now() + SIGNED_LINK_SECONDS * 1000).toISOString();
  const { data: audit, error: auditError } = await admin.from("ebook_pdf_downloads").insert({
    user_id: user.id,
    ebook_id: ebook.id,
    pdf_index: Number(file.index ?? 0),
    output_object_path: outputPath,
    email,
    delivery_type: "download",
    expires_at: expiresAt,
  }).select("id").single();
  if (auditError || !audit) {
    await admin.storage.from(OUTPUT_BUCKET).remove([outputPath]);
    throw new HttpError(502, "Could not securely record this download.");
  }

  try {
    const downloadUrl = await signOutput(admin, outputPath, filename);
    // Password email disabled - user gets password in UI
    // await sendPasswordEmail(email, displayName, ebook.title || "your ebook", filename, password);
    return { downloadUrl, fileName: filename, passwordSentTo: email, expiresAt };
  } catch (error) {
    await admin.storage.from(OUTPUT_BUCKET).remove([outputPath]);
    await admin.from("ebook_pdf_downloads").update({ output_object_path: null }).eq("id", audit.id);
    throw error;
  }
}

async function isAdmin(admin: ReturnType<typeof createClient>, userId: string) {
  const { data, error } = await admin.from("profiles").select("role").eq("id", userId).maybeSingle();
  if (error || data?.role !== "admin") throw new HttpError(403, "Administrator access is required for this action.");
}

async function createAdminPreview(admin: ReturnType<typeof createClient>, userId: string, ebookId: string) {
  await isAdmin(admin, userId);
  const ebook = await getEbook(admin, ebookId);
  const file = parsePdfFiles(ebook)[0];
  if (!file) throw new HttpError(404, "PDF file not found.");
  const location = getObjectLocation(file);
  if (location.bucket !== SOURCE_BUCKET) {
    throw new HttpError(409, "This PDF is not in private storage yet. Complete the legacy migration first.");
  }
  const { data, error } = await admin.storage.from(SOURCE_BUCKET)
    .createSignedUrl(location.path, SIGNED_LINK_SECONDS, { download: false });
  if (error || !data?.signedUrl) throw new HttpError(502, "Could not create a secure administrator preview.");
  return { previewUrl: data.signedUrl, expiresIn: SIGNED_LINK_SECONDS };
}

async function migrateLegacyPdfs(admin: ReturnType<typeof createClient>, userId: string, page: number) {
  await isAdmin(admin, userId);
  const start = Math.max(0, page) * MIGRATION_BATCH_SIZE;
  const { data: ebooks, error } = await admin.from("ebooks")
    .select("id,pdf_url,pdf_urls").order("id").range(start, start + MIGRATION_BATCH_SIZE - 1);
  if (error) throw new HttpError(502, "Could not load ebook records for migration.");
  let migratedFiles = 0;
  let migratedBooks = 0;
  let failedFiles = 0;

  for (const row of ebooks || []) {
    const ebook = row as Pick<Ebook, "pdf_url" | "pdf_urls"> & { id: string };
    let pdfs: unknown = ebook.pdf_urls || [];
    if (typeof pdfs === "string") {
      try { pdfs = JSON.parse(pdfs); } catch { pdfs = []; }
    }
    let files: PdfFile[] = Array.isArray(pdfs)
      ? (pdfs as unknown[]).flatMap((item, index) => {
        const value = typeof item === "string" ? { url: item } : item;
        return value && typeof value === "object" && typeof (value as PdfFile).url === "string"
          ? [{ ...(value as PdfFile), name: String((value as PdfFile).name || `PDF ${index + 1}`) }]
          : [];
      })
      : [];
    if (!files.length && ebook.pdf_url) files = [{ url: ebook.pdf_url, name: "PDF File" }];
    if (!files.length) continue;

    let changed = false;
    let hadCombinedLinks = false;
    files = files.map((file) => {
      if (!file.combined_url) return file;
      hadCombinedLinks = true;
      const { combined_url: _combinedUrl, ...safeFile } = file;
      return safeFile;
    });
    if (hadCombinedLinks) {
      const { error: cleanError } = await admin.from("ebooks").update({
        pdf_urls: files,
        pdf_url: files[0]?.url || null,
      }).eq("id", ebook.id);
      if (cleanError) {
        failedFiles++;
        continue;
      }
      changed = true;
    }
    const privatePathByLegacyPath = new Map<string, string>();
    for (let index = 0; index < files.length; index++) {
      const file = files[index];
      let location: { bucket: string; path: string };
      try { location = getObjectLocation(file); } catch { failedFiles++; continue; }
      if (location.bucket === SOURCE_BUCKET) {
        files[index] = { ...file, bucket: SOURCE_BUCKET, url: location.path };
        continue;
      }
      if (location.bucket !== LEGACY_BUCKET) { failedFiles++; continue; }
      const legacyKey = `${location.bucket}/${location.path}`;
      const reusedPrivatePath = privatePathByLegacyPath.get(legacyKey);
      if (reusedPrivatePath) {
        const previousFiles = [...files];
        files[index] = { ...file, url: reusedPrivatePath, bucket: SOURCE_BUCKET };
        const { error: updateError } = await admin.from("ebooks").update({
          pdf_urls: files,
          pdf_url: files[0]?.url || null,
        }).eq("id", ebook.id);
        if (updateError) {
          files = previousFiles;
          failedFiles++;
        } else {
          changed = true;
        }
        continue;
      }
      try {
        const { data: source, error: downloadError } = await admin.storage.from(LEGACY_BUCKET).download(location.path);
        if (downloadError || !source) throw new Error("source unavailable");
        if (source.size > MAX_SOURCE_BYTES) throw new Error("source too large");
        const outputPath = `${ebook.id}/${crypto.randomUUID()}-${safeFilename(file.name)}`;
        const { error: uploadError } = await admin.storage.from(SOURCE_BUCKET).upload(outputPath, source, {
          contentType: "application/pdf", cacheControl: "3600", upsert: false,
        });
        if (uploadError) throw new Error("private copy failed");
        files[index] = { ...file, url: outputPath, bucket: SOURCE_BUCKET };
        const { error: updateError } = await admin.from("ebooks").update({
          pdf_urls: files,
          pdf_url: files[0]?.url || null,
        }).eq("id", ebook.id);
        if (updateError) {
          await admin.storage.from(SOURCE_BUCKET).remove([outputPath]);
          throw new Error("ebook record update failed");
        }
        privatePathByLegacyPath.set(legacyKey, outputPath);
        migratedFiles++;
        changed = true;
      } catch {
        failedFiles++;
      }
    }
    if (changed) {
      migratedBooks++;
    }
  }
  return {
    migratedFiles,
    migratedBooks,
    failedFiles,
    nextPage: (ebooks || []).length === MIGRATION_BATCH_SIZE ? page + 1 : null,
    done: (ebooks || []).length < MIGRATION_BATCH_SIZE,
  };
}

async function cleanupLegacyPublicPdfs(admin: ReturnType<typeof createClient>, userId: string) {
  await isAdmin(admin, userId);
  const pageSize = 500;
  let offset = 0;
  while (true) {
    const { data: rows, error } = await admin.from("ebooks").select("id,pdf_url,pdf_urls")
      .range(offset, offset + pageSize - 1);
    if (error) throw new HttpError(502, "Could not verify that all ebook records were migrated.");
    for (const row of rows || []) {
      const ebook = row as Pick<Ebook, "pdf_url" | "pdf_urls">;
      const files = parsePdfFiles(ebook as Ebook);
      let rawFiles: unknown = ebook.pdf_urls;
      if (typeof rawFiles === "string") {
        try { rawFiles = JSON.parse(rawFiles); } catch { rawFiles = []; }
      }
      const combinedUrls = Array.isArray(rawFiles)
        ? rawFiles.flatMap((entry) => entry && typeof entry === "object" && typeof (entry as Record<string, unknown>).combined_url === "string"
          ? [(entry as Record<string, string>).combined_url]
          : [])
        : [];
      const urls = [...files.map((file) => file.url), ...combinedUrls, ...(ebook.pdf_url ? [ebook.pdf_url] : [])];
      for (const url of new Set(urls)) {
        try {
          if (getObjectLocation({ url, name: "source.pdf" }).bucket === LEGACY_BUCKET) {
            throw new HttpError(409, "Some ebook records still reference public PDFs. Finish or retry migration before cleanup.");
          }
        } catch (error) {
          if (error instanceof HttpError) throw error;
          throw new HttpError(409, "Some ebook PDF references could not be verified. No public files were deleted.");
        }
      }
    }
    if ((rows || []).length < pageSize) break;
    offset += pageSize;
  }

  const folders = [""];
  const seenFolders = new Set<string>();
  const publicPdfPaths: string[] = [];
  while (folders.length) {
    const folder = folders.pop()!;
    if (seenFolders.has(folder)) continue;
    seenFolders.add(folder);
    let offsetInFolder = 0;
    while (true) {
      const { data: objects, error } = await admin.storage.from(LEGACY_BUCKET).list(folder, {
        limit: 1000,
        offset: offsetInFolder,
        sortBy: { column: "name", order: "asc" },
      });
      if (error) throw new HttpError(502, "Could not inspect the legacy public ebook bucket. No files were deleted.");
      for (const object of objects || []) {
        const objectPath = folder ? `${folder}/${object.name}` : object.name;
        if (!object.id && !object.metadata) folders.push(objectPath);
        else if (object.name.toLowerCase().endsWith(".pdf")) publicPdfPaths.push(objectPath);
      }
      if ((objects || []).length < 1000) break;
      offsetInFolder += 1000;
    }
  }

  let removedFiles = 0;
  for (let index = 0; index < publicPdfPaths.length; index += 100) {
    const batch = publicPdfPaths.slice(index, index + 100);
    const { error } = await admin.storage.from(LEGACY_BUCKET).remove(batch);
    if (error) throw new HttpError(502, "Could not remove all residual public ebook PDFs. Review the public bucket before enabling protected downloads.");
    removedFiles += batch.length;
  }
  return { removedFiles };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !anonKey || !serviceKey) throw new HttpError(503, "Supabase function secrets are not configured.");
    const admin = createClient(supabaseUrl, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
    await requirePrivateBucket(admin, SOURCE_BUCKET);
    await requirePrivateBucket(admin, OUTPUT_BUCKET);
    const body = await req.json().catch(() => ({}));
    const action = body.action || "download";
    let user: Awaited<ReturnType<typeof getUser>> = null;
    try {
      user = await getUser(req, supabaseUrl, anonKey);
    } catch (error) {
      // Preview is public: an expired or malformed session must not prevent a guest preview.
      if (action !== "preview") throw error;
    }

    if (action === "migrate") {
      if (!user) throw new HttpError(401, "Sign in as an administrator to migrate existing PDFs.");
      const result = await migrateLegacyPdfs(admin, user.id, Number.isInteger(body.page) ? body.page : 0);
      return json(result);
    }
    if (action === "cleanup-legacy-pdfs") {
      if (!user) throw new HttpError(401, "Sign in as an administrator to clean up legacy PDFs.");
      const result = await cleanupLegacyPublicPdfs(admin, user.id);
      return json(result);
    }
    if (action === "admin-preview") {
      if (!user) throw new HttpError(401, "Sign in as an administrator to preview this PDF.");
      const result = await createAdminPreview(admin, user.id, String(body.ebookId || ""));
      return json(result);
    }

    const ebookId = String(body.ebookId || "");
    const pdfIndex = Number(body.pdfIndex);
    if (!Number.isInteger(pdfIndex) || pdfIndex < 0) throw new HttpError(400, "Invalid PDF index.");
    const ebook = await getEbook(admin, ebookId);
    const files = parsePdfFiles(ebook);
    const file = files[pdfIndex];
    if (!file) throw new HttpError(404, "PDF file not found.");
    (file as PdfFile & { index: number }).index = pdfIndex;

    await cleanupExpired(admin);
    if (action === "preview") {
      const result = await handlePreview(
        admin,
        ebook,
        file,
        pdfIndex,
        user?.id || null,
        user ? getAuthorizedName(user) : "Guest",
        user?.email || "",
        await hashPreviewRequester(req),
      );
      return json(result);
    }
    if (action === "free-download") {
      if (!ebook.is_free || !ebook.published) throw new HttpError(403, "This free PDF is not available for download.");
      const { location } = await getSource(admin, file);
      return json({ downloadUrl: await signSource(admin, location, safeFilename(file.name)), fileName: safeFilename(file.name), expiresAt: new Date(Date.now() + SIGNED_LINK_SECONDS * 1000).toISOString() });
    }
    if (action !== "download") throw new HttpError(400, "Unsupported request.");
    if (!user) throw new HttpError(401, "Please sign in to download this PDF.");
    
    // Get custom password from database if provided
    let customPassword: string | undefined;
    if (body.useStoredPassword) {
      const { data: passwordData } = await admin.rpc('get_or_create_ebook_password', {
        p_user_id: user.id,
        p_ebook_id: ebookId,
        p_pdf_index: pdfIndex
      });
      if (passwordData) {
        customPassword = passwordData;
      }
    }
    
    const result = await handleDownload(admin, ebook, file, user, customPassword);
    return json(result);
  } catch (error) {
    if (error instanceof HttpError) return json({ error: error.message }, error.status);
    console.error("Protected ebook PDF operation failed.", error instanceof Error ? error.message : "unknown error");
    return json({ error: "Could not prepare this PDF. Please try again later." }, 500);
  }
});
