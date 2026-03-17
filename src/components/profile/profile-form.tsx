"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";
import { useUpdateProfile } from "@/hooks/use-api";

const baseProfileSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters."),
  email: z.string().email("Invalid email address."),
  phone: z.string().optional(),
});

const artistProfileSchema = baseProfileSchema.extend({
  portfolioUrl: z.string().url("Invalid URL for portfolio.").optional().or(z.literal('')),
  bio: z.string().max(500, "Bio cannot exceed 500 characters.").optional(),
  focusAreas: z.string().optional(),
});

const individualBusinessProfileSchema = baseProfileSchema.extend({
  companyName: z.string().optional(),
  interests: z.string().optional(),
});

const charityProfileSchema = baseProfileSchema.extend({
  organizationName: z.string().min(2, "Organization name is required."),
  missionStatement: z.string().max(1000, "Mission statement cannot exceed 1000 characters.").optional(),
  websiteUrl: z.string().url("Invalid URL for website.").optional().or(z.literal('')),
});

const getProfileSchema = (role: string) => {
  if (role === "Artist") return artistProfileSchema;
  if (role === "Individual/Business") return individualBusinessProfileSchema;
  if (role === "Charity/Social Enterprise") return charityProfileSchema;
  return baseProfileSchema;
};


interface ProfileFormProps {
  defaultValues: Record<string, string>;
  userRole: string;
}

export function ProfileForm({ defaultValues, userRole }: ProfileFormProps) {
  const { toast } = useToast();
  const mutation = useUpdateProfile();
  
  const profileSchema = getProfileSchema(userRole);
  type ProfileFormValues = z.infer<typeof profileSchema>;

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues,
  });

  const onSubmit = async (values: ProfileFormValues) => {
    try {
      await mutation.mutateAsync(values as Parameters<typeof mutation.mutateAsync>[0]);
      toast({
        title: "Profile Updated",
        description: "Your profile information has been successfully saved.",
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to update profile";
      toast({
        title: "Error",
        description: message,
        variant: "destructive",
      });
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Full Name</FormLabel>
              <FormControl>
                <Input placeholder="Your full name" {...field} disabled={mutation.isPending} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email Address</FormLabel>
              <FormControl>
                <Input type="email" placeholder="your.email@example.com" {...field} disabled={mutation.isPending} />
              </FormControl>
              <FormDescription>
                This is the email used for login and communications.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="phone"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Phone Number (Optional)</FormLabel>
              <FormControl>
                <Input type="tel" placeholder="+1 (555) 123-4567" {...field} disabled={mutation.isPending} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {userRole === "Artist" && (
          <>
            <FormField
              control={form.control}
              name="portfolioUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Portfolio URL (Optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="https://yourportfolio.com" {...field} disabled={mutation.isPending} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="bio"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Artist Bio (Optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Tell us about your art, inspiration, and journey..."
                      className="resize-y min-h-[100px]"
                      {...field}
                      disabled={mutation.isPending}
                    />
                  </FormControl>
                  <FormDescription>Max 500 characters.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="focusAreas"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Artistic Focus Areas (Optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Painting, Environmental Art, Community Projects" {...field} disabled={mutation.isPending} />
                  </FormControl>
                  <FormDescription>Comma-separated list of your specializations.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </>
        )}

        {userRole === "Individual/Business" && (
          <>
            <FormField
              control={form.control}
              name="companyName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Company Name (Optional, for Business members)</FormLabel>
                  <FormControl>
                    <Input placeholder="Your Company Inc." {...field} disabled={mutation.isPending} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="interests"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Areas of Interest (Optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Sustainability, Education, Arts & Culture" {...field} disabled={mutation.isPending} />
                  </FormControl>
                  <FormDescription>Comma-separated list of areas you&apos;re passionate about supporting.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </>
        )}

        {userRole === "Charity/Social Enterprise" && (
          <>
            <FormField
              control={form.control}
              name="organizationName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Organization Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Your Organization's Name" {...field} disabled={mutation.isPending} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="websiteUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Organization Website (Optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="https://yourorganization.org" {...field} disabled={mutation.isPending} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="missionStatement"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Mission Statement (Optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Describe your organization's mission and impact..."
                      className="resize-y min-h-[100px]"
                      {...field}
                      disabled={mutation.isPending}
                    />
                  </FormControl>
                  <FormDescription>Max 1000 characters.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </>
        )}

        <Button type="submit" className="bg-primary hover:bg-primary/90 text-primary-foreground" disabled={mutation.isPending}>
          {mutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Save Changes
        </Button>
      </form>
    </Form>
  );
}
