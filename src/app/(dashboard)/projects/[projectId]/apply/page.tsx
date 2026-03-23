"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import { useProject, useApplyToProject } from "@/hooks/use-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Loader2, ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function ApplyToProjectPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { data: project, isLoading } = useProject(projectId);
  const applyMutation = useApplyToProject();
  const { toast } = useToast();

  const [message, setMessage] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");

  if (user?.role !== "Artist") {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4">
        <h2 className="text-xl font-semibold">Access Denied</h2>
        <p className="text-muted-foreground">Only artists can apply to collaborate on projects.</p>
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await applyMutation.mutateAsync({
        projectId,
        message: message || undefined,
        portfolioUrl: portfolioUrl || undefined,
      });
      toast({ title: "Application Submitted", description: "Your application to collaborate has been submitted." });
      router.push(`/projects/${projectId}`);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to submit application";
      toast({ title: "Error", description: message, variant: "destructive" });
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild><Link href={`/projects/${projectId}`}><ArrowLeft className="h-4 w-4" /></Link></Button>
        <h1 className="text-2xl font-bold">Apply to Collaborate</h1>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <CardTitle>{project.title}</CardTitle>
            {project.artistNeeded && <Badge variant="secondary">Artist Needed</Badge>}
          </div>
          <CardDescription>{project.collaborationDetails || project.summary}</CardDescription>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Your Application</CardTitle>
          <CardDescription>Tell the project owner why you&apos;d like to collaborate.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="message">Cover Letter</Label>
              <Textarea id="message" value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Why are you interested in this project? What can you bring?" rows={5} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="portfolioUrl">Portfolio URL</Label>
              <Input id="portfolioUrl" value={portfolioUrl} onChange={(e) => setPortfolioUrl(e.target.value)} placeholder="Link to your portfolio or relevant work" />
            </div>
            <Button type="submit" disabled={applyMutation.isPending} className="w-full">
              {applyMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Submit Application
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
