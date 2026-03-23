"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import { useProject, useUpdateProject } from "@/hooks/use-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { Loader2, ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function EditProjectPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { data: project, isLoading } = useProject(projectId);
  const updateProject = useUpdateProject();
  const { toast } = useToast();

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [summary, setSummary] = useState("");
  const [fundingGoal, setFundingGoal] = useState("");
  const [status, setStatus] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [tags, setTags] = useState("");
  const [artistNeeded, setArtistNeeded] = useState(false);
  const [collaborationDetails, setCollaborationDetails] = useState("");

  useEffect(() => {
    if (project) {
      setTitle(project.title);
      setCategory(project.category);
      setSummary(project.summary);
      setFundingGoal(project.fundingGoal?.toString() ?? "");
      setStatus(project.status);
      setImageUrl(project.imageUrl ?? "");
      setTags(project.tags?.join(", ") ?? "");
      setArtistNeeded(project.artistNeeded);
      setCollaborationDetails(project.collaborationDetails ?? "");
    }
  }, [project]);

  if (user?.role !== "Charity/Social Enterprise" && user?.role !== "Admin") {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4">
        <h2 className="text-xl font-semibold">Access Denied</h2>
        <p className="text-muted-foreground">Only project owners can edit projects.</p>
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
      await updateProject.mutateAsync({
        projectId,
        data: {
          title,
          category,
          summary,
          fundingGoal: fundingGoal ? parseFloat(fundingGoal) : undefined,
          status: status || undefined,
          imageUrl: imageUrl || undefined,
          tags: tags ? tags.split(",").map((t) => t.trim()) : undefined,
          artistNeeded,
          collaborationDetails: collaborationDetails || undefined,
        },
      });
      toast({ title: "Project Updated", description: "Your project has been updated." });
      router.push(`/projects/${projectId}`);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to update project";
      toast({ title: "Error", description: message, variant: "destructive" });
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild><Link href={`/projects/${projectId}`}><ArrowLeft className="h-4 w-4" /></Link></Button>
        <h1 className="text-2xl font-bold">Edit Project</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Project Details</CardTitle>
          <CardDescription>Update your project information.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="category">Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Education">Education</SelectItem>
                  <SelectItem value="Environment">Environment</SelectItem>
                  <SelectItem value="Health">Health</SelectItem>
                  <SelectItem value="Community Development">Community Development</SelectItem>
                  <SelectItem value="Arts & Culture">Arts & Culture</SelectItem>
                  <SelectItem value="Youth">Youth</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="PROPOSAL_SUBMITTED">Proposal Submitted</SelectItem>
                  <SelectItem value="FUNDING_ACTIVE">Funding Active</SelectItem>
                  <SelectItem value="SEEKING_ARTISTS">Seeking Artists</SelectItem>
                  <SelectItem value="FULLY_FUNDED">Fully Funded</SelectItem>
                  <SelectItem value="COMPLETED">Completed</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="summary">Summary</Label>
              <Textarea id="summary" value={summary} onChange={(e) => setSummary(e.target.value)} rows={4} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="fundingGoal">Funding Goal (HKD)</Label>
              <Input id="fundingGoal" type="number" value={fundingGoal} onChange={(e) => setFundingGoal(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="imageUrl">Image URL</Label>
              <Input id="imageUrl" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tags">Tags (comma separated)</Label>
              <Input id="tags" value={tags} onChange={(e) => setTags(e.target.value)} />
            </div>
            <div className="flex items-center space-x-2">
              <Switch id="artistNeeded" checked={artistNeeded} onCheckedChange={setArtistNeeded} />
              <Label htmlFor="artistNeeded">Artist collaboration needed</Label>
            </div>
            {artistNeeded && (
              <div className="space-y-2">
                <Label htmlFor="collaborationDetails">Collaboration Details</Label>
                <Textarea id="collaborationDetails" value={collaborationDetails} onChange={(e) => setCollaborationDetails(e.target.value)} rows={3} />
              </div>
            )}
            <Button type="submit" disabled={updateProject.isPending} className="w-full">
              {updateProject.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Changes
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
