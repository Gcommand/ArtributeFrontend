"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toFrontendRole } from "@/lib/roles";
import type { UserRole } from "@/config/dashboard-nav";

const AUTH_TOKEN_KEY = "auth_token";
const AUTH_USER_KEY = "auth_user";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  onboardingComplete: boolean;
}

interface BackendUserSummary {
  id: string;
  name: string;
  email: string;
  role: string;
  onboardingComplete?: boolean;
}

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (token: string, backendUser: BackendUserSummary) => void;
  updateUser: (updates: Partial<AuthUser>) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const queryClient = useQueryClient();

  useEffect(() => {
    const storedToken = localStorage.getItem(AUTH_TOKEN_KEY);
    const storedUser = localStorage.getItem(AUTH_USER_KEY);
    if (storedToken && storedUser) {
      try {
        setUser(JSON.parse(storedUser) as AuthUser);
        setToken(storedToken);
      } catch {
        localStorage.removeItem(AUTH_TOKEN_KEY);
        localStorage.removeItem(AUTH_USER_KEY);
      }
    }
    setIsLoading(false);
  }, []);

  const login = useCallback(
    (jwt: string, backendUser: BackendUserSummary) => {
      const authUser: AuthUser = {
        id: backendUser.id,
        name: backendUser.name,
        email: backendUser.email,
        role: toFrontendRole(backendUser.role),
        onboardingComplete: backendUser.onboardingComplete ?? true,
      };

      localStorage.setItem(AUTH_TOKEN_KEY, jwt);
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(authUser));
      document.cookie = `auth_token=1; path=/; max-age=86400; SameSite=Lax`;
      document.cookie = `auth_role=${backendUser.role}; path=/; max-age=86400; SameSite=Lax`;
      document.cookie = `onboarding_complete=${authUser.onboardingComplete}; path=/; max-age=86400; SameSite=Lax`;

      setToken(jwt);
      setUser(authUser);
    },
    []
  );

  const updateUser = useCallback(
    (updates: Partial<AuthUser>) => {
      setUser((prev) => {
        if (!prev) return prev;
        const updated = { ...prev, ...updates };
        localStorage.setItem(AUTH_USER_KEY, JSON.stringify(updated));
        if (updates.role) {
          const backendRole = updates.role === "Artist" ? "ARTIST"
            : updates.role === "Individual/Business" ? "INDIVIDUAL_BUSINESS"
            : updates.role === "Charity/Social Enterprise" ? "CHARITY_SOCIAL_ENTERPRISE"
            : "ADMIN";
          document.cookie = `auth_role=${backendRole}; path=/; max-age=86400; SameSite=Lax`;
        }
        if (updates.onboardingComplete !== undefined) {
          document.cookie = `onboarding_complete=${updates.onboardingComplete}; path=/; max-age=86400; SameSite=Lax`;
        }
        return updated;
      });
    },
    []
  );

  const logout = useCallback(() => {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(AUTH_USER_KEY);
    document.cookie = "auth_token=; path=/; max-age=0";
    document.cookie = "auth_role=; path=/; max-age=0";
    queryClient.clear();
    setToken(null);
    setUser(null);
    router.push("/login");
  }, [queryClient, router]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: user !== null,
        isLoading,
        login,
        updateUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
