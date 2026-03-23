"use client";

import { useParams } from 'next/navigation';
import Image from 'next/image';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { KpiPerformanceChart } from '@/components/charts/kpi-performance-chart';
import {
  DollarSign,
  Users,
  Target,
  TrendingUp,
  BookOpen,
  FileText,
  Link as LinkIcon,
  Info,
  Download,
  ShieldCheck,
} from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import Link from 'next/link';
import { useImpactReport, usePublishImpactReport, useKirkpatrickScorecard } from '@/hooks/use-api';
import { useAuth } from '@/context/auth-context';
import { Skeleton } from '@/components/ui/skeleton';
import { CheckCircle2 } from 'lucide-react';
import { useState } from 'react';
import { RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, ResponsiveContainer, Tooltip } from 'recharts';

function ReportSkeleton() {
  return (
    <div className="space-y-8">
      <Card className="shadow-xl overflow-hidden">
        <CardHeader className="p-8">
          <Skeleton className="h-6 w-32 mb-2" />
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="h-4 w-48 mt-2" />
        </CardHeader>
        <CardContent className="p-6 space-y-2">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-3/4" />
        </CardContent>
      </Card>
      {Array.from({ length: 3 }).map((_, i) => (
        <Card key={i}>
          <CardHeader>
            <Skeleton className="h-6 w-48" />
          </CardHeader>
          <CardContent className="space-y-3">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

const KIRKPATRICK_LABELS: Record<number, { name: string; color: string }> = {
  1: { name: "Reaction", color: "bg-blue-500" },
  2: { name: "Learning", color: "bg-emerald-500" },
  3: { name: "Behavior", color: "bg-amber-500" },
  4: { name: "Results", color: "bg-purple-500" },
};

const MATURITY_STYLES: Record<string, { label: string; variant: "secondary" | "default" | "outline" | "destructive"; className: string }> = {
  BASIC: { label: "Basic", variant: "secondary", className: "" },
  INTERMEDIATE: { label: "Intermediate", variant: "outline", className: "border-blue-500 text-blue-600" },
  ADVANCED: { label: "Advanced", variant: "outline", className: "border-amber-500 text-amber-600" },
  COMPREHENSIVE: { label: "Comprehensive", variant: "default", className: "bg-green-600 text-white" },
};

export default function DetailedImpactReportPage() {
  const params = useParams();
  const reportId = params.reportId as string;
  const { data: report, isLoading, error } = useImpactReport(reportId);
  const { data: scorecard } = useKirkpatrickScorecard(reportId);
  const { user } = useAuth();
  const publishReport = usePublishImpactReport();
  const [activeLevel, setActiveLevel] = useState<number>(0);

  if (isLoading) {
    return <ReportSkeleton />;
  }

  if (error || !report) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-4 text-center">
        <FileText className="h-16 w-16 text-muted-foreground" />
        <h2 className="text-2xl font-semibold">Report Not Found</h2>
        <p className="text-muted-foreground">
          The impact report you&apos;re looking for could not be found.
        </p>
        <Button asChild>
          <Link href="/impact-reports">View All Reports</Link>
        </Button>
      </div>
    );
  }

  const platformOperationalCosts = report.fundDistribution.totalRaised * (report.fundDistribution.platformOperationsPercentage / 100);
  const totalAccountedFor = report.fundDistribution.distributedToProjects + platformOperationalCosts;

  const isAdmin = user?.role === "Admin";
  const canPublish = isAdmin && report.status === "SUBMITTED";

  async function handlePublish() {
    await publishReport.mutateAsync(reportId);
  }

  return (
    <div className="space-y-8">
      {report.status && report.status !== "PUBLISHED" && (
        <div className={`flex items-center justify-between p-4 rounded-lg border ${
          report.status === "DRAFT" ? "bg-muted border-muted-foreground/20" : "bg-amber-50 dark:bg-amber-950 border-amber-300 dark:border-amber-700"
        }`}>
          <div className="flex items-center gap-2">
            <Badge variant={report.status === "DRAFT" ? "secondary" : "outline"}
              className={report.status === "SUBMITTED" ? "border-amber-500 text-amber-600" : ""}>
              {report.status}
            </Badge>
            <span className="text-sm text-muted-foreground">
              {report.status === "DRAFT" ? "This report is a draft and not yet submitted." : "This report is awaiting admin review."}
            </span>
          </div>
          {canPublish && (
            <Button onClick={handlePublish} disabled={publishReport.isPending} size="sm">
              <CheckCircle2 className="mr-2 h-4 w-4" /> Publish Report
            </Button>
          )}
        </div>
      )}

      <Card className="shadow-xl overflow-hidden">
        <CardHeader className="bg-gradient-to-r from-primary/80 via-primary to-accent/80 text-primary-foreground p-8">
          <div className="flex flex-col md:flex-row justify-between items-start gap-4">
            <div>
              <Badge variant="secondary" className="mb-2 bg-background/20 text-foreground">{report.reportPeriod}</Badge>
              <CardTitle className="text-4xl font-bold">{report.title}</CardTitle>
              <CardDescription className="text-lg text-primary-foreground/90 mt-1">
                Published: {report.publicationDate}
              </CardDescription>
            </div>
            {report.blockchainReferences?.some(r => r.explorerUrl) && (
              <Button variant="outline" className="bg-background/90 text-primary hover:bg-background mt-4 md:mt-0" asChild>
                <a href="#" download target="_blank" rel="noopener noreferrer">
                  <Download className="mr-2 h-5 w-5" /> Download Full Report (PDF)
                </a>
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="p-6">
          <p className="text-lg text-muted-foreground">{report.fullSummary}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><BookOpen className="text-accent h-6 w-6" /> Project Context</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h4 className="font-semibold text-foreground">The Challenge Addressed:</h4>
            <p className="text-muted-foreground">{report.projectContext.problemStatement}</p>
          </div>
          <div>
            <h4 className="font-semibold text-foreground">Our Approach:</h4>
            <p className="text-muted-foreground">{report.projectContext.solutionOffered}</p>
          </div>
          <div>
            <h4 className="font-semibold text-foreground">Target Audience:</h4>
            <p className="text-muted-foreground">{report.projectContext.targetAudience}</p>
          </div>
          <div>
            <h4 className="font-semibold text-foreground">Key Goals:</h4>
            <ul className="list-disc list-inside text-muted-foreground space-y-1">
              {report.projectContext.projectGoals.map(goal => <li key={goal}>{goal}</li>)}
            </ul>
          </div>
        </CardContent>
      </Card>
      
      {scorecard && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Target className="text-primary h-6 w-6" /> Kirkpatrick Impact Assessment
              </CardTitle>
              <Badge variant={MATURITY_STYLES[scorecard.evaluationMaturity]?.variant ?? "secondary"}
                className={MATURITY_STYLES[scorecard.evaluationMaturity]?.className ?? ""}>
                {MATURITY_STYLES[scorecard.evaluationMaturity]?.label ?? scorecard.evaluationMaturity}
              </Badge>
            </div>
            <CardDescription>Four-level evaluation framework measuring impact depth from reaction to results.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-6 md:grid-cols-2">
              <div className="w-full h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={[
                    { level: "L1: Reaction", score: scorecard.level1Score ?? 0, fullMark: 100 },
                    { level: "L2: Learning", score: scorecard.level2Score ?? 0, fullMark: 100 },
                    { level: "L3: Behavior", score: scorecard.level3Score ?? 0, fullMark: 100 },
                    { level: "L4: Results", score: scorecard.level4Score ?? 0, fullMark: 100 },
                  ]}>
                    <PolarGrid />
                    <PolarAngleAxis dataKey="level" tick={{ fontSize: 12 }} />
                    <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fontSize: 10 }} />
                    <Radar name="Score" dataKey="score" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.3} />
                    <Tooltip />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-3">
                {([
                  { level: 1, label: "Reaction", score: scorecard.level1Score },
                  { level: 2, label: "Learning", score: scorecard.level2Score },
                  { level: 3, label: "Behavior", score: scorecard.level3Score },
                  { level: 4, label: "Results", score: scorecard.level4Score },
                ] as const).map(({ level, label, score }) => (
                  <div key={level} className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="font-medium">Level {level} — {label}</span>
                      <span className="text-muted-foreground">{score !== null ? `${score}/100` : "N/A"}</span>
                    </div>
                    <Progress value={score ?? 0} className="h-2" />
                  </div>
                ))}
                <Separator />
                <div className="flex justify-between items-center pt-1">
                  <span className="font-semibold">Overall Score</span>
                  <span className="text-2xl font-bold text-primary">
                    {scorecard.overallScore !== null ? scorecard.overallScore.toFixed(1) : "N/A"}
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <KpiPerformanceChart kpis={report.kpis} title="Key Performance Indicators (KPIs)" description="Tracking progress towards our goals." />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Target className="text-primary h-6 w-6"/>KPI Details by Kirkpatrick Level</CardTitle>
          <CardDescription>Individual performance of each KPI grouped by evaluation depth.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2 mb-4">
            <Button variant={activeLevel === 0 ? "default" : "outline"} size="sm" onClick={() => setActiveLevel(0)}>All</Button>
            {[1, 2, 3, 4].map(lvl => (
              <Button key={lvl} variant={activeLevel === lvl ? "default" : "outline"} size="sm" onClick={() => setActiveLevel(lvl)}>
                L{lvl}: {KIRKPATRICK_LABELS[lvl].name}
              </Button>
            ))}
          </div>
          {report.kpis
            .filter(kpi => activeLevel === 0 || (kpi.kirkpatrickLevel ?? 4) === activeLevel)
            .map(kpi => (
            <Card key={kpi.id} className="p-4 bg-muted/30">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-2">
                <div className="flex items-center gap-2">
                  <h4 className="text-lg font-semibold text-foreground">{kpi.name}</h4>
                  <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium text-white ${KIRKPATRICK_LABELS[kpi.kirkpatrickLevel ?? 4]?.color ?? "bg-gray-500"}`}>
                    L{kpi.kirkpatrickLevel ?? 4}
                  </span>
                </div>
                <Badge variant={kpi.achieved >= kpi.target ? "default" : "secondary"} className={kpi.achieved >= kpi.target ? "bg-green-600/80 text-white" : "bg-orange-400/80 text-white"}>
                  {kpi.target > 0 ? ((kpi.achieved / kpi.target) * 100).toFixed(0) : 'N/A'}% of Target
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground mb-1">{kpi.description}</p>
              <div className="w-full mb-2">
                <div className="flex justify-between text-xs text-muted-foreground mb-1">
                  <span>Achieved: {kpi.achieved.toLocaleString()} {kpi.unit}</span>
                  <span>Target: {kpi.target.toLocaleString()} {kpi.unit}</span>
                </div>
                <Progress value={kpi.target > 0 ? (kpi.achieved / kpi.target) * 100 : 0} className="h-3" />
              </div>
              {kpi.measurementMethod && (
                <p className="text-xs text-muted-foreground">Method: {kpi.measurementMethod}{kpi.dataSource ? ` | Source: ${kpi.dataSource}` : ""}</p>
              )}
              {kpi.previousValue !== undefined && (
                <p className="text-xs text-green-600 dark:text-green-400 flex items-center">
                  <TrendingUp className="h-3 w-3 mr-1" />
                  Up from {kpi.previousValue.toLocaleString()} {kpi.unit} in previous period.
                </p>
              )}
            </Card>
          ))}
          {report.kpis.filter(kpi => activeLevel === 0 || (kpi.kirkpatrickLevel ?? 4) === activeLevel).length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">No KPIs reported at this level.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><TrendingUp className="text-green-600 h-6 w-6" />Social Return on Investment (SROI)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-center">
            <p className="text-5xl font-bold text-green-600">{report.sroi.ratio}</p>
            <p className="text-muted-foreground">Estimated Social Value per $1 Invested ({report.sroi.calculationPeriod})</p>
          </div>
          <p className="text-foreground">{report.sroi.narrative}</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="p-3 bg-muted/50 rounded-md">
              <p className="font-semibold">Monetized Inputs:</p>
              <p>{report.sroi.currency} {report.sroi.inputsMonetized.toLocaleString()}</p>
            </div>
            <div className="p-3 bg-muted/50 rounded-md">
              <p className="font-semibold">Monetized Social Outcomes:</p>
              <p>{report.sroi.currency} {report.sroi.outputsMonetized.toLocaleString()}</p>
            </div>
          </div>
          {report.monitoringPartnerMention && <p className="text-xs text-muted-foreground pt-2">SROI analysis methodology supported by {report.monitoringPartnerMention}</p>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><DollarSign className="text-primary h-6 w-6" />Financial Transparency</CardTitle>
          <CardDescription>Overview of funds raised and how they were utilized for impact.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <h4 className="text-lg font-semibold text-foreground mb-1">Fund Utilization Summary ({report.reportPeriod})</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
              <div className="p-4 bg-muted/30 rounded-lg">
                <p className="text-2xl font-bold text-primary">{report.fundDistribution.currency} {report.fundDistribution.totalRaised.toLocaleString()}</p>
                <p className="text-sm text-muted-foreground">Total Funds Raised for Period/Projects</p>
              </div>
              <div className="p-4 bg-muted/30 rounded-lg">
                <p className="text-2xl font-bold text-green-600">{report.fundDistribution.currency} {report.fundDistribution.distributedToProjects.toLocaleString()}</p>
                <p className="text-sm text-muted-foreground">Directly to Projects</p>
              </div>
              <div className="p-4 bg-muted/30 rounded-lg">
                <p className="text-2xl font-bold text-accent">{report.fundDistribution.platformOperationsPercentage}%</p>
                <p className="text-sm text-muted-foreground">Platform Operations & Support</p>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-2 text-center">
              Remaining funds ({report.fundDistribution.currency} {(report.fundDistribution.totalRaised - totalAccountedFor).toLocaleString()}) are allocated to future project phases or held in reserve as per our financial policy.
            </p>
            {report.fundDistribution.blockchainLink && (
              <div className="text-center mt-3">
                <Button variant="link" asChild>
                  <a href={report.fundDistribution.blockchainLink} target="_blank" rel="noopener noreferrer">
                    <LinkIcon className="mr-2 h-4 w-4" /> View Fund Distribution on Blockchain
                  </a>
                </Button>
              </div>
            )}
          </div>
          <Separator/>
          <div>
            <h4 className="text-lg font-semibold text-foreground mb-2">Expenditure Breakdown</h4>
            <ul className="space-y-2">
              {report.financialSummary.map(item => (
                <li key={item.id} className="text-sm p-3 border rounded-md bg-background hover:bg-muted/50">
                  <div className="flex justify-between items-center">
                    <span>{item.category}:</span>
                    <span className="font-semibold">{item.currency} {item.amount.toLocaleString()}</span>
                  </div>
                  {item.description && <p className="text-xs text-muted-foreground mt-1">{item.description}</p>}
                </li>
              ))}
            </ul>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Users className="text-accent h-6 w-6" />Stories of Impact</CardTitle>
        </CardHeader>
        <CardContent className="grid md:grid-cols-1 gap-6">
          {report.qualitativeData.map(story => (
            <Card key={story.id} className="overflow-hidden shadow-md">
              {story.imageUrl && (
                <div className="aspect-[16/9] relative w-full">
                  <Image src={story.imageUrl} alt={story.title || "Impact Story"} fill className="object-cover" />
                </div>
              )}
              <div className="p-4">
                {story.title && <h4 className="text-lg font-semibold text-foreground mb-1">{story.title}</h4>}
                <blockquote className="border-l-4 border-accent pl-4 italic text-muted-foreground my-2">
                  {story.content}
                </blockquote>
                {story.source && <p className="text-xs text-right text-muted-foreground">- {story.source}</p>}
              </div>
            </Card>
          ))}
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><ShieldCheck className="text-primary h-6 w-6" />Monitoring & Verification</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h4 className="font-semibold text-foreground">Methodology:</h4>
            <p className="text-muted-foreground text-sm">{report.monitoringMethodology}</p>
          </div>
          {report.dataValidationNotes && (
            <div>
              <h4 className="font-semibold text-foreground">Data Validation:</h4>
              <p className="text-muted-foreground text-sm">{report.dataValidationNotes}</p>
            </div>
          )}
          {report.monitoringPartnerMention && (
            <p className="text-sm text-muted-foreground">
              <Info className="inline h-4 w-4 mr-1" />
              {report.monitoringPartnerMention}
            </p>
          )}
          {report.blockchainReferences && report.blockchainReferences.length > 0 && (
            <div>
              <h4 className="font-semibold text-foreground">Blockchain Verifiable References:</h4>
              <ul className="list-disc list-inside space-y-1 mt-1">
                {report.blockchainReferences.map((ref, idx) => (
                  <li key={idx} className="text-sm text-muted-foreground">
                    {ref.description}
                    {ref.explorerUrl && (
                      <Button variant="link" size="sm" asChild className="p-0 ml-1 h-auto">
                        <a href={ref.explorerUrl} target="_blank" rel="noopener noreferrer">
                          (View on Explorer)
                        </a>
                      </Button>
                    )}
                    {ref.transactionHash && <span className="block text-xs truncate">Hash: {ref.transactionHash}</span>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>

      <CardFooter className="mt-8 flex justify-center">
        <Button asChild>
          <Link href="/impact-reports">
            <FileText className="mr-2 h-4 w-4" /> View All Reports
          </Link>
        </Button>
      </CardFooter>
    </div>
  );
}
