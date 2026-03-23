# 04 -- Component Contracts

## New Files

### `src/lib/api-client.ts`

Exports:
- `apiFetch<T>(path, options?)` -- see 01-api-contract.md
- `ApiError` class

No external dependencies beyond native `fetch`.

### `src/lib/roles.ts`

Exports:
- `toFrontendRole(backendRole: string): UserRole`
- `toBackendRole(frontendRole: UserRole): string`
- `formatProjectStatus(backendStatus: string): string`
- `formatStatus(backendStatus: string): string` -- generic title-case for any enum

### `src/context/auth-context.tsx`

Exports:
- `AuthProvider` -- React context provider component
- `useAuth()` -- hook returning `AuthContextValue`

See 02-auth-flow.md for full API.

### `src/components/providers.tsx`

`"use client"` component wrapping:
1. `QueryClientProvider` (from `@tanstack/react-query`)
2. `AuthProvider`

Props: `{ children: React.ReactNode }`

QueryClient config:
```typescript
new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,    // 5 minutes
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})
```

### `src/hooks/use-api.ts`

All React Query hooks. Each hook uses `apiFetch` internally.

#### Auth Mutations

```typescript
function useSendOtp(): UseMutationResult<OtpSentResponse, ApiError, { identifier: string }>
function useVerifyOtp(): UseMutationResult<AuthResponse, ApiError, { identifier: string; otp: string }>
```

#### User Queries/Mutations

```typescript
function useCurrentUser(): UseQueryResult<UserProfile>
// Query key: ["currentUser"]
// Calls: GET /users/me
// Maps backend role to frontend role

function useUpdateProfile(): UseMutationResult<UserProfile, ApiError, UpdateProfilePayload>
// Calls: PUT /users/me
// On success: invalidates ["currentUser"]
```

`UserProfile` is the mapped version of `UserProfileResponse` with frontend role format.

#### Project Queries/Mutations

```typescript
interface ProjectFilters {
  search?: string;
  category?: string;
  status?: string;   // backend enum value
}

function useProjects(filters?: ProjectFilters): UseQueryResult<FrontendProject[]>
// Query key: ["projects", filters]
// Calls: GET /projects?search=&category=&status=
// Maps: organizationName -> organization, status -> formatted, adds dataAiHint

function useProject(projectId: string): UseQueryResult<FrontendProjectDetail>
// Query key: ["project", projectId]
// Calls: GET /projects/{projectId}

function useCreateProject(): UseMutationResult<FrontendProjectDetail, ApiError, CreateProjectPayload>
// Calls: POST /projects
// On success: invalidates ["projects"]

function useUpdateProject(): UseMutationResult<FrontendProjectDetail, ApiError, { projectId: string; data: UpdateProjectPayload }>
// Calls: PUT /projects/{projectId}
// On success: invalidates ["projects"], ["project", projectId]
```

`FrontendProject` maps backend response to match what the component expects:
```typescript
interface FrontendProject {
  id: string;
  title: string;
  category: string;
  organization: string;       // mapped from organizationName
  status: string;             // formatted: "Funding Active"
  fundingGoal?: number;
  fundingRaised?: number;
  summary: string;
  imageUrl: string;
  dataAiHint: string;         // derived from title
  tags: string[];
  artistNeeded?: boolean;
  collaborationDetails?: string;
}
```

#### Contribution Queries/Mutations

```typescript
function useContributions(): UseQueryResult<FrontendContribution[]>
// Query key: ["contributions"]
// Calls: GET /contributions
// Maps: projectTitle -> project, status -> formatted

function useCreateContribution(): UseMutationResult<FrontendContribution, ApiError, CreateContributionPayload>
// Calls: POST /contributions
// On success: invalidates ["contributions"]
```

`FrontendContribution`:
```typescript
interface FrontendContribution {
  id: string;
  date: string;
  project: string;         // mapped from projectTitle
  amount: number;
  status: string;          // formatted: "Completed"
  currency: string;
  impactAchieved: string;
  paymentGateway?: string;
}
```

#### Impact Report Queries

