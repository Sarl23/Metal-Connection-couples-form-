import type { UserRole } from "@/lib/types";

const BASE_ORIGIN = "http://local.invalid";

export const ROLE_HOME: Record<UserRole, string> = {
  admin: "/admin",
  customer: "/dashboard",
};

// Keeps post-auth redirects on this origin (rejects protocol-relative and backslash URLs).
export function getSafeNextPath(next: string | null | undefined): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) {
    return null;
  }
  try {
    const parsed = new URL(next, BASE_ORIGIN);
    if (parsed.origin !== BASE_ORIGIN) return null;
    // Normalisation can collapse "/a/..//host" into "//host", which resolves off-site.
    if (parsed.pathname.startsWith("//")) return null;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return null;
  }
}

// Where a user lands after signing in: the requested page if their role may open it,
// otherwise the home of their role.
export function getPostAuthPath(role: UserRole, next?: string | null): string {
  const safeNext = getSafeNextPath(next);
  if (safeNext && !isAuthPage(safeNext) && canAccess(role, safeNext)) return safeNext;
  return ROLE_HOME[role];
}

export function isAuthPage(pathname: string): boolean {
  return pathname === "/login" || pathname === "/signup";
}

function isUnder(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function requiredRole(pathname: string): UserRole | null {
  if (isUnder(pathname, "/admin")) return "admin";
  if (isUnder(pathname, "/dashboard")) return "customer";
  return null;
}

export function canAccess(role: UserRole, path: string): boolean {
  const pathname = new URL(path, BASE_ORIGIN).pathname;
  const needed = requiredRole(pathname);
  return needed === null || needed === role;
}
