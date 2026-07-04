"use client";

import { Archive, ArchiveRestore } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { setContactArchived } from "@/modules/crm/contact-actions";

export function ArchiveContactButton({
  contactId,
  archived,
}: {
  contactId: string;
  archived: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleClick() {
    setBusy(true);
    const result = await setContactArchived({
      id: contactId,
      archived: !archived,
    });
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(archived ? "Contact restored." : "Contact archived.");
    router.refresh();
  }

  return (
    <Button variant="outline" size="sm" onClick={handleClick} disabled={busy}>
      {archived ? (
        <ArchiveRestore className="size-4" />
      ) : (
        <Archive className="size-4" />
      )}
      {archived ? "Restore" : "Archive"}
    </Button>
  );
}
