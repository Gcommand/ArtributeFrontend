# 01 -- API Client Contract

Source of truth for every HTTP call the frontend makes to the Spring Boot backend.

## Configuration

| Key | Value | Notes |
|-----|-------|-------|
| Base URL env var | `NEXT_PUBLIC_API_URL` | Default `http://localhost:8080` |
| Proxy | Next.js rewrites `/api/v1/:path*` -> `${NEXT_PUBLIC_API_URL}/api/v1/:path*` | Frontend calls its own origin; no CORS needed |
| Auth header | `Authorization: Bearer <jwt>` | Attached automatically by `apiFetch` when token exists |
| Content type | `application/json` | All request/response bodies |

## `apiFetch<T>()` -- Core Fetch Wrapper

```typescript
interface ApiFetchOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;        // auto JSON.stringify'd
  params?: Record<string, string | undefined>;  // query string params (undefined values omitted)
}

async function apiFetch<T>(path: string, options?: ApiFetchOptions): Promise<T>
```

Behavior:
- Prepends `/api/v1` to `path` (since Next.js proxy handles routing to backend)
- Reads JWT from `localStorage` key `auth_token`; attaches as `Authorization: Bearer` header
- Sets `Content-Type: application/json` for requests with a body
- On 401 response: clears auth storage, redirects to `/login`
- On 4xx/5xx: throws `ApiError { status, message, error }` parsed from `ErrorResponse`
- On network failure: throws `ApiError { status: 0, message: "Network error" }`

## Error Response Shape

All error responses from the backend follow this structure:

```typescript
interface ErrorResponse {
  timestamp: string;     // ISO 8601
  status: number;        // HTTP status code
  error: string;         // e.g. "Not Found", "Bad Request"
  message: string;       // Human-readable error detail
  path: string;          // Request path
}
```

```typescript
class ApiError extends Error {
  status: number;
  error: string;

  constructor(status: number, message: string, error: string) { ... }
}
```

---

## Endpoints

### Auth (public -- no JWT required)

#### `POST /auth/send-otp`

Request:
```typescript
{ identifier: string }  // email or phone
```

Response `200`:
```typescript
{ message: string; expiresInSeconds: number }
```

Error `400`: invalid identifier

#### `POST /auth/verify-otp`

Request:
```typescript
{ identifier: string; otp: string }  // otp is exactly 6 digits
```

Response `200`:
```typescript
{
  token: string;
  user: {
    id: string;       // UUID
    name: string;
    email: string;
    role: BackendRole; // "ARTIST" | "INDIVIDUAL_BUSINESS" | "CHARITY_SOCIAL_ENTERPRISE" | "ADMIN"
  }
}
```

Error `400`: invalid/expired OTP

---

### Users (JWT required)

#### `GET /users/me`

Response `200`:
```typescript
{
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: BackendRole;
  bio: string | null;
  portfolioUrl: string | null;
  focusAreas: string | null;
  companyName: string | null;
  interests: string | null;
  organizationName: string | null;
  missionStatement: string | null;
  websiteUrl: string | null;
  createdAt: string;   // ISO 8601
  updatedAt: string;   // ISO 8601
}
```

#### `PUT /users/me`

Request:
```typescript
{
  name: string;            // required, min 2
  email: string;           // required, valid email
  phone?: string;
  bio?: string;            // max 500
  portfolioUrl?: string;
  focusAreas?: string;
  companyName?: string;
  interests?: string;
  organizationName?: string;
  missionStatement?: string;  // max 1000
  websiteUrl?: string;
}
```

Response `200`: same as `GET /users/me`

Error `400`: validation error

---

### Projects (JWT required)

#### `GET /projects`

Query params (all optional):
```
?search=string         // free-text search on title + summary
&category=string       // exact category match
&status=FUNDING_ACTIVE|SEEKING_ARTISTS|FULLY_FUNDED|PROPOSAL_SUBMITTED|COMPLETED
```

Response `200`: `ProjectSummary[]`
```typescript
interface ProjectSummary {
  id: string;
  title: string;
  category: string;
  organizationName: string;
  status: BackendProjectStatus;
  fundingGoal: number | null;
  fundingRaised: number | null;
  summary: string;
  imageUrl: string | null;
  tags: string[];
  artistNeeded: boolean;
  collaborationDetails: string | null;
}
```

#### `GET /projects/{projectId}`

Response `200`: `ProjectDetail`
```typescript
interface ProjectDetail extends ProjectSummary {
  organizationId: string;
  createdAt: string;       // ISO 8601
}
```

Error `404`: project not found

#### `POST /projects`

Request:
```typescript
{
  title: string;             // required
  category: string;          // required
  status?: BackendProjectStatus;  // default PROPOSAL_SUBMITTED
  fundingGoal?: number;
  summary: string;           // required
  imageUrl?: string;
  tags?: string[];
  artistNeeded?: boolean;    // default false
  collaborationDetails?: string;
}
```

Response `201`: `ProjectDetail`

Error `403`: not a Charity/Social Enterprise role

#### `PUT /projects/{projectId}`

Request: all fields optional (partial update)
```typescript
{
  title?: string;
  category?: string;
  status?: BackendProjectStatus;
  fundingGoal?: number;
  summary?: string;
  imageUrl?: string;
  tags?: string[];
  artistNeeded?: boolean;
  collaborationDetails?: string;
}
```

Response `200`: `ProjectDetail`

Error `403`: not the project owner  
Error `404`: project not found

---

### Contributions (JWT required)

#### `GET /contributions`

