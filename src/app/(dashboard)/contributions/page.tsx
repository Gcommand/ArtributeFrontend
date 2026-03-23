"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { DollarSign, CalendarDays, CheckCircle2, AlertTriangle, Zap, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useAuth } from "@/context/auth-context";
import { useContributions } from "@/hooks/use-api";
import { Skeleton } from "@/components/ui/skeleton";

const formatCurrency = (amount: number, currency: string) => {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);
};

function TableSkeleton() {
  return (
    <div className="space-y-3 p-4">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex gap-4">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-5 w-20" />
          <Skeleton className="h-5 w-20" />
          <Skeleton className="h-5 flex-1" />
        </div>
      ))}
    </div>
  );
}

export default function ContributionsPage() {
  const { user } = useAuth();
  const { data: contributions, isLoading } = useContributions();

  if (user?.role !== "Individual/Business") {
    return (
      <div className="flex flex-col items-center justify-center h-full space-y-4 text-center">
        <AlertTriangle className="w-16 h-16 text-destructive" />
        <h2 className="text-2xl font-semibold">Access Denied</h2>
        <p className="text-muted-foreground">
          You do not have permission to view this page. Contribution history is available for Individual/Business members.
        </p>
        <Button asChild>
          <Link href="/dashboard">Go to Dashboard</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-foreground">Contribution History</h2>
        <p className="text-muted-foreground">
          A record of your generous contributions to various projects and the impact they&apos;ve made.
        </p>
      </div>

      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle>Your Contributions</CardTitle>
          <CardDescription>
            Review details of your past financial support and the social impact achieved.
            Payments are processed securely via our partners.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <TableSkeleton />
          ) : contributions && contributions.length > 0 ? (
            <ScrollArea className="h-[400px] rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[120px]"><CalendarDays className="inline-block mr-2 h-4 w-4 text-muted-foreground" />Date</TableHead>
                    <TableHead>Project</TableHead>
                    <TableHead className="text-right w-[130px]"><DollarSign className="inline-block mr-2 h-4 w-4 text-muted-foreground" />Amount</TableHead>
                    <TableHead className="w-[120px]"><CheckCircle2 className="inline-block mr-2 h-4 w-4 text-muted-foreground" />Status</TableHead>
                    <TableHead><Zap className="inline-block mr-2 h-4 w-4 text-muted-foreground" />Social Impact</TableHead>
                    <TableHead className="w-[150px]">Notes</TableHead>
                    <TableHead className="w-[100px]">Impact</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {contributions.map((contribution) => (
                    <TableRow key={contribution.id}>
                      <TableCell className="font-medium">{contribution.date}</TableCell>
                      <TableCell>{contribution.project}</TableCell>
                      <TableCell className="text-right">{formatCurrency(contribution.amount, contribution.currency)}</TableCell>
                      <TableCell>
                        <Badge variant={contribution.status === "Completed" ? "default" : "secondary"} 
                               className={contribution.status === "Completed" ? "bg-green-600/80 hover:bg-green-600 text-white" : ""}>
                          {contribution.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm">{contribution.impactAchieved}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {contribution.paymentGateway && `Via ${contribution.paymentGateway}`}
                      </TableCell>
                      <TableCell>
                        <Link
                          href="/impact-reports"
                          className="inline-flex text-primary hover:underline"
                          aria-label="View impact reports"
                          title="View impact reports"
                        >
                          <Eye className="h-4 w-4" />
                        </Link>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
          ) : (
            <div className="text-center py-10">
              <DollarSign className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="mt-2 text-lg font-medium">No Contributions Yet</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Start making an impact by supporting a project.
              </p>
              <Button asChild className="mt-4 bg-accent hover:bg-accent/90 text-accent-foreground">
                <Link href="/projects?action=contribute">Explore Projects</Link>
              </Button>
            </div>
          )}
        </CardContent>
        {contributions && contributions.length > 0 && (
          <CardFooter>
            <p className="text-xs text-muted-foreground">
              This is a summary of your contributions. For detailed receipts or tax information, please check your email or contact support. Social impact shown is an estimate based on project reporting.
            </p>
          </CardFooter>
        )}
      </Card>
    </div>
  );
}
