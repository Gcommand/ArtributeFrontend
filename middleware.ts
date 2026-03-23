import { NextResponse, type NextRequest } from "next/server";

const PROTECTED_PATHS = [
  "/dashboard",
  "/profile",
  "/projects",
  "/contributions",
  "/impact-reports",
  "/artworks",
  "/sales",
  "/admin",
  "/onboard",
];

const ROLE_RESTRICTED_ROUTES: Record<string, string[]> = {
  "/contributions": ["INDIVIDUAL_BUSINESS", "ADMIN"],
  "/sales": ["ADMIN"],
  "/impact-reports/new": ["CHARITY_SOCIAL_ENTERPRISE", "ADMIN"],
  "/projects/submit": ["CHARITY_SOCIAL_ENTERPRISE", "ADMIN"],
  "/admin": ["ADMIN"],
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
    const onboardingComplete = request.cookies.get("onboarding_complete")?.value;
    if (onboardingComplete === "false" && pathname !== "/onboard") {
      return NextResponse.redirect(new URL("/onboard", request.url));
    }
    if (onboardingComplete !== "false" && pathname === "/onboard") {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }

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
    "/admin/:path*",
    "/onboard/:path*",
    "/login",
  ],
};
