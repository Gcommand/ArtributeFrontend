"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ArrowUpRight, Users, Zap, Palette as PaletteIcon, Target, TrendingUp, X, Sparkles } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { useAuth } from "@/context/auth-context";
import { useDashboardStats, useDonorImpact, type StatCard as StatCardType } from "@/hooks/use-api";
import { Skeleton } from "@/components/ui/skeleton";

function StatCard({ title, value, description, trend, actionLink, actionText }: StatCardType) {
  return (
    <Card className="shadow-md hover:shadow-lg transition-shadow duration-300">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        {description && <p className="text-xs text-muted-foreground">{description}</p>}
        {trend && <p className="text-xs text-muted-foreground pt-1">{trend}</p>}
        {actionLink && actionText && (
          <Button variant="link" asChild className="px-0 pt-2 text-primary">
            <Link href={actionLink}>{actionText} <ArrowUpRight className="ml-1 h-4 w-4" /></Link>
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

function StatCardSkeleton() {
  return (
    <Card className="shadow-md">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <Skeleton className="h-4 w-24" />
      </CardHeader>
      <CardContent>
        <Skeleton className="h-8 w-16 mb-2" />
        <Skeleton className="h-3 w-32" />
      </CardContent>
    </Card>
  );
}

function DonorImpactSection() {
  const { data: impact, isLoading } = useDonorImpact();

  if (isLoading) {
    return (
      <Card className="shadow-md">
        <CardHeader><Skeleton className="h-6 w-48" /></CardHeader>
        <CardContent className="space-y-3">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (!impact || impact.projectsSupported === 0) {
    return null;
  }

  return (
    <Card className="shadow-md">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Target className="h-5 w-5 text-primary" /> Your Impact
        </CardTitle>
        <CardDescription>See how your contributions are making a difference.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="p-4 bg-muted/30 rounded-lg text-center">
            <p className="text-2xl font-bold text-primary">${impact.totalContributed.toLocaleString()}</p>
            <p className="text-sm text-muted-foreground">Total Contributed</p>
          </div>
          <div className="p-4 bg-muted/30 rounded-lg text-center">
            <p className="text-2xl font-bold text-primary">{impact.projectsSupported}</p>
            <p className="text-sm text-muted-foreground">Projects Supported</p>
          </div>
          <div className="p-4 bg-muted/30 rounded-lg text-center">
            <p className="text-2xl font-bold text-primary">{impact.projectImpacts.reduce((sum, p) => sum + p.kpiImpacts.length, 0)}</p>
            <p className="text-sm text-muted-foreground">Impact Outcomes</p>
          </div>
        </div>

        {impact.projectImpacts.map((pi) => (
          <Card key={pi.projectId} className="p-4">
            <div className="flex justify-between items-start mb-3">
              <div>
                <h4 className="font-semibold">{pi.projectTitle}</h4>
                <p className="text-sm text-muted-foreground">
                  Your share: {pi.sharePercentage.toFixed(1)}% (${pi.userContribution.toLocaleString()} of ${pi.totalRaised.toLocaleString()})
                </p>
              </div>
              <Badge variant="secondary">{pi.sharePercentage.toFixed(1)}%</Badge>
            </div>
            <Progress value={Math.min(100, pi.sharePercentage)} className="h-2" />
            {pi.kpiImpacts.length > 0 && (
              <div className="space-y-3 mt-3">
                {[
                  { level: 1, name: "Reaction" },
                  { level: 2, name: "Learning" },
                  { level: 3, name: "Behavior" },
                  { level: 4, name: "Results" },
                ].map(({ level, name }) => {
                  const levelKpis = pi.kpiImpacts.filter(k => (k.kirkpatrickLevel ?? 4) === level);
                  if (levelKpis.length === 0) return null;
                  return (
                    <div key={level}>
                      <p className="text-xs font-medium text-muted-foreground mb-1">Level {level} — {name}</p>
                      {levelKpis.map((kpi, idx) => (
                        <div key={idx} className="flex items-center justify-between text-sm pl-3">
                          <span className="flex items-center gap-1">
                            <TrendingUp className="h-3 w-3 text-green-600" />
                            {kpi.name}
                          </span>
                          <span className="text-muted-foreground">
                            ~{Math.round(kpi.userShare).toLocaleString()} {kpi.unit}
                            <span className="text-xs ml-1">(of {kpi.totalAchieved.toLocaleString()})</span>
                          </span>
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        ))}
      </CardContent>
    </Card>
  );
}

const WELCOME_CONFIG: Record<string, { message: string; actions: { label: string; href: string }[] }> = {
  Artist: {
    message: "Welcome to Artribute! Showcase your art and collaborate with charities to make a real impact.",
    actions: [
      { label: "Complete Your Profile", href: "/profile" },
      { label: "Browse Projects", href: "/projects" },
      { label: "View Artworks", href: "/artworks" },
    ],
  },
  "Individual/Business": {
    message: "Welcome! Support impactful charity projects through art. Your contributions create lasting change.",
    actions: [
      { label: "Browse Projects", href: "/projects" },
      { label: "Make a Contribution", href: "/contributions" },
      { label: "View Impact Reports", href: "/impact-reports" },
    ],
  },
  "Charity/Social Enterprise": {
    message: "Welcome! Submit projects, manage budgets, and report on your community impact through Artribute.",
    actions: [
      { label: "Submit a Project", href: "/projects/submit" },
      { label: "Create Impact Report", href: "/impact-reports/new" },
      { label: "View Projects", href: "/projects" },
    ],
  },
};

function WelcomeBanner({ role }: { role: string }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (localStorage.getItem("artribute_show_welcome") === "true") {
      setVisible(true);
    }
  }, []);

  if (!visible) return null;

  const config = WELCOME_CONFIG[role] ?? WELCOME_CONFIG["Individual/Business"];

  const dismiss = () => {
    localStorage.removeItem("artribute_show_welcome");
    setVisible(false);
  };

  return (
    <Card className="border-primary/30 bg-primary/5 shadow-md">
      <CardContent className="pt-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <Sparkles className="h-6 w-6 text-primary flex-shrink-0 mt-0.5" />
            <div className="space-y-3">
              <p className="font-medium">{config.message}</p>
              <div className="flex flex-wrap gap-2">
                {config.actions.map((action) => (
                  <Button key={action.href} variant="outline" size="sm" asChild>
                    <Link href={action.href}>{action.label}</Link>
                  </Button>
                ))}
              </div>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={dismiss} className="flex-shrink-0">
            <X className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const { data, isLoading } = useDashboardStats();

  const userRole = user?.role;
  const userName = user?.name ?? "Member";

  let welcomeMessage = `Welcome back, ${userName}!`;
  if (userRole === "Artist") {
    welcomeMessage = `Hello ${userName}, ready to create and inspire?`;
  } else if (userRole === "Individual/Business") {
    welcomeMessage = `Welcome ${userName}, let's make an impact together!`;
  } else if (userRole === "Charity/Social Enterprise") {
    welcomeMessage = `Hello ${userName}, managing your impactful projects!`;
  }

  return (
    <div className="flex flex-col gap-6">
      {userRole && <WelcomeBanner role={userRole} />}

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-foreground">{welcomeMessage}</h2>
          <p className="text-muted-foreground">Here&apos;s what&apos;s happening with your Artribute account.</p>
        </div>
        {userRole === "Individual/Business" && (
          <Button asChild className="bg-accent hover:bg-accent/90 text-accent-foreground">
            <Link href="/projects?action=contribute">Make a Contribution</Link>
          </Button>
        )}
        {userRole === "Charity/Social Enterprise" && (
          <Button asChild className="bg-accent hover:bg-accent/90 text-accent-foreground">
            <Link href="/projects/submit">Submit New Project</Link>
          </Button>
        )}
        {userRole === "Artist" && (
          <Button asChild className="bg-accent hover:bg-accent/90 text-accent-foreground">
            <Link href="/projects/apply-funding">Apply for Creation Program</Link>
          </Button>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {isLoading
          ? Array.from({ length: 4 }).map((_, i) => <StatCardSkeleton key={i} />)
          : data?.stats.map((stat) => <StatCard key={stat.title} {...stat} />)}
      </div>

      {userRole === "Individual/Business" && <DonorImpactSection />}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-1 md:col-span-2 lg:col-span-4 shadow-md">
          <CardHeader>
            <CardTitle>Platform News & Updates</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              <li className="flex items-start gap-3">
                <div className="flex-shrink-0 rounded-full bg-primary/10 p-2 text-primary">
                  <Zap size={18} />
                </div>
                <div>
                  <p className="font-medium">New Feature: Enhanced Project Filtering</p>
                  <p className="text-sm text-muted-foreground">Find projects that match your interests more easily.</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <div className="flex-shrink-0 rounded-full bg-accent/10 p-2 text-accent">
                  <Users size={18} />
                </div>
                <div>
                  <p className="font-medium">Community Spotlight: Artist Showcase Winners</p>
                  <p className="text-sm text-muted-foreground">Discover the incredible talent within Artribute.</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <div className="flex-shrink-0 rounded-full bg-primary/10 p-2 text-primary">
                  <PaletteIcon size={18} />
                </div>
                <div>
                  <p className="font-medium">Artribute Theme Updated!</p>
                  <p className="text-sm text-muted-foreground">Enjoy our new color scheme across the platform.</p>
                </div>
              </li>
            </ul>
          </CardContent>
        </Card>

        <Card className="col-span-1 md:col-span-2 lg:col-span-3 shadow-md">
          <CardHeader>
            <CardTitle>Upcoming Events</CardTitle>
            <CardDescription>Connect with the Artribute community.</CardDescription>
          </CardHeader>
          <CardContent>
            <Image src="https://placehold.co/600x300.png" alt="Community event" width={600} height={300} className="rounded-lg object-cover aspect-[2/1] mb-4" />
            <h3 className="font-semibold mb-1">Art for Impact Gala</h3>
            <p className="text-sm text-muted-foreground mb-2">October 25, 2024 - Virtual Event</p>
            <Button variant="outline" size="sm">Learn More</Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
