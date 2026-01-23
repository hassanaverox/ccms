import { createContext, useContext, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import type { UserWithDetails, UserEffectivePermissions } from "@shared/schema";

interface AuthContextType {
  user: UserWithDetails | null;
  permissions: UserEffectivePermissions | null;
  isLoading: boolean;
  hasPermission: (resource: string, action: string) => boolean;
  getFieldVisibility: (entity: string, fieldName: string) => "visible" | "masked" | "hidden";
  canAccessRegion: (regionId: string | null) => boolean;
  canAccessCity: (cityId: string | null) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthResponse {
  user: UserWithDetails;
  permissions: UserEffectivePermissions;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const { data, isLoading } = useQuery<AuthResponse>({
    queryKey: ["/api/auth/me"],
    retry: false,
  });

  const hasPermission = (resource: string, action: string): boolean => {
    if (!data?.permissions) return false;
    // Super admin has all permissions
    if (data.permissions.roleName === "super_admin") return true;
    return data.permissions.permissions.some(
      (p) => p.resource === resource && p.action === action
    );
  };

  const getFieldVisibility = (entity: string, fieldName: string): "visible" | "masked" | "hidden" => {
    if (!data?.permissions) return "visible";
    // Super admin sees everything
    if (data.permissions.roleName === "super_admin") return "visible";
    
    const fieldPerm = data.permissions.fieldVisibility.find(
      (fp) => fp.entity === entity && fp.fieldName === fieldName
    );
    return (fieldPerm?.visibility as "visible" | "masked" | "hidden") || "visible";
  };

  const canAccessRegion = (regionId: string | null): boolean => {
    if (!data?.permissions || !regionId) return true;
    // Super admin has access to all regions
    if (data.permissions.roleName === "super_admin") return true;
    // If no regions assigned, user has access to all
    if (data.permissions.regionIds.length === 0) return true;
    return data.permissions.regionIds.includes(regionId);
  };

  const canAccessCity = (cityId: string | null): boolean => {
    if (!data?.permissions || !cityId) return true;
    // Super admin has access to all cities
    if (data.permissions.roleName === "super_admin") return true;
    // If no cities assigned, user has access to all
    if (data.permissions.cityIds.length === 0) return true;
    return data.permissions.cityIds.includes(cityId);
  };

  return (
    <AuthContext.Provider
      value={{
        user: data?.user || null,
        permissions: data?.permissions || null,
        isLoading,
        hasPermission,
        getFieldVisibility,
        canAccessRegion,
        canAccessCity,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

export function formatWithVisibility(
  value: string | number | null | undefined,
  visibility: "visible" | "masked" | "hidden",
  maskPattern?: string
): string {
  if (visibility === "hidden" || value == null) return "";
  if (visibility === "masked") {
    const strValue = String(value);
    if (maskPattern) return maskPattern;
    // Default masking - show last 4 chars for numbers, first 2 for strings
    if (typeof value === "number") {
      return "***" + strValue.slice(-4);
    }
    return strValue.slice(0, 2) + "***";
  }
  return String(value);
}

export function formatPKRWithVisibility(
  amount: number | null | undefined,
  visibility: "visible" | "masked" | "hidden"
): string {
  if (visibility === "hidden" || amount == null) return "";
  if (visibility === "masked") return "PKR ***,***";
  return `PKR ${amount.toLocaleString("en-PK")}`;
}
