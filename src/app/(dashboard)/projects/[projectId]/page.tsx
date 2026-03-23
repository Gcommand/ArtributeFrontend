"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import Link from "next/link";
import {
  ArrowLeft,
  DollarSign,
  PlusCircle,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Trash2,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";
import {
  useProject,
  useProjectBudget,
  useProjectExpenditures,
  useSetProjectBudget,
  useLogExpenditure,
  useApproveExpenditure,
  useRejectExpenditure,
  useEvaluationFramework,
  useSaveEvaluationFramework,
} from "@/hooks/use-api";
import type { EvaluationFrameworkIndicator } from "@/types/impact";

const formatCurrency = (amount: number, currency: string) => {
  try {
    return new Intl.NumberFormat("en-HK", {
      style: "currency",
      currency,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString()}`;
  }
};

const BUDGET_CATEGORIES = [
  { value: "Personnel", label: "Personnel", hint: "Salaries, wages, benefits for project staff" },
  { value: "Fringe Benefits", label: "Fringe Benefits", hint: "Health insurance, pension, payroll taxes" },
  { value: "Travel & Transportation", label: "Travel & Transportation", hint: "Flights, ground transport, per diem" },
  { value: "Equipment", label: "Equipment", hint: "Computers, tools, machinery" },
  { value: "Supplies & Materials", label: "Supplies & Materials", hint: "Office supplies, program materials" },
  { value: "Contractual Services", label: "Contractual Services", hint: "Consultants, sub-contractors, freelancers" },
  { value: "Training & Capacity Building", label: "Training & Capacity Building", hint: "Workshops, courses, mentoring" },
  { value: "Communication & Outreach", label: "Communication & Outreach", hint: "Marketing, printing, media production" },
  { value: "Monitoring & Evaluation", label: "Monitoring & Evaluation", hint: "Surveys, data collection, audits" },
  { value: "Venue & Facilities", label: "Venue & Facilities", hint: "Rent, venue hire, utilities" },
  { value: "Technology & Software", label: "Technology & Software", hint: "Licenses, subscriptions, hosting" },
  { value: "Administrative / Overhead", label: "Administrative / Overhead", hint: "General office costs, insurance, legal" },
  { value: "Other", label: "Other", hint: "Miscellaneous costs not covered above" },
] as const;

interface BudgetItemForm {
  category: string;
  name: string;
  plannedAmount: number;
  currency: string;
  description: string;
}

const emptyBudgetItem = (): BudgetItemForm => ({
  category: "",
  name: "",
  plannedAmount: 0,
  currency: "HKD",
  description: "",
});

export default function ProjectDetailPage() {
  const params = useParams();
  const projectId =
    typeof params.projectId === "string" ? params.projectId : "";
  const { user } = useAuth();

  const { data: project, isLoading: loadingProject } = useProject(projectId);
  const { data: budget, isLoading: loadingBudget } =
    useProjectBudget(projectId);
  const { data: expenditures, isLoading: loadingExpenditures } =
    useProjectExpenditures(projectId);

  const setBudget = useSetProjectBudget();
  const logExpenditure = useLogExpenditure();
  const approveExp = useApproveExpenditure();
  const rejectExp = useRejectExpenditure();
  const { data: framework } = useEvaluationFramework(projectId);
  const saveFramework = useSaveEvaluationFramework();

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
    setExpDate(new Date().toISOString().split("T")[0]);
  }, []);

  const isCharity = mounted && user?.role === "Charity/Social Enterprise";
  const isAdmin = mounted && user?.role === "Admin";
  const canManageBudget = isCharity || isAdmin;

  const [budgetItems, setBudgetItems] = useState<BudgetItemForm[]>([
    emptyBudgetItem(),
  ]);
  const [budgetDialogOpen, setBudgetDialogOpen] = useState(false);

  const [expCategory, setExpCategory] = useState("");
  const [expAmount, setExpAmount] = useState(0);
  const [expCurrency, setExpCurrency] = useState("HKD");
  const [expDate, setExpDate] = useState("");
  const [expDescription, setExpDescription] = useState("");
  const [expReceiptUrl, setExpReceiptUrl] = useState("");
  const [expDialogOpen, setExpDialogOpen] = useState(false);

  const [fwEditing, setFwEditing] = useState(false);
  const [fwIndicators, setFwIndicators] = useState<Omit<EvaluationFrameworkIndicator, "id">[]>([]);

  const KIRKPATRICK_LEVELS = [
    { value: 1, label: "Reaction", hint: "Beneficiary satisfaction, feedback" },
    { value: 2, label: "Learning", hint: "Knowledge or skills gained" },
    { value: 3, label: "Behavior", hint: "Observable behavior changes" },
    { value: 4, label: "Results", hint: "Societal outcomes" },
  ];

  function startEditFramework() {
    setFwIndicators(
      (framework?.indicators ?? []).map(i => ({
        level: i.level,
        indicatorName: i.indicatorName,
        targetValue: i.targetValue,
        unit: i.unit ?? "",
        measurementMethod: i.measurementMethod ?? "",
        dataSource: i.dataSource ?? "",
        collectionFrequency: i.collectionFrequency ?? "",
        baselineValue: i.baselineValue,
      }))
    );
    setFwEditing(true);
  }

  function addFwIndicator(level: number) {
    setFwIndicators([...fwIndicators, {
      level,
      indicatorName: "",
      targetValue: null,
      unit: "",
      measurementMethod: "",
      dataSource: "",
      collectionFrequency: "QUARTERLY",
      baselineValue: null,
    }]);
  }

  async function handleSaveFramework() {
    await saveFramework.mutateAsync({ projectId, indicators: fwIndicators.filter(i => i.indicatorName) });
    setFwEditing(false);
  }

  if (loadingProject) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="py-20 text-center">
        <h2 className="text-2xl font-semibold">Project Not Found</h2>
        <Button asChild className="mt-4">
          <Link href="/projects">Back to Projects</Link>
        </Button>
      </div>
    );
  }

  async function handleSaveBudget() {
    const items = budgetItems
      .filter((b) => b.category && b.plannedAmount > 0)
      .map((b) => ({
        category: b.category,
        name: b.name || undefined,
        plannedAmount: b.plannedAmount,
        currency: b.currency,
        description: b.description || undefined,
      }));
    await setBudget.mutateAsync({ projectId, items });
    setBudgetDialogOpen(false);
  }

  async function handleLogExpenditure() {
    await logExpenditure.mutateAsync({
      projectId,
      data: {
        category: expCategory,
        amount: expAmount,
        currency: expCurrency,
        date: expDate,
        description: expDescription || undefined,
        receiptUrl: expReceiptUrl || undefined,
      },
    });
    setExpDialogOpen(false);
    setExpCategory("");
    setExpAmount(0);
    setExpDescription("");
    setExpReceiptUrl("");
  }

  const fundingPct =
    project.fundingGoal && project.fundingGoal > 0
      ? ((project.fundingRaised ?? 0) / project.fundingGoal) * 100
      : 0;

  const fundingCurrency = budget?.currency ?? "HKD";

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/projects">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h2 className="text-3xl font-bold tracking-tight">
              {project.title}
            </h2>
            <Badge>{project.status}</Badge>
          </div>
          <p className="text-muted-foreground">
            By {project.organization} | {project.category}
          </p>
        </div>
      </div>

      <Card>
        <CardContent className="pt-6">
          <p className="mb-4 text-muted-foreground">{project.summary}</p>
          {project.fundingGoal != null && project.fundingGoal > 0 && (
            <div>
              <div className="mb-1 flex justify-between text-sm">
                <span>
                  Raised:{" "}
                  {formatCurrency(
                    project.fundingRaised ?? 0,
                    fundingCurrency
                  )}
                </span>
                <span>
                  Goal:{" "}
                  {formatCurrency(project.fundingGoal, fundingCurrency)}
                </span>
              </div>
              <Progress value={Math.min(fundingPct, 100)} className="h-3" />
            </div>
          )}
        </CardContent>
      </Card>

      <Tabs defaultValue="budget">
        <TabsList>
          <TabsTrigger value="budget">Budget</TabsTrigger>
          <TabsTrigger value="expenditures">Expenditures</TabsTrigger>
          <TabsTrigger value="evaluation">Evaluation Framework</TabsTrigger>
        </TabsList>

        <TabsContent value="budget">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Budget vs Actual</CardTitle>
                <CardDescription>
                  Track planned spending against actual expenditures.
                </CardDescription>
              </div>
              {canManageBudget && (
                <Dialog
                  open={budgetDialogOpen}
                  onOpenChange={(open) => {
                    setBudgetDialogOpen(open);
                    if (open) {
                      if (budget && budget.categories.length > 0) {
                        setBudgetItems(
                          budget.categories.map((c) => ({
                            category: c.category,
                            name: c.name ?? "",
                            plannedAmount: c.plannedAmount,
                            currency: c.currency,
                            description: "",
                          }))
                        );
                      } else {
                        setBudgetItems([emptyBudgetItem()]);
                      }
                    }
                  }}
                >
                  <DialogTrigger asChild>
                    <Button size="sm">
                      <DollarSign className="mr-2 h-4 w-4" /> Set Budget
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl">
                    <DialogHeader>
                      <DialogTitle>Set Project Budget</DialogTitle>
                    </DialogHeader>
                    <div className="max-h-96 space-y-4 overflow-y-auto">
                      {budgetItems.map((item, i) => {
                        const catHint = BUDGET_CATEGORIES.find(c => c.value === item.category)?.hint;
                        return (
                        <div
                          key={i}
                          className="space-y-3 rounded-md border p-3"
                        >
                          <div className="flex items-end gap-3">
                            <div className="flex-1 space-y-1">
                              <Label className="text-xs">Category</Label>
                              <Select
                                value={item.category}
                                onValueChange={(val) => {
                                  const n = [...budgetItems];
                                  n[i] = { ...item, category: val };
                                  setBudgetItems(n);
                                }}
                              >
                                <SelectTrigger>
                                  <SelectValue placeholder="Select category" />
                                </SelectTrigger>
                                <SelectContent>
                                  {BUDGET_CATEGORIES.map((cat) => (
                                    <SelectItem key={cat.value} value={cat.value}>
                                      {cat.label}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              {catHint && (
                                <p className="text-[11px] text-muted-foreground">{catHint}</p>
                              )}
                            </div>
                            <Button
                              variant="ghost"
                              size="icon"
                              type="button"
                              className="shrink-0"
                              onClick={() =>
                                setBudgetItems(
                                  budgetItems.filter((_, j) => j !== i)
                                )
                              }
                              disabled={budgetItems.length === 1}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">Item Name</Label>
                            <Input
                              value={item.name}
                              onChange={(e) => {
                                const n = [...budgetItems];
                                n[i] = { ...item, name: e.target.value };
                                setBudgetItems(n);
                              }}
                              placeholder="e.g. Project Manager Salary, Workshop Venue"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <Label className="text-xs">Planned Amount</Label>
                              <Input
                                type="number"
                                min={0}
                                value={item.plannedAmount || ""}
                                onChange={(e) => {
                                  const n = [...budgetItems];
                                  n[i] = {
                                    ...item,
                                    plannedAmount: Number(e.target.value) || 0,
                                  };
                                  setBudgetItems(n);
                                }}
                              />
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs">Currency</Label>
                              <Input
                                value={item.currency}
                                onChange={(e) => {
                                  const n = [...budgetItems];
                                  n[i] = { ...item, currency: e.target.value };
                                  setBudgetItems(n);
                                }}
                              />
                            </div>
                          </div>
                        </div>
                        );
                      })}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      type="button"
                      className="mt-2"
                      onClick={() =>
                        setBudgetItems([...budgetItems, emptyBudgetItem()])
                      }
                    >
                      <PlusCircle className="mr-2 h-4 w-4" /> Add Budget Item
                    </Button>
                    <DialogFooter>
                      <Button
                        onClick={handleSaveBudget}
                        disabled={setBudget.isPending}
                      >
                        Save Budget
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              )}
            </CardHeader>
            <CardContent>
              {loadingBudget ? (
                <div className="space-y-3">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                  ))}
                </div>
              ) : budget && budget.categories.length > 0 ? (
                <div className="space-y-4">
                  {budget.categories.map((cat, idx) => {
                    const label = cat.name ? `${cat.category} – ${cat.name}` : cat.category;
                    return (
                    <div key={`${cat.category}-${cat.name ?? idx}`} className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span className="font-medium">{label}</span>
                        <span className="text-muted-foreground">
                          {formatCurrency(cat.actualSpent, cat.currency)} /{" "}
                          {formatCurrency(cat.plannedAmount, cat.currency)}
                        </span>
                      </div>
                      <Progress
                        value={Math.min(cat.percentUsed, 100)}
                        className={`h-2 ${cat.percentUsed > 100 ? "[&>div]:bg-destructive" : ""}`}
                      />
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>{cat.percentUsed.toFixed(1)}% used</span>
                        <span>
                          {formatCurrency(
                            cat.remainingAmount,
                            cat.currency
                          )}{" "}
                          remaining
                        </span>
                      </div>
                    </div>
                    );
                  })}
                  <Separator />
                  <div className="flex justify-between text-sm font-semibold">
                    <span>Total</span>
                    <span>
                      {formatCurrency(budget.totalSpent, budget.currency)} /{" "}
                      {formatCurrency(
                        budget.totalPlanned,
                        budget.currency
                      )}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="py-8 text-center text-muted-foreground">
                  <DollarSign className="mx-auto mb-2 h-10 w-10" />
                  <p>
                    No budget set yet.
                    {canManageBudget
                      ? " Click 'Set Budget' to get started."
                      : ""}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="expenditures">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Expenditure Log</CardTitle>
                <CardDescription>
                  Record of actual spending against this project.
                </CardDescription>
              </div>
              {canManageBudget && (
                <Dialog open={expDialogOpen} onOpenChange={setExpDialogOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm">
                      <PlusCircle className="mr-2 h-4 w-4" /> Log Expenditure
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Log Expenditure</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label>Budget Item</Label>
                        {budget && budget.categories.length > 0 ? (
                          <Select value={expCategory} onValueChange={(val) => {
                            setExpCategory(val);
                            const match = budget.categories.find(c =>
                              (c.name ? `${c.category} – ${c.name}` : c.category) === val
                            );
                            if (match) setExpCurrency(match.currency);
                          }}>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a budget item" />
                            </SelectTrigger>
                            <SelectContent>
                              {budget.categories.map((c, idx) => {
                                const itemLabel = c.name ? `${c.category} – ${c.name}` : c.category;
                                return (
                                  <SelectItem key={`${itemLabel}-${idx}`} value={itemLabel}>
                                    <div className="flex flex-col">
                                      <span>{itemLabel}</span>
                                      <span className="text-xs text-muted-foreground">
                                        Remaining: {formatCurrency(c.remainingAmount, c.currency)}
                                      </span>
                                    </div>
                                  </SelectItem>
                                );
                              })}
                            </SelectContent>
                          </Select>
                        ) : (
                          <Input
                            value={expCategory}
                            onChange={(e) => setExpCategory(e.target.value)}
                            placeholder="e.g. Personnel – Project Manager"
                          />
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Amount</Label>
                          <Input
                            type="number"
                            min={0}
                            value={expAmount || ""}
                            onChange={(e) =>
                              setExpAmount(Number(e.target.value) || 0)
                            }
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Currency</Label>
                          <Input
                            value={expCurrency}
                            onChange={(e) => setExpCurrency(e.target.value)}
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label>Date</Label>
                        <Input
                          type="date"
                          value={expDate}
                          onChange={(e) => setExpDate(e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Description</Label>
                        <Input
                          value={expDescription}
                          onChange={(e) => setExpDescription(e.target.value)}
                          placeholder="Description"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Receipt URL</Label>
                        <Input
                          value={expReceiptUrl}
                          onChange={(e) => setExpReceiptUrl(e.target.value)}
                          placeholder="https://..."
                        />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button
                        onClick={handleLogExpenditure}
                        disabled={
                          !expCategory ||
                          expAmount <= 0 ||
                          logExpenditure.isPending
                        }
                      >
                        Save
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              )}
            </CardHeader>
            <CardContent>
              {loadingExpenditures ? (
                <div className="space-y-3">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <Skeleton key={i} className="h-10 w-full" />
                  ))}
                </div>
              ) : expenditures && expenditures.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Receipt</TableHead>
                      {isAdmin && <TableHead>Actions</TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {expenditures.map((exp) => (
                      <TableRow key={exp.id}>
                        <TableCell className="whitespace-nowrap">
                          {exp.date}
                        </TableCell>
                        <TableCell>{exp.category}</TableCell>
                        <TableCell className="text-right">
                          {formatCurrency(exp.amount, exp.currency)}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              exp.status === "APPROVED"
                                ? "default"
                                : exp.status === "REJECTED"
                                  ? "destructive"
                                  : "secondary"
                            }
                            className={
                              exp.status === "APPROVED"
                                ? "bg-green-600/80 text-white"
                                : ""
                            }
                          >
                            {exp.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="max-w-[200px] truncate text-sm text-muted-foreground">
                          {exp.description}
                        </TableCell>
                        <TableCell>
                          {exp.receiptUrl && (
                            <a
                              href={exp.receiptUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label="Open receipt"
                            >
                              <ExternalLink className="h-4 w-4 text-primary" />
                            </a>
                          )}
                        </TableCell>
                        {isAdmin && (
                          <TableCell>
                            {exp.status === "PENDING" && (
                              <div className="flex gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  type="button"
                                  onClick={() =>
                                    approveExp.mutate({
                                      projectId,
                                      expenditureId: exp.id,
                                    })
                                  }
                                >
                                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  type="button"
                                  onClick={() =>
                                    rejectExp.mutate({
                                      projectId,
                                      expenditureId: exp.id,
                                    })
                                  }
                                >
                                  <XCircle className="h-4 w-4 text-destructive" />
                                </Button>
                              </div>
                            )}
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="py-8 text-center text-muted-foreground">
                  <p>No expenditures logged yet.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="evaluation">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Kirkpatrick Evaluation Framework</CardTitle>
                <CardDescription>Define what indicators this project should measure at each evaluation level.</CardDescription>
              </div>
              {canManageBudget && !fwEditing && (
                <Button size="sm" onClick={startEditFramework}>
                  Edit Framework
                </Button>
              )}
            </CardHeader>
            <CardContent className="space-y-6">
              {KIRKPATRICK_LEVELS.map(level => {
                const indicators = fwEditing
                  ? fwIndicators.filter(i => i.level === level.value)
                  : (framework?.indicators ?? []).filter(i => i.level === level.value);

                return (
                  <div key={level.value} className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-semibold">Level {level.value} — {level.label}</h4>
                        <span className="text-xs text-muted-foreground">({level.hint})</span>
                      </div>
                      {fwEditing && (
                        <Button variant="ghost" size="sm" onClick={() => addFwIndicator(level.value)}>
                          <PlusCircle className="h-4 w-4 mr-1" /> Add
                        </Button>
                      )}
                    </div>
                    {indicators.length === 0 ? (
                      <p className="text-xs text-muted-foreground italic pl-4">
                        {fwEditing ? "No indicators at this level. Click Add to define one." : "No indicators defined. Consider adding metrics at this level."}
                      </p>
                    ) : (
                      <div className="space-y-2 pl-4">
                        {indicators.map((ind, idx) => {
                          if (fwEditing) {
                            const globalIdx = fwIndicators.indexOf(ind as Omit<EvaluationFrameworkIndicator, "id">);
                            return (
                              <div key={idx} className="grid gap-2 md:grid-cols-6 p-3 border rounded-lg">
                                <div className="md:col-span-2 space-y-1">
                                  <Label className="text-xs">Indicator</Label>
                                  <Input value={ind.indicatorName} onChange={e => {
                                    const n = [...fwIndicators]; n[globalIdx] = { ...n[globalIdx], indicatorName: e.target.value }; setFwIndicators(n);
                                  }} placeholder="e.g. Satisfaction Score" />
                                </div>
                                <div className="space-y-1">
                                  <Label className="text-xs">Target</Label>
                                  <Input type="number" value={ind.targetValue ?? ""} onChange={e => {
                                    const n = [...fwIndicators]; n[globalIdx] = { ...n[globalIdx], targetValue: e.target.value ? +e.target.value : null }; setFwIndicators(n);
                                  }} />
                                </div>
                                <div className="space-y-1">
                                  <Label className="text-xs">Unit</Label>
                                  <Input value={ind.unit} onChange={e => {
                                    const n = [...fwIndicators]; n[globalIdx] = { ...n[globalIdx], unit: e.target.value }; setFwIndicators(n);
                                  }} placeholder="%" />
                                </div>
                                <div className="space-y-1">
                                  <Label className="text-xs">Method</Label>
                                  <Input value={ind.measurementMethod} onChange={e => {
                                    const n = [...fwIndicators]; n[globalIdx] = { ...n[globalIdx], measurementMethod: e.target.value }; setFwIndicators(n);
                                  }} placeholder="Survey" />
                                </div>
                                <div className="flex items-end">
                                  <Button variant="ghost" size="icon" onClick={() => setFwIndicators(fwIndicators.filter((_, j) => j !== globalIdx))}>
                                    <Trash2 className="h-4 w-4 text-destructive" />
                                  </Button>
                                </div>
                              </div>
                            );
                          }
                          return (
                            <div key={idx} className="flex items-center justify-between p-3 border rounded-lg bg-muted/30">
                              <div>
                                <span className="font-medium text-sm">{ind.indicatorName}</span>
                                {ind.targetValue != null && (
                                  <span className="text-xs text-muted-foreground ml-2">(target: {ind.targetValue} {ind.unit})</span>
                                )}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {ind.measurementMethod && <span>{ind.measurementMethod}</span>}
                                {ind.collectionFrequency && <span className="ml-2">| {ind.collectionFrequency}</span>}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
              {fwEditing && (
                <div className="flex gap-2 pt-4">
                  <Button onClick={handleSaveFramework} disabled={saveFramework.isPending}>
                    {saveFramework.isPending ? "Saving..." : "Save Framework"}
                  </Button>
                  <Button variant="outline" onClick={() => setFwEditing(false)}>Cancel</Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
