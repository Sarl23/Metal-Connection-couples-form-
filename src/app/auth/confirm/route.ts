import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { getPostAuthPath } from "@/lib/navigation";
import { getProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

// Landing route for Supabase confirmation emails (both PKCE code and token-hash links).
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  const supabase = await createClient();
  let confirmed = false;
  if (code) {
    confirmed = !(await supabase.auth.exchangeCodeForSession(code)).error;
  } else if (tokenHash && type) {
    confirmed = !(await supabase.auth.verifyOtp({ type, token_hash: tokenHash })).error;
  }

  const profile = confirmed ? await getProfile() : null;
  const destination = profile ? getPostAuthPath(profile.role, searchParams.get("next")) : "/login";
  return NextResponse.redirect(new URL(destination, request.url));
}
