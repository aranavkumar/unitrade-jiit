import { NextRequest, NextResponse } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { isJiitEmail } from "@/lib/supabase/domain";

export async function GET(request: NextRequest) {
  const path = request.nextUrl.searchParams.get("path");
  if (!path || path.includes("..") || path.startsWith("/")) {
    return new NextResponse("Invalid image path", { status: 400 });
  }

  const cookieStore = cookies();
  const response = new NextResponse();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: {
      get(name: string) { return cookieStore.get(name)?.value; },
      set(name: string, value: string, options: CookieOptions) { response.cookies.set({ name, value, ...options }); },
      remove(name: string, options: CookieOptions) { response.cookies.set({ name, value: "", ...options }); },
    } }
  );

  const { data: { user } } = await supabase.auth.getUser();
  if (!user?.email_confirmed_at || !isJiitEmail(user.email)) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const { data, error } = await supabase.storage.from("listing-images").createSignedUrl(path, 600);
  if (error || !data?.signedUrl) return new NextResponse("Image not found", { status: 404 });
  return NextResponse.redirect(data.signedUrl);
}
