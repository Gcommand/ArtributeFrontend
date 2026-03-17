"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useWooReports, useArtworks, useArtworkOrders } from "@/hooks/use-api";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DollarSign,
  ShoppingCart,
  Users,
  TrendingUp,
  Package,
  BarChart3,
} from "lucide-react";
import { useState } from "react";

function formatCurrency(value: string | number, currency: string) {
  const num = typeof value === "string" ? parseFloat(value) : value;
  if (isNaN(num)) return String(value);
  return new Intl.NumberFormat("en-HK", {
    style: "currency",
    currency: currency || "HKD",
  }).format(num);
}

function StatCardSkeleton() {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-5 w-5" />
      </CardHeader>
      <CardContent>
        <Skeleton className="h-8 w-20" />
        <Skeleton className="h-3 w-32 mt-1" />
      </CardContent>
    </Card>
  );
}

function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
}: {
  title: string;
  value: string;
  subtitle?: string;
  icon: React.ElementType;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <Icon className="h-5 w-5 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        {subtitle && <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>}
      </CardContent>
    </Card>
  );
}

function OrderStatusTable({ orderTotals }: { orderTotals: Array<{ slug: string; name: string; total: number }> }) {
  if (!orderTotals || orderTotals.length === 0) {
    return <p className="text-sm text-muted-foreground">No order data available.</p>;
  }
  const total = orderTotals.reduce((sum, o) => sum + o.total, 0);

  return (
    <div className="space-y-3">
      {orderTotals.map((o) => (
        <div key={o.slug} className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Badge
              variant={
                o.slug === "completed" ? "default" :
                o.slug === "processing" ? "outline" :
                "secondary"
              }
              className="w-24 justify-center text-xs"
            >
              {o.name}
            </Badge>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-sm font-medium">{o.total}</span>
            {total > 0 && (
              <div className="w-24 bg-muted rounded-full h-2">
                <div
                  className="bg-primary rounded-full h-2 transition-all"
                  style={{ width: `${(o.total / total) * 100}%` }}
                />
              </div>
            )}
          </div>
        </div>
      ))}
      <div className="flex items-center justify-between pt-2 border-t">
        <span className="font-semibold text-sm">Total</span>
        <span className="font-mono font-bold">{total}</span>
      </div>
    </div>
  );
}

function CustomerTable({ customerTotals }: { customerTotals: Array<{ slug: string; name: string; total: number }> }) {
  if (!customerTotals || customerTotals.length === 0) {
    return <p className="text-sm text-muted-foreground">No customer data available.</p>;
  }
  const total = customerTotals.reduce((sum, c) => sum + c.total, 0);

  return (
    <div className="space-y-3">
      {customerTotals.map((c) => (
        <div key={c.slug} className="flex items-center justify-between">
          <span className="text-sm">{c.name}</span>
          <span className="font-mono text-sm font-medium">{c.total}</span>
        </div>
      ))}
      <div className="flex items-center justify-between pt-2 border-t">
        <span className="font-semibold text-sm">Total</span>
        <span className="font-mono font-bold">{total}</span>
      </div>
    </div>
  );
}

