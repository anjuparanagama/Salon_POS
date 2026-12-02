import { useState, type ReactNode } from "react";
import { AuthContext } from "./auth.context";
import type { AuthUser } from "../interface/auth.types";

const AUTH_STORAGE_KEY = "salon_pos_user";
const TOKEN_STORAGE_KEY = "salon_pos_token";

function clearTenantSessionStorage() {
  localStorage.removeItem(AUTH_STORAGE_KEY);
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem("salora_active_subscription");
  sessionStorage.removeItem(AUTH_STORAGE_KEY);
  sessionStorage.removeItem(TOKEN_STORAGE_KEY);

  // Remove all tenant-scoped cached settings, notifications, and invoice snapshots
  // while preserving UI language preference ("salon_pos_lng").
  const keysToRemove: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key || key === "salon_pos_lng") continue;
    if (
      key.startsWith("sribees_") ||
      key.startsWith("salora_") ||
      key.startsWith("invoice_")
    ) {
      keysToRemove.push(key);
    }
  }
  for (const key of keysToRemove) {
    localStorage.removeItem(key);
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => {
    try {
      const stored =
        localStorage.getItem(AUTH_STORAGE_KEY) ||
        sessionStorage.getItem(AUTH_STORAGE_KEY);
      return stored ? (JSON.parse(stored) as AuthUser) : null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState<string | null>(() => {
    return (
      localStorage.getItem(TOKEN_STORAGE_KEY) ||
      sessionStorage.getItem(TOKEN_STORAGE_KEY) ||
      null
    );
  });

  const login = (userData: AuthUser, authToken?: string, rememberMe = true) => {
    clearTenantSessionStorage();
    setUser(userData);
    const serialized = JSON.stringify(userData);

    if (authToken) {
      setToken(authToken);
    }

    if (rememberMe) {
      localStorage.setItem(AUTH_STORAGE_KEY, serialized);
      if (authToken) {
        localStorage.setItem(TOKEN_STORAGE_KEY, authToken);
      }
    } else {
      sessionStorage.setItem(AUTH_STORAGE_KEY, serialized);
      if (authToken) {
        sessionStorage.setItem(TOKEN_STORAGE_KEY, authToken);
      }
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    clearTenantSessionStorage();
    if ("caches" in window) {
      caches.keys().then((names) => {
        names.forEach((name) => caches.delete(name));
      });
    }
  };

  const hasPermission = (perm: string): boolean => {
    if (!user) return false;
    const roleLower = (user.role || "").trim().toLowerCase();
    const ADMIN_ROLES = new Set([
      "admin",
      "owner",
      "salon_admin",
      "salon admin",
      "salon_manager",
      "salon manager",
      "superuser",
    ]);
    if (ADMIN_ROLES.has(roleLower)) {
      return true;
    }
    if (!user.permissions) return false;
    return Boolean(user.permissions[perm]);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(user),
        login,
        logout,
        hasPermission,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export default AuthProvider;