```typescript
function useImpactReports(): UseQueryResult<ImpactReportSummary[]>
// Query key: ["impactReports"]
// Calls: GET /impact-reports
// Maps: sroiSummary -> sroi_summary, keyKpiSummary -> key_kpi_summary, adds dataAiHint

function useImpactReport(reportId: string): UseQueryResult<DetailedImpactReport>
// Query key: ["impactReport", reportId]
// Calls: GET /impact-reports/{reportId}
// Maps: qualitativeData[].type to lowercase, adds missing frontend-only fields
```

Both return types match existing frontend interfaces from `src/types/impact.ts`.

#### Dashboard Query

```typescript
function useDashboardStats(): UseQueryResult<DashboardStats>
// Query key: ["dashboardStats"]
// Calls: GET /dashboard/stats

interface DashboardStats {
  role: UserRole;    // frontend format
  stats: StatCard[];
}

interface StatCard {
  title: string;
  value: string;
  description?: string;
  trend?: string;
  actionLink?: string;
  actionText?: string;
}
```

---

## Modified Files

### `src/app/layout.tsx`

Change: wrap `{children}` with `<Providers>` inside the existing `<ThemeProvider>`.

Before:
```tsx
<ThemeProvider ...>
  {children}
  <Toaster />
</ThemeProvider>
```

After:
```tsx
<ThemeProvider ...>
  <Providers>
    {children}
  </Providers>
  <Toaster />
</ThemeProvider>
```

### `src/components/auth/otp-login-form.tsx`

Hooks used: `useSendOtp()`, `useVerifyOtp()`, `useAuth()`

Changes:
- Remove `setTimeout` mock in `onSubmitOtpRequest` -> call `sendOtpMutation.mutateAsync({ identifier })`
- Remove hardcoded OTP check in `onSubmitOtpVerification` -> call `verifyOtpMutation.mutateAsync({ identifier, otp })`
- On verify success: call `auth.login(response.token, response.user)` then `router.push("/dashboard")`
- Remove `(Hint: 123456)` text
- Use `mutation.isPending` instead of local `isPending` state
- Show `mutation.error?.message` in toast on failure

### `src/components/layout/sidebar-nav.tsx`

Hooks used: `useAuth()`

Changes:
- Remove `SIMULATED_CURRENT_USER_ROLE` constant
- Get role from `useAuth().user?.role`
- Add `"use client"` directive if not already present
- Handle `user` being null (show no nav items or redirect)

### `src/components/layout/app-header.tsx`

Hooks used: `useAuth()`

Changes:
- Remove mock user display
- Show `auth.user?.name` and `auth.user?.email`
- Wire logout button/dropdown item to `auth.logout()`
- Add `"use client"` directive if not already present

### `src/app/(dashboard)/dashboard/page.tsx`

Hooks used: `useAuth()`, `useDashboardStats()`

Changes:
- Add `"use client"` directive
- Remove `SIMULATED_CURRENT_USER_ROLE` and all hardcoded stats
- Get `user` from `useAuth()`
- Get `{ data, isLoading }` from `useDashboardStats()`
- Show skeleton cards while loading
- Render stats from `data.stats` array using `StatCard` component
- Keep role-based welcome message using `user.role`
- Keep platform news / events cards (these are static content)

### `src/app/(dashboard)/projects/page.tsx`

Hooks used: `useAuth()`, `useProjects(filters)`

Changes:
- Add `"use client"` directive
- Remove `SIMULATED_CURRENT_USER_ROLE` and `mockProjects`
- Add `useState` for search, category, status filter
- Wire search `Input` `onChange` to update search state (debounced)
- Pass filters to `useProjects({ search, category, status })`
- Show skeleton grid while loading
- Show "No projects found" for empty results
- Keep all role-based rendering logic, sourced from `useAuth().user.role`

### `src/app/(dashboard)/contributions/page.tsx`

Hooks used: `useAuth()`, `useContributions()`

Changes:
- Add `"use client"` directive
- Remove `SIMULATED_CURRENT_USER_ROLE` and `mockContributions`
- Get role from `useAuth().user.role`
- Get `{ data, isLoading }` from `useContributions()`
- Show skeleton table while loading
- Render from `data` array (fields already mapped by hook: `project`, not `projectTitle`)

