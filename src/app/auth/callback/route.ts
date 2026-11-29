import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const requestedNext = searchParams.get("next") || "/";
  const next = requestedNext.startsWith("/") && !requestedNext.startsWith("//") && !requestedNext.includes("\\\\") ? requestedNext : "/";

  if (!code) {
    return NextResponse.redirect(new URL("/login?reason=missing-code", origin));
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      console.error("Supabase auth callback exchange failed:", error.message);
      return NextResponse.redirect(new URL("/login?reason=callback-failed", origin));
    }
    return NextResponse.redirect(new URL(next.startsWith("/") ? next : "/", origin));
  } catch (error) {
    console.error("Supabase auth callback failed:", error);
    return NextResponse.redirect(new URL("/login?reason=callback-failed", origin));
  }
}
