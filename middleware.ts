import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const path = request.nextUrl.pathname;
  const isPublic = path === "/login" || path.startsWith("/auth/") || path.startsWith("/_next/") || path === "/favicon.ico";

  if (!url || !anonKey) {
    if (isPublic) return response;
    const login = request.nextUrl.clone();
    login.pathname = "/login";
    login.searchParams.set("setup", "supabase");
    return NextResponse.redirect(login);
  }

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet: {
        name: string;
        value: string;
        options?: Parameters<typeof response.cookies.set>[2];
      }[]) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const { data: { user } } = await supabase.auth.getUser();
  const allowedEmail = process.env.DASHBOARD_ALLOWED_EMAIL?.trim().toLowerCase();

  // Fail closed: an authenticated account is not sufficient without an explicit owner allowlist.
  if (!allowedEmail) {
    if (path.startsWith("/api/")) {
      return NextResponse.json({ error: "Dashboard owner access is not configured." }, { status: 503 });
    }
    if (!isPublic) {
      const login = request.nextUrl.clone();
      login.pathname = "/login";
      login.searchParams.set("setup", "owner");
      return NextResponse.redirect(login);
    }
  }

  if (user && allowedEmail && user.email?.toLowerCase() !== allowedEmail) {
    await supabase.auth.signOut();
    if (!path.startsWith("/api/")) {
      const login = request.nextUrl.clone();
      login.pathname = "/login";
      login.searchParams.set("error", "unauthorized");
      return NextResponse.redirect(login);
    }
    return NextResponse.json({ error: "This account is not authorized for this dashboard." }, { status: 403 });
  }

  if (!user && !isPublic && !path.startsWith("/api/")) {
    const login = request.nextUrl.clone();
    login.pathname = "/login";
    return NextResponse.redirect(login);
  }
  if (user && path === "/login" && allowedEmail && user.email?.toLowerCase() === allowedEmail) {
    const home = request.nextUrl.clone();
    home.pathname = "/";
    home.search = "";
    return NextResponse.redirect(home);
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
