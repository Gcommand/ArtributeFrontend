"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import { useCreateProject } from "@/hooks/use-api";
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

export default function SubmitProjectPage() {
  const { user } = useAuth();
  const router = useRouter();
  const createProject = useCreateProject();
  const { toast } = useToast();

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [summary, setSummary] = useState("");
  const [fundingGoal, setFundingGoal] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [tags, setTags] = useState("");
  const [artistNeeded, setArtistNeeded] = useState(false);
  const [collaborationDetails, setCollaborationDetails] = useState("");

  if (user?.role !== "Charity/Social Enterprise" && user?.role !== "Admin") {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4">
        <h2 className="text-xl font-semibold">Access Denied</h2>
        <p className="text-muted-foreground">Only Charity / Social Enterprise members can submit projects.</p>
        <Button asChild variant="outline"><Link href="/projects">Browse Projects</Link></Button>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createProject.mutateAsync({
        title,
        category,
        summary,
        fundingGoal: fundingGoal ? parseFloat(fundingGoal) : undefined,
        imageUrl: imageUrl || undefined,
        tags: tags ? tags.split(",").map((t) => t.trim()) : undefined,
        artistNeeded,
        collaborationDetails: collaborationDetails || undefined,
      });
      toast({ title: "Project Submitted", description: "Your project proposal has been submitted." });
      router.push("/projects");
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to create project";
      toast({ title: "Error", description: message, variant: "destructive" });
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild><Link href="/projects"><ArrowLeft className="h-4 w-4" /></Link></Button>
        <h1 className="text-2xl font-bold">Submit New Project</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Project Details</CardTitle>
          <CardDescription>Describe your project so others can discover and support it.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Title *</Label>
              <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Project title" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="category">Category *</Label>
              <Select value={category} onValueChange={setCategory} required>
                <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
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
              <Label htmlFor="summary">Summary *</Label>
              <Textarea id="summary" value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="Describe your project's goals and impact" rows={4} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="fundingGoal">Funding Goal (HKD)</Label>
              <Input id="fundingGoal" type="number" value={fundingGoal} onChange={(e) => setFundingGoal(e.target.value)} placeholder="e.g., 50000" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="imageUrl">Image URL</Label>
              <Input id="imageUrl" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="https://..." />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tags">Tags (comma separated)</Label>
              <Input id="tags" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="e.g., education, youth, art" />
            </div>
            <div className="flex items-center space-x-2">
              <Switch id="artistNeeded" checked={artistNeeded} onCheckedChange={setArtistNeeded} />
              <Label htmlFor="artistNeeded">Artist collaboration needed</Label>
            </div>
            {artistNeeded && (
              <div className="space-y-2">
                <Label htmlFor="collaborationDetails">Collaboration Details</Label>
                <Textarea id="collaborationDetails" value={collaborationDetails} onChange={(e) => setCollaborationDetails(e.target.value)} placeholder="What kind of artistic collaboration are you looking for?" rows={3} />
              </div>
            )}
            <Button type="submit" disabled={createProject.isPending} className="w-full">
              {createProject.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Submit Project
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
