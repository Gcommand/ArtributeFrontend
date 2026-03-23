"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import { useProject, useCreateContribution } from "@/hooks/use-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { Loader2, ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function ContributePage() {
  const { projectId } = useParams<{ projectId: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { data: project, isLoading } = useProject(projectId);
  const createContribution = useCreateContribution();
  const { toast } = useToast();

  const [amount, setAmount] = useState("");
  const [paymentGateway, setPaymentGateway] = useState("manual");

  if (user?.role !== "Individual/Business" && user?.role !== "Admin") {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4">
        <h2 className="text-xl font-semibold">Access Denied</h2>
        <p className="text-muted-foreground">Only Individual/Business members can make contributions.</p>
        <Button asChild variant="outline"><Link href="/projects">Browse Projects</Link></Button>
      </div>
    );
  }

  if (isLoading) {
    return <div className="flex justify-center p-12"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  }

  if (!project) {
    return <div className="text-center p-12">Project not found.</div>;
  }

  const fundingPercent = project.fundingGoal
    ? Math.min(100, ((project.fundingRaised ?? 0) / project.fundingGoal) * 100)
    : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createContribution.mutateAsync({
        projectId,
        amount: parseFloat(amount),
        currency: "HKD",
        paymentGateway,
      });
      toast({ title: "Contribution Recorded", description: `Thank you for contributing HKD ${amount} to ${project.title}!` });
      router.push("/contributions");
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to record contribution";
      toast({ title: "Error", description: message, variant: "destructive" });
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild><Link href={`/projects/${projectId}`}><ArrowLeft className="h-4 w-4" /></Link></Button>
        <h1 className="text-2xl font-bold">Contribute to Project</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{project.title}</CardTitle>
          <CardDescription>{project.summary}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {project.fundingGoal && (
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>HKD {(project.fundingRaised ?? 0).toLocaleString()} raised</span>
                <span>of HKD {project.fundingGoal.toLocaleString()}</span>
              </div>
              <Progress value={fundingPercent} className="h-2" />
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Your Contribution</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="amount">Amount (HKD) *</Label>
              <Input id="amount" type="number" min="1" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Enter amount" required />
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[100, 500, 1000].map((preset) => (
                <Button key={preset} type="button" variant="outline" onClick={() => setAmount(String(preset))}>
                  HKD {preset}
                </Button>
              ))}
            </div>
            <Button type="submit" disabled={createContribution.isPending} className="w-full">
              {createContribution.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Confirm Contribution
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
