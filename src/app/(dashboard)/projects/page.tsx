"use client";

import { useState, useDeferredValue } from "react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Briefcase, Search, Filter, PlusCircle, Eye, Edit3, DollarSign, Palette } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/auth-context";
import { useProjects } from "@/hooks/use-api";
import { Skeleton } from "@/components/ui/skeleton";

function ProjectCardSkeleton() {
  return (
    <Card className="flex flex-col shadow-lg">
      <CardHeader className="p-0">
        <Skeleton className="w-full aspect-[16/10] rounded-t-lg" />
        <div className="p-4 space-y-2">
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      </CardHeader>
      <CardContent className="flex-grow p-4 pt-0 space-y-2">
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-2/3" />
      </CardContent>
      <CardFooter className="p-4 pt-0 flex justify-end gap-2">
        <Skeleton className="h-8 w-20" />
      </CardFooter>
    </Card>
  );
}

export default function ProjectsPage() {
  const { user } = useAuth();
  const userRole = user?.role;

  const [searchInput, setSearchInput] = useState("");
  const deferredSearch = useDeferredValue(searchInput);

  const { data: projects, isLoading } = useProjects({
    search: deferredSearch || undefined,
  });

  let pageTitle = "Explore Projects";
  let pageDescription = "Discover impactful projects you can support or collaborate on.";
  let primaryAction = null;

  if (userRole === "Artist") {
    pageTitle = "Collaboration Opportunities";
    pageDescription = "Find projects seeking artistic collaboration or apply for funding for your art.";
    primaryAction = (
      <Button asChild className="bg-accent hover:bg-accent/90 text-accent-foreground">
        <Link href="/projects/apply-funding"><Palette className="mr-2 h-4 w-4" /> Apply for Creation Program</Link>
      </Button>
    );
  } else if (userRole === "Charity/Social Enterprise") {
    pageTitle = "Manage Your Projects";
    pageDescription = "Oversee your submitted projects, track funding, and update details.";
    primaryAction = (
      <Button asChild className="bg-accent hover:bg-accent/90 text-accent-foreground">
        <Link href="/projects/submit"> <PlusCircle className="mr-2 h-4 w-4" /> Submit New Project</Link>
      </Button>
    );
  } else if (userRole === "Individual/Business") {
    pageTitle = "Support Impactful Projects";
    pageDescription = "Discover and contribute to projects making a difference.";
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-foreground">{pageTitle}</h2>
          <p className="text-muted-foreground">{pageDescription}</p>
        </div>
        {primaryAction}
      </div>
      
      <Card className="shadow-md">
        <CardHeader>
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="relative flex-grow w-full sm:w-auto">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search projects..."
                className="pl-8 w-full sm:w-[300px] lg:w-[400px]"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </div>
            <Button variant="outline">
              <Filter className="mr-2 h-4 w-4" /> Filter
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <ProjectCardSkeleton key={i} />
              ))}
            </div>
          ) : projects && projects.length > 0 ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {projects.map((project) => (
                <Card key={project.id} className="flex flex-col shadow-lg hover:shadow-xl transition-shadow duration-300">
                  <CardHeader className="p-0">
                    {project.imageUrl && (
                      <div className="overflow-hidden rounded-t-lg">
                        <Image 
                          src={project.imageUrl} 
                          alt={project.title} 
                          width={400} 
                          height={250} 
                          className="object-cover aspect-[16/10] w-full"
                        />
                      </div>
                    )}
                    <div className="p-4">
                      <div className="flex justify-between items-start mb-1">
                        <CardTitle className="text-lg">{project.title}</CardTitle>
                        <Badge variant={project.status === "Fully Funded" || project.status === "Completed" ? "default" : "secondary"}
                               className={project.status === "Fully Funded" || project.status === "Completed" ? "bg-green-600/80 text-white" : project.status === "Seeking Artists" ? "bg-blue-500/80 text-white" : ""}>
                          {project.status}
                        </Badge>
                      </div>
                      <CardDescription className="text-xs">By: {project.organization} | Category: {project.category}</CardDescription>
                    </div>
                  </CardHeader>
                  <CardContent className="flex-grow p-4 pt-0">
                    <p className="text-sm text-muted-foreground mb-3 line-clamp-3">{project.summary}</p>
                    {(project.fundingGoal && project.fundingRaised !== undefined) && (userRole !== "Artist" || project.status.includes("Funding")) && (
                      <div>
                        <div className="flex justify-between text-xs text-muted-foreground mb-1">
                          <span>Raised: ${project.fundingRaised?.toLocaleString()}</span>
                          <span>Goal: ${project.fundingGoal.toLocaleString()}</span>
                        </div>
                        <div className="w-full bg-muted rounded-full h-2.5">
                          <div className="bg-primary h-2.5 rounded-full" style={{ width: `${((project.fundingRaised ?? 0) / project.fundingGoal) * 100}%` }}></div>
                        </div>
                      </div>
                    )}
                    {userRole === "Artist" && project.artistNeeded && project.collaborationDetails && (
                      <p className="text-sm mt-2 text-accent-foreground bg-accent/10 p-2 rounded-md border-l-4 border-accent">
                        <strong>Collaboration Opportunity:</strong> {project.collaborationDetails}
                      </p>
                    )}
                  </CardContent>
                  <CardFooter className="p-4 pt-0 flex flex-wrap gap-2 justify-end">
                    <Button variant="ghost" size="sm" asChild>
                      <Link href={`/projects/${project.id}`}>
                        <Eye className="mr-2 h-4 w-4" /> Details
                      </Link>
                    </Button>
                    {userRole === "Individual/Business" && project.status === "Funding Active" && (
                      <Button size="sm" asChild className="bg-primary hover:bg-primary/90 text-primary-foreground">
                        <Link href={`/projects/${project.id}/contribute`}>
                          <DollarSign className="mr-2 h-4 w-4" /> Contribute
                        </Link>
                      </Button>
                    )}
                    {userRole === "Artist" && project.artistNeeded && project.status === "Seeking Artists" && (
                      <Button size="sm" asChild className="bg-accent hover:bg-accent/90 text-accent-foreground">
                        <Link href={`/projects/${project.id}/apply`}>
                          <Palette className="mr-2 h-4 w-4" /> Apply to Collaborate
                        </Link>
                      </Button>
                    )}
                    {(userRole === "Charity/Social Enterprise" || userRole === "Admin") && (
                      <Button variant="outline" size="sm" asChild>
                        <Link href={`/projects/${project.id}/edit`}>
                          <Edit3 className="mr-2 h-4 w-4" /> {userRole === "Admin" ? "Review / Edit" : "Manage Project"}
                        </Link>
                      </Button>
                    )}
                  </CardFooter>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-10">
              <Briefcase className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="mt-2 text-lg font-medium">No Projects Found</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Try adjusting your search or filters, or check back later for new opportunities.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
