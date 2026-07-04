"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";

import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { upsertAttendance } from "@/modules/hr/actions";
import {
  ATTENDANCE_STATUSES,
  type AttendanceStatusValue,
} from "@/modules/hr/schemas";
import type { AttendanceCell } from "@/modules/hr/types";

const UNSET = "unset";

function enumLabel(value: string): string {
  return value
    .split("_")
    .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
    .join(" ");
}

export function AttendanceGrid({
  date,
  cells,
  canUpdate,
}: {
  date: string; // YYYY-MM-DD
  cells: AttendanceCell[];
  canUpdate: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function setDate(value: string) {
    const params = new URLSearchParams(searchParams);
    if (value) params.set("date", value);
    else params.delete("date");
    router.replace(`${pathname}?${params.toString()}`);
  }

  async function save(
    cell: AttendanceCell,
    patch: Partial<Pick<AttendanceCell, "status" | "checkIn" | "checkOut">>,
  ) {
    const status = patch.status ?? cell.status;
    if (!status) return; // status must be set before times matter
    const result = await upsertAttendance({
      employeeId: cell.employeeId,
      date,
      status,
      checkIn: patch.checkIn ?? cell.checkIn ?? "",
      checkOut: patch.checkOut ?? cell.checkOut ?? "",
    });
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    router.refresh();
  }

  const marked = cells.filter((c) => c.status !== null).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          {marked}/{cells.length} marked
        </p>
        <Input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="w-44"
          aria-label="Attendance date"
        />
      </div>

      {cells.length === 0 ? (
        <div className="rounded-md border border-dashed py-16 text-center text-sm text-muted-foreground">
          Add employees first — attendance is tracked per employee per day.
        </div>
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead className="w-44">Status</TableHead>
                <TableHead className="w-32">Check-in</TableHead>
                <TableHead className="w-32">Check-out</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {cells.map((cell) => (
                <TableRow key={cell.employeeId}>
                  <TableCell>
                    <span className="font-medium">{cell.employeeName}</span>
                    {cell.jobTitle && (
                      <p className="text-xs text-muted-foreground">
                        {cell.jobTitle}
                      </p>
                    )}
                  </TableCell>
                  <TableCell>
                    <Select
                      value={cell.status ?? UNSET}
                      onValueChange={(v) =>
                        canUpdate &&
                        v !== UNSET &&
                        save(cell, { status: v as AttendanceStatusValue })
                      }
                      disabled={!canUpdate}
                    >
                      <SelectTrigger size="sm" className="w-40">
                        <SelectValue placeholder="Not marked" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={UNSET} disabled>
                          Not marked
                        </SelectItem>
                        {ATTENDANCE_STATUSES.map((status) => (
                          <SelectItem key={status} value={status}>
                            {enumLabel(status)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <Input
                      type="time"
                      defaultValue={cell.checkIn ?? ""}
                      disabled={!canUpdate || cell.status === null}
                      onBlur={(e) =>
                        e.target.value !== (cell.checkIn ?? "") &&
                        save(cell, { checkIn: e.target.value })
                      }
                      className="h-8 w-28"
                      aria-label={`Check-in for ${cell.employeeName}`}
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      type="time"
                      defaultValue={cell.checkOut ?? ""}
                      disabled={!canUpdate || cell.status === null}
                      onBlur={(e) =>
                        e.target.value !== (cell.checkOut ?? "") &&
                        save(cell, { checkOut: e.target.value })
                      }
                      className="h-8 w-28"
                      aria-label={`Check-out for ${cell.employeeName}`}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
