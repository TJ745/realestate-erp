/** Serializable DTOs passed from server layouts into shell client components. */

export type ShellUser = {
  name: string;
  email: string;
  image: string | null;
};

export type ShellMembership = {
  companyId: string;
  companyName: string;
  roleName: string;
  branchName: string | null;
};
