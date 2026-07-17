"use client";

import { Layers, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { addFloors, deleteFloor } from "@/modules/properties/actions";
import type { FloorDto } from "@/modules/properties/types";

export function FloorsCard({
  buildingId,
  floors,
  canUpdate,
}: {
  buildingId: string;
  floors: FloorDto[];
  canUpdate: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState("0");
  const [to, setTo] = useState("0");
  const [busy, setBusy] = useState(false);

  async function handleAdd() {
    setBusy(true);
    const result = await addFloors({ buildingId, from, to });
    setBusy(false);
    if (!result.ok) {
      toast.error(
        result.fieldErrors?.to?.[0] ??
          result.fieldErrors?.from?.[0] ??
          result.error,
      );
      return;
    }
    toast.success(`Added ${result.data.created} floor(s).`);
    setOpen(false);
    router.refresh();
  }

  async function handleDelete(floor: FloorDto) {
    const result = await deleteFloor({ id: floor.id });
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Floor removed.");
    router.refresh();
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="flex items-center gap-2 text-base">
          <Layers className="size-4 text-emerald-400" />
          Floors ({floors.length})
        </CardTitle>
        {canUpdate && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm">
                <Plus className="size-4" />
                Add floors
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-sm">
              <DialogHeader>
                <DialogTitle>Add floors</DialogTitle>
                <DialogDescription>
                  Adds every missing floor in the range (0 = ground, negatives
                  for basements).
                </DialogDescription>
              </DialogHeader>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="floor-from">From</Label>
                  <Input
                    id="floor-from"
                    type="number"
                    value={from}
                    onChange={(e) => setFrom(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="floor-to">To</Label>
                  <Input
                    id="floor-to"
                    type="number"
                    value={to}
                    onChange={(e) => setTo(e.target.value)}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button onClick={handleAdd} disabled={busy}>
                  {busy ? "Adding…" : "Add floors"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </CardHeader>
      <CardContent>
        {floors.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No floors yet. Units can also exist without a floor (villas, land).
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {floors.map((floor) => (
              <div
                key={floor.id}
                className="group flex items-center gap-1.5 rounded-md border px-2 py-1 text-sm"
              >
                <span className="font-medium">
                  {floor.name ?? `Floor ${floor.number}`}
                </span>
                <span className="text-xs text-muted-foreground">
                  {floor.unitCount}
                </span>
                {canUpdate && floor.unitCount === 0 && (
                  <button
                    type="button"
                    onClick={() => handleDelete(floor)}
                    className="text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100"
                    aria-label={`Delete floor ${floor.number}`}
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
