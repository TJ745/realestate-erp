"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { deleteRole, updateRole } from "@/modules/roles/actions";
import { PermissionMatrix } from "@/modules/roles/components/permission-matrix";

export type RoleDetail = {
  id: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  isLocked: boolean; // Company Owner — fully read-only
  permissions: string[];
  memberCount: number;
};

export function RoleEditor({
  role,
  canUpdate,
  canDelete,
}: {
  role: RoleDetail;
  canUpdate: boolean;
  canDelete: boolean;
}) {
  const router = useRouter();
  const [name, setName] = useState(role.name);
  const [description, setDescription] = useState(role.description ?? "");
  const [selected, setSelected] = useState<Set<string>>(
    new Set(role.permissions),
  );
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const readOnly = role.isLocked || !canUpdate;

  async function handleSave() {
    setSaving(true);
    const result = await updateRole({
      id: role.id,
      name,
      description,
      permissions: [...selected],
    });
    setSaving(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Role saved.");
    router.refresh();
  }

  async function handleDelete() {
    setDeleting(true);
    const result = await deleteRole({ id: role.id });
    setDeleting(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Role deleted.");
    router.push("/settings/roles");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-semibold">{role.name}</h2>
          {role.isSystem && <Badge variant="secondary">System</Badge>}
          <span className="text-sm text-muted-foreground">
            {role.memberCount} member{role.memberCount === 1 ? "" : "s"}
          </span>
        </div>
        <div className="flex gap-2">
          {canDelete && !role.isSystem && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" size="sm" disabled={deleting}>
                  <Trash2 className="size-4" />
                  Delete
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete {role.name}?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This cannot be undone. Roles with members or pending
                    invitations cannot be deleted.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleDelete}
                    className="bg-destructive text-white hover:bg-destructive/90"
                  >
                    Delete role
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
          {!readOnly && (
            <Button size="sm" onClick={handleSave} disabled={saving}>
              {saving ? "Saving…" : "Save changes"}
            </Button>
          )}
        </div>
      </div>

      {role.isLocked && (
        <p className="rounded-md border border-dashed p-3 text-sm text-muted-foreground">
          The Company Owner role always holds every permission and cannot be
          modified.
        </p>
      )}

      {!role.isSystem && (
        <FieldGroup className="max-w-md">
          <Field>
            <FieldLabel htmlFor="role-name">Name</FieldLabel>
            <Input
              id="role-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={readOnly}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="role-description">Description</FieldLabel>
            <Textarea
              id="role-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={readOnly}
              rows={2}
            />
          </Field>
        </FieldGroup>
      )}

      <div>
        <h3 className="mb-3 text-sm font-medium text-muted-foreground">
          Permissions ({selected.size})
        </h3>
        <PermissionMatrix
          selected={selected}
          onChange={setSelected}
          disabled={readOnly}
        />
      </div>
    </div>
  );
}
