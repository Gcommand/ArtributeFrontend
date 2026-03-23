"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PlusCircle, Trash2, Save, Send, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/context/auth-context";
import { useCreateImpactReport, useSubmitImpactReport, useProjects, type CreateImpactReportPayload } from "@/hooks/use-api";

const KIRKPATRICK_LEVELS = [
  { value: 1, label: "1 — Reaction", hint: "Beneficiary satisfaction, feedback" },
  { value: 2, label: "2 — Learning", hint: "Knowledge or skills gained" },
  { value: 3, label: "3 — Behavior", hint: "Observable behavior changes" },
  { value: 4, label: "4 — Results", hint: "Societal outcomes" },
];

interface KpiEntry {
  name: string; target: number; achieved: number; unit: string; description: string; previousValue?: number;
  kirkpatrickLevel: number; measurementMethod: string; dataSource: string;
}

interface FinancialEntry {
  category: string; amount: number; currency: string; description: string;
}

interface QualitativeEntry {
  type: string; title: string; content: string; source: string; imageUrl: string;
}

const emptyKpi = (): KpiEntry => ({ name: "", target: 0, achieved: 0, unit: "", description: "", kirkpatrickLevel: 4, measurementMethod: "", dataSource: "" });
const emptyFinancial = (): FinancialEntry => ({ category: "", amount: 0, currency: "HKD", description: "" });
const emptyQualitative = (): QualitativeEntry => ({ type: "TESTIMONIAL", title: "", content: "", source: "", imageUrl: "" });