export default function SalesDashboardPage() {
  const [period, setPeriod] = useState("year");
  const { data: reports, isLoading: reportsLoading } = useWooReports(period);
  const { data: artworks } = useArtworks();
  const { data: orders } = useArtworkOrders();

  const currency = reports?.storeCurrency || "HKD";

  // Extract sales summary from the reports response
  const salesData = reports?.sales;
  const salesArray = Array.isArray(salesData) ? salesData : salesData ? [salesData] : [];
  const salesSummary = salesArray.length > 0 ? (salesArray[0] as Record<string, unknown>) : null;

  const totalSales = salesSummary?.total_sales as string | undefined;
  const totalOrders = salesSummary?.total_orders as number | undefined;
  const totalItems = salesSummary?.total_items as number | undefined;
  const totalCustomers = salesSummary?.total_customers as number | undefined;

  const publishedCount = artworks?.filter((a) => a.status === "ACTIVE").length ?? 0;
  const draftCount = artworks?.filter((a) => a.status === "DRAFT").length ?? 0;
  const totalStock = artworks
    ?.filter((a) => a.stockQuantity != null)
    .reduce((sum, a) => sum + (a.stockQuantity ?? 0), 0) ?? 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
          <BarChart3 className="h-8 w-8" />
          Sales Dashboard
        </h1>
        <p className="text-muted-foreground mt-1">
          WooCommerce store analytics from artribute.org
        </p>
      </div>

      <Tabs value={period} onValueChange={setPeriod}>
        <TabsList>
          <TabsTrigger value="week">This Week</TabsTrigger>
          <TabsTrigger value="month">This Month</TabsTrigger>
          <TabsTrigger value="year">This Year</TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Summary Cards */}
      {reportsLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <StatCardSkeleton key={i} />)}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Total Revenue"
            value={totalSales ? formatCurrency(totalSales, currency) : formatCurrency(0, currency)}
            subtitle={`${period === "week" ? "This week" : period === "month" ? "This month" : "This year"}`}
            icon={DollarSign}
          />
          <StatCard
            title="Orders"
            value={String(totalOrders ?? 0)}
            subtitle={`${totalItems ?? 0} items sold`}
            icon={ShoppingCart}
          />
          <StatCard
            title="Customers"
            value={String(totalCustomers ?? 0)}
            subtitle="In selected period"
            icon={Users}
          />
          <StatCard
            title="Products Listed"
            value={String(publishedCount)}
            subtitle={`${draftCount} drafts, ${totalStock} total stock`}
            icon={Package}
          />
        </div>
      )}

      {/* Detail Cards */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShoppingCart className="h-5 w-5" />
              Orders by Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            {reportsLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-6 w-full" />
                ))}
              </div>
            ) : (
              <OrderStatusTable orderTotals={reports?.orderTotals ?? []} />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Users className="h-5 w-5" />
              Customer Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent>
            {reportsLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 2 }).map((_, i) => (
                  <Skeleton key={i} className="h-6 w-full" />
                ))}
              </div>
            ) : (
              <CustomerTable customerTotals={reports?.customerTotals ?? []} />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="h-5 w-5" />
              Top Artworks by Stock
            </CardTitle>
          </CardHeader>
          <CardContent>
            {artworks ? (
              <div className="space-y-3">
                {artworks
                  .filter((a) => a.status === "ACTIVE")
                  .sort((a, b) => (b.stockQuantity ?? 0) - (a.stockQuantity ?? 0))
                  .slice(0, 5)
                  .map((a) => (
                    <div key={a.id} className="flex items-center justify-between">
                      <span className="text-sm truncate max-w-[200px]">{a.title}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">
                          {formatCurrency(a.price ?? 0, a.currency)}
                        </span>
                        <Badge variant={a.stockQuantity && a.stockQuantity > 0 ? "default" : "secondary"}>
                          {a.stockQuantity ?? "?"} in stock
                        </Badge>
                      </div>
                    </div>
                  ))}
                {artworks.filter((a) => a.status === "ACTIVE").length === 0 && (
                  <p className="text-sm text-muted-foreground">No published artworks.</p>
                )}
              </div>
            ) : (
              <Skeleton className="h-24 w-full" />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Package className="h-5 w-5" />
              Recent Member Hub Orders
            </CardTitle>
          </CardHeader>
          <CardContent>
            {orders && orders.length > 0 ? (
              <div className="space-y-3">
                {orders.slice(0, 5).map((o) => (
                  <div key={o.id} className="flex items-center justify-between">
                    <div className="min-w-0">
                      <p className="text-sm truncate">{o.artworkTitle}</p>
                      <p className="text-xs text-muted-foreground">{o.buyerName}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">
                        {formatCurrency(o.amount, o.currency)}
                      </span>
                      <Badge variant={o.status === "Completed" ? "default" : "secondary"}>
                        {o.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No orders yet. Orders from artribute.org will appear here once customers purchase artworks.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
