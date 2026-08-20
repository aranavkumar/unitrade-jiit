import { createClient as createSupabaseClient } from "@supabase/supabase-js";

// Service-role client. NEVER import this into anything that runs in the
// browser or that is reachable without an explicit, already-verified admin
// check. Used only for privileged server-only operations (e.g. force-signing
// out a user whose Google OAuth email fails the domain check).
export function createAdminClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}
