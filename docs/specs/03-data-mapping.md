# 03 -- Data Mapping

## Role Mapping

The frontend and backend use different string formats for user roles.

| Frontend `UserRole` | Backend `BackendRole` |
|---|---|
| `"Artist"` | `"ARTIST"` |
| `"Individual/Business"` | `"INDIVIDUAL_BUSINESS"` |
| `"Charity/Social Enterprise"` | `"CHARITY_SOCIAL_ENTERPRISE"` |
| `"Admin"` | `"ADMIN"` |

Utility functions in `src/lib/roles.ts`:

```typescript
function toFrontendRole(backendRole: string): UserRole
function toBackendRole(frontendRole: UserRole): string
```

Used in:
- `AuthContext.login()` -- convert backend role to frontend format for storage
- `useCurrentUser()` hook -- convert profile response role
- Any mutation sending role data to backend (currently none)

## Project Status Mapping

The frontend mock uses human-readable strings. The backend uses SCREAMING_SNAKE_CASE.

| Frontend (mock) | Backend Enum | Display Label |
|---|---|---|
| `"Funding Active"` | `"FUNDING_ACTIVE"` | `"Funding Active"` |
| `"Seeking Artists"` | `"SEEKING_ARTISTS"` | `"Seeking Artists"` |
| `"Fully Funded"` | `"FULLY_FUNDED"` | `"Fully Funded"` |
| `"Proposal Submitted"` | `"PROPOSAL_SUBMITTED"` | `"Proposal Submitted"` |
| `"Completed"` | `"COMPLETED"` | `"Completed"` |

Utility in `src/lib/roles.ts`:

```typescript
function formatProjectStatus(backendStatus: string): string
// "FUNDING_ACTIVE" -> "Funding Active"
// General: split on _, title-case each word
```

## Contribution Status Mapping

| Frontend (mock) | Backend Enum |
|---|---|
| `"Completed"` | `"COMPLETED"` |
| `"Pending"` | `"PENDING"` |
| `"Failed"` | `"FAILED"` |

Same `formatStatus()` approach: title-case the backend enum.

## Qualitative Data Type Mapping

| Frontend type (`impact.ts`) | Backend Enum |
|---|---|
| `"testimonial"` | `"TESTIMONIAL"` |
| `"case_study"` | `"CASE_STUDY"` |
| `"photo_story"` | `"PHOTO_STORY"` |

Convert: `backendType.toLowerCase()` to match frontend interface.

## Field Name Differences by Entity

### Contributions

| Frontend mock field | Backend response field | Notes |
|---|---|---|
| `project` (string, project name) | `projectTitle` (string) | Rename in hook mapping |
| `status` (`"Completed"`) | `status` (`"COMPLETED"`) | Format via `formatStatus()` |
| `date` (string) | `date` (string, `YYYY-MM-DD`) | Same format, no transform needed |

### Impact Report Summary

| Frontend `ImpactReportSummary` field | Backend `ImpactReportSummaryResponse` field | Notes |
|---|---|---|
| `dataAiHint` | not returned by backend | Set to `""` or omit |
| `sroi_summary` (snake_case) | `sroiSummary` (camelCase) | Direct map |
| `key_kpi_summary` (snake_case) | `keyKpiSummary` (camelCase) | Direct map |
| `viewUrl` | `viewUrl` | Same |

### Impact Report Detail

| Frontend `DetailedImpactReport` field | Backend `DetailedImpactReportResponse` field | Notes |
|---|---|---|
| `qualitativeData[].type` (`"testimonial"`) | `qualitativeData[].type` (`"TESTIMONIAL"`) | `.toLowerCase()` |
| `qualitativeData[].imageAlt` | not in backend | Set to `""` |
| `qualitativeData[].dataAiHint` | not in backend | Set to `""` |
| `publicationDate` (string) | `publicationDate` (string, `YYYY-MM-DD`) | Same |

### Projects

| Frontend mock field | Backend `ProjectSummaryResponse` field | Notes |
|---|---|---|
| `organization` (string, org name) | `organizationName` (string) | Rename |
| `status` (`"Funding Active"`) | `status` (`"FUNDING_ACTIVE"`) | `formatProjectStatus()` |
| `dataAiHint` | not in backend | Set to title for image alt |

## Date Formatting

| Context | Backend Format | Frontend Display | Transform |
|---------|---------------|-----------------|-----------|
| Timestamps (`createdAt`, `updatedAt`) | ISO 8601 `"2024-03-15T10:30:00Z"` | varies per component | `new Date(str)` then format |
| Dates (`date`, `publicationDate`) | `"YYYY-MM-DD"` | `"March 15, 2024"` or similar | `date-fns` `format()` |
| Contribution date | `"YYYY-MM-DD"` | displayed as-is in table | No transform |

## Currency Formatting

Existing frontend utility (in contributions page):
```typescript
function formatCurrency(amount: number, currency: string): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);
}
```

Backend returns `amount` as `number` and `currency` as `string` (ISO 4217). No transform needed.

## Nullable Field Handling

Backend may return `null` for optional fields. Frontend should:
- Use `??` or `||` with sensible defaults
- Hide UI sections when data is null (e.g. don't render SROI card if `sroi` is null)
- Use optional chaining `?.` for nested nullable objects

## Budget Category Mapping

Budget categories are a fixed set of 13 predefined values (defined as `BUDGET_CATEGORIES` constant on the frontend). They are stored as plain strings in the database — no enum mapping needed.

| Backend Field | Frontend Field | Notes |
|--------------|---------------|-------|
| `category` | `category` | One of 13 predefined categories |
| `name` | `name` | User-defined item name, nullable |
| `planned` (V10) → `plannedAmount` (V16) | `plannedAmount` | Renamed in DTO for consistency |
| `actualSpent` | `actualSpent` | Computed server-side |
| `remainingAmount` | `remainingAmount` | Computed: `planned - actual` |
| `percentUsed` | `percentUsed` | Computed: `(actual / planned) * 100` |

Expenditure `category` field stores the composite key `"Category – Name"` (e.g. `"Personnel – Project Manager Salary"`). The en-dash `–` is used as the separator.

## Type Re-exports

The frontend `src/types/impact.ts` interfaces (`KPI`, `SROI`, `FinancialSummaryItem`, etc.) closely match the backend DTOs. The React Query hooks should map backend DTOs into these existing frontend types so that components don't need changes to their rendering logic. Mapping happens in the hook layer, not in components.
