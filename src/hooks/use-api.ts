import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch, ApiError } from "@/lib/api-client";
import { toFrontendRole, formatProjectStatus, formatStatus } from "@/lib/roles";
import type { UserRole } from "@/config/dashboard-nav";
import type {
  DetailedImpactReport,
  ImpactReportSummary,
  KirkpatrickScorecard,
  EvaluationFramework,
  EvaluationFrameworkIndicator,
} from "@/types/impact";

// ─── Backend Response Types ─────────────────────────────────────────────────

interface OtpSentResponse {
  message: string;
  expiresInSeconds: number;
}

interface BackendUserSummary {
  id: string;
  name: string;
  email: string;
  role: string;
  onboardingComplete?: boolean;
}

interface AuthResponse {
  token: string;
  user: BackendUserSummary;
}

interface BackendUserProfile {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  bio: string | null;
  portfolioUrl: string | null;
  focusAreas: string | null;
  companyName: string | null;
  interests: string | null;
  organizationName: string | null;
  missionStatement: string | null;
  websiteUrl: string | null;
  onboardingComplete: boolean;
  createdAt: string;
  updatedAt: string;
}

interface BackendProjectSummary {
  id: string;
  title: string;
  category: string;
  organizationName: string;
  status: string;
  fundingGoal: number | null;
  fundingRaised: number | null;
  summary: string;
  imageUrl: string | null;
  tags: string[];
  artistNeeded: boolean;
  collaborationDetails: string | null;
}

interface BackendProjectDetail extends BackendProjectSummary {
  organizationId: string;
  createdAt: string;
}

interface BackendContribution {
  id: string;
  date: string;
  projectId: string;
  projectTitle: string;
  amount: number;
  currency: string;
  status: string;
  impactAchieved: string | null;
  paymentGateway: string | null;
}

interface BackendImpactReportSummary {
  id: string;
  title: string;
  date: string;
  summary: string;
  imageUrl: string | null;
  downloadUrl: string | null;
  viewUrl: string;
  sroiSummary: string | null;
  keyKpiSummary: string | null;
  status: string | null;
}

interface BackendStatCard {
  title: string;
  value: string;
  description: string | null;
  trend: string | null;
  actionLink: string | null;
  actionText: string | null;
}

interface BackendDashboardStats {
  role: string;
  stats: BackendStatCard[];
}

// ─── Frontend Types ─────────────────────────────────────────────────────────

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  bio: string | null;
  portfolioUrl: string | null;
  focusAreas: string | null;
  companyName: string | null;
  interests: string | null;
  organizationName: string | null;
  missionStatement: string | null;
  websiteUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FrontendProject {
  id: string;
  title: string;
  category: string;
  organization: string;
  status: string;
  fundingGoal?: number;
  fundingRaised?: number;
  summary: string;
  imageUrl: string;
  dataAiHint: string;
  tags: string[];
  artistNeeded?: boolean;
  collaborationDetails?: string;
}

export interface FrontendProjectDetail extends FrontendProject {
  organizationId: string;
  createdAt: string;
}

export interface FrontendContribution {
  id: string;
  date: string;
  project: string;
  amount: number;
  status: string;
  currency: string;
  impactAchieved: string;
  paymentGateway?: string;
}

export interface StatCard {
  title: string;
  value: string;
  description?: string;
  trend?: string;
  actionLink?: string;
  actionText?: string;
}

export interface DashboardStats {
  role: UserRole;
  stats: StatCard[];
}

export interface ProjectFilters {
  search?: string;
  category?: string;
  status?: string;
}

interface UpdateProfilePayload {
  name: string;
  email: string;
  phone?: string;
  bio?: string;
  portfolioUrl?: string;
  focusAreas?: string;
  companyName?: string;
  interests?: string;
  organizationName?: string;
  missionStatement?: string;
  websiteUrl?: string;
}

interface CreateProjectPayload {
  title: string;
  category: string;
  status?: string;
  fundingGoal?: number;
  summary: string;
  imageUrl?: string;
  tags?: string[];
  artistNeeded?: boolean;
  collaborationDetails?: string;
}

interface UpdateProjectPayload {
  title?: string;
  category?: string;
  status?: string;
  fundingGoal?: number;
  summary?: string;
  imageUrl?: string;
  tags?: string[];
  artistNeeded?: boolean;
  collaborationDetails?: string;
}

interface CreateContributionPayload {
  projectId: string;
  amount: number;
  currency: string;
  paymentGateway?: string;
}

// ─── Mappers ────────────────────────────────────────────────────────────────

function mapUserProfile(b: BackendUserProfile): UserProfile {
  return { ...b, role: toFrontendRole(b.role) };
}