export default function NewImpactReportPage() {
  const router = useRouter();
  const { user } = useAuth();
  const createReport = useCreateImpactReport();
  const submitReport = useSubmitImpactReport();

  const { data: projects } = useProjects();

  const [title, setTitle] = useState("");
  const [reportPeriod, setReportPeriod] = useState("");
  const [fullSummary, setFullSummary] = useState("");
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>([]);
  const [imageUrl, setImageUrl] = useState("");

  // KPIs
  const [kpis, setKpis] = useState<KpiEntry[]>([emptyKpi()]);

  // Financials
  const [financials, setFinancials] = useState<FinancialEntry[]>([emptyFinancial()]);

  // Fund Distribution
  const [fundTotalRaised, setFundTotalRaised] = useState(0);
  const [fundDistributed, setFundDistributed] = useState(0);
  const [fundPlatformPct, setFundPlatformPct] = useState(0);
  const [fundCurrency, setFundCurrency] = useState("HKD");

  // SROI
  const [sroiRatio, setSroiRatio] = useState("");
  const [sroiNarrative, setSroiNarrative] = useState("");
  const [sroiInputs, setSroiInputs] = useState(0);
  const [sroiOutputs, setSroiOutputs] = useState(0);
  const [sroiCurrency, setSroiCurrency] = useState("HKD");
  const [sroiPeriod, setSroiPeriod] = useState("");

  // Qualitative Data
  const [qualitative, setQualitative] = useState<QualitativeEntry[]>([]);

  // Project Context
  const [problemStatement, setProblemStatement] = useState("");
  const [solutionOffered, setSolutionOffered] = useState("");
  const [targetAudience, setTargetAudience] = useState("");
  const [projectGoals, setProjectGoals] = useState("");

  // Monitoring
  const [methodology, setMethodology] = useState("");
  const [validationNotes, setValidationNotes] = useState("");
  const [partnerMention, setPartnerMention] = useState("");

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const canCreate = mounted && (user?.role === "Charity/Social Enterprise" || user?.role === "Admin");

  if (!mounted) {
    return <div className="flex justify-center items-center min-h-[50vh]"><div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full" /></div>;
  }

  if (!canCreate) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-4 text-center">
        <h2 className="text-2xl font-semibold">Access Denied</h2>
        <p className="text-muted-foreground">Only charities and admins can create impact reports.</p>
        <Button asChild><Link href="/impact-reports">Back to Reports</Link></Button>
      </div>
    );
  }

  function buildPayload(): CreateImpactReportPayload {
    return {
      title, reportPeriod, fullSummary, imageUrl: imageUrl || undefined,
      projectIds: selectedProjectIds.length > 0 ? selectedProjectIds : undefined,
      kpis: kpis.filter(k => k.name).map(k => ({
        name: k.name, target: k.target, achieved: k.achieved, unit: k.unit,
        description: k.description || undefined, previousValue: k.previousValue,
        kirkpatrickLevel: k.kirkpatrickLevel,
        measurementMethod: k.measurementMethod || undefined,
        dataSource: k.dataSource || undefined,
      })),
      financialSummary: financials.filter(f => f.category).map(f => ({
        category: f.category, amount: f.amount, currency: f.currency,
        description: f.description || undefined,
      })),
      fundDistribution: fundTotalRaised > 0 ? {
        totalRaised: fundTotalRaised, distributedToProjects: fundDistributed,
        platformOperationsPercentage: fundPlatformPct, currency: fundCurrency,
      } : undefined,
      sroi: sroiRatio ? {
        ratio: sroiRatio, narrative: sroiNarrative, inputsMonetized: sroiInputs,
        outputsMonetized: sroiOutputs, currency: sroiCurrency, calculationPeriod: sroiPeriod,
      } : undefined,
      qualitativeData: qualitative.filter(q => q.content).map(q => ({
        type: q.type, title: q.title || undefined, content: q.content,
        source: q.source || undefined, imageUrl: q.imageUrl || undefined,
      })),
      projectContext: problemStatement ? {
        problemStatement, solutionOffered, targetAudience,
        projectGoals: projectGoals ? projectGoals.split("\n").filter(Boolean) : undefined,
      } : undefined,
      monitoringMethodology: methodology || undefined,
      dataValidationNotes: validationNotes || undefined,
      monitoringPartnerMention: partnerMention || undefined,
    };
  }

  async function handleSaveDraft() {
    const payload = buildPayload();
    await createReport.mutateAsync(payload);
    router.push("/impact-reports");
  }

  async function handleSubmit() {
    const payload = buildPayload();
    const created = await createReport.mutateAsync(payload);
    await submitReport.mutateAsync(created.id);
    router.push("/impact-reports");
  }

  function toggleProject(id: string) {
    setSelectedProjectIds(prev =>
      prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/impact-reports"><ArrowLeft className="h-5 w-5" /></Link>
        </Button>
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Create Impact Report</h2>
          <p className="text-muted-foreground">Build a comprehensive impact report step by step.</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Report Basics</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="title">Report Title *</Label>
              <Input id="title" value={title} onChange={e => setTitle(e.target.value)} placeholder="Q1 2025 Impact Report" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="period">Report Period *</Label>
              <Input id="period" value={reportPeriod} onChange={e => setReportPeriod(e.target.value)} placeholder="January - March 2025" />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="summary">Full Summary *</Label>
            <Textarea id="summary" value={fullSummary} onChange={e => setFullSummary(e.target.value)} rows={4} placeholder="Describe the overall impact achieved during this period..." />
          </div>
          <div className="space-y-2">
            <Label htmlFor="imageUrl">Cover Image URL</Label>
            <Input id="imageUrl" value={imageUrl} onChange={e => setImageUrl(e.target.value)} placeholder="https://..." />
          </div>
          {projects && projects.length > 0 && (
            <div className="space-y-2">
              <Label>Associated Projects</Label>
              <div className="flex flex-wrap gap-2">
                {projects.map(p => (
                  <Button key={p.id} variant={selectedProjectIds.includes(p.id) ? "default" : "outline"} size="sm" onClick={() => toggleProject(p.id)}>
                    {p.title}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Tabs defaultValue="context" className="w-full">
        <TabsList className="grid w-full grid-cols-3 md:grid-cols-6">
          <TabsTrigger value="context">Context</TabsTrigger>
          <TabsTrigger value="kpis">KPIs</TabsTrigger>
          <TabsTrigger value="financials">Financials</TabsTrigger>
          <TabsTrigger value="sroi">SROI</TabsTrigger>
          <TabsTrigger value="qualitative">Stories</TabsTrigger>
          <TabsTrigger value="monitoring">Monitoring</TabsTrigger>
        </TabsList>

        <TabsContent value="context">
          <Card>
            <CardHeader><CardTitle>Project Context</CardTitle><CardDescription>Describe the problem, solution, and target audience.</CardDescription></CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Problem Statement</Label>
                <Textarea value={problemStatement} onChange={e => setProblemStatement(e.target.value)} rows={3} placeholder="What challenge does this project address?" />
              </div>
              <div className="space-y-2">
                <Label>Solution Offered</Label>
                <Textarea value={solutionOffered} onChange={e => setSolutionOffered(e.target.value)} rows={3} placeholder="How does the project solve this problem?" />
              </div>
              <div className="space-y-2">
                <Label>Target Audience</Label>
                <Input value={targetAudience} onChange={e => setTargetAudience(e.target.value)} placeholder="Who benefits from this project?" />
              </div>
              <div className="space-y-2">
                <Label>Project Goals (one per line)</Label>
                <Textarea value={projectGoals} onChange={e => setProjectGoals(e.target.value)} rows={4} placeholder="Improve literacy rates by 20%..." />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="kpis">
          <Card>
            <CardHeader>
              <CardTitle>Key Performance Indicators</CardTitle>
              <CardDescription>Track measurable outcomes. Assign a Kirkpatrick level to classify the depth of each metric.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {KIRKPATRICK_LEVELS.map(level => {
                const levelKpis = kpis.map((kpi, idx) => ({ kpi, idx })).filter(({ kpi }) => kpi.kirkpatrickLevel === level.value);
                return (
                  <div key={level.value} className="space-y-3">
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-semibold">Level {level.label}</h4>
                      <span className="text-xs text-muted-foreground">— {level.hint}</span>
                    </div>
                    {levelKpis.length === 0 && (
                      <p className="text-xs text-muted-foreground italic pl-4">No KPIs at this level yet.</p>
                    )}
                    {levelKpis.map(({ kpi, idx: i }) => (
                      <div key={i} className="grid gap-3 md:grid-cols-5 p-4 border rounded-lg relative ml-4">
                        <div className="space-y-1">
                          <Label className="text-xs">Name</Label>
                          <Input value={kpi.name} onChange={e => { const n = [...kpis]; n[i] = {...kpi, name: e.target.value}; setKpis(n); }} placeholder="Households reached" />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Target</Label>
                          <Input type="number" value={kpi.target} onChange={e => { const n = [...kpis]; n[i] = {...kpi, target: +e.target.value}; setKpis(n); }} />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Achieved</Label>
                          <Input type="number" value={kpi.achieved} onChange={e => { const n = [...kpis]; n[i] = {...kpi, achieved: +e.target.value}; setKpis(n); }} />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Unit</Label>
                          <Input value={kpi.unit} onChange={e => { const n = [...kpis]; n[i] = {...kpi, unit: e.target.value}; setKpis(n); }} placeholder="people" />
                        </div>
                        <div className="flex items-end">
                          <Button variant="ghost" size="icon" onClick={() => setKpis(kpis.filter((_, j) => j !== i))} disabled={kpis.length === 1}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                        <div className="md:col-span-2 space-y-1">
                          <Label className="text-xs">Description</Label>
                          <Input value={kpi.description} onChange={e => { const n = [...kpis]; n[i] = {...kpi, description: e.target.value}; setKpis(n); }} placeholder="Brief description of this KPI" />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Kirkpatrick Level</Label>
                          <select
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                            value={kpi.kirkpatrickLevel}
                            onChange={e => { const n = [...kpis]; n[i] = {...kpi, kirkpatrickLevel: +e.target.value}; setKpis(n); }}
                          >
                            {KIRKPATRICK_LEVELS.map(l => (
                              <option key={l.value} value={l.value}>{l.label}</option>
                            ))}
                          </select>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Method</Label>
                          <Input value={kpi.measurementMethod} onChange={e => { const n = [...kpis]; n[i] = {...kpi, measurementMethod: e.target.value}; setKpis(n); }} placeholder="Survey, test, observation..." />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Data Source</Label>
                          <Input value={kpi.dataSource} onChange={e => { const n = [...kpis]; n[i] = {...kpi, dataSource: e.target.value}; setKpis(n); }} placeholder="SurveyMonkey, internal..." />
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })}
              <Button variant="outline" onClick={() => setKpis([...kpis, emptyKpi()])}>
                <PlusCircle className="mr-2 h-4 w-4" /> Add KPI
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="financials">
          <Card>
            <CardHeader><CardTitle>Financial Summary</CardTitle><CardDescription>Breakdown of expenditures and fund distribution.</CardDescription></CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h4 className="font-semibold mb-3">Expenditure Items</h4>
                {financials.map((f, i) => (
                  <div key={i} className="grid gap-3 md:grid-cols-4 p-3 border rounded-lg mb-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Category</Label>
                      <Input value={f.category} onChange={e => { const n = [...financials]; n[i] = {...f, category: e.target.value}; setFinancials(n); }} placeholder="Program Expenses" />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Amount</Label>
                      <Input type="number" value={f.amount} onChange={e => { const n = [...financials]; n[i] = {...f, amount: +e.target.value}; setFinancials(n); }} />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Currency</Label>
                      <Input value={f.currency} onChange={e => { const n = [...financials]; n[i] = {...f, currency: e.target.value}; setFinancials(n); }} />
                    </div>
                    <div className="flex items-end">
                      <Button variant="ghost" size="icon" onClick={() => setFinancials(financials.filter((_, j) => j !== i))} disabled={financials.length === 1}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                ))}
                <Button variant="outline" size="sm" onClick={() => setFinancials([...financials, emptyFinancial()])}>
                  <PlusCircle className="mr-2 h-4 w-4" /> Add Item
                </Button>
              </div>
              <div>
                <h4 className="font-semibold mb-3">Fund Distribution</h4>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2"><Label>Total Raised</Label><Input type="number" value={fundTotalRaised} onChange={e => setFundTotalRaised(+e.target.value)} /></div>
                  <div className="space-y-2"><Label>Distributed to Projects</Label><Input type="number" value={fundDistributed} onChange={e => setFundDistributed(+e.target.value)} /></div>
                  <div className="space-y-2"><Label>Platform Ops %</Label><Input type="number" value={fundPlatformPct} onChange={e => setFundPlatformPct(+e.target.value)} /></div>
                  <div className="space-y-2"><Label>Currency</Label><Input value={fundCurrency} onChange={e => setFundCurrency(e.target.value)} /></div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sroi">
          <Card>
            <CardHeader><CardTitle>Social Return on Investment</CardTitle><CardDescription>Quantify the social value created.</CardDescription></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2"><Label>SROI Ratio</Label><Input value={sroiRatio} onChange={e => setSroiRatio(e.target.value)} placeholder="1:4.5" /></div>
                <div className="space-y-2"><Label>Calculation Period</Label><Input value={sroiPeriod} onChange={e => setSroiPeriod(e.target.value)} placeholder="Over 12 months" /></div>
                <div className="space-y-2"><Label>Monetized Inputs</Label><Input type="number" value={sroiInputs} onChange={e => setSroiInputs(+e.target.value)} /></div>
                <div className="space-y-2"><Label>Monetized Outputs</Label><Input type="number" value={sroiOutputs} onChange={e => setSroiOutputs(+e.target.value)} /></div>
                <div className="space-y-2"><Label>Currency</Label><Input value={sroiCurrency} onChange={e => setSroiCurrency(e.target.value)} /></div>
              </div>
              <div className="space-y-2"><Label>SROI Narrative</Label><Textarea value={sroiNarrative} onChange={e => setSroiNarrative(e.target.value)} rows={4} placeholder="Explain how the SROI was calculated..." /></div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="qualitative">
          <Card>
            <CardHeader><CardTitle>Stories of Impact</CardTitle><CardDescription>Testimonials, case studies, and stories.</CardDescription></CardHeader>
            <CardContent className="space-y-4">
              {qualitative.map((q, i) => (
                <div key={i} className="p-4 border rounded-lg space-y-3">
                  <div className="flex justify-between items-center">
                    <div className="flex gap-2">
                      {["TESTIMONIAL", "CASE_STUDY", "PHOTO_STORY"].map(t => (
                        <Button key={t} variant={q.type === t ? "default" : "outline"} size="sm"
                          onClick={() => { const n = [...qualitative]; n[i] = {...q, type: t}; setQualitative(n); }}>
                          {t.replace("_", " ")}
                        </Button>
                      ))}
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => setQualitative(qualitative.filter((_, j) => j !== i))}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                  <Input value={q.title} onChange={e => { const n = [...qualitative]; n[i] = {...q, title: e.target.value}; setQualitative(n); }} placeholder="Title" />
                  <Textarea value={q.content} onChange={e => { const n = [...qualitative]; n[i] = {...q, content: e.target.value}; setQualitative(n); }} rows={3} placeholder="Content..." />
                  <div className="grid gap-3 md:grid-cols-2">
                    <Input value={q.source} onChange={e => { const n = [...qualitative]; n[i] = {...q, source: e.target.value}; setQualitative(n); }} placeholder="Source (e.g. Beneficiary A)" />
                    <Input value={q.imageUrl} onChange={e => { const n = [...qualitative]; n[i] = {...q, imageUrl: e.target.value}; setQualitative(n); }} placeholder="Image URL" />
                  </div>
                </div>
              ))}
              <Button variant="outline" onClick={() => setQualitative([...qualitative, emptyQualitative()])}>
                <PlusCircle className="mr-2 h-4 w-4" /> Add Story
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="monitoring">
          <Card>
            <CardHeader><CardTitle>Monitoring & Verification</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2"><Label>Monitoring Methodology</Label><Textarea value={methodology} onChange={e => setMethodology(e.target.value)} rows={3} placeholder="Describe how impact data was collected and verified..." /></div>
              <div className="space-y-2"><Label>Data Validation Notes</Label><Textarea value={validationNotes} onChange={e => setValidationNotes(e.target.value)} rows={2} placeholder="Notes on data quality..." /></div>
              <div className="space-y-2"><Label>Monitoring Partner</Label><Input value={partnerMention} onChange={e => setPartnerMention(e.target.value)} placeholder="e.g. Sopact, Glean DataGood" /></div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <div className="flex justify-end gap-3 pb-8">
        <Button variant="outline" onClick={handleSaveDraft} disabled={!title || !fullSummary || !reportPeriod || createReport.isPending}>
          <Save className="mr-2 h-4 w-4" /> Save as Draft
        </Button>
        <Button onClick={handleSubmit} disabled={!title || !fullSummary || !reportPeriod || createReport.isPending || submitReport.isPending}>
          <Send className="mr-2 h-4 w-4" /> Submit for Review
        </Button>
      </div>
    </div>
  );
}
