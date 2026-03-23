import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Palette } from 'lucide-react'; // Using Palette as a placeholder for Artribute logo

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <div className="absolute top-4 right-4">
        {/* Placeholder for ModeToggle if needed on auth pages, or remove */}
      </div>
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center">
          <Link href="/" className="mb-4 flex items-center space-x-2 text-primary hover:text-primary/90">
            <Palette className="h-10 w-10" />
            <h1 className="text-3xl font-bold">Artribute Member Hub</h1>
          </Link>
          <p className="text-muted-foreground text-center">
            The member platform for artists, businesses, and charities collaborating through art.
          </p>
        </div>
        <div className="rounded-lg border bg-card p-6 shadow-lg sm:p-8">
          {children}
        </div>
        <p className="mt-6 text-center text-sm text-muted-foreground">
          Learn more about Artribute at{' '}
          <a href="https://artribute.org" className="text-primary hover:underline" target="_blank" rel="noopener noreferrer">
            artribute.org
          </a>
        </p>
      </div>
    </div>
  );
}