Response `200`: `ContributionItem[]`
```typescript
interface ContributionItem {
  id: string;
  date: string;           // "YYYY-MM-DD"
  projectId: string;
  projectTitle: string;
  amount: number;
  currency: string;       // ISO 4217 (e.g. "USD", "ETH")
  status: "PENDING" | "COMPLETED" | "FAILED";
  impactAchieved: string | null;
  paymentGateway: string | null;
}
```

#### `POST /contributions`

Request:
```typescript
{
  projectId: string;      // UUID, required
  amount: number;         // required, min 0.01
  currency: string;       // required, 3 chars
  paymentGateway?: string;
}
```

Response `201`: `ContributionItem`

Error `400`: validation error

---

### Impact Reports (JWT required)

#### `GET /impact-reports`

Response `200`: `ImpactReportSummaryResponse[]`
```typescript
interface ImpactReportSummaryResponse {
  id: string;
  title: string;
  date: string;             // "YYYY-MM-DD"
  summary: string;          // truncated to 200 chars
  imageUrl: string | null;
  downloadUrl: string | null;
  viewUrl: string;          // e.g. "/impact-reports/<id>"
  sroiSummary: string | null;
  keyKpiSummary: string | null;
}
```

#### `GET /impact-reports/{reportId}`

Response `200`: `DetailedImpactReportResponse`
```typescript
interface DetailedImpactReportResponse {
  id: string;
  title: string;
  reportPeriod: string;
  publicationDate: string;  // "YYYY-MM-DD"
  projectIds: string[];
  fullSummary: string;
  kpis: KpiDto[];
  sroi: SroiDto | null;
  financialSummary: FinancialSummaryItemDto[];
  fundDistribution: FundDistributionDto | null;
  qualitativeData: QualitativeDataItemDto[];
  projectContext: ProjectContextDto | null;
  monitoringMethodology: string | null;
  dataValidationNotes: string | null;
  monitoringPartnerMention: string | null;
  blockchainReferences: BlockchainReferenceDto[];
  downloadUrl: string | null;
}

interface KpiDto {
  id: string; name: string; target: number; achieved: number;
  unit: string; description: string | null; previousValue: number | null;
}

interface SroiDto {
  ratio: string; narrative: string; inputsMonetized: number;
  outputsMonetized: number; currency: string; calculationPeriod: string;
}

interface FinancialSummaryItemDto {
  id: string; category: string; amount: number;
  currency: string | null; description: string | null;
}

interface FundDistributionDto {
  totalRaised: number; distributedToProjects: number;
  platformOperationsPercentage: number; currency: string | null;
  details: FundDistributionDetailDto[] | null; blockchainLink: string | null;
}

interface FundDistributionDetailDto {
  project: string; amount: number; transactionDate: string;
}

interface QualitativeDataItemDto {
  id: string; type: "TESTIMONIAL" | "CASE_STUDY" | "PHOTO_STORY";
  title: string | null; content: string;
  source: string | null; imageUrl: string | null;
}

interface ProjectContextDto {
  problemStatement: string; solutionOffered: string;
  targetAudience: string; projectGoals: string[];
}

interface BlockchainReferenceDto {
  id: string; description: string;
  transactionHash: string | null; explorerUrl: string | null;
}
```

Error `404`: report not found

---

### Dashboard (JWT required)

#### `GET /dashboard/stats`

Response `200`:
```typescript
{
  role: BackendRole;
  stats: StatCard[];
}

interface StatCard {
  title: string;
  value: string;
  description: string | null;
  trend: string | null;
  actionLink: string | null;
  actionText: string | null;
}
```

---

### Budget & Expenditure

#### `GET /projects/{projectId}/budget`

Response `200`:
```typescript
{
  projectId: string;
  categories: BudgetCategoryRow[];
  totalPlanned: number;
  totalSpent: number;
  currency: string;
}

interface BudgetCategoryRow {
  category: string;        // Predefined category (e.g. "Personnel")
  name: string | null;     // User-defined item name (e.g. "Project Manager Salary")
  plannedAmount: number;
  actualSpent: number;     // Sum of APPROVED expenditures matching this item
  currency: string;
  remainingAmount: number; // Computed: planned - actual
  percentUsed: number;     // Computed: (actual / planned) * 100
}
```

#### `PUT /projects/{projectId}/budget`

Request body (array):
```typescript
[
  {
    category: string;      // One of 13 predefined categories
    name?: string;         // User-defined item name
    plannedAmount: number;
    currency: string;      // Default "HKD"
    description?: string;
  }
]
```

Replaces all budget items for the project.

#### `GET /projects/{projectId}/expenditures`

Response `200`: Array of `ProjectExpenditure`.

#### `POST /projects/{projectId}/expenditures`

Request body:
```typescript
{
  category: string;    // Must match "Category – Name" of an existing budget item
  amount: number;
  currency: string;
  date: string;        // ISO date "YYYY-MM-DD"
  description?: string;
  receiptUrl?: string;
}
```

Returns `201` on success. Returns `400` if `category` doesn't match any budget item.

#### `POST /projects/{projectId}/expenditures/{id}/approve` (Admin only)
#### `POST /projects/{projectId}/expenditures/{id}/reject` (Admin only)

---

## Type Constants

```typescript
type BackendRole = "ARTIST" | "INDIVIDUAL_BUSINESS" | "CHARITY_SOCIAL_ENTERPRISE" | "ADMIN";
type BackendProjectStatus = "FUNDING_ACTIVE" | "SEEKING_ARTISTS" | "FULLY_FUNDED" | "PROPOSAL_SUBMITTED" | "COMPLETED";
type BackendContributionStatus = "PENDING" | "COMPLETED" | "FAILED";
type BackendQualitativeType = "TESTIMONIAL" | "CASE_STUDY" | "PHOTO_STORY";
```
