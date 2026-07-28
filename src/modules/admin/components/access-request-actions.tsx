"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { reviewAccessRequest } from "@/modules/admin/actions";

export function AccessRequestActions({ id }: { id: string }) {
  const router = useRouter();
  const [pending, setPending] = useState<"APPROVED" | "REJECTED" | null>(null);

  async function review(decision: "APPROVED" | "REJECTED") {
    setPending(decision);
    const result = await reviewAccessRequest({ id, decision });
    setPending(null);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(
      decision === "APPROVED" ? "Request approved." : "Request rejected.",
    );
    router.refresh();
  }

  return (
    <div className="flex items-center gap-2">
      <Button
        size="sm"
        onClick={() => review("APPROVED")}
        disabled={pending !== null}
      >
        {pending === "APPROVED" ? "Approving…" : "Approve"}
      </Button>
      <Button
        size="sm"
        variant="outline"
        onClick={() => review("REJECTED")}
        disabled={pending !== null}
      >
        {pending === "REJECTED" ? "Rejecting…" : "Reject"}
      </Button>
    </div>
  );
}
