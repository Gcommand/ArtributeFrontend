# 05 -- Role-Based Authorization

Defines the complete authorization model enforced across the Spring Boot backend and the Next.js frontend.

## Roles

| Backend Enum                 | Frontend Display             | Spring Authority                  |
|------------------------------|------------------------------|-----------------------------------|
| `ARTIST`                     | `"Artist"`                   | `ROLE_ARTIST`                     |
| `INDIVIDUAL_BUSINESS`        | `"Individual/Business"`      | `ROLE_INDIVIDUAL_BUSINESS`        |
| `CHARITY_SOCIAL_ENTERPRISE`  | `"Charity/Social Enterprise"`| `ROLE_CHARITY_SOCIAL_ENTERPRISE`  |
| `ADMIN`                      | `"Admin"`                    | `ROLE_ADMIN`                      |

Admin has full access to every endpoint. The matrix below omits Admin for brevity — Admin is always allowed.

---

## Permission Matrix

| Endpoint                       | Method | Artist | Individual/Business | Charity/Social Enterprise |
|--------------------------------|--------|--------|---------------------|---------------------------|
| `/api/v1/auth/**`              | POST   | public | public              | public                    |
| `/api/v1/users/me`             | GET    | yes    | yes                 | yes                       |
| `/api/v1/users/me`             | PUT    | yes    | yes                 | yes                       |
| `/api/v1/projects`             | GET    | yes    | yes                 | yes                       |
| `/api/v1/projects/:id`         | GET    | yes    | yes                 | yes                       |
| `/api/v1/projects`             | POST   | no     | no                  | yes                       |
| `/api/v1/projects/:id`         | PUT    | no     | no                  | yes (own only); Admin: any project |
| `/api/v1/projects/:id/budget`  | GET    | yes    | yes                 | yes                       |
| `/api/v1/projects/:id/budget`  | PUT    | no     | no                  | yes (own); Admin: any     |
| `/api/v1/projects/:id/expenditures` | GET | yes  | yes                 | yes                       |
| `/api/v1/projects/:id/expenditures` | POST | no  | no                  | yes (own); Admin: any     |
| `/api/v1/contributions`        | GET    | no     | yes                 | no                        |
| `/api/v1/contributions`        | POST   | no     | yes                 | no                        |
| `/api/v1/impact-reports`       | GET    | yes    | yes                 | yes                       |
| `/api/v1/impact-reports/:id`   | GET    | yes    | yes                 | yes                       |
| `/api/v1/dashboard/stats`      | GET    | yes    | yes                 | yes                       |
| `/api/v1/artworks`             | GET    | yes    | yes                 | yes                       |
| `/api/v1/artworks/:id`         | GET    | yes    | yes                 | yes                       |
| `/api/v1/artworks/orders`      | GET    | yes    | yes                 | yes                       |

---

## Backend Implementation

### 1. `@EnableMethodSecurity` on `SecurityConfig`

Already present — confirmed on `SecurityConfig.java`. This enables `@PreAuthorize` annotations on controller methods.

### 2. `@PreAuthorize` Annotations

| Controller                         | Method            | Annotation                                                          |
|------------------------------------|-------------------|---------------------------------------------------------------------|
| `ProjectController.listProjects`   | `listProjects`    | `@PreAuthorize("isAuthenticated()")`                                |
| `ProjectController.getProject`     | `getProject`      | `@PreAuthorize("isAuthenticated()")`                                |
| `ProjectController.createProject`  | `createProject`   | `@PreAuthorize("hasAnyRole('CHARITY_SOCIAL_ENTERPRISE','ADMIN')")`  |
| `ProjectController.updateProject`  | `updateProject`   | `@PreAuthorize("hasAnyRole('CHARITY_SOCIAL_ENTERPRISE','ADMIN')")`  |
| `ContributionController.listContributions`  | `listContributions`  | `@PreAuthorize("hasAnyRole('INDIVIDUAL_BUSINESS','ADMIN')")` |
| `ContributionController.createContribution` | `createContribution` | `@PreAuthorize("hasAnyRole('INDIVIDUAL_BUSINESS','ADMIN')")` |
| `ImpactReportController.listImpactReports`  | `listImpactReports`  | `@PreAuthorize("isAuthenticated()")`                         |
| `ImpactReportController.getImpactReport`    | `getImpactReport`    | `@PreAuthorize("isAuthenticated()")`                         |
| `DashboardController.getDashboardStats`     | `getDashboardStats`  | `@PreAuthorize("isAuthenticated()")`                         |
| `UserController.getCurrentUser`    | `getCurrentUser`  | `@PreAuthorize("isAuthenticated()")`                                |
| `UserController.updateCurrentUser` | `updateCurrentUser`| `@PreAuthorize("isAuthenticated()")`                               |

