"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/context/auth-context";
import {
  useDistributionPlan,
  useSaveDistributionPlan,
  useApproveDistribution,
  useDisburseDistribution,
  useProjects,
} from "@/hooks/use-api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Plus, Check, Banknote, PiggyBank, ArrowDownToLine, Wallet } from "lucide-react";

const STATUS_BADGE: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
  PLANNED: "secondary",
  APPROVED: "default",
  DISBURSED: "outline",
};

export default function AdminDistributionsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [period, setPeriod] = useState("");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const now = new Date();
    setPeriod(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`);
  }, []);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [allocAmount, setAllocAmount] = useState("");
  const [allocNotes, setAllocNotes] = useState("");

  const { data: overview, isLoading } = useDistributionPlan(period);
  const { data: projects } = useProjects();
  const savePlan = useSaveDistributionPlan();
  const approveDist = useApproveDistribution();
  const disburseDist = useDisburseDistribution();

  if (!mounted) {
    return <div className="flex justify-center items-center min-h-[50vh]"><Loader2 className="h-6 w-6 animate-spin" /></div>;
  }

  if (user?.role !== "Admin") {
    return <div className="flex justify-center items-center min-h-[50vh]"><h2>Access Denied</h2></div>;
  }

  const handleAddAllocation = async () => {
    if (!selectedProjectId || !allocAmount) return;
    try {
      await savePlan.mutateAsync({
        period,
        allocations: [
          { projectId: selectedProjectId, plannedAmount: parseFloat(allocAmount), notes: allocNotes || undefined },
        ],
      });
      toast({ title: "Allocation Added" });
      setAddDialogOpen(false);
      setSelectedProjectId("");
      setAllocAmount("");
      setAllocNotes("");
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "Failed";
      toast({ title: "Error", description: msg, variant: "destructive" });
    }
  };

  const poolAvailable = overview?.totalPoolAvailable ?? 0;
  const totalAllocated = overview?.totalAllocated ?? 0;
  const totalDisbursed = overview?.totalDisbursed ?? 0;
  const remaining = poolAvailable - totalAllocated;
  const allocPercent = poolAvailable > 0 ? Math.min(100, (totalAllocated / poolAvailable) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-2xl font-bold">Fund Distribution</h1>
        <div className="flex items-center gap-3">
          <Label htmlFor="period">Period</Label>
          <Input
            id="period"
            type="month"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="w-44"
          />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Pool</CardTitle>
            <PiggyBank className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">HKD {poolAvailable.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Contributions received in {period}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Allocated</CardTitle>
            <Banknote className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">HKD {totalAllocated.toLocaleString()}</div>
            <Progress value={allocPercent} className="h-1.5 mt-2" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Disbursed</CardTitle>
            <ArrowDownToLine className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">HKD {totalDisbursed.toLocaleString()}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Remaining</CardTitle>
            <Wallet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${remaining < 0 ? "text-destructive" : ""}`}>
              HKD {remaining.toLocaleString()}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Distribution Plan — {period}</CardTitle>
          <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm"><Plus className="mr-2 h-4 w-4" /> Add Allocation</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Add Fund Allocation</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Project</Label>
                  <Select value={selectedProjectId} onValueChange={setSelectedProjectId}>
                    <SelectTrigger><SelectValue placeholder="Select project" /></SelectTrigger>
                    <SelectContent>
                      {projects?.map((p) => (
                        <SelectItem key={p.id} value={p.id}>{p.title}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Amount (HKD)</Label>
                  <Input type="number" value={allocAmount} onChange={(e) => setAllocAmount(e.target.value)} placeholder="10000" />
                </div>
                <div className="space-y-2">
                  <Label>Notes</Label>
                  <Input value={allocNotes} onChange={(e) => setAllocNotes(e.target.value)} placeholder="Optional notes" />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setAddDialogOpen(false)}>Cancel</Button>
                <Button onClick={handleAddAllocation} disabled={savePlan.isPending}>
                  {savePlan.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Save
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Project</TableHead>
                  <TableHead className="text-right">Planned</TableHead>
                  <TableHead className="text-right">Actual</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Notes</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {overview?.distributions.map((d) => (
                  <TableRow key={d.id}>
                    <TableCell className="font-medium">{d.projectTitle}</TableCell>
                    <TableCell className="text-right">HKD {d.plannedAmount.toLocaleString()}</TableCell>
                    <TableCell className="text-right">HKD {d.actualAmount.toLocaleString()}</TableCell>
                    <TableCell>
                      <Badge variant={STATUS_BADGE[d.status] ?? "outline"}>{d.status}</Badge>
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate">{d.notes || "—"}</TableCell>
                    <TableCell className="text-right space-x-2">
                      {d.status === "PLANNED" && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => approveDist.mutateAsync(d.id)}
                          disabled={approveDist.isPending}
                        >
                          <Check className="mr-1 h-3 w-3" /> Approve
                        </Button>
                      )}
                      {d.status === "APPROVED" && (
                        <Button
                          size="sm"
                          onClick={() => disburseDist.mutateAsync(d.id)}
                          disabled={disburseDist.isPending}
                        >
                          <ArrowDownToLine className="mr-1 h-3 w-3" /> Disburse
                        </Button>
                      )}
                      {d.status === "DISBURSED" && (
                        <span className="text-sm text-muted-foreground">
                          {d.disbursedAt ? new Date(d.disbursedAt).toLocaleDateString() : "Done"}
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
                {(!overview?.distributions || overview.distributions.length === 0) && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                      No allocations for this period yet. Click &quot;Add Allocation&quot; to start.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
