import { z } from "zod";

export const inviteMemberSchema = z.object({
  email: z.email("Enter a valid email address").transform((v) => v.toLowerCase()),
  roleId: z.string().min(1, "Select a role"),
  branchId: z
    .string()
    .optional()
    .transform((v) => (v ? v : null)),
});
export type InviteMemberInput = z.input<typeof inviteMemberSchema>;
export type InviteMemberOutput = z.output<typeof inviteMemberSchema>;

export const updateMemberSchema = z.object({
  membershipId: z.string().min(1),
  roleId: z.string().min(1, "Select a role"),
  branchId: z
    .string()
    .nullish()
    .transform((v) => (v ? v : null)),
});
export type UpdateMemberInput = z.input<typeof updateMemberSchema>;

export const removeMemberSchema = z.object({ membershipId: z.string().min(1) });

export const revokeInvitationSchema = z.object({
  invitationId: z.string().min(1),
});

export const acceptInvitationSchema = z.object({ token: z.string().min(1) });
