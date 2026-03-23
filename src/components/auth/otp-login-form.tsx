"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Mail, Smartphone, Loader2 } from "lucide-react";
import { useSendOtp, useVerifyOtp } from "@/hooks/use-api";
import { useAuth } from "@/context/auth-context";

const otpSchema = z.object({
  identifier: z.string().min(1, "Please enter your email or phone number."),
  otp: z.string().optional(),
});

type OtpFormValues = z.infer<typeof otpSchema>;

export function OtpLoginForm() {
  const [otpSent, setOtpSent] = useState(false);
  const { toast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const auth = useAuth();
  const sendOtpMutation = useSendOtp();
  const verifyOtpMutation = useVerifyOtp();

  const isPending = sendOtpMutation.isPending || verifyOtpMutation.isPending;

  const form = useForm<OtpFormValues>({
    resolver: zodResolver(otpSchema),
    defaultValues: {
      identifier: "",
      otp: "",
    },
  });

  const onSubmitOtpRequest = async (values: OtpFormValues) => {
    try {
      const result = await sendOtpMutation.mutateAsync({
        identifier: values.identifier,
      });
      setOtpSent(true);
      toast({
        title: "OTP Sent",
        description: result.message || `An OTP has been sent to ${values.identifier}.`,
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to send OTP";
      toast({
        title: "Error",
        description: message,
        variant: "destructive",
      });
    }
  };

  const onSubmitOtpVerification = async (values: OtpFormValues) => {
    try {
      const result = await verifyOtpMutation.mutateAsync({
        identifier: values.identifier,
        otp: values.otp || "",
      });
      auth.login(result.token, result.user);
      toast({
        title: "Login Successful",
        description: "Welcome to Artribute Member Hub!",
      });
      const onboarded = result.user.onboardingComplete !== false;
      if (!onboarded) {
        router.push("/onboard");
      } else {
        const redirect = searchParams.get("redirect");
        const safeRedirect =
          redirect && redirect.startsWith("/") && !redirect.startsWith("//") && redirect !== "/login"
            ? redirect
            : "/dashboard";
        router.push(safeRedirect);
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Invalid OTP";
      toast({
        title: "Login Failed",
        description: message,
        variant: "destructive",
      });
      form.setError("otp", { message: "Invalid OTP." });
    }
  };

  return (
    <Form {...form}>
      <form
        onSubmit={
          otpSent
            ? form.handleSubmit(onSubmitOtpVerification)
            : form.handleSubmit(onSubmitOtpRequest)
        }
        className="space-y-6"
      >
        {!otpSent ? (
          <FormField
            control={form.control}
            name="identifier"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email or Phone Number</FormLabel>
                <FormControl>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3">
                      {field.value.includes("@") ? (
                        <Mail className="h-5 w-5 text-muted-foreground" />
                      ) : (
                        <Smartphone className="h-5 w-5 text-muted-foreground" />
                      )}
                    </span>
                    <Input
                      placeholder="e.g., user@example.com or +1234567890"
                      {...field}
                      className="pl-10"
                      disabled={isPending}
                    />
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        ) : (
          <>
            <p className="text-sm text-muted-foreground">
              An OTP has been sent to{" "}
              <span className="font-medium text-foreground">
                {form.getValues("identifier")}
              </span>
              . Enter it below.
            </p>
            <FormField
              control={form.control}
              name="otp"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>One-Time Password (OTP)</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Enter your 6-digit OTP"
                      {...field}
                      disabled={isPending}
                      maxLength={6}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </>
        )}

        <Button
          type="submit"
          className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
          disabled={isPending}
        >
          {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {otpSent ? "Verify OTP & Login" : "Send OTP"}
        </Button>

        {otpSent && (
          <Button
            type="button"
            variant="link"
            className="w-full text-primary"
            onClick={() => {
              setOtpSent(false);
              form.resetField("otp");
            }}
            disabled={isPending}
          >
            Change email/phone or resend OTP
          </Button>
        )}
      </form>
    </Form>
  );
}