function mapProject(b: BackendProjectSummary): FrontendProject {
  return {
    id: b.id,
    title: b.title,
    category: b.category,
    organization: b.organizationName,
    status: formatProjectStatus(b.status),
    fundingGoal: b.fundingGoal ?? undefined,
    fundingRaised: b.fundingRaised ?? undefined,
    summary: b.summary,
    imageUrl: b.imageUrl || "",
    dataAiHint: b.title.toLowerCase(),
    tags: b.tags ?? [],
    artistNeeded: b.artistNeeded,
    collaborationDetails: b.collaborationDetails ?? undefined,
  };
}

function mapProjectDetail(b: BackendProjectDetail): FrontendProjectDetail {
  return {
    ...mapProject(b),
    organizationId: b.organizationId,
    createdAt: b.createdAt,
  };
}

function mapContribution(b: BackendContribution): FrontendContribution {
  return {
    id: b.id,
    date: b.date,
    project: b.projectTitle,
    amount: b.amount,
    status: formatStatus(b.status),
    currency: b.currency,
    impactAchieved: b.impactAchieved ?? "",
    paymentGateway: b.paymentGateway ?? undefined,
  };
}

function mapImpactReportSummary(
  b: BackendImpactReportSummary
): ImpactReportSummary {
  return {
    id: b.id,
    title: b.title,
    date: b.date,
    summary: b.summary,
    imageUrl: b.imageUrl || "",
    dataAiHint: b.title.toLowerCase(),
    downloadUrl: b.downloadUrl ?? undefined,
    viewUrl: b.viewUrl || `/impact-reports/${b.id}`,
    sroi_summary: b.sroiSummary ?? undefined,
    key_kpi_summary: b.keyKpiSummary ?? undefined,
    status: b.status ?? undefined,
  };
}

function mapDetailedImpactReport(b: Record<string, unknown>): DetailedImpactReport {
  const raw = b as BackendDetailedImpactReport;
  return {
    id: raw.id,
    title: raw.title,
    status: raw.status ?? undefined,
    reportPeriod: raw.reportPeriod,
    publicationDate: raw.publicationDate,
    projectIds: raw.projectIds ?? [],
    fullSummary: raw.fullSummary ?? "",
    kpis: (raw.kpis ?? []).map((k) => ({
      id: k.id,
      name: k.name,
      target: k.target,
      achieved: k.achieved,
      unit: k.unit,
      description: k.description ?? undefined,
      previousValue: k.previousValue ?? undefined,
      kirkpatrickLevel: k.kirkpatrickLevel ?? 4,
      measurementMethod: k.measurementMethod ?? undefined,
      dataSource: k.dataSource ?? undefined,
      collectionDate: k.collectionDate ?? undefined,
    })),
    sroi: raw.sroi ?? {
      ratio: "",
      narrative: "",
      inputsMonetized: 0,
      outputsMonetized: 0,
      currency: "USD",
      calculationPeriod: "",
    },
    financialSummary: (raw.financialSummary ?? []).map((f) => ({
      id: f.id,
      category: f.category,
      amount: f.amount,
      currency: f.currency ?? "USD",
      description: f.description ?? undefined,
    })),
    fundDistribution: raw.fundDistribution ?? {
      totalRaised: 0,
      distributedToProjects: 0,
      platformOperationsPercentage: 0,
      currency: "USD",
    },
    qualitativeData: (raw.qualitativeData ?? []).map((q) => ({
      id: q.id,
      type: q.type.toLowerCase() as "testimonial" | "case_study" | "photo_story",
      title: q.title ?? undefined,
      content: q.content,
      source: q.source ?? undefined,
      imageUrl: q.imageUrl ?? undefined,
    })),
    projectContext: raw.projectContext ?? {
      problemStatement: "",
      solutionOffered: "",
      targetAudience: "",
      projectGoals: [],
    },
    monitoringMethodology: raw.monitoringMethodology ?? "",
    dataValidationNotes: raw.dataValidationNotes ?? undefined,
    monitoringPartnerMention: raw.monitoringPartnerMention ?? undefined,
    blockchainReferences: (raw.blockchainReferences ?? []).map((br) => ({
      description: br.description,
      transactionHash: br.transactionHash ?? undefined,
      explorerUrl: br.explorerUrl ?? undefined,
    })),
  };
}

