import { createClient } from "npm:@supabase/supabase-js@2.120.0";

const DEFAULT_CONTACT_EMAIL = "kfst986@gmail.com";
const allowedOrigins = new Set([
  "https://fsoinsider.com",
  "https://www.fsoinsider.com",
  "https://fsoinsider.vercel.app",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:4173",
]);
const rateLimit = new Map<string, number[]>();
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const MAX_SUBMISSIONS_PER_WINDOW = 4;

function responseHeaders(origin: string | null) {
  const allowedOrigin = origin && allowedOrigins.has(origin) ? origin : "https://www.fsoinsider.com";
  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}

function json(body: unknown, status = 200, origin: string | null = null) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...responseHeaders(origin), "Content-Type": "application/json" },
  });
}

function cleanText(value: unknown, label: string, maxLength: number, required: boolean): string {
  if (typeof value !== "string") {
    if (required) throw new Error(`${label} is required.`);
    return "";
  }
  const cleaned = value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim();
  if (required && !cleaned) throw new Error(`${label} is required.`);
  if (cleaned.length > maxLength) throw new Error(`${label} must be ${maxLength} characters or fewer.`);
  return cleaned;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]!);
}

function getRequesterKey(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for")?.split(",").map((value) => value.trim()).filter(Boolean);
  return req.headers.get("x-real-ip") || forwarded?.[0] || "unknown";
}

function checkRateLimit(key: string) {
  const now = Date.now();
  const recent = (rateLimit.get(key) || []).filter((timestamp) => now - timestamp < RATE_LIMIT_WINDOW_MS);
  if (recent.length >= MAX_SUBMISSIONS_PER_WINDOW) {
    rateLimit.set(key, recent);
    throw new Error("Too many messages were sent from this connection. Please wait a few minutes and try again.");
  }
  recent.push(now);
  rateLimit.set(key, recent);
  if (rateLimit.size > 1000) {
    for (const [entryKey, timestamps] of rateLimit) {
      if (!timestamps.some((timestamp) => now - timestamp < RATE_LIMIT_WINDOW_MS)) rateLimit.delete(entryKey);
    }
  }
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  const headers = responseHeaders(origin);
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405, origin);
  if (origin && !allowedOrigins.has(origin)) return json({ error: "Origin not allowed." }, 403, origin);

  try {
    let body: Record<string, unknown>;
    try {
      body = await req.json();
    } catch {
      return json({ error: "The submitted message was not valid JSON." }, 400, origin);
    }

    // Quietly accept the honeypot so automated form fillers do not learn the filter.
    if (typeof body.companyWebsite === "string" && body.companyWebsite.trim()) {
      return json({ success: true }, 202, origin);
    }
    checkRateLimit(getRequesterKey(req));

    const name = cleanText(body.name, "Name", 120, true);
    const email = cleanText(body.email, "Email", 254, true);
    const phone = cleanText(body.phone, "Phone", 40, false);
    const subject = cleanText(body.subject, "Subject", 180, true).replace(/[\r\n]+/g, " ");
    const message = cleanText(body.message, "Message", 5000, true);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return json({ error: "Enter a valid email address." }, 400, origin);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    const resendFrom = Deno.env.get("RESEND_FROM");
    if (!supabaseUrl || !serviceRoleKey) {
      return json({ error: "Contact form service is not configured. Please email us directly." }, 503, origin);
    }
    if (!resendApiKey || !resendFrom) {
      return json({ error: "Contact email delivery is not configured yet. Please use the email address shown on this page." }, 503, origin);
    }

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data: settings, error: settingsError } = await admin
      .from("website_settings")
      .select("contact_email")
      .maybeSingle();
    if (settingsError) {
      console.error("Could not load the configured contact recipient.", settingsError.code || "unknown error");
      return json({ error: "Could not determine the contact email address. Please try again later." }, 502, origin);
    }

    const recipient = cleanText(settings?.contact_email || DEFAULT_CONTACT_EMAIL, "Configured contact email", 254, true);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) {
      return json({ error: "The configured contact email address is invalid. Please contact the site administrator." }, 503, origin);
    }

    const description = [
      `Name: ${name}`,
      `Email: ${email}`,
      `Phone: ${phone || "Not provided"}`,
      `Message: ${message}`,
    ].join("\n\n");
    const { error: ticketError } = await admin.from("support_tickets").insert([{
      subject,
      description,
      priority: "medium",
      status: "open",
      user_id: null,
    }]);
    if (ticketError) {
      console.error("Could not save the contact support ticket.", ticketError.code || "unknown error");
      return json({ error: "Could not save your message. Please try again." }, 502, origin);
    }

    const safeName = escapeHtml(name);
    const safeEmail = escapeHtml(email);
    const safePhone = escapeHtml(phone || "Not provided");
    const safeSubject = escapeHtml(subject);
    const safeMessage = escapeHtml(message).replace(/\r?\n/g, "<br>");
    let emailResponse: Response;
    try {
      emailResponse = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          "Content-Type": "application/json",
        },
        signal: AbortSignal.timeout(20_000),
        body: JSON.stringify({
          from: resendFrom,
          to: [recipient],
          reply_to: email,
          subject: `Contact form: ${subject}`,
          text: `New contact form message\n\nName: ${name}\nEmail: ${email}\nPhone: ${phone || "Not provided"}\nSubject: ${subject}\n\nMessage:\n${message}`,
          html: `<h2>New contact form message</h2><p><strong>Name:</strong> ${safeName}<br><strong>Email:</strong> ${safeEmail}<br><strong>Phone:</strong> ${safePhone}<br><strong>Subject:</strong> ${safeSubject}</p><p>${safeMessage}</p>`,
        }),
      });
    } catch (error) {
      console.error("Contact email provider request failed.", error instanceof Error ? error.name : "unknown error");
      return json({ error: "Your message was saved, but email delivery is temporarily unavailable. Please try again or email us directly." }, 502, origin);
    }
    if (!emailResponse.ok) {
      console.error("Contact email provider rejected the message.", emailResponse.status);
      return json({ error: "Your message was saved, but its email could not be delivered. Please try again or email us directly." }, 502, origin);
    }

    return json({ success: true }, 200, origin);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not send your message.";
    const status = message.startsWith("Too many messages") ? 429 : 400;
    return json({ error: message }, status, origin);
  }
});
