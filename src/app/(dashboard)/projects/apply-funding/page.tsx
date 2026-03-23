"use client";

import { useAuth } from "@/context/auth-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Palette, Sparkles, ArrowRight } from "lucide-react";
import Link from "next/link";

export default function ApplyFundingPage() {
  const { user } = useAuth();

  if (user?.role !== "Artist" && user?.role !== "Admin") {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4">
        <h2 className="text-xl font-semibold">Access Denied</h2>
        <p className="text-muted-foreground">This page is for artists.</p>
        <Button asChild variant="outline"><Link href="/projects">Browse Projects</Link></Button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div className="text-center space-y-3">
        <Palette className="h-12 w-12 mx-auto text-primary" />
        <h1 className="text-3xl font-bold">Artribute Creation Program</h1>
        <p className="text-lg text-muted-foreground max-w-xl mx-auto">
          Get funded to create art that makes a social impact. Artribute connects artists
          with charity projects that need creative collaboration.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader className="text-center">
            <div className="mx-auto bg-primary/10 rounded-full p-3 w-fit">
              <Sparkles className="h-6 w-6 text-primary" />
            </div>
            <CardTitle className="text-lg">1. Browse Projects</CardTitle>
          </CardHeader>
          <CardContent>
            <CardDescription className="text-center">
              Find charity projects that need artistic collaboration and match your skills.
            </CardDescription>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="text-center">
            <div className="mx-auto bg-primary/10 rounded-full p-3 w-fit">
              <Palette className="h-6 w-6 text-primary" />
            </div>
            <CardTitle className="text-lg">2. Apply</CardTitle>
          </CardHeader>
          <CardContent>
            <CardDescription className="text-center">
              Submit your application with your portfolio. The project owner will review it.
            </CardDescription>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="text-center">
            <div className="mx-auto bg-primary/10 rounded-full p-3 w-fit">
              <ArrowRight className="h-6 w-6 text-primary" />
            </div>
            <CardTitle className="text-lg">3. Create & Earn</CardTitle>
          </CardHeader>
          <CardContent>
            <CardDescription className="text-center">
              Collaborate with the charity, create impactful art, and receive funding support.
            </CardDescription>
          </CardContent>
        </Card>
      </div>

      <div className="text-center space-y-4">
        <Button asChild size="lg">
          <Link href="/projects?status=SEEKING_ARTISTS">
            Browse Projects Seeking Artists <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </Button>
        <p className="text-sm text-muted-foreground">
          Look for projects with the &quot;Artist Needed&quot; badge and click &quot;Apply to Collaborate&quot;.
        </p>
      </div>
    </div>
  );
}