interface BackendDetailedImpactReport {
  id: string;
  title: string;
  reportPeriod: string;
  publicationDate: string;
  projectIds: string[];
  fullSummary: string;
  kpis: Array<{
    id: string;
    name: string;
    target: number;
    achieved: number;
    unit: string;
    description: string | null;
    previousValue: number | null;
    kirkpatrickLevel: number | null;
    measurementMethod: string | null;
    dataSource: string | null;
    collectionDate: string | null;
  }>;
  sroi: {
    ratio: string;
    narrative: string;
    inputsMonetized: number;
    outputsMonetized: number;
    currency: string;
    calculationPeriod: string;
  } | null;
  financialSummary: Array<{
    id: string;
    category: string;
    amount: number;
    currency: string | null;
    description: string | null;
  }>;
  fundDistribution: {
    totalRaised: number;
    distributedToProjects: number;
    platformOperationsPercentage: number;
    currency: string | null;
    details: Array<{
      project: string;
      amount: number;
      transactionDate: string;
    }> | null;
    blockchainLink: string | null;
  } | null;
  qualitativeData: Array<{
    id: string;
    type: string;
    title: string | null;
    content: string;
    source: string | null;
    imageUrl: string | null;
  }>;
  projectContext: {
    problemStatement: string;
    solutionOffered: string;
    targetAudience: string;
    projectGoals: string[];
  } | null;
  monitoringMethodology: string | null;
  dataValidationNotes: string | null;
  monitoringPartnerMention: string | null;
  blockchainReferences: Array<{
    id: string;
    description: string;
    transactionHash: string | null;
    explorerUrl: string | null;
  }>;
  downloadUrl: string | null;
  status: string | null;
}

// ─── Auth Mutations ─────────────────────────────────────────────────────────

export function useSendOtp() {
  return useMutation<OtpSentResponse, ApiError, { identifier: string }>({
    mutationFn: (data) =>
      apiFetch<OtpSentResponse>("/auth/send-otp", {
        method: "POST",
        body: data,
      }),
  });
}

export function useVerifyOtp() {
  return useMutation<AuthResponse, ApiError, { identifier: string; otp: string }>({
    mutationFn: (data) =>
      apiFetch<AuthResponse>("/auth/verify-otp", {
        method: "POST",
        body: data,
      }),
  });
}

// ─── User Queries / Mutations ───────────────────────────────────────────────

export function useCurrentUser() {
  return useQuery<UserProfile>({
    queryKey: ["currentUser"],
    queryFn: async () => {
      const data = await apiFetch<BackendUserProfile>("/users/me");
      return mapUserProfile(data);
    },
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation<UserProfile, ApiError, UpdateProfilePayload>({
    mutationFn: async (data) => {
      const resp = await apiFetch<BackendUserProfile>("/users/me", {
        method: "PUT",
        body: data,
      });
      return mapUserProfile(resp);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["currentUser"] });
    },
  });
}

// ─── Project Queries / Mutations ────────────────────────────────────────────

export function useProjects(filters?: ProjectFilters) {
  return useQuery<FrontendProject[]>({
    queryKey: ["projects", filters],
    queryFn: async () => {
      const data = await apiFetch<BackendProjectSummary[]>("/projects", {
        params: {
          search: filters?.search,
          category: filters?.category,
          status: filters?.status,
        },
      });
      return data.map(mapProject);
    },
  });
}

export function useProject(projectId: string) {
  return useQuery<FrontendProjectDetail>({
    queryKey: ["project", projectId],
    queryFn: async () => {
      const data = await apiFetch<BackendProjectDetail>(
        `/projects/${projectId}`
      );
      return mapProjectDetail(data);
    },
    enabled: !!projectId,
  });
}

export function useCreateProject() {
  const queryClient = useQueryClient();
  return useMutation<FrontendProjectDetail, ApiError, CreateProjectPayload>({
    mutationFn: async (data) => {
      const resp = await apiFetch<BackendProjectDetail>("/projects", {
        method: "POST",
        body: data,
      });
      return mapProjectDetail(resp);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
  });
}

export function useUpdateProject() {
  const queryClient = useQueryClient();
  return useMutation<
    FrontendProjectDetail,
    ApiError,
    { projectId: string; data: UpdateProjectPayload }
  >({
    mutationFn: async ({ projectId, data }) => {
      const resp = await apiFetch<BackendProjectDetail>(
        `/projects/${projectId}`,
        { method: "PUT", body: data }
      );
      return mapProjectDetail(resp);
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      queryClient.invalidateQueries({
        queryKey: ["project", variables.projectId],
      });
    },
  });
}

// ─── Contribution Queries / Mutations ───────────────────────────────────────

export function useContributions() {
  return useQuery<FrontendContribution[]>({
    queryKey: ["contributions"],
    queryFn: async () => {
      const data = await apiFetch<BackendContribution[]>("/contributions");
      return data.map(mapContribution);
    },
  });
}

export function useCreateContribution() {
  const queryClient = useQueryClient();
  return useMutation<FrontendContribution, ApiError, CreateContributionPayload>(
    {
      mutationFn: async (data) => {
        const resp = await apiFetch<BackendContribution>("/contributions", {
          method: "POST",
          body: data,
        });
        return mapContribution(resp);
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["contributions"] });
      },
    }
  );
}

// ─── Impact Report Queries ──────────────────────────────────────────────────

