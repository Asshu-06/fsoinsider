import { createClient } from "npm:@supabase/supabase-js@2.120.0";
import CryptoJS from "https://esm.sh/crypto-js@4.2.0";

// No hardcoded model - will be discovered dynamically
const TIMEOUT_MS = 60_000; // 60 seconds as required
const MAX_OUTPUT_TOKENS = 1024; // Sufficient output tokens to avoid MAX_TOKENS on simple verification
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

async function discoverModel(key: string): Promise<{ model: string; version: string } | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000); // 10 second timeout for discovery
  
  try {
    // Try v1 API first (stable)
    const v1Response = await fetch(
      `https://generativelanguage.googleapis.com/v1/models?key=${encodeURIComponent(key)}`,
      { signal: controller.signal }
    );
    
    if (v1Response.ok) {
      const data = await v1Response.json();
      const flashModel = data.models?.find((m: any) => 
        m.name?.includes('flash') && 
        m.supportedGenerationMethods?.includes('generateContent')
      );
      
      if (flashModel) {
        // Extract model name from "models/gemini-1.5-flash" format
        const modelName = flashModel.name.replace('models/', '');
        return { model: modelName, version: 'v1' };
      }
    }
    
    // Try v1beta API as fallback
    const v1betaResponse = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}`,
      { signal: controller.signal }
    );
    
    if (v1betaResponse.ok) {
      const data = await v1betaResponse.json();
      const flashModel = data.models?.find((m: any) => 
        m.name?.includes('flash') && 
        m.supportedGenerationMethods?.includes('generateContent')
      );
      
      if (flashModel) {
        const modelName = flashModel.name.replace('models/', '');
        return { model: modelName, version: 'v1beta' };
      }
    }
    
    return null;
  } catch (error) {
    console.error('Model discovery failed:', error);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function gemini(key: string, model: string, version: string, body: Record<string, unknown>) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/${version}/models/${model}:generateContent?key=${encodeURIComponent(key)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: controller.signal,
      }
    );
    
    const payload = await response.json().catch(() => ({}));
    
    if (!response.ok) {
      const errorMessage = payload?.error?.message || `Gemini request failed (${response.status})`;
      const error = new Error(errorMessage);
      (error as Error & { status?: number }).status = response.status;
      throw error;
    }
    
    return payload;
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      const timeoutError = new Error("Request timed out after 60 seconds");
      (timeoutError as Error & { status?: number }).status = 504;
      throw timeoutError;
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

function textFrom(payload: any) {
  return (payload?.candidates || [])
    .flatMap((candidate: any) => candidate?.content?.parts || [])
    .map((part: any) => part?.text || "")
    .join("")
    .trim();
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

    const body = await req.json();
    const action = body?.action;
    
    // FIXED: Admin-only actions limited to management operations only
    // Students CAN use "generate" action to get AI explanations
    if (["status", "verify", "save"].includes(action)) {
      if (profile?.role !== "admin") {
        return json({ error: "Admin access required for API key management" }, 403, origin);
      }
    }
    
    // "generate" action is available to ALL authenticated users (students + admins)
    
    
    if (action === "status") {
      const { data, error } = await admin
        .from("ai_settings")
        .select("status,last_verified_at,updated_at,setting_value")
        .eq("setting_key", "gemini_api_key")
        .maybeSingle();
      
      if (error) throw error;
      
      return json({
        success: true,
        hasKey: Boolean(data?.setting_value),
        status: data?.status || "not_configured",
        lastVerified: data?.last_verified_at,
        lastUpdated: data?.updated_at,
      }, 200, origin);
    }
    
    if (action === "verify" || action === "save") {
      let key = typeof body.apiKey === "string" ? body.apiKey.trim() : "";
      let previousKey = "";
      let previousModel = "";
      let previousVersion = "";
      
      // If no key provided, fetch from database
      if (!key) {
        const { data } = await admin
          .from("ai_settings")
          .select("setting_value,model_name,api_version")
          .eq("setting_key", "gemini_api_key")
          .maybeSingle();
        key = data?.setting_value ? decryptedKey(data.setting_value) : "";
        previousModel = data?.model_name || "";
        previousVersion = data?.api_version || "";
      } else if (action === "save") {
        // Store previous key and model for rollback on verification failure
        const { data } = await admin
          .from("ai_settings")
          .select("setting_value,model_name,api_version")
          .eq("setting_key", "gemini_api_key")
          .maybeSingle();
        previousKey = data?.setting_value || "";
        previousModel = data?.model_name || "";
        previousVersion = data?.api_version || "";
      }
      
      if (!key) {
        return json({
          success: false,
          error: "API_KEY_NOT_CONFIGURED",
          message: "No Gemini API key was supplied.",
        }, 400, origin);
      }
      
      // Discover available model for this API key
      const modelInfo = await discoverModel(key);
      
      if (!modelInfo) {
        // If discovery failed but save action with previous key, rollback
        if (action === "save" && previousKey) {
          return json({
            success: false,
            error: "MODEL_NOT_AVAILABLE",
            message: "No compatible Gemini Flash model found for this API key. The key may be invalid, expired, or the Gemini API may be temporarily unavailable.",
            preservedPreviousKey: true,
          }, 400, origin);
        }
        
        return json({
          success: false,
          error: "MODEL_NOT_AVAILABLE",
          message: "No compatible Gemini Flash model found for this API key.",
        }, 400, origin);
      }
      
      // Verify the key with discovered model
      let verification;
      let verificationError = null;
      
      try {
        verification = await gemini(key, modelInfo.model, modelInfo.version, {
          contents: [{ role: "user", parts: [{ text: "Reply only: OK" }] }],
          generationConfig: {
            maxOutputTokens: MAX_OUTPUT_TOKENS,
            temperature: 0,
          },
        });
      } catch (error) {
        verificationError = error;
      }
      
      // Handle verification failure
      if (verificationError) {
        const errorMessage = verificationError instanceof Error ? verificationError.message : String(verificationError);
        const errorStatus = (verificationError as Error & { status?: number }).status;
        
        // Determine specific error type
        let errorCode = "VERIFICATION_FAILED";
        let message = errorMessage;
        
        if (errorStatus === 401 || /API key not valid|API_KEY_INVALID/i.test(errorMessage)) {
          errorCode = "INVALID_API_KEY";
          message = "The Gemini API key is invalid or expired.";
        } else if (errorStatus === 429 || /quota|RESOURCE_EXHAUSTED/i.test(errorMessage)) {
          errorCode = "QUOTA_EXCEEDED";
          message = "Gemini API quota exceeded.";
        } else if (errorStatus === 504 || /timeout|timed out/i.test(errorMessage)) {
          errorCode = "SERVICE_UNAVAILABLE";
          message = "Gemini verification timed out after 60 seconds.";
        } else if (/not found|not available|not supported/i.test(errorMessage)) {
          errorCode = "MODEL_NOT_AVAILABLE";
          message = "The discovered Gemini model is not available or not supported for content generation.";
        }
        
        // If saving a new key and it failed, preserve the old key (don't update database)
        if (action === "save" && previousKey) {
          return json({
            success: false,
            error: errorCode,
            message,
            preservedPreviousKey: true,
          }, 400, origin);
        }
        
        return json({
          success: false,
          error: errorCode,
          message,
        }, errorStatus || 400, origin);
      }
      
      const finishReason = verification?.candidates?.[0]?.finishReason;
      const responseText = textFrom(verification);
      
      // Handle MAX_TOKENS: Valid auth but hit token limit (not an auth failure)
      // This is acceptable for verification - the key authenticated successfully
      if (finishReason === "MAX_TOKENS" && !responseText) {
        console.warn("Verification hit MAX_TOKENS, but authentication succeeded");
      }
      
      const now = new Date().toISOString();
      
      if (action === "save") {
        // Atomic save operation with model info
        const { error } = await admin.from("ai_settings").upsert(
          {
            setting_key: "gemini_api_key",
            setting_value: encryptedKey(key),
            status: "active",
            context: "admin_explanations",
            model_name: modelInfo.model,
            api_version: modelInfo.version,
            last_verified_at: now,
            updated_at: now,
          },
          { onConflict: "setting_key" }
        );
        
        if (error) throw error;
      } else if (body.updateStoredStatus !== false) {
        // Verify-only: update status and model info
        const { error } = await admin
          .from("ai_settings")
          .update({
            status: "active",
            model_name: modelInfo.model,
            api_version: modelInfo.version,
            last_verified_at: now,
            updated_at: now,
          })
          .eq("setting_key", "gemini_api_key");
        
        if (error) throw error;
      }
      
      return json({
        success: true,
        authenticationVerified: true,
        generationVerified: Boolean(responseText),
        finishReason,
        response: responseText || null,
        maxTokensReached: finishReason === "MAX_TOKENS",
        modelUsed: modelInfo.model,
        apiVersion: modelInfo.version,
      }, 200, origin);
    }
    
    if (action === "generate") {
      // FIXED: Allow ALL authenticated users (students + admins) to generate explanations
      const { data, error } = await admin
        .from("ai_settings")
        .select("setting_value,status,model_name,api_version")
        .eq("setting_key", "gemini_api_key")
        .single();
      
      if (error || !data?.setting_value) {
        return json({
          success: false,
          error: "API_KEY_NOT_CONFIGURED",
          message: "Admin Gemini API key is not configured.",
        }, 400, origin);
      }
      
      if (data.status === "invalid") {
        return json({
          success: false,
          error: "INVALID_API_KEY",
          message: "The saved Gemini API key is invalid.",
        }, 400, origin);
      }
      
      if (!data.model_name || !data.api_version) {
        return json({
          success: false,
          error: "MODEL_NOT_CONFIGURED",
          message: "Gemini model not configured. Please re-verify the API key in admin settings.",
        }, 400, origin);
      }
      
      const key = decryptedKey(data.setting_value);
      
      const payload = await gemini(key, data.model_name, data.api_version, {
        contents: body.contents,
        generationConfig: body.generationConfig || {
          maxOutputTokens: 1024,
          temperature: 0.7,
        },
      });
      
      return json({
        success: true,
        response: textFrom(payload),
        usageMetadata: payload.usageMetadata,
        finishReason: payload?.candidates?.[0]?.finishReason,
        modelUsed: data.model_name,
      }, 200, origin);
    }
    
    return json({ error: "Unsupported action" }, 400, origin);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Gemini service failed";
    const status = (error as Error & { status?: number }).status;
    
    // Consistent error parsing
    if (status === 401 || /API key not valid|API_KEY_INVALID/i.test(message)) {
      return json({
        success: false,
        error: "INVALID_API_KEY",
        message: "The Gemini API key is invalid or expired.",
      }, 401, origin);
    }
    
    if (status === 504 || /abort|timeout|timed out/i.test(message)) {
      return json({
        success: false,
        error: "SERVICE_UNAVAILABLE",
        message: "Gemini verification timed out after 60 seconds.",
      }, 504, origin);
    }
    
    if (status === 429 || /quota|RESOURCE_EXHAUSTED/i.test(message)) {
      return json({
        success: false,
        error: "QUOTA_EXCEEDED",
        message: "Gemini API quota exceeded.",
      }, 429, origin);
    }
    
    console.error("admin-gemini error", message);
    return json({
      success: false,
      error: "VERIFICATION_FAILED",
      message,
    }, 500, origin);
  }
});
