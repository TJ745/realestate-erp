"use client";

import { Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { approveTicket } from "@/modules/maintenance/actions";

export function OwnerApproveButton({ ticketId }: { ticketId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleApprove() {
    setBusy(true);
    const result = await approveTicket({ id: ticketId });
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Work approved.");
    router.refresh();
  }

  return (
    <Button
      variant="outline"
      size="sm"
      className="h-7"
      onClick={handleApprove}
      disabled={busy}
    >
      <Check className="size-3.5" />
      {busy ? "Approving…" : "Approve"}
    </Button>
  );
}