export function useImpactReports() {
  return useQuery<ImpactReportSummary[]>({
    queryKey: ["impactReports"],
    queryFn: async () => {
      const data =
        await apiFetch<BackendImpactReportSummary[]>("/impact-reports");
      return data.map(mapImpactReportSummary);
    },
  });
}

export function useImpactReport(reportId: string) {
  return useQuery<DetailedImpactReport>({
    queryKey: ["impactReport", reportId],
    queryFn: async () => {
      const data = await apiFetch<Record<string, unknown>>(
        `/impact-reports/${reportId}`
      );
      return mapDetailedImpactReport(data);
    },
    enabled: !!reportId,
  });
}

export function useCreateImpactReport() {
  const queryClient = useQueryClient();
  return useMutation<DetailedImpactReport, ApiError, CreateImpactReportPayload>({
    mutationFn: async (data) => {
      const resp = await apiFetch<Record<string, unknown>>("/impact-reports", {
        method: "POST",
        body: data,
      });
      return mapDetailedImpactReport(resp);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["impactReports"] });
    },
  });
}

export function useUpdateImpactReport() {
  const queryClient = useQueryClient();
  return useMutation<DetailedImpactReport, ApiError, { reportId: string; data: CreateImpactReportPayload }>({
    mutationFn: async ({ reportId, data }) => {
      const resp = await apiFetch<Record<string, unknown>>(`/impact-reports/${reportId}`, {
        method: "PUT",
        body: data,
      });
      return mapDetailedImpactReport(resp);
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["impactReports"] });
      queryClient.invalidateQueries({ queryKey: ["impactReport", variables.reportId] });
    },
  });
}

export function useSubmitImpactReport() {
  const queryClient = useQueryClient();
  return useMutation<DetailedImpactReport, ApiError, string>({
    mutationFn: async (reportId) => {
      const resp = await apiFetch<Record<string, unknown>>(`/impact-reports/${reportId}/submit`, {
        method: "POST",
      });
      return mapDetailedImpactReport(resp);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["impactReports"] });
    },
  });
}

export function usePublishImpactReport() {
  const queryClient = useQueryClient();
  return useMutation<DetailedImpactReport, ApiError, string>({
    mutationFn: async (reportId) => {
      const resp = await apiFetch<Record<string, unknown>>(`/impact-reports/${reportId}/publish`, {
        method: "POST",
      });
      return mapDetailedImpactReport(resp);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["impactReports"] });
    },
  });
}

// ─── Budget & Expenditure Hooks ─────────────────────────────────────────────

export function useProjectBudget(projectId: string) {
  return useQuery<BudgetVsActual>({
    queryKey: ["projectBudget", projectId],
    queryFn: async () => {
      return apiFetch<BudgetVsActual>(`/projects/${projectId}/budget`);
    },
    enabled: !!projectId,
  });
}

export function useSetProjectBudget() {
  const queryClient = useQueryClient();
  return useMutation<unknown, ApiError, { projectId: string; items: BudgetItemPayload[] }>({
    mutationFn: async ({ projectId, items }) => {
      return apiFetch(`/projects/${projectId}/budget`, {
        method: "PUT",
        body: items,
      });
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["projectBudget", variables.projectId] });
    },
  });
}

export function useProjectExpenditures(projectId: string) {
  return useQuery<Expenditure[]>({
    queryKey: ["projectExpenditures", projectId],
    queryFn: async () => {
      const data = await apiFetch<BackendExpenditure[]>(`/projects/${projectId}/expenditures`);
      return data.map(e => ({
        ...e,
        description: e.description ?? "",
      }));
    },
    enabled: !!projectId,
  });
}

export function useLogExpenditure() {
  const queryClient = useQueryClient();
  return useMutation<unknown, ApiError, { projectId: string; data: ExpenditurePayload }>({
    mutationFn: async ({ projectId, data }) => {
      return apiFetch(`/projects/${projectId}/expenditures`, {
        method: "POST",
        body: data,
      });
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["projectExpenditures", variables.projectId] });
      queryClient.invalidateQueries({ queryKey: ["projectBudget", variables.projectId] });
    },
  });
}

export function useApproveExpenditure() {
  const queryClient = useQueryClient();
  return useMutation<unknown, ApiError, { projectId: string; expenditureId: string }>({
    mutationFn: async ({ projectId, expenditureId }) => {
      return apiFetch(`/projects/${projectId}/expenditures/${expenditureId}/approve`, {
        method: "POST",
      });
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["projectExpenditures", variables.projectId] });
      queryClient.invalidateQueries({ queryKey: ["projectBudget", variables.projectId] });
    },
  });
}

