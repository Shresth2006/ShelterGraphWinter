export type Role = "COMMUNITY" | "COORDINATOR" | "RESPONDER";
export type RoleHome = "/community" | "/coordinator" | "/responder";

export function roleHome(role: Role | undefined): RoleHome | undefined {
  switch (role) {
    case "COMMUNITY":
      return "/community";
    case "COORDINATOR":
      return "/coordinator";
    case "RESPONDER":
      return "/responder";
    default:
      return undefined;
  }
}

export function authenticatedDestination(
  membership: { role: Role; profile?: { fullName: string; phone: string } } | undefined,
): RoleHome | "/complete-profile" | undefined {
  if (!membership) return undefined;
  return membership.profile ? roleHome(membership.role) : "/complete-profile";
}
