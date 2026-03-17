"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ProfileForm } from "@/components/profile/profile-form";
import { useAuth } from "@/context/auth-context";
import { useCurrentUser } from "@/hooks/use-api";
import { Skeleton } from "@/components/ui/skeleton";

function ProfileSkeleton() {
  return (
    <div className="space-y-6">
      <div>
        <Skeleton className="h-8 w-64 mb-2" />
        <Skeleton className="h-4 w-96" />
      </div>
      <Card className="shadow-lg">
        <CardHeader>
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-4 w-72" />
        </CardHeader>
        <CardContent className="space-y-6">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-10 w-full" />
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

export default function ProfilePage() {
  const { user } = useAuth();
  const { data: profile, isLoading } = useCurrentUser();

  const userRole = user?.role ?? "Individual/Business";

  if (isLoading || !profile) {
    return <ProfileSkeleton />;
  }

  const defaultValues = {
    name: profile.name,
    email: profile.email,
    phone: profile.phone ?? "",
    bio: profile.bio ?? "",
    portfolioUrl: profile.portfolioUrl ?? "",
    focusAreas: profile.focusAreas ?? "",
    companyName: profile.companyName ?? "",
    interests: profile.interests ?? "",
    organizationName: profile.organizationName ?? "",
    missionStatement: profile.missionStatement ?? "",
    websiteUrl: profile.websiteUrl ?? "",
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-foreground">Profile Management</h2>
        <p className="text-muted-foreground">
          View and update your personal and role-specific information. Your current role is: <span className="font-semibold text-primary">{userRole}</span>.
        </p>
      </div>
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle>Your Information</CardTitle>
          <CardDescription>Keep your details up to date for a seamless Artribute experience.</CardDescription>
        </CardHeader>
        <CardContent>
          <ProfileForm defaultValues={defaultValues} userRole={userRole} />
        </CardContent>
      </Card>
    </div>
  );
}
