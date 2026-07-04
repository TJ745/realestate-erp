"use client";

import { Check, FolderTree, Pencil, Plus, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  createDepartment,
  deleteDepartment,
  updateDepartment,
} from "@/modules/hr/actions";
import type { DepartmentOption } from "@/modules/hr/types";

export function DepartmentManager({
  departments,
  canCreate,
  canUpdate,
  canDelete,
}: {
  departments: DepartmentOption[];
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
}) {
  const router = useRouter();
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleCreate() {
    if (!newName.trim()) return;
    setBusy(true);
    const result = await createDepartment({ name: newName.trim() });
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setNewName("");
    toast.success("Department created.");
    router.refresh();
  }

  async function handleRename(id: string) {
    if (!editName.trim()) return;
    setBusy(true);
    const result = await updateDepartment({ id, name: editName.trim() });
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setEditingId(null);
    toast.success("Department renamed.");
    router.refresh();
  }

  async function handleDelete(department: DepartmentOption) {
    setBusy(true);
    const result = await deleteDepartment({ id: department.id });
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Department deleted.");
    router.refresh();
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <FolderTree className="size-4" />
          Departments
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Departments</DialogTitle>
          <DialogDescription>
            Organize employees into departments.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          {departments.length === 0 && (
            <p className="py-4 text-center text-sm text-muted-foreground">
              No departments yet.
            </p>
          )}
          {departments.map((department) => (
            <div
              key={department.id}
              className="flex items-center gap-2 rounded-md border p-2"
            >
              {editingId === department.id ? (
                <>
                  <Input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="h-8"
                    autoFocus
                  />
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-8"
                    disabled={busy}
                    onClick={() => handleRename(department.id)}
                  >
                    <Check className="size-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-8"
                    onClick={() => setEditingId(null)}
                  >
                    <X className="size-4" />
                  </Button>
                </>
              ) : (
                <>
                  <div className="flex-1">
                    <p className="text-sm font-medium">{department.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {department.employeeCount} employee
                      {department.employeeCount === 1 ? "" : "s"}
                    </p>
                  </div>
                  {canUpdate && (
                    <Button
                      size="icon"
                      variant="ghost"
                      className="size-8"
                      onClick={() => {
                        setEditingId(department.id);
                        setEditName(department.name);
                      }}
                    >
                      <Pencil className="size-4" />
                    </Button>
                  )}
                  {canDelete && department.employeeCount === 0 && (
                    <Button
                      size="icon"
                      variant="ghost"
                      className="size-8 text-destructive"
                      disabled={busy}
                      onClick={() => handleDelete(department)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  )}
                </>
              )}
            </div>
          ))}
          {canCreate && (
            <div className="flex items-center gap-2 pt-2">
              <Input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="New department name"
                className="h-9"
                onKeyDown={(e) => e.key === "Enter" && handleCreate()}
              />
              <Button size="sm" disabled={busy} onClick={handleCreate}>
                <Plus className="size-4" />
                Add
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
