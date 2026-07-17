"use client";

import { History, MessageSquare, Zap } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Textarea } from "@/components/ui/textarea";
import { formatDateTime, timeAgo } from "@/lib/format";
import { addTicketUpdate } from "@/modules/maintenance/actions";
import type { TicketUpdateRow } from "@/modules/maintenance/types";

export function TicketUpdates({
  ticketId,
  updates,
  canComment,
}: {
  ticketId: string;
  updates: TicketUpdateRow[];
  canComment: boolean;
}) {
  const router = useRouter();
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit() {
    setSaving(true);
    const result = await addTicketUpdate({ ticketId, content });
    setSaving(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setContent("");
    router.refresh();
  }

  return (
    <div className="space-y-4">
      {canComment && (
        <div className="space-y-2 rounded-md border p-3">
          <Textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Add a note — findings, parts needed, tenant coordination…"
            rows={2}
          />
          <div className="flex justify-end">
            <Button
              size="sm"
              onClick={handleSubmit}
              disabled={saving || !content.trim()}
            >
              {saving ? "Saving…" : "Add note"}
            </Button>
          </div>
        </div>
      )}

      {updates.length === 0 ? (
        <EmptyState icon={History} title="No updates yet" className="py-8" />
      ) : (
        <ol className="space-y-3">
          {updates.map((update) => (
            <li key={update.id} className="flex gap-3">
              <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full border bg-red-500/10 text-red-400">
                {update.isSystem ? (
                  <Zap className="size-3.5" />
                ) : (
                  <MessageSquare className="size-3.5" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                  {update.authorName && (
                    <span className="font-medium text-foreground">
                      {update.authorName}
                    </span>
                  )}
                  <span title={formatDateTime(update.createdAt)}>
                    {timeAgo(update.createdAt)}
                  </span>
                </div>
                <p className="whitespace-pre-wrap text-sm">{update.content}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
