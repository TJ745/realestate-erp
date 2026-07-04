"use client";

import { Check, FolderKanban, Pencil, Plus, Trash2, X } from "lucide-react";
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
  createPortfolio,
  deletePortfolio,
  updatePortfolio,
} from "@/modules/properties/actions";
import type { PortfolioOption } from "@/modules/properties/types";

/** Lightweight portfolio CRUD — portfolios are just named groupings. */
export function PortfolioManager({
  portfolios,
  canCreate,
  canUpdate,
  canDelete,
}: {
  portfolios: PortfolioOption[];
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
    const result = await createPortfolio({ name: newName.trim(), description: "" });
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setNewName("");
    toast.success("Portfolio created.");
    router.refresh();
  }

  async function handleRename(id: string) {
    if (!editName.trim()) return;
    setBusy(true);
    const result = await updatePortfolio({
      id,
      name: editName.trim(),
      description: "",
    });
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setEditingId(null);
    toast.success("Portfolio renamed.");
    router.refresh();
  }

  async function handleDelete(portfolio: PortfolioOption) {
    setBusy(true);
    const result = await deletePortfolio({ id: portfolio.id });
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Portfolio deleted.");
    router.refresh();
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <FolderKanban className="size-4" />
          Portfolios
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Portfolios</DialogTitle>
          <DialogDescription>
            Group buildings into portfolios for reporting and filtering.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          {portfolios.length === 0 && (
            <p className="py-4 text-center text-sm text-muted-foreground">
              No portfolios yet.
            </p>
          )}
          {portfolios.map((portfolio) => (
            <div
              key={portfolio.id}
              className="flex items-center gap-2 rounded-md border p-2"
            >
              {editingId === portfolio.id ? (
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
                    onClick={() => handleRename(portfolio.id)}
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
                    <p className="text-sm font-medium">{portfolio.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {portfolio.buildingCount} building
                      {portfolio.buildingCount === 1 ? "" : "s"}
                    </p>
                  </div>
                  {canUpdate && (
                    <Button
                      size="icon"
                      variant="ghost"
                      className="size-8"
                      onClick={() => {
                        setEditingId(portfolio.id);
                        setEditName(portfolio.name);
                      }}
                    >
                      <Pencil className="size-4" />
                    </Button>
                  )}
                  {canDelete && portfolio.buildingCount === 0 && (
                    <Button
                      size="icon"
                      variant="ghost"
                      className="size-8 text-destructive"
                      disabled={busy}
                      onClick={() => handleDelete(portfolio)}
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
                placeholder="New portfolio name"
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
