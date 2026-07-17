"use client";

import { Mail, MessageSquareText } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/format";
import { markInquiryResponded } from "@/modules/properties/actions";

type Inquiry = {
  id: string;
  unitNumber: string;
  name: string;
  email: string;
  phone: string | null;
  message: string;
  respondedAt: string | null;
  createdAt: string;
};

export function InquiriesCard({
  inquiries,
  canUpdate,
}: {
  inquiries: Inquiry[];
  canUpdate: boolean;
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);

  async function markResponded(id: string) {
    setBusyId(id);
    const result = await markInquiryResponded({ id });
    setBusyId(null);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    router.refresh();
  }

  if (inquiries.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <MessageSquareText className="size-4 text-emerald-400" />
          Public listing inquiries ({inquiries.length})
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {inquiries.map((inquiry) => (
          <div
            key={inquiry.id}
            className="flex flex-col gap-1 rounded-md border p-3 text-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-medium">
                {inquiry.name}
                <Badge variant="outline">Unit {inquiry.unitNumber}</Badge>
                {inquiry.respondedAt ? (
                  <Badge className="text-emerald-400 border-emerald-400/40" variant="outline">
                    Responded
                  </Badge>
                ) : (
                  <Badge className="text-amber-400 border-amber-400/40" variant="outline">
                    New
                  </Badge>
                )}
              </div>
              <span className="text-xs text-muted-foreground">
                {formatDate(inquiry.createdAt)}
              </span>
            </div>
            <p className="text-muted-foreground">{inquiry.message}</p>
            <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              <a
                href={`mailto:${inquiry.email}`}
                className="flex items-center gap-1 hover:text-foreground"
              >
                <Mail className="size-3" />
                {inquiry.email}
              </a>
              {inquiry.phone && <span>{inquiry.phone}</span>}
            </div>
            {canUpdate && !inquiry.respondedAt && (
              <Button
                size="sm"
                variant="outline"
                className="mt-1 w-fit"
                disabled={busyId === inquiry.id}
                onClick={() => markResponded(inquiry.id)}
              >
                {busyId === inquiry.id ? "Saving…" : "Mark responded"}
              </Button>
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
