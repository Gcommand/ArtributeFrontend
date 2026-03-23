import type { LucideIcon } from 'lucide-react';
import { LayoutDashboard, UserCircle, ListChecks, BarChart3, Briefcase, FileText, Palette, TrendingUp, Shield, Banknote } from 'lucide-react';

// Define user roles for clarity, though we'll use strings directly for now
export type UserRole = "Artist" | "Individual/Business" | "Charity/Social Enterprise" | "Admin"; // Added Admin for future

export interface NavItem {
  title: string;
  href: string;
  icon: LucideIcon;
  label?: string;
  disabled?: boolean;
  external?: boolean;
  roles?: UserRole[]; // Roles that can see this nav item. If undefined, visible to all.
}

export const dashboardNavItems: NavItem[] = [
  {
    title: 'Dashboard',
    href: '/dashboard',
    icon: LayoutDashboard,
    roles: ["Artist", "Individual/Business", "Charity/Social Enterprise", "Admin"],
  },
  {
    title: 'Profile',
    href: '/profile',
    icon: UserCircle,
    roles: ["Artist", "Individual/Business", "Charity/Social Enterprise", "Admin"],
  },
  {
    title: 'Projects',
    href: '/projects',
    icon: Briefcase,
    roles: ["Artist", "Individual/Business", "Charity/Social Enterprise", "Admin"],
  },
  {
    title: 'Contributions',
    href: '/contributions',
    icon: ListChecks,
    roles: ["Individual/Business", "Admin"],
  },
  {
    title: 'Impact Reports',
    href: '/impact-reports',
    icon: FileText, 
    roles: ["Artist", "Individual/Business", "Charity/Social Enterprise", "Admin"],
  },
  {
    title: 'Artworks',
    href: '/artworks',
    icon: Palette,
  },
  {
    title: 'Sales Dashboard',
    href: '/sales',
    icon: TrendingUp,
    roles: ["Admin"],
  },
  {
    title: 'User Management',
    href: '/admin/users',
    icon: Shield,
    roles: ["Admin"],
  },
  {
    title: 'Fund Distribution',
    href: '/admin/distributions',
    icon: Banknote,
    roles: ["Admin"],
  },
];
