import { createClient } from "npm:@supabase/supabase-js@2.120.0";
import CryptoJS from "https://esm.sh/crypto-js@4.2.0";

const MODEL = "gemini-3.8-flash";
const TIMEOUT_MS = 60_000;
const allowedOrigins = new Set([
  "https://fsoinsider.com", "https://www.fsoinsider.com", "https://fsoinsider.vercel.app",
  "http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:4173",
]);

function headers(origin: string | null) {
  return {
    "Access-Control-Allow-Origin": origin && allowedOrigins.has(origin) ? origin : "https://www.fsoinsider.com",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Content-Type": "application/json",
    "Vary": "Origin",
  };
}
function json(body: unknown, status = 200, origin: string | null = null) {
  return new Response(JSON.stringify(body), { status, headers: headers(origin) });
}
function encryptedKey(key: string) {
  const secret = Deno.env.get("AI_ENCRYPTION_SECRET");
  if (!secret) throw new Error("AI_ENCRYPTION_SECRET is not configured");
  return CryptoJS.AES.encrypt(key, secret).toString();
}
function decryptedKey(value: string) {
  const secret = Deno.env.get("AI_ENCRYPTION_SECRET");
  if (!secret) throw new Error("AI_ENCRYPTION_SECRET is not configured");
  return CryptoJS.AES.decrypt(value, secret).toString(CryptoJS.enc.Utf8);
}
async function gemini(key: string, body: Record<string, unknown>) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${encodeURIComponent(key)}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: controller.signal,
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(payload?.error?.message || `Gemini request failed (${response.status})`);
      (error as Error & { status?: number }).status = response.status;
      throw error;
    }
    return payload;
  } finally { clearTimeout(timer); }
}
function textFrom(payload: any) {
  return (payload?.candidates || []).flatMap((candidate: any) => candidate?.content?.parts || [])
    .map((part: any) => part?.text || "").join("").trim();
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: headers(origin) });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405, origin);
  if (origin && !allowedOrigins.has(origin)) return json({ error: "Origin not allowed" }, 403, origin);

  try {
    const authHeader = req.headers.get("Authorization");
    const token = authHeader?.replace(/^Bearer\s+/i, "");
    const url = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !serviceKey || !token) return json({ error: "Authentication required" }, 401, origin);
    const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data: { user }, error: userError } = await admin.auth.getUser(token);
    if (userError || !user) return json({ error: "Authentication required" }, 401, origin);
    const { data: profile } = await admin.from("profiles").select("role").eq("id", user.id).maybeSingle();
    if (profile?.role !== "admin") return json({ error: "Admin access required" }, 403, origin);

    const body = await req.json();
    const action = body?.action;
    if (action === "status") {
      const { data, error } = await admin.from("ai_settings").select("status,last_verified_at,updated_at,setting_value").eq("setting_key", "gemini_api_key").maybeSingle();
      if (error) throw error;
      return json({ success: true, hasKey: Boolean(data?.setting_value), status: data?.status || "not_configured", lastVerified: data?.last_verified_at, lastUpdated: data?.updated_at }, 200, origin);
    }
    if (action === "verify" || action === "save") {
      let key = typeof body.apiKey === "string" ? body.apiKey.trim() : "";
      if (!key) {
        const { data } = await admin.from("ai_settings").select("setting_value").eq("setting_key", "gemini_api_key").maybeSingle();
        key = data?.setting_value ? decryptedKey(data.setting_value) : "";
      }
      if (!key) return json({ success: false, error: "API_KEY_NOT_CONFIGURED", message: "No Gemini API key was supplied." }, 400, origin);
      // A successful HTTP response authenticates the key. Do not require text.
      const verification = await gemini(key, { contents: [{ role: "user", parts: [{ text: "Reply only: OK" }] }], generationConfig: { maxOutputTokens: 1024, temperature: 0, thinkingConfig: { thinkingLevel: "minimal" } } });
      const now = new Date().toISOString();
      if (action === "save") {
        const { error } = await admin.from("ai_settings").upsert({ setting_key: "gemini_api_key", setting_value: encryptedKey(key), status: "active", context: "admin_explanations", last_verified_at: now, updated_at: now }, { onConflict: "setting_key" });
        if (error) throw error;
      } else if (body.updateStoredStatus !== false) {
        const { error } = await admin.from("ai_settings").update({ status: "active", last_verified_at: now, updated_at: now }).eq("setting_key", "gemini_api_key");
        if (error) throw error;
      }
      return json({ success: true, authenticationVerified: true, generationVerified: Boolean(textFrom(verification)), finishReason: verification?.candidates?.[0]?.finishReason, response: textFrom(verification) || null }, 200, origin);
    }
    if (action === "generate") {
      const { data, error } = await admin.from("ai_settings").select("setting_value,status").eq("setting_key", "gemini_api_key").single();
      if (error || !data?.setting_value) return json({ success: false, error: "API_KEY_NOT_CONFIGURED", message: "Admin Gemini API key is not configured." }, 400, origin);
      if (data.status === "invalid") return json({ success: false, error: "INVALID_API_KEY", message: "The saved Gemini API key is invalid." }, 400, origin);
      const key = decryptedKey(data.setting_value);
      const payload = await gemini(key, { contents: body.contents, generationConfig: body.generationConfig || { maxOutputTokens: 1024, temperature: 0.7 } });
      return json({ success: true, response: textFrom(payload), usageMetadata: payload.usageMetadata, finishReason: payload?.candidates?.[0]?.finishReason }, 200, origin);
    }
    return json({ error: "Unsupported action" }, 400, origin);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Gemini service failed";
    const status = (error as Error & { status?: number }).status;
    if (status === 401 || /API key not valid|API_KEY_INVALID/i.test(message)) return json({ success: false, error: "INVALID_API_KEY", message: "The Gemini API key is invalid or expired." }, 401, origin);
    if (/abort|timeout/i.test(message)) return json({ success: false, error: "SERVICE_UNAVAILABLE", message: "Gemini verification timed out after 60 seconds." }, 504, origin);
    if (status === 429 || /quota|RESOURCE_EXHAUSTED/i.test(message)) return json({ success: false, error: "QUOTA_EXCEEDED", message: "Gemini API quota exceeded." }, 429, origin);
    console.error("admin-gemini error", message);
    return json({ success: false, error: "VERIFICATION_FAILED", message }, 500, origin);
  }
});
