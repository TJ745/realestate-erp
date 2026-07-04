"use client";

import { Play } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { runSweepNow } from "@/modules/automation/actions";

export function RunSweepButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleClick() {
    setBusy(true);
    const result = await runSweepNow({});
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(
      result.data.processed > 0
        ? `Sweep done — ${result.data.processed} lease(s) processed.`
        : "Sweep done — nothing new to process.",
    );
    router.refresh();
  }

  return (
    <Button variant="outline" size="sm" onClick={handleClick} disabled={busy}>
      <Play className="size-4" />
      {busy ? "Running…" : "Run checks now"}
    </Button>
  );
}
