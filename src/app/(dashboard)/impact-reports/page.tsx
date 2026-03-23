"use client";

import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileText, Download, BarChartBig, Eye, TrendingUp, Target, PlusCircle } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { useImpactReports } from "@/hooks/use-api";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/auth-context";
import { useState, useEffect } from "react";

function ReportCardSkeleton() {
  return (
    <Card className="flex flex-col shadow-lg">
      <CardHeader className="pb-2">
        <Skeleton className="w-full aspect-[16/10] rounded-lg mb-4" />
        <Skeleton className="h-6 w-3/4" />
        <Skeleton className="h-3 w-1/3 mt-2" />
      </CardHeader>
      <CardContent className="flex-grow space-y-2">
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-2/3" />
      </CardContent>
      <CardFooter className="flex justify-end gap-2">
        <Skeleton className="h-8 w-28" />
      </CardFooter>
    </Card>
  );
}

function statusBadge(status?: string) {
  if (!status || status === "PUBLISHED") return null;
  const variant = status === "DRAFT" ? "secondary" : "outline";
  const className = status === "SUBMITTED"
    ? "border-amber-500 text-amber-600 bg-amber-50 dark:bg-amber-950 dark:text-amber-400"
    : "";
  return <Badge variant={variant} className={className}>{status}</Badge>;
}

export default function ImpactReportsPage() {
  const { data: reports, isLoading } = useImpactReports();
  const { user } = useAuth();
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const canCreate = mounted && (user?.role === "Charity/Social Enterprise" || user?.role === "Admin");
  const canSeeFilters = canCreate;

  const filtered = reports?.filter(r => {
    if (statusFilter === "ALL") return true;
    return r.status === statusFilter;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-foreground">Impact Reports</h2>
          <p className="text-muted-foreground">
            Explore detailed reports on the progress and measurable social impact of projects.
          </p>
        </div>
        {canCreate && (
          <Button asChild className="bg-accent hover:bg-accent/90 text-accent-foreground">
            <Link href="/impact-reports/new">
              <PlusCircle className="mr-2 h-4 w-4" /> Create Report
            </Link>
          </Button>
        )}
      </div>

      {canSeeFilters && (
        <div className="flex gap-2 flex-wrap">
          {["ALL", "DRAFT", "SUBMITTED", "PUBLISHED"].map((s) => (
            <Button
              key={s}
              variant={statusFilter === s ? "default" : "outline"}
              size="sm"
              onClick={() => setStatusFilter(s)}
            >
              {s === "ALL" ? "All" : s.charAt(0) + s.slice(1).toLowerCase()}
            </Button>
          ))}
        </div>
      )}

      {isLoading ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <ReportCardSkeleton key={i} />
          ))}
        </div>
      ) : filtered && filtered.length > 0 ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((report) => (
            <Card key={report.id} className="flex flex-col shadow-lg hover:shadow-xl transition-shadow duration-300">
              <CardHeader className="pb-2">
                {report.imageUrl && (
                  <div className="mb-4 overflow-hidden rounded-lg">
                    <Image 
                      src={report.imageUrl} 
                      alt={report.title} 
                      width={400} 
                      height={250} 
                      className="object-cover aspect-[16/10] w-full"
                    />
                  </div>
                )}
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="flex items-start gap-2 text-xl">
                    <BarChartBig className="h-6 w-6 text-primary flex-shrink-0 mt-1" />
                    <span>{report.title}</span>
                  </CardTitle>
                  {statusBadge(report.status)}
                </div>
                <CardDescription>Published: {report.date}</CardDescription>
              </CardHeader>
              <CardContent className="flex-grow space-y-3">
                <p className="text-sm text-muted-foreground line-clamp-3">{report.summary}</p>
                <div className="space-y-1 text-xs">
                  {report.sroi_summary && (
                    <div className="flex items-center">
                      <TrendingUp className="h-4 w-4 mr-2 text-green-600" />
                      <span className="font-semibold">SROI:</span>&nbsp;
                      <Badge variant="secondary" className="bg-green-100 text-green-700 dark:bg-green-700 dark:text-green-100">{report.sroi_summary}</Badge>
                    </div>
                  )}
                  {report.key_kpi_summary && (
                    <div className="flex items-center">
                      <Target className="h-4 w-4 mr-2 text-blue-600" />
                      <span className="font-semibold">Key Highlight:</span>&nbsp;
                      <Badge variant="secondary" className="bg-blue-100 text-blue-700 dark:bg-blue-700 dark:text-blue-100">{report.key_kpi_summary}</Badge>
                    </div>
                  )}
                </div>
              </CardContent>
              <CardFooter className="flex flex-col sm:flex-row justify-end gap-2 items-stretch sm:items-center">
                <Button variant="ghost" size="sm" asChild className="flex-grow sm:flex-grow-0">
                  <Link href={report.viewUrl}>
                    <Eye className="mr-2 h-4 w-4" /> View Full Report
                  </Link>
                </Button>
                {report.downloadUrl && (
                  <Button variant="outline" size="sm" asChild className="flex-grow sm:flex-grow-0">
                    <a href={report.downloadUrl} download target="_blank" rel="noopener noreferrer">
                      <Download className="mr-2 h-4 w-4" /> Download Summary
                    </a>
                  </Button>
                )}
              </CardFooter>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="shadow-md">
          <CardContent className="py-10 text-center">
            <FileText className="mx-auto h-12 w-12 text-muted-foreground" />
            <h3 className="mt-2 text-lg font-medium">No Impact Reports Available Yet</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {canCreate ? "Create your first impact report to get started." : "Check back soon for updates on project impacts."}
            </p>
            {canCreate && (
              <Button asChild className="mt-4">
                <Link href="/impact-reports/new">
                  <PlusCircle className="mr-2 h-4 w-4" /> Create Report
                </Link>
              </Button>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
