import { OtpLoginForm } from '@/components/auth/otp-login-form';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Login - Artribute Member Hub',
  description: 'Login to the Artribute Member Hub using OTP.',
};

export default function LoginPage() {
  return <OtpLoginForm />;
}
