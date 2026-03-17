
"use client"

import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import type { KPI } from '@/types/impact';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface KpiPerformanceChartProps {
  kpis: KPI[];
  title?: string;
  description?: string;
  className?: string;
}

export function KpiPerformanceChart({ kpis, title = "KPI Performance", description, className }: KpiPerformanceChartProps) {
  if (!kpis || kpis.length === 0) {
    return (
      <Card className={cn("shadow-md", className)}>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">No KPI data available for charting.</p>
        </CardContent>
      </Card>
    );
  }

  const chartData = kpis.map(kpi => ({
    name: kpi.name,
    Target: kpi.target,
    Achieved: kpi.achieved,
    unit: kpi.unit, // To be used in tooltip or axis label if needed
  }));

  return (
    <Card className={cn("shadow-md", className)}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300 + kpis.length * 20}>
          <BarChart data={chartData} layout="vertical" margin={{ top: 5, right: 30, left: 100, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis type="number" />
            <YAxis dataKey="name" type="category" width={150} interval={0} angle={0} textAnchor="end" tick={{ fontSize: 12 }}/>
            <Tooltip
              formatter={(value, name, props) => [`${value} ${props.payload.unit || ''}`, name]}
              labelStyle={{ fontWeight: 'bold' }}
              wrapperStyle={{ backgroundColor: 'hsl(var(--background))', border: '1px solid hsl(var(--border))', borderRadius: 'var(--radius)' }}
            />
            <Legend />
            <Bar dataKey="Target" fill="hsl(var(--chart-4))" barSize={20} radius={[0, 4, 4, 0]} />
            <Bar dataKey="Achieved" fill="hsl(var(--chart-1))" barSize={20} radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

