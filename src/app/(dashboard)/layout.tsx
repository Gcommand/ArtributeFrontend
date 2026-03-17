
import type { ReactNode } from 'react';
import { SidebarProvider } from '@/components/ui/sidebar';
import { AppHeader } from '@/components/layout/app-header';
import { SidebarNav } from '@/components/layout/sidebar-nav';

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider defaultOpen={true}>
      {/* Changed flex-col to flex (defaulting to flex-row) to position sidebar and content area side-by-side */}
      <div className="flex min-h-screen w-full bg-muted/40">
        <SidebarNav />
        {/* This div handles the main content area including the AppHeader and the children */}
        {/* Its left padding is dynamically adjusted based on the sidebar's state */}
        <div className="flex flex-1 flex-col sm:gap-4 sm:pl-[calc(var(--sidebar-width-icon)_+_1rem)] data-[state=expanded]:sm:pl-[calc(var(--sidebar-width)_+_1rem)] peer-data-[collapsible=offcanvas]:sm:pl-0 transition-[padding-left] duration-300 ease-in-out">
          <AppHeader />
          {/* Added overflow-y-auto to allow main content to scroll independently */}
          <main className="flex-1 p-4 sm:px-6 sm:py-0 md:gap-8 overflow-y-auto">
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
