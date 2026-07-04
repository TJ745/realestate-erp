/** Serializable rows passed from the members page into client components. */

export type MemberRow = {
  membershipId: string;
  userId: string;
  name: string;
  email: string;
  image: string | null;
  roleId: string;
  roleName: string;
  branchId: string | null;
  branchName: string | null;
  joinedAt: string;
  isSelf: boolean;
};

export type InvitationRow = {
  id: string;
  email: string;
  roleName: string;
  invitedByName: string;
  expiresAt: string;
};

export type RoleOption = { id: string; name: string };
export type BranchOption = { id: string; name: string };
