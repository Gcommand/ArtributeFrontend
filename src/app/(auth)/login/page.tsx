import { Suspense } from 'react';
import { OtpLoginForm } from '@/components/auth/otp-login-form';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Login - Artribute Member Hub',
  description: 'Login to the Artribute Member Hub using OTP.',
};

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="space-y-6 animate-pulse"><div className="h-10 bg-muted rounded" /><div className="h-10 bg-muted rounded" /></div>}>
      <OtpLoginForm />
    </Suspense>
  );
}