export function useRejectExpenditure() {
  const queryClient = useQueryClient();
  return useMutation<unknown, ApiError, { projectId: string; expenditureId: string }>({
    mutationFn: async ({ projectId, expenditureId }) => {
      return apiFetch(`/projects/${projectId}/expenditures/${expenditureId}/reject`, {
        method: "POST",
      });
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["projectExpenditures", variables.projectId] });
      queryClient.invalidateQueries({ queryKey: ["projectBudget", variables.projectId] });
    },
  });
}

// ─── Donor Impact Hook ──────────────────────────────────────────────────────

export function useDonorImpact() {
  return useQuery<DonorImpact>({
    queryKey: ["donorImpact"],
    queryFn: async () => {
      return apiFetch<DonorImpact>("/users/me/impact");
    },
  });
}

// ─── Kirkpatrick / Evaluation Framework Hooks ───────────────────────────────

export function useKirkpatrickScorecard(reportId: string | undefined) {
  return useQuery<KirkpatrickScorecard | null>({
    queryKey: ["kirkpatrickScorecard", reportId],
    queryFn: async () => {
      try {
        return await apiFetch<KirkpatrickScorecard>(`/impact-reports/${reportId}/scorecard`);
      } catch {
        return null;
      }
    },
    enabled: !!reportId,
  });
}

export function useComputeScorecard() {
  const queryClient = useQueryClient();
  return useMutation<KirkpatrickScorecard, ApiError, string>({
    mutationFn: async (reportId) => {
      return apiFetch<KirkpatrickScorecard>(`/impact-reports/${reportId}/scorecard/compute`, {
        method: "POST",
      });
    },
    onSuccess: (_data, reportId) => {
      queryClient.invalidateQueries({ queryKey: ["kirkpatrickScorecard", reportId] });
    },
  });
}

export function useEvaluationFramework(projectId: string | undefined) {
  return useQuery<EvaluationFramework>({
    queryKey: ["evaluationFramework", projectId],
    queryFn: async () => {
      return apiFetch<EvaluationFramework>(`/projects/${projectId}/evaluation-framework`);
    },
    enabled: !!projectId,
  });
}

export function useSaveEvaluationFramework() {
  const queryClient = useQueryClient();
  return useMutation<EvaluationFramework, ApiError, { projectId: string; indicators: Omit<EvaluationFrameworkIndicator, "id">[] }>({
    mutationFn: async ({ projectId, indicators }) => {
      return apiFetch<EvaluationFramework>(`/projects/${projectId}/evaluation-framework`, {
        method: "PUT",
        body: JSON.stringify({ indicators }),
      });
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["evaluationFramework", variables.projectId] });
    },
  });
}

// ─── Artwork Types ──────────────────────────────────────────────────────────

interface BackendArtworkImage {
  src: string;
  alt: string | null;
  position: number;
}

interface BackendArtwork {
  id: string;
  title: string;
  description: string | null;
  price: number | null;
  regularPrice: number | null;
  salePrice: number | null;
  onSale: boolean;
  currency: string;
  imageUrl: string | null;
  images: BackendArtworkImage[];
  permalink: string | null;
  artistName: string | null;
  artistBio: string | null;
  artistEmail: string | null;
  artistSocialLink: string | null;
  medium: string | null;
  yearCreated: string | null;
  dimensions: string | null;
  editionInfo: string | null;
  stockQuantity: number | null;
  totalSales: number | null;
  status: string;
  wooDateCreated: string | null;
}

interface BackendArtworkOrder {
  id: string;
  artworkTitle: string | null;
  buyerName: string;
  amount: number;
  currency: string;
  status: string;
  orderDate: string | null;
}

export interface ArtworkImage {
  src: string;
  alt: string;
  position: number;
}

export interface FrontendArtwork {
  id: string;
  title: string;
  description: string;
  price: number | null;
  regularPrice: number | null;
  salePrice: number | null;
  onSale: boolean;
  currency: string;
  imageUrl: string;
  images: ArtworkImage[];
  permalink: string;
  artistName: string | null;
  artistBio: string | null;
  artistEmail: string | null;
  artistSocialLink: string | null;
  medium: string | null;
  yearCreated: string | null;
  dimensions: string | null;
  editionInfo: string | null;
  stockQuantity: number | null;
  totalSales: number | null;
  status: string;
  wooDateCreated: string | null;
}

export interface FrontendArtworkOrder {
  id: string;
  artworkTitle: string;
  buyerName: string;
  amount: number;
  currency: string;
  status: string;
  orderDate: string;
}

