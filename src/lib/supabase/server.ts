import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { envConfig, isSupabaseConfigured } from "@/lib/env";

let cachedAdminClient: SupabaseClient | null = null;

/**
 * Returns a privileged Supabase client using SUPABASE_SERVICE_ROLE_KEY.
 * Strictly for server-side Route Handlers and Server Components.
 * Never import this file from client components.
 */
export function getSupabaseAdmin(): SupabaseClient {
  if (!isSupabaseConfigured()) {
    throw new Error("Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.");
  }
  if (!cachedAdminClient) {
    cachedAdminClient = createClient(envConfig.supabaseUrl!, envConfig.supabaseServiceRoleKey!, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }
  return cachedAdminClient;
}
