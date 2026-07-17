"use client";

import {
  ArrowRightLeft,
  Calendar,
  CheckCircle2,
  Circle,
  History,
  Mail,
  MessageCircle,
  Phone,
  StickyNote,
  Zap,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { formatDateTime, timeAgo } from "@/lib/format";
import { addActivity, completeTask } from "@/modules/crm/activity-actions";
import type { ActivityDto } from "@/modules/crm/types";

const TYPE_META: Record<
  ActivityDto["type"],
  { label: string; icon: React.ComponentType<{ className?: string }> }
> = {
  NOTE: { label: "Note", icon: StickyNote },
  CALL: { label: "Call", icon: Phone },
  EMAIL: { label: "Email", icon: Mail },
  WHATSAPP: { label: "WhatsApp", icon: MessageCircle },
  MEETING: { label: "Meeting", icon: Calendar },
  TASK: { label: "Follow-up", icon: Circle },
  STAGE_CHANGE: { label: "Stage change", icon: ArrowRightLeft },
  SYSTEM: { label: "System", icon: Zap },
};

const COMPOSER_TYPES = [
  "NOTE",
  "CALL",
  "EMAIL",
  "WHATSAPP",
  "MEETING",
  "TASK",
] as const;

export function ActivityTimeline({
  activities,
  contactId,
  leadId,
  canLog,
}: {
  activities: ActivityDto[];
  contactId?: string;
  leadId?: string;
  canLog: boolean;
}) {
  const router = useRouter();
  const [type, setType] = useState<(typeof COMPOSER_TYPES)[number]>("NOTE");
  const [content, setContent] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit() {
    setSaving(true);
    const result = await addActivity({
      contactId,
      leadId,
      type,
      content,
      dueAt: dueAt || undefined,
    });
    setSaving(false);
    if (!result.ok) {
      toast.error(
        result.fieldErrors?.dueAt?.[0] ??
          result.fieldErrors?.content?.[0] ??
          result.error,
      );
      return;
    }
    setContent("");
    setDueAt("");
    router.refresh();
  }

  async function handleComplete(activityId: string) {
    const result = await completeTask({ id: activityId });
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Follow-up completed.");
    router.refresh();
  }

  return (
    <div className="space-y-4">
      {canLog && (
        <div className="space-y-2 rounded-md border p-3">
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={type}
              onValueChange={(v) =>
                setType(v as (typeof COMPOSER_TYPES)[number])
              }
            >
              <SelectTrigger size="sm" className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {COMPOSER_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {TYPE_META[t].label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {type === "TASK" && (
              <Input
                type="datetime-local"
                value={dueAt}
                onChange={(e) => setDueAt(e.target.value)}
                className="h-8 w-56"
                aria-label="Due date"
              />
            )}
          </div>
          <Textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={
              type === "TASK"
                ? "What needs to happen next?"
                : "Log a note, call summary, or meeting outcome…"
            }
            rows={2}
          />
          <div className="flex justify-end">
            <Button
              size="sm"
              onClick={handleSubmit}
              disabled={saving || !content.trim()}
            >
              {saving ? "Saving…" : "Log activity"}
            </Button>
          </div>
        </div>
      )}

      {activities.length === 0 ? (
        <EmptyState icon={History} title="No activity yet" className="py-8" />
      ) : (
        <ol className="space-y-3">
          {activities.map((activity) => {
            const meta = TYPE_META[activity.type];
            const isOpenTask =
              activity.type === "TASK" && !activity.completedAt;
            const overdue =
              isOpenTask &&
              activity.dueAt !== null &&
              new Date(activity.dueAt) < new Date();
            return (
              <li key={activity.id} className="flex gap-3">
                <div
                  className={cn(
                    "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full border bg-cyan-500/10 text-cyan-400",
                    overdue && "border-destructive bg-destructive/10 text-destructive",
                  )}
                >
                  <meta.icon className="size-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                    <span className="font-medium text-foreground">
                      {meta.label}
                    </span>
                    {activity.authorName && (
                      <span>by {activity.authorName}</span>
                    )}
                    <span title={formatDateTime(activity.createdAt)}>
                      {timeAgo(activity.createdAt)}
                    </span>
                    {activity.dueAt && (
                      <span className={cn(overdue && "text-destructive")}>
                        due {formatDateTime(activity.dueAt)}
                      </span>
                    )}
                  </div>
                  <p className="whitespace-pre-wrap text-sm">
                    {activity.content}
                  </p>
                  {activity.type === "TASK" &&
                    (activity.completedAt ? (
                      <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                        <CheckCircle2 className="size-3.5" /> Completed{" "}
                        {timeAgo(activity.completedAt)}
                      </p>
                    ) : (
                      canLog && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="mt-1 h-7"
                          onClick={() => handleComplete(activity.id)}
                        >
                          Mark done
                        </Button>
                      )
                    ))}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