function mapArtwork(b: BackendArtwork): FrontendArtwork {
  return {
    id: b.id,
    title: b.title,
    description: b.description ?? "",
    price: b.price,
    regularPrice: b.regularPrice,
    salePrice: b.salePrice,
    onSale: b.onSale,
    currency: b.currency,
    imageUrl: b.imageUrl ?? "",
    images: (b.images ?? []).map(img => ({
      src: img.src,
      alt: img.alt ?? "",
      position: img.position,
    })),
    permalink: b.permalink ?? "",
    artistName: b.artistName,
    artistBio: b.artistBio,
    artistEmail: b.artistEmail,
    artistSocialLink: b.artistSocialLink,
    medium: b.medium,
    yearCreated: b.yearCreated,
    dimensions: b.dimensions,
    editionInfo: b.editionInfo,
    stockQuantity: b.stockQuantity,
    totalSales: b.totalSales,
    status: b.status,
    wooDateCreated: b.wooDateCreated,
  };
}

function mapArtworkOrder(b: BackendArtworkOrder): FrontendArtworkOrder {
  return {
    id: b.id,
    artworkTitle: b.artworkTitle ?? "Unknown Artwork",
    buyerName: b.buyerName,
    amount: b.amount,
    currency: b.currency,
    status: formatStatus(b.status),
    orderDate: b.orderDate ?? "",
  };
}

// ─── Budget & Expenditure Types ─────────────────────────────────────────────

interface BackendBudgetCategoryRow {
  category: string;
  name: string | null;
  plannedAmount: number;
  actualSpent: number;
  currency: string;
  remainingAmount: number;
  percentUsed: number;
}

interface BackendBudgetVsActual {
  projectId: string;
  categories: BackendBudgetCategoryRow[];
  totalPlanned: number;
  totalSpent: number;
  currency: string;
}

interface BackendExpenditure {
  id: string;
  category: string;
  amount: number;
  currency: string;
  date: string;
  description: string | null;
  receiptUrl: string | null;
  status: string;
  createdAt: string;
}

export interface BudgetCategoryRow {
  category: string;
  name: string | null;
  plannedAmount: number;
  actualSpent: number;
  currency: string;
  remainingAmount: number;
  percentUsed: number;
}

export interface BudgetVsActual {
  projectId: string;
  categories: BudgetCategoryRow[];
  totalPlanned: number;
  totalSpent: number;
  currency: string;
}

export interface Expenditure {
  id: string;
  category: string;
  amount: number;
  currency: string;
  date: string;
  description: string;
  receiptUrl: string | null;
  status: string;
  createdAt: string;
}

interface BudgetItemPayload {
  category: string;
  name?: string;
  plannedAmount: number;
  currency: string;
  description?: string;
}

interface ExpenditurePayload {
  category: string;
  amount: number;
  currency: string;
  date: string;
  description?: string;
  receiptUrl?: string;
}

// ─── Donor Impact Types ─────────────────────────────────────────────────────

interface BackendKpiImpact {
  name: string;
  userShare: number;
  totalAchieved: number;
  unit: string;
  kirkpatrickLevel: number | null;
}

interface BackendProjectImpact {
  projectId: string;
  projectTitle: string;
  userContribution: number;
  totalRaised: number;
  sharePercentage: number;
  kpiImpacts: BackendKpiImpact[];
}

interface BackendDonorImpact {
  totalContributed: number;
  projectsSupported: number;
  projectImpacts: BackendProjectImpact[];
}

export interface KpiImpact {
  name: string;
  userShare: number;
  totalAchieved: number;
  unit: string;
  kirkpatrickLevel: number;
}

export interface ProjectImpact {
  projectId: string;
  projectTitle: string;
  userContribution: number;
  totalRaised: number;
  sharePercentage: number;
  kpiImpacts: KpiImpact[];
}

export interface DonorImpact {
  totalContributed: number;
  projectsSupported: number;
  projectImpacts: ProjectImpact[];
}

// ─── Impact Report Creation Types ───────────────────────────────────────────

export interface CreateImpactReportPayload {
  title: string;
  reportPeriod: string;
  projectIds?: string[];
  fullSummary: string;
  imageUrl?: string;
  downloadUrl?: string;
  monitoringMethodology?: string;
  dataValidationNotes?: string;
  monitoringPartnerMention?: string;
  kpis?: Array<{
    name: string;
    target: number;
    achieved: number;
    unit: string;
    description?: string;
    previousValue?: number;
    kirkpatrickLevel?: number;
    measurementMethod?: string;
    dataSource?: string;
  }>;
  sroi?: {
    ratio: string;
    narrative: string;
    inputsMonetized: number;
    outputsMonetized: number;
    currency: string;
    calculationPeriod: string;
  };
  financialSummary?: Array<{
    category: string;
    amount: number;
    currency: string;
    description?: string;
  }>;
  fundDistribution?: {
    totalRaised: number;
    distributedToProjects: number;
    platformOperationsPercentage: number;
    currency: string;
    blockchainLink?: string;
  };
  qualitativeData?: Array<{
    type: string;
    title?: string;
    content: string;
    source?: string;
    imageUrl?: string;
  }>;
  projectContext?: {
    problemStatement: string;
    solutionOffered: string;
    targetAudience: string;
    projectGoals?: string[];
  };
}

