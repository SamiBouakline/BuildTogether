import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let browserClient: SupabaseClient | null = null;
let initializationError: string | null = null;

export function getSupabaseBrowserClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || !key) return null;
  if (browserClient) return browserClient;
  if (initializationError) return null;

  try {
    const parsedUrl = new URL(url);
    if (parsedUrl.protocol !== "https:" && parsedUrl.hostname !== "localhost" && parsedUrl.hostname !== "127.0.0.1") {
      throw new Error("The Supabase URL must use HTTPS (or localhost for local development).");
    }
    if (!key.startsWith("sb_publishable_") && !key.startsWith("eyJ")) {
      throw new Error("The Supabase key does not look like a publishable key or legacy anon key. Copy the publishable key from Supabase Project Settings → API.");
    }

    browserClient = createClient(url, key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: "pkce"
      }
    });
    return browserClient;
  } catch (error) {
    initializationError = error instanceof Error ? error.message : "Supabase could not be initialized. Check your project URL and publishable key.";
    console.error("[BuildTogether] Supabase initialization failed:", error);
    return null;
  }
}

export function getSupabaseBrowserClientError(): string | null {
  return initializationError;
}
