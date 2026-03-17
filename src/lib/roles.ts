import type { UserRole } from "@/config/dashboard-nav";

const ROLE_MAP: Record<string, UserRole> = {
  ARTIST: "Artist",
  INDIVIDUAL_BUSINESS: "Individual/Business",
  CHARITY_SOCIAL_ENTERPRISE: "Charity/Social Enterprise",
  ADMIN: "Admin",
};

const REVERSE_ROLE_MAP: Record<UserRole, string> = {
  Artist: "ARTIST",
  "Individual/Business": "INDIVIDUAL_BUSINESS",
  "Charity/Social Enterprise": "CHARITY_SOCIAL_ENTERPRISE",
  Admin: "ADMIN",
};

export function toFrontendRole(backendRole: string): UserRole {
  return ROLE_MAP[backendRole] ?? "Individual/Business";
}

export function toBackendRole(frontendRole: UserRole): string {
  return REVERSE_ROLE_MAP[frontendRole] ?? "INDIVIDUAL_BUSINESS";
}

export function formatProjectStatus(backendStatus: string): string {
  return backendStatus
    .split("_")
    .map((w) => w.charAt(0) + w.slice(1).toLowerCase())
    .join(" ");
}

export function formatStatus(backendStatus: string): string {
  return backendStatus
    .split("_")
    .map((w) => w.charAt(0) + w.slice(1).toLowerCase())
    .join(" ");
}
