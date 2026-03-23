"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { dashboardNavItems, type NavItem, type UserRole } from '@/config/dashboard-nav';
import {
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  useSidebar
} from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { Palette, ChevronLeft, ChevronRight } from 'lucide-react';
import { useAuth } from '@/context/auth-context';

export function SidebarNav() {
  const pathname = usePathname();
  const { open, setOpen, isMobile, state, toggleSidebar } = useSidebar();
  const { user } = useAuth();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const currentRole = mounted ? user?.role : undefined;

  const visibleNavItems = dashboardNavItems.filter(item => {
    if (!item.roles || item.roles.length === 0) {
      return true;
    }
    return currentRole ? item.roles.includes(currentRole) : false;
  });

  return (
    <Sidebar 
      collapsible={isMobile ? "offcanvas" : "icon"} 
      className="border-r"
      variant="sidebar" 
    >
      <SidebarHeader className="p-4 flex items-center justify-between">
        <Link href="/dashboard" className="flex items-center gap-2 text-primary hover:text-primary/80">
          <Palette className="h-8 w-8" />
          { (state === "expanded" || isMobile) && <span className="text-xl font-semibold">Artribute</span> }
        </Link>
        { !isMobile && state === "expanded" && (
            <Button variant="ghost" size="icon" onClick={toggleSidebar} className="ml-auto h-7 w-7">
                <ChevronLeft className="h-5 w-5" />
            </Button>
        )}
      </SidebarHeader>
      
      <SidebarContent className="p-2">
        <SidebarMenu>
          {visibleNavItems.map((item) => (
            <SidebarMenuItem key={item.href}>
              <SidebarMenuButton
                asChild
                className={cn(
                  pathname === item.href
                    ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                    : 'hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
                  'justify-start w-full'
                )}
                isActive={pathname === item.href}
                tooltip={(state === "collapsed" && !isMobile) ? item.title : undefined}
                disabled={item.disabled}
              >
                <Link href={item.href}>
                  <item.icon className="h-5 w-5" />
                  {(state === "expanded" || isMobile) && <span>{item.title}</span>}
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarContent>

      { !isMobile && state === "collapsed" && (
        <SidebarFooter className="p-2 mt-auto">
            <Button variant="ghost" size="icon" onClick={toggleSidebar} className="h-8 w-8">
                <ChevronRight className="h-5 w-5" />
            </Button>
        </SidebarFooter>
      )}
    </Sidebar>
  );
}
