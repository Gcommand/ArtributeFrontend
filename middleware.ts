import { NextResponse, type NextRequest } from "next/server";

const PROTECTED_PATHS = [
  "/dashboard",
  "/profile",
  "/projects",
  "/contributions",
  "/impact-reports",
  "/artworks",
  "/sales",
];

const ROLE_RESTRICTED_ROUTES: Record<string, string[]> = {
  "/contributions": ["INDIVIDUAL_BUSINESS", "ADMIN"],
  "/sales": ["ADMIN"],
};

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasToken = request.cookies.has("auth_token");

  const isProtected = PROTECTED_PATHS.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );

  if (isProtected && !hasToken) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isProtected && hasToken) {
    const role = request.cookies.get("auth_role")?.value;
    for (const [route, allowedRoles] of Object.entries(ROLE_RESTRICTED_ROUTES)) {
      if (pathname === route || pathname.startsWith(`${route}/`)) {
        if (role && !allowedRoles.includes(role)) {
          return NextResponse.redirect(new URL("/dashboard", request.url));
        }
      }
    }
  }

  if (pathname === "/login" && hasToken) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/profile/:path*",
    "/projects/:path*",
    "/contributions/:path*",
    "/impact-reports/:path*",
    "/artworks/:path*",
    "/sales/:path*",
    "/login",
  ],
};