### 3. Admin Project Edit Override

`ProjectService.updateProject()` checks if the caller is Admin before enforcing the ownership check:

```java
User user = userRepo.findById(userId)...;
boolean isAdmin = user.getRole() == UserRole.ADMIN;
if (!isAdmin && !project.getOrganization().getId().equals(userId)) {
    throw new AccessDeniedException("You can only edit your own projects");
}
```

This allows Admin to change project status (e.g. approve "Proposal Submitted" → "Funding Active"), edit details, and manage any project. Charity users can only edit their own projects.

### 4. Role-Field Protection

The `UserMapper.updateEntity` method must **never** update `user.setRole()`. The current implementation correctly ignores the `role` field in `UpdateProfileRequest` — no code path sets it.

### 4. `AccessDeniedException` Handler

In `GlobalExceptionHandler`:

```java
@ExceptionHandler(AccessDeniedException.class)
public ResponseEntity<ErrorResponse> handleAccessDenied(AccessDeniedException ex, HttpServletRequest request) {
    return buildResponse(HttpStatus.FORBIDDEN, "Access denied", request);
}
```

Returns `403` with `ErrorResponse { status: 403, error: "Forbidden", message: "Access denied" }`.

### 5. Controller Test Updates

Each `@WebMvcTest` class gets:
- Correct role in `@WithMockJwt(role = "...")` for success-case tests
- New test methods that use a **wrong** role and assert `403 Forbidden`

Example pattern:
```java
@Test
@WithMockJwt(role = "ARTIST")
void createProject_shouldReturn403_forArtist() throws Exception {
    mockMvc.perform(post("/api/v1/projects")
            .with(csrf())
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"title\":\"Test\",\"category\":\"Env\",\"summary\":\"s\"}"))
            .andExpect(status().isForbidden());
}
```

---

## Frontend Implementation

### 6. Role Cookie for Middleware

During login in `auth-context.tsx`, set an `auth_role` cookie alongside the existing `auth_token` cookie:

```typescript
document.cookie = `auth_role=${backendUser.role}; path=/; max-age=86400; SameSite=Lax`;
```

On logout, clear it:
```typescript
document.cookie = "auth_role=; path=/; max-age=0";
```

### 7. Middleware Route Protection by Role

In `middleware.ts`, define role-restricted routes:

```typescript
const ROLE_RESTRICTED_ROUTES: Record<string, string[]> = {
  "/contributions": ["INDIVIDUAL_BUSINESS", "ADMIN"],
};
```

If the user navigates to a role-restricted route and their `auth_role` cookie doesn't match, redirect to `/dashboard`.

### 8. 403 Handling in `apiFetch`

Add a specific check in `api-client.ts` for `403` responses:

```typescript
if (response.status === 403) {
  throw new ApiError(403, "You don't have permission to perform this action", "Forbidden");
}
```

This is caught by React Query's `onError` and can be displayed by individual components or a global toast.

### 9. Frontend Route Visibility

The sidebar nav config already filters items by role via `NavItem.roles`. The `artworks` route will be added as visible to all roles. The `contributions` route remains restricted to `Individual/Business` (and `Admin`).
