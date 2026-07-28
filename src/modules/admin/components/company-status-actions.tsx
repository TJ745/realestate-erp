"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { updateCompanyStatus } from "@/modules/admin/actions";

export function CompanyStatusActions({
  companyId,
  status,
}: {
  companyId: string;
  status: "ACTIVE" | "SUSPENDED" | "ARCHIVED";
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function setStatus(next: "ACTIVE" | "SUSPENDED" | "ARCHIVED") {
    setPending(true);
    const result = await updateCompanyStatus({ companyId, status: next });
    setPending(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(`Company ${next.toLowerCase()}.`);
    router.refresh();
  }

  if (status === "ACTIVE") {
    return (
      <Button
        size="sm"
        variant="outline"
        onClick={() => setStatus("SUSPENDED")}
        disabled={pending}
      >
        {pending ? "Suspending…" : "Suspend"}
      </Button>
    );
  }

  return (
    <Button
      size="sm"
      variant="outline"
      onClick={() => setStatus("ACTIVE")}
      disabled={pending}
    >
      {pending ? "Reactivating…" : "Reactivate"}
    </Button>
  );
}
