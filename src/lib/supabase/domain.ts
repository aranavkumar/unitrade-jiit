// Single source of truth (client + server) for the JIIT email rule.
// The database has its own copy of this same regex enforced via RLS and a
// CHECK constraint (see supabase/migrations/0001_init.sql) — that copy is
// what actually matters for security. This one exists so the UI can give
// instant feedback and so route handlers can short-circuit before hitting
// the database at all.
const ALLOWED_DOMAIN = process.env.NEXT_PUBLIC_ALLOWED_EMAIL_DOMAIN || "mail.jiit.ac.in";
const escapedDomain = ALLOWED_DOMAIN.split(".").join("\\.");
const JIIT_EMAIL_REGEX = new RegExp(`^[a-zA-Z0-9._%+-]+@${escapedDomain}$`, "i");

export function isJiitEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return JIIT_EMAIL_REGEX.test(email.trim());
}

export const ALLOWED_EMAIL_DOMAIN = ALLOWED_DOMAIN;
