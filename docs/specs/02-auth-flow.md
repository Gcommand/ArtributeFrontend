# 02 -- Authentication Flow

## Overview

Passwordless OTP-based auth. Backend generates and validates OTPs; returns a JWT on success. Frontend stores the JWT and sends it with every API request.

## Login Sequence

```
1. User enters email/phone on /login page
2. Frontend calls POST /auth/send-otp { identifier }
3. Backend generates OTP, stores it, returns { message, expiresInSeconds }
4. Frontend shows OTP input field + countdown
5. User enters 6-digit OTP
6. Frontend calls POST /auth/verify-otp { identifier, otp }
7. Backend validates OTP:
   - If valid: marks OTP as used, finds/creates user, returns { token, user }
   - If invalid/expired: returns 400 error
8. Frontend stores token + user, sets auth cookie, redirects to /dashboard
```

## Token Storage

| Storage | Key | Value | Purpose |
|---------|-----|-------|---------|
| `localStorage` | `auth_token` | JWT string | Used by `apiFetch` to attach `Authorization` header |
| `localStorage` | `auth_user` | JSON stringified `AuthUser` | Used by `AuthContext` to hydrate user on page load without an API call |
| Cookie | `auth_token` | `"1"` (presence flag only) | Read by Next.js Edge middleware (cannot read localStorage) |

Cookie properties:
- `path: /`
- `sameSite: lax`
- `maxAge: 86400` (24 hours, matches JWT expiry)
- Not httpOnly (needs JS read for middleware workaround)

## AuthUser Type

The user object stored in context and localStorage after login:

```typescript
interface AuthUser {
  id: string;         // UUID
  name: string;
  email: string;
  role: UserRole;     // Frontend role format: "Artist" | "Individual/Business" | ...
}
```

Note: backend returns `role` as `BackendRole` (e.g. `"INDIVIDUAL_BUSINESS"`). The `login()` function converts it to frontend `UserRole` format using `toFrontendRole()` before storing.

## AuthContext Provider API

```typescript
interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;     // shorthand for user !== null
  isLoading: boolean;           // true during initial hydration from localStorage
  login: (token: string, backendUser: BackendUserSummary) => void;
  logout: () => void;
}

function useAuth(): AuthContextValue
```

### `login(token, backendUser)`

1. Convert `backendUser.role` to frontend role via `toFrontendRole()`
2. Build `AuthUser` object
3. Save `auth_token` to localStorage
4. Save `auth_user` (JSON) to localStorage
5. Set `auth_token` cookie = `"1"`
6. Update context state

### `logout()`

1. Remove `auth_token` from localStorage
2. Remove `auth_user` from localStorage
3. Delete `auth_token` cookie
4. Clear React Query cache (`queryClient.clear()`)
5. Set context user/token to null
6. Redirect to `/login`

### Hydration (on mount)

1. Check localStorage for `auth_token` and `auth_user`
2. If both exist: parse user, set context state, set `isLoading = false`
3. If missing: set null, set `isLoading = false`
4. No API call during hydration (user data is cached locally)

## Route Protection

### Next.js Middleware (`middleware.ts` at project root)

Runs on the Edge runtime before page rendering.

Protected path pattern:
```
/dashboard, /profile, /projects, /contributions, /impact-reports
```

Logic:
```
if request path matches protected pattern:
  if cookie "auth_token" is missing:
    redirect to /login?redirect={original_path}
  else:
    continue

if request path is /login:
  if cookie "auth_token" exists:
    redirect to /dashboard   (already logged in)
  else:
    continue
```

Matcher config:
```typescript
export const config = {
  matcher: [
    '/dashboard/:path*',
    '/profile/:path*',
    '/projects/:path*',
    '/contributions/:path*',
    '/impact-reports/:path*',
    '/login',
  ],
};
```

### Client-side Guard

The `AuthProvider` wrapping the dashboard layout also acts as a guard:
- While `isLoading` is true: render a full-page loading spinner
- If `isLoading` is false and `user` is null: redirect to `/login`
- Otherwise: render children

This double-layer protection (middleware + client) handles both:
- Direct URL access (middleware catches it at the edge)
- Client-side navigation (context catches it in the browser)

## Token Lifecycle

| Event | Action |
|-------|--------|
| Login success | Store JWT (24h expiry), store user, set cookie |
| API call returns 401 | `apiFetch` calls `logout()` automatically |
| User clicks logout | `logout()` called explicitly |
| JWT expires naturally | Next API call returns 401, triggers auto-logout |
| Tab/browser reopened | Hydrate from localStorage; stale token caught on first API call |

## Provider Hierarchy

```
<html>
  <body>
    <ThemeProvider>           // existing
      <QueryClientProvider>   // new
        <AuthProvider>        // new
          {children}
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
    <Toaster />               // existing
  </body>
</html>
```

Wrapped in a single `"use client"` `<Providers>` component to keep `layout.tsx` clean.

---

## Hydration Safety

`useAuth()` returns `null` during SSR. Any component that conditionally renders based on auth state (e.g. `user?.role`) must use a `mounted` guard to prevent React hydration mismatches. See [hydration-fixes.md](../../ArtributeBackend/docs/specs/hydration-fixes.md) for the full pattern and affected files.