// ─── WooCommerce Reports Types ──────────────────────────────────────────────

export interface WooReportsData {
  storeCurrency: string;
  sales: unknown;
  topSellers: unknown;
  orderTotals: Array<{ slug: string; name: string; total: number }>;
  customerTotals: Array<{ slug: string; name: string; total: number }>;
}

// ─── Artwork Queries ────────────────────────────────────────────────────────

export function useArtworks() {
  return useQuery<FrontendArtwork[]>({
    queryKey: ["artworks"],
    queryFn: async () => {
      const data = await apiFetch<BackendArtwork[]>("/artworks");
      return data.map(mapArtwork);
    },
  });
}

export function useArtworkOrders() {
  return useQuery<FrontendArtworkOrder[]>({
    queryKey: ["artworkOrders"],
    queryFn: async () => {
      const data = await apiFetch<BackendArtworkOrder[]>("/artworks/orders");
      return data.map(mapArtworkOrder);
    },
  });
}

export function useWooReports(period: string = "month") {
  return useQuery<WooReportsData>({
    queryKey: ["wooReports", period],
    queryFn: async () => {
      return apiFetch<WooReportsData>(`/woo-reports?period=${period}`);
    },
  });
}

// ─── Dashboard Query ────────────────────────────────────────────────────────

export function useDashboardStats() {
  return useQuery<DashboardStats>({
    queryKey: ["dashboardStats"],
    queryFn: async () => {
      const data = await apiFetch<BackendDashboardStats>("/dashboard/stats");
      return {
        role: toFrontendRole(data.role),
        stats: data.stats.map((s) => ({
          title: s.title,
          value: s.value,
          description: s.description ?? undefined,
          trend: s.trend ?? undefined,
          actionLink: s.actionLink ?? undefined,
          actionText: s.actionText ?? undefined,
        })),
      };
    },
  });
}

// ─── Onboarding ─────────────────────────────────────────────────────────────

export interface OnboardRequest {
  role: string;
  name: string;
  bio?: string;
  companyName?: string;
  organizationName?: string;
  missionStatement?: string;
  portfolioUrl?: string;
  focusAreas?: string;
  interests?: string;
  websiteUrl?: string;
}

export function useOnboard() {
  const qc = useQueryClient();
  return useMutation<BackendUserProfile, ApiError, OnboardRequest>({
    mutationFn: (data) =>
      apiFetch<BackendUserProfile>("/users/me/onboard", {
        method: "POST",
        body: data,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["userProfile"] });
    },
  });
}

// ─── Admin: User Management ─────────────────────────────────────────────────

export interface AdminUserListItem {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  onboardingComplete: boolean;
  createdAt: string;
}

interface AdminUserListResponse {
  content: BackendUserProfile[];
  totalElements: number;
  totalPages: number;
  number: number;
}

export interface AdminUserPage {
  content: AdminUserListItem[];
  totalElements: number;
  totalPages: number;
  number: number;
}

export function useAdminUsers(page: number, size: number, search?: string, role?: string) {
  return useQuery<AdminUserPage>({
    queryKey: ["adminUsers", page, size, search, role],
    queryFn: async () => {
      const params: Record<string, string | undefined> = {
        page: String(page),
        size: String(size),
        search: search || undefined,
        role: role || undefined,
      };
      const data = await apiFetch<AdminUserListResponse>("/admin/users", { params });
      return {
        content: data.content.map((u) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          role: toFrontendRole(u.role),
          onboardingComplete: u.onboardingComplete,
          createdAt: u.createdAt,
        })),
        totalElements: data.totalElements,
        totalPages: data.totalPages,
        number: data.number,
      };
    },
  });
}

export function useChangeUserRole() {
  const qc = useQueryClient();
  return useMutation<BackendUserProfile, ApiError, { userId: string; role: string }>({
    mutationFn: ({ userId, role }) =>
      apiFetch<BackendUserProfile>(`/admin/users/${userId}/role`, {
        method: "PUT",
        body: { role },
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["adminUsers"] });
    },
  });
}

// ─── Admin: Subscriptions ───────────────────────────────────────────────────

export interface WooSubscription {
  id: string;
  wooSubscriptionId: number;
  subscriberEmail: string | null;
  subscriberName: string | null;
  status: string;
  billingPeriod: string;
  billingInterval: number;
  total: string | null;
  currency: string | null;
  startDate: string | null;
  nextPaymentDate: string | null;
  endDate: string | null;
}

export interface SubscriptionSummary {
  activeCount: number;
  monthlyRecurringRevenue: number;
  currency: string;
  byStatus: Record<string, number>;
}

