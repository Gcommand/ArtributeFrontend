
export interface KPI {
  id: string;
  name: string;
  target: number;
  achieved: number;
  unit: string;
  description?: string;
  previousValue?: number;
  kirkpatrickLevel?: number;
  measurementMethod?: string;
  dataSource?: string;
  collectionDate?: string;
}

export interface KirkpatrickScorecard {
  reportId: string;
  level1Score: number | null;
  level2Score: number | null;
  level3Score: number | null;
  level4Score: number | null;
  overallScore: number | null;
  evaluationMaturity: 'BASIC' | 'INTERMEDIATE' | 'ADVANCED' | 'COMPREHENSIVE';
  notes: string | null;
  computedAt: string;
}

export interface EvaluationFrameworkIndicator {
  id?: string;
  level: number;
  indicatorName: string;
  targetValue: number | null;
  unit: string;
  measurementMethod: string;
  dataSource: string;
  collectionFrequency: string;
  baselineValue: number | null;
}

export interface EvaluationFramework {
  projectId: string;
  indicators: EvaluationFrameworkIndicator[];
}

export interface SROI {
  ratio: string; // e.g., "1:4.5"
  narrative: string; // Explanation of the SROI
  inputsMonetized: number;
  outputsMonetized: number;
  currency: string;
  calculationPeriod: string; // e.g., "Over 12 months"
}

export interface FinancialSummaryItem {
  id: string;
  category: string; // e.g., "Program Expenses", "Admin Costs", "Fundraising"
  amount: number;
  currency: string;
  description?: string;
}

export interface FundDistribution {
  totalRaised: number;
  distributedToProjects: number;
  platformOperationsPercentage: number; // e.g. 10 for 10%
  currency: string;
  details?: Array<{ project: string; amount: number; transactionDate: string }>;
  blockchainLink?: string; // Link to blockchain explorer for fund distribution
}

export interface QualitativeData {
  id: string;
  type: "testimonial" | "case_study" | "photo_story";
  title?: string;
  content: string;
  source?: string; // e.g., "Beneficiary A", "Project Lead"
  imageUrl?: string;
  imageAlt?: string;
  dataAiHint?: string;
}

export interface ProjectContext {
  problemStatement: string;
  solutionOffered: string;
  targetAudience: string;
  projectGoals: string[];
}

// This extends the basic report info used on the listing page
export interface DetailedImpactReport {
  id: string; // Matches the ID from the listing page
  title: string;
  status?: string;
  reportPeriod: string; // e.g., "Q1 2024", "January - March 2024"
  publicationDate: string;
  projectIds: string[]; // IDs of projects covered by this report
  fullSummary: string; // More detailed than the card summary

  kpis: KPI[];
  sroi: SROI;
  financialSummary: FinancialSummaryItem[]; // Detailed breakdown of expenditures
  fundDistribution: FundDistribution; // How overall funds were used
  qualitativeData: QualitativeData[];
  projectContext: ProjectContext;

  monitoringMethodology: string; // Brief description of how data was collected/verified
  dataValidationNotes?: string; // Notes on data validation processes

  // Placeholder for Sopact/GleanDataGood integration mention
  monitoringPartnerMention?: string; // e.g., "Impact data analyzed using Sopact."
  
  // Blockchain related transparency
  blockchainReferences?: Array<{
    description: string; // e.g., "Milestone 1 Verification", "Fund Transfer Record"
    transactionHash?: string;
    explorerUrl?: string; // Link to a blockchain explorer for this specific reference
  }>;
}

// This is the type for the overview cards on /impact-reports
export interface ImpactReportSummary {
  id: string;
  title: string;
  status?: string;
  date: string; // Publication date
  summary: string; // Short summary for the card
  imageUrl: string;
  dataAiHint: string;
  downloadUrl?: string; // Optional direct download for summary PDF
  viewUrl: string; // URL to the detailed report page
  sroi_summary?: string; // e.g. "1:4.5 SROI"
  key_kpi_summary?: string; // e.g. "85% Target Met"
}

