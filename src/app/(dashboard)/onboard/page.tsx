"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import { useOnboard } from "@/hooks/use-api";
import { toFrontendRole } from "@/lib/roles";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Palette, Building2, Heart, Loader2, ArrowRight, ArrowLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const ROLES = [
  {
    value: "ARTIST",
    label: "Artist",
    icon: Palette,
    description: "Showcase your art, collaborate with charities, and track your creative impact.",
  },
  {
    value: "INDIVIDUAL_BUSINESS",
    label: "Individual / Business",
    icon: Building2,
    description: "Support impactful projects through contributions and see your social impact.",
  },
  {
    value: "CHARITY_SOCIAL_ENTERPRISE",
    label: "Charity / Social Enterprise",
    icon: Heart,
    description: "Submit projects, manage budgets, and report on your community impact.",
  },
];

export default function OnboardPage() {
  const [step, setStep] = useState(1);
  const [selectedRole, setSelectedRole] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [missionStatement, setMissionStatement] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [focusAreas, setFocusAreas] = useState("");
  const [interests, setInterests] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");

  const router = useRouter();
  const auth = useAuth();
  const onboardMutation = useOnboard();
  const { toast } = useToast();

  const handleSubmit = async () => {
    if (!selectedRole || !name.trim()) return;

    try {
      const result = await onboardMutation.mutateAsync({
        role: selectedRole,
        name: name.trim(),
        bio: bio || undefined,
        companyName: companyName || undefined,
        organizationName: organizationName || undefined,
        missionStatement: missionStatement || undefined,
        portfolioUrl: portfolioUrl || undefined,
        focusAreas: focusAreas || undefined,
        interests: interests || undefined,
        websiteUrl: websiteUrl || undefined,
      });

      auth.updateUser({
        name: result.name,
        role: toFrontendRole(result.role),
        onboardingComplete: true,
      });

      localStorage.setItem("artribute_show_welcome", "true");

      toast({ title: "Welcome to Artribute!", description: "Your profile has been set up." });
      router.push("/dashboard");
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Onboarding failed";
      toast({ title: "Error", description: message, variant: "destructive" });
    }
  };

  return (
    <div className="flex min-h-[80vh] items-center justify-center">
      <div className="w-full max-w-2xl space-y-6 p-4">
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold">Welcome to Artribute</h1>
          <p className="text-muted-foreground">
            {step === 1
              ? "Choose your role to get started"
              : step === 2
              ? "Tell us a bit about yourself"
              : "Review and confirm"}
          </p>
          <div className="flex justify-center gap-2 pt-2">
            {[1, 2, 3].map((s) => (
              <div
                key={s}
                className={`h-2 w-16 rounded-full ${
                  s <= step ? "bg-primary" : "bg-muted"
                }`}
              />
            ))}
          </div>
        </div>

        {step === 1 && (
          <div className="grid gap-4 md:grid-cols-3">
            {ROLES.map((role) => {
              const Icon = role.icon;
              const isSelected = selectedRole === role.value;
              return (
                <Card
                  key={role.value}
                  className={`cursor-pointer transition-all hover:shadow-md ${
                    isSelected ? "ring-2 ring-primary border-primary" : ""
                  }`}
                  onClick={() => setSelectedRole(role.value)}
                >
                  <CardHeader className="text-center pb-2">
                    <Icon className={`h-10 w-10 mx-auto ${isSelected ? "text-primary" : "text-muted-foreground"}`} />
                    <CardTitle className="text-lg">{role.label}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription className="text-center text-sm">
                      {role.description}
                    </CardDescription>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {step === 2 && (
          <Card>
            <CardHeader>
              <CardTitle>Your Profile</CardTitle>
              <CardDescription>
                Fill in your details. You can always update these later.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Full Name *</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="bio">Bio</Label>
                <Textarea
                  id="bio"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Tell us about yourself"
                  rows={3}
                />
              </div>

              {selectedRole === "ARTIST" && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="portfolioUrl">Portfolio URL</Label>
                    <Input id="portfolioUrl" value={portfolioUrl} onChange={(e) => setPortfolioUrl(e.target.value)} placeholder="https://..." />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="focusAreas">Focus Areas</Label>
                    <Input id="focusAreas" value={focusAreas} onChange={(e) => setFocusAreas(e.target.value)} placeholder="e.g., Painting, Sculpture, Photography" />
                  </div>
                </>
              )}

              {selectedRole === "INDIVIDUAL_BUSINESS" && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="companyName">Company Name</Label>
                    <Input id="companyName" value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Your company (optional)" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="interests">Interests</Label>
                    <Input id="interests" value={interests} onChange={(e) => setInterests(e.target.value)} placeholder="e.g., Art, CSR, Social Impact" />
                  </div>
                </>
              )}

              {selectedRole === "CHARITY_SOCIAL_ENTERPRISE" && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="organizationName">Organization Name</Label>
                    <Input id="organizationName" value={organizationName} onChange={(e) => setOrganizationName(e.target.value)} placeholder="Your organization" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="missionStatement">Mission Statement</Label>
                    <Textarea id="missionStatement" value={missionStatement} onChange={(e) => setMissionStatement(e.target.value)} placeholder="What drives your organization?" rows={3} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="websiteUrl">Website</Label>
                    <Input id="websiteUrl" value={websiteUrl} onChange={(e) => setWebsiteUrl(e.target.value)} placeholder="https://..." />
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        )}

        {step === 3 && (
          <Card>
            <CardHeader>
              <CardTitle>Confirm Your Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Role</span>
                <span className="font-medium">{ROLES.find((r) => r.value === selectedRole)?.label}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Name</span>
                <span className="font-medium">{name}</span>
              </div>
              {bio && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Bio</span>
                  <span className="font-medium text-right max-w-xs truncate">{bio}</span>
                </div>
              )}
              {companyName && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Company</span>
                  <span className="font-medium">{companyName}</span>
                </div>
              )}
              {organizationName && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Organization</span>
                  <span className="font-medium">{organizationName}</span>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        <div className="flex justify-between">
          {step > 1 ? (
            <Button variant="outline" onClick={() => setStep(step - 1)}>
              <ArrowLeft className="mr-2 h-4 w-4" /> Back
            </Button>
          ) : (
            <div />
          )}

          {step < 3 ? (
            <Button
              onClick={() => setStep(step + 1)}
              disabled={step === 1 && !selectedRole || step === 2 && !name.trim()}
            >
              Next <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          ) : (
            <Button onClick={handleSubmit} disabled={onboardMutation.isPending}>
              {onboardMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Complete Setup
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