export function useMySubscriptions() {
  return useQuery<WooSubscription[]>({
    queryKey: ["mySubscriptions"],
    queryFn: () => apiFetch<WooSubscription[]>("/users/me/subscriptions"),
  });
}

export function useAdminSubscriptions() {
  return useQuery<WooSubscription[]>({
    queryKey: ["adminSubscriptions"],
    queryFn: () => apiFetch<WooSubscription[]>("/admin/subscriptions"),
  });
}

export function useAdminSubscriptionSummary() {
  return useQuery<SubscriptionSummary>({
    queryKey: ["adminSubscriptionSummary"],
    queryFn: () => apiFetch<SubscriptionSummary>("/admin/subscriptions/summary"),
  });
}

// ─── Admin: Fund Distribution ───────────────────────────────────────────────

export interface FundDistributionItem {
  id: string;
  projectId: string;
  projectTitle: string;
  plannedAmount: number;
  actualAmount: number;
  status: string;
  notes: string | null;
  createdAt: string;
  disbursedAt: string | null;
}

export interface MonthlyDistributionOverview {
  period: string;
  totalPoolAvailable: number;
  totalAllocated: number;
  totalDisbursed: number;
  currency: string;
  distributions: FundDistributionItem[];
}

export interface CreateDistributionRequest {
  period: string;
  allocations: { projectId: string; plannedAmount: number; notes?: string }[];
}

export function useDistributionPlan(period: string) {
  return useQuery<MonthlyDistributionOverview>({
    queryKey: ["distributionPlan", period],
    queryFn: () =>
      apiFetch<MonthlyDistributionOverview>("/admin/distributions", {
        params: { period },
      }),
    enabled: !!period,
  });
}

export function useSaveDistributionPlan() {
  const qc = useQueryClient();
  return useMutation<MonthlyDistributionOverview, ApiError, CreateDistributionRequest>({
    mutationFn: (data) =>
      apiFetch<MonthlyDistributionOverview>("/admin/distributions", {
        method: "PUT",
        body: data,
      }),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["distributionPlan", vars.period] });
    },
  });
}

export function useApproveDistribution() {
  const qc = useQueryClient();
  return useMutation<FundDistributionItem, ApiError, string>({
    mutationFn: (id) =>
      apiFetch<FundDistributionItem>(`/admin/distributions/${id}/approve`, {
        method: "POST",
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["distributionPlan"] });
    },
  });
}

export function useDisburseDistribution() {
  const qc = useQueryClient();
  return useMutation<FundDistributionItem, ApiError, string>({
    mutationFn: (id) =>
      apiFetch<FundDistributionItem>(`/admin/distributions/${id}/disburse`, {
        method: "POST",
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["distributionPlan"] });
    },
  });
}

export function useProjectDistributions(projectId: string) {
  return useQuery<FundDistributionItem[]>({
    queryKey: ["projectDistributions", projectId],
    queryFn: () => apiFetch<FundDistributionItem[]>(`/projects/${projectId}/distributions`),
    enabled: !!projectId,
  });
}

// ─── Project Applications (Gap 4) ──────────────────────────────────────────

export interface ProjectApplication {
  id: string;
  projectId: string;
  artistId: string;
  artistName: string;
  artistEmail: string;
  message: string | null;
  portfolioUrl: string | null;
  status: string;
  createdAt: string;
}

export function useApplyToProject() {
  const qc = useQueryClient();
  return useMutation<ProjectApplication, ApiError, { projectId: string; message?: string; portfolioUrl?: string }>({
    mutationFn: ({ projectId, ...body }) =>
      apiFetch<ProjectApplication>(`/projects/${projectId}/applications`, {
        method: "POST",
        body,
      }),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["projectApplications", vars.projectId] });
    },
  });
}

export function useProjectApplications(projectId: string) {
  return useQuery<ProjectApplication[]>({
    queryKey: ["projectApplications", projectId],
    queryFn: () => apiFetch<ProjectApplication[]>(`/projects/${projectId}/applications`),
    enabled: !!projectId,
  });
}

export function useAcceptApplication() {
  const qc = useQueryClient();
  return useMutation<ProjectApplication, ApiError, { projectId: string; applicationId: string }>({
    mutationFn: ({ projectId, applicationId }) =>
      apiFetch<ProjectApplication>(`/projects/${projectId}/applications/${applicationId}/accept`, {
        method: "POST",
      }),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["projectApplications", vars.projectId] });
    },
  });
}

export function useRejectApplication() {
  const qc = useQueryClient();
  return useMutation<ProjectApplication, ApiError, { projectId: string; applicationId: string }>({
    mutationFn: ({ projectId, applicationId }) =>
      apiFetch<ProjectApplication>(`/projects/${projectId}/applications/${applicationId}/reject`, {
        method: "POST",
      }),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["projectApplications", vars.projectId] });
    },
  });
}
