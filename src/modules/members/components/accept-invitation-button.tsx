"use client";

import { useRouter } from "next/navigation";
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
  const router = useRouter();
  const [joining, setJoining] = useState(false);

  async function handleAccept() {
    setJoining(true);
    const result = await acceptInvitation({ token });
    if (!result.ok) {
      setJoining(false);
      toast.error(result.error);
      return;
    }
    toast.success(`Welcome to ${result.data.companyName}!`);
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <Button className="w-full" onClick={handleAccept} disabled={joining}>
      {joining ? "Joining…" : `Join ${companyName}`}
    </Button>
  );
}
