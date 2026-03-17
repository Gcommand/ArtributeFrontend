"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowUpRight, Users, Zap, FileText, Palette as PaletteIcon } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { useAuth } from "@/context/auth-context";
import { useDashboardStats, type StatCard as StatCardType } from "@/hooks/use-api";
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
