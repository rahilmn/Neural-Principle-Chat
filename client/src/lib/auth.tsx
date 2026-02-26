import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from "react";
import { queryClient, setActiveWorkspaceId } from "./queryClient";

interface AuthUser {
  id: string;
  email: string;
  displayName: string | null;
  avatarUrl: string | null;
  authProvider: string;
  emailVerified?: boolean;
  onboardingProgress?: number | null;
}

interface WorkspaceMembership {
  workspace: {
    id: number;
    name: string;
    slug: string;
    logoUrl: string | null;
    ownerId: string;
  };
  role: string;
}

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  workspaces: WorkspaceMembership[];
  currentWorkspace: WorkspaceMembership | null;
  logout: () => Promise<void>;
  refetch: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [workspaces, setWorkspaces] = useState<WorkspaceMembership[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchMe = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { credentials: "include" });
      if (!res.ok) {
        setUser(null);
        setWorkspaces([]);
        return;
      }
      const data = await res.json();
      setUser(data.user || null);
      setWorkspaces(data.workspaces || []);
    } catch {
      setUser(null);
      setWorkspaces([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMe();
  }, [fetchMe]);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    setUser(null);
    setWorkspaces([]);
    queryClient.clear();
  }, []);

  const currentWorkspace = workspaces.length > 0 ? workspaces[0] : null;

  useEffect(() => {
    setActiveWorkspaceId(currentWorkspace?.workspace?.id ?? null);
  }, [currentWorkspace]);

  return (
    <AuthContext.Provider value={{ user, isLoading, isAuthenticated: !!user, workspaces, currentWorkspace, logout, refetch: fetchMe }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
