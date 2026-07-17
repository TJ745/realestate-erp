"use client";

import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { acceptInvitation } from "@/modules/members/actions";

export function AcceptInvitationButton({
  token,
  companyName,
}: {
  token: string;
  companyName: string;
}) {
  const [joining, setJoining] = useState(false);

  async function handleAccept() {
    setJoining(true);
    const result = await acceptInvitation({ token });
    if (!result.ok) {
      setJoining(false);
      toast.error(result.error);
      return;
    }
    // Hard navigation, not router.push/refresh: this just created a brand
    // new membership (and possibly flipped activeCompanyId), and a
    // client-side transition can land on a stale cached route segment
    // that never picks it up — same class of bug as the company switcher.
    // A full reload guarantees the next page is server-rendered fresh.
    window.location.assign(result.data.isPortal ? "/portal" : "/dashboard");
  }

  return (
    <Button className="w-full" onClick={handleAccept} disabled={joining}>
      {joining ? "Joining…" : `Join ${companyName}`}
    </Button>
  );
}