### `src/app/(dashboard)/impact-reports/page.tsx`

Hooks used: `useImpactReports()`

Changes:
- Add `"use client"` directive
- Remove `mockImpactReportSummaries`
- Get `{ data, isLoading }` from `useImpactReports()`
- Show skeleton grid while loading
- Data shape matches existing `ImpactReportSummary` interface (mapped by hook)

### `src/app/(dashboard)/impact-reports/[reportId]/page.tsx`

Hooks used: `useImpactReport(reportId)`

Changes:
- Convert from async server component to `"use client"` component
- Remove `getDetailedReport()` mock function and `mockDetailedReports` object
- Get `reportId` from `useParams()` (client-side)
- Get `{ data, isLoading, error }` from `useImpactReport(reportId)`
- Show loading skeleton while fetching
- Show 404 content if error with status 404
- Remove `generateMetadata()` export (client components cannot export metadata)
- Data shape matches existing `DetailedImpactReport` interface (mapped by hook)

### `src/app/(dashboard)/profile/page.tsx`

Hooks used: `useAuth()`, `useCurrentUser()`

Changes:
- Add `"use client"` directive
- Remove `SIMULATED_CURRENT_USER_ROLE`, `baseUser`, `currentUser` constants
- Get role from `useAuth().user.role`
- Get `{ data: profile, isLoading }` from `useCurrentUser()`
- Build `defaultValues` from `profile` data
- Pass to `<ProfileForm defaultValues={defaultValues} userRole={role} />`

### `src/components/profile/profile-form.tsx`

Hooks used: `useUpdateProfile()`

Changes:
- Get `mutation` from `useUpdateProfile()`
- Replace `onSubmit` body:
  - Remove `console.log` and `setTimeout`
  - Call `mutation.mutateAsync(values)`
  - On success: show success toast
  - On error: show error toast with `mutation.error.message`
- Use `mutation.isPending` for loading state instead of local `isPending`

---

## Loading / Error / Empty State Patterns

All pages follow the same pattern:

```tsx
const { data, isLoading, error } = useSomeQuery();

if (isLoading) return <SkeletonGrid />;       // or SkeletonTable, SkeletonCards
if (error) return <ErrorAlert message={error.message} />;
if (!data || data.length === 0) return <EmptyState />;

return <ActualContent data={data} />;
```

Skeleton components use the existing `<Skeleton />` from `src/components/ui/skeleton.tsx`.

---

## Budget & Expenditure Hooks

### `useProjectBudget(projectId: string)`
Returns `BudgetVsActual` with categories, computed totals, and per-item `percentUsed`/`remainingAmount`.

### `useSetProjectBudget()`
Mutation: `{ projectId, items: BudgetItemPayload[] }` → `PUT /projects/{projectId}/budget`. Invalidates `projectBudget` cache.

### `useProjectExpenditures(projectId: string)`
Returns array of `Expenditure` records.

### `useLogExpenditure()`
Mutation: `{ projectId, data }` → `POST /projects/{projectId}/expenditures`. Invalidates both `projectExpenditures` and `projectBudget` caches.

### `useApproveExpenditure()` / `useRejectExpenditure()`
Mutations for admin approval/rejection. Invalidate both caches.

### Types

```typescript
interface BudgetCategoryRow {
  category: string;
  name: string | null;
  plannedAmount: number;
  actualSpent: number;
  currency: string;
  remainingAmount: number;
  percentUsed: number;
}

interface BudgetVsActual {
  projectId: string;
  categories: BudgetCategoryRow[];
  totalPlanned: number;
  totalSpent: number;
  currency: string;
}

interface BudgetItemPayload {
  category: string;
  name?: string;
  plannedAmount: number;
  currency: string;
  description?: string;
}
```

### Project Detail Page — Budget Tab

The "Set Budget" dialog uses predefined categories (`BUDGET_CATEGORIES` constant — 13 standard NGO categories) as a `<Select>` dropdown plus a free-text "Item Name" field.

The "Log Expenditure" dialog uses a `<Select>` dropdown populated from existing budget items (showing `"Category – Name"`), with remaining budget shown per item. Currency is auto-set from the selected budget item.
