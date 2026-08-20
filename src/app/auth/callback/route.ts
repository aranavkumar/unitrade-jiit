import { NextResponse, type NextRequest } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { isJiitEmail } from "@/lib/supabase/domain";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/marketplace";

  if (!code) {
    return NextResponse.redirect(`${origin}/login`);
  }

  const cookieStore = cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value;
        },
        set(name: string, value: string, options: CookieOptions) {
          cookieStore.set({ name, value, ...options });
        },
        remove(name: string, options: CookieOptions) {
          cookieStore.set({ name, value: "", ...options });
        },
      },
    }
  );

  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error || !data.user) {
    return NextResponse.redirect(`${origin}/login?denied=1`);
  }

  const email = data.user.email ?? "";
  const emailVerified = Boolean(
    (data.user as any).email_confirmed_at || (data.user.user_metadata as any)?.email_verified
  );

  if (!emailVerified || !isJiitEmail(email)) {
    await supabase.auth.signOut();
    return NextResponse.redirect(`${origin}/login?denied=1`);
  }

  const { data: existingProfile } = await supabase
    .from("profiles")
    .select("id, onboarding_complete")
    .eq("id", data.user.id)
    .maybeSingle();

  if (!existingProfile) {
    await supabase.from("profiles").insert({
      id: data.user.id,
      email,
      full_name: data.user.user_metadata?.full_name ?? "",
      enrollment_number: "",
      phone_number: "",
      onboarding_complete: false,
    });
    return NextResponse.redirect(`${origin}/onboarding`);
  }

  if (!existingProfile.onboarding_complete) {
    return NextResponse.redirect(`${origin}/onboarding`);
  }

  return NextResponse.redirect(`${origin}${next}`);
}
