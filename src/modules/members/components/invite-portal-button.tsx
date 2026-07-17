"use client";

import { UserPlus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { invitePortalUser } from "@/modules/members/portal-actions";

/** Contact-detail entry point: invite as owner and/or tenant portal user. */
export function InvitePortalButton({
  contactId,
  canOwner,
  canTenant,
}: {
  contactId: string;
  canOwner: boolean;
  canTenant: boolean;
}) {
  const [busy, setBusy] = useState(false);

  async function invite(kind: "OWNER" | "TENANT") {
    setBusy(true);
    const result = await invitePortalUser({ kind, contactId });
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(
      result.data.emailSent
        ? "Portal invitation sent by email."
        : "Portal invitation created — email delivery isn't configured, share the link from Settings → Members.",
    );
  }

  if (!canOwner && !canTenant) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" disabled={busy}>
          <UserPlus className="size-4" />
          Invite to portal
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {canOwner && (
          <DropdownMenuItem onSelect={() => invite("OWNER")}>
            As property owner
          </DropdownMenuItem>
        )}
        {canTenant && (
          <DropdownMenuItem onSelect={() => invite("TENANT")}>
            As tenant
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
