"use client";

import { useAuth } from "@/context/auth-context";
import { useAdminSubscriptions, useAdminSubscriptionSummary } from "@/hooks/use-api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader2, RefreshCw, DollarSign, Users, Activity } from "lucide-react";

const STATUS_COLORS: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
  active: "default",
  "on-hold": "secondary",
  cancelled: "destructive",
  expired: "outline",
  "pending-cancel": "secondary",
};

export default function AdminSubscriptionsPage() {
  const { user } = useAuth();
  const { data: subs, isLoading: subsLoading } = useAdminSubscriptions();
  const { data: summary, isLoading: summaryLoading } = useAdminSubscriptionSummary();

  if (user?.role !== "Admin") {
    return <div className="flex justify-center items-center min-h-[50vh]"><h2>Access Denied</h2></div>;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Subscriptions</h1>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Subscriptions</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {summaryLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : (
              <div className="text-2xl font-bold">{summary?.activeCount ?? 0}</div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Monthly Recurring Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {summaryLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : (
              <div className="text-2xl font-bold">
                {summary?.currency ?? "HKD"} {(summary?.monthlyRecurringRevenue ?? 0).toLocaleString()}
              </div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Status Breakdown</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {summaryLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : (
              <div className="flex flex-wrap gap-2">
                {summary?.byStatus && Object.entries(summary.byStatus).map(([status, count]) => (
                  <Badge key={status} variant={STATUS_COLORS[status] ?? "outline"}>
                    {status}: {count}
                  </Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>All Subscriptions</CardTitle></CardHeader>
        <CardContent>
          {subsLoading ? (
            <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin" /></div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Subscriber</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Period</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Next Payment</TableHead>
                  <TableHead>Linked User</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {subs?.map((sub) => (
                  <TableRow key={sub.id}>
                    <TableCell className="font-medium">{sub.subscriberName || "—"}</TableCell>
                    <TableCell>{sub.subscriberEmail || "—"}</TableCell>
                    <TableCell>{sub.currency} {sub.total}</TableCell>
                    <TableCell className="capitalize">Every {sub.billingInterval > 1 ? `${sub.billingInterval} ` : ""}{sub.billingPeriod}{sub.billingInterval > 1 ? "s" : ""}</TableCell>
                    <TableCell>
                      <Badge variant={STATUS_COLORS[sub.status] ?? "outline"} className="capitalize">{sub.status}</Badge>
                    </TableCell>
                    <TableCell>{sub.nextPaymentDate ? new Date(sub.nextPaymentDate).toLocaleDateString() : "—"}</TableCell>
                    <TableCell>{sub.subscriberEmail ? "Linked" : "Unlinked"}</TableCell>
                  </TableRow>
                ))}
                {(!subs || subs.length === 0) && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                      No subscriptions synced yet. Subscriptions will appear after the next WooCommerce sync.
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
