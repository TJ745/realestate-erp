"use client";

import { X } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { revokeInvitation } from "@/modules/members/actions";
import type { InvitationRow } from "@/modules/members/types";

export function InvitationsTable({
  invitations,
  canRevoke,
}: {
  invitations: InvitationRow[];
  canRevoke: boolean;
}) {
  if (invitations.length === 0) return null;

  async function handleRevoke(invitation: InvitationRow) {
    const result = await revokeInvitation({ invitationId: invitation.id });
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(`Invitation to ${invitation.email} revoked.`);
  }

  return (
    <div className="space-y-2">
      <h2 className="text-sm font-medium text-muted-foreground">
        Pending invitations
      </h2>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Invited by</TableHead>
              <TableHead>Expires</TableHead>
              {canRevoke && <TableHead className="w-12" />}
            </TableRow>
          </TableHeader>
          <TableBody>
            {invitations.map((invitation) => (
              <TableRow key={invitation.id}>
                <TableCell className="font-medium">
                  {invitation.email}
                </TableCell>
                <TableCell>
                  <Badge variant="outline">{invitation.roleName}</Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {invitation.invitedByName}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {new Date(invitation.expiresAt).toLocaleDateString()}
                </TableCell>
                {canRevoke && (
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      onClick={() => handleRevoke(invitation)}
                    >
                      <X className="size-4" />
                      <span className="sr-only">Revoke invitation</span>
                    </Button>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
