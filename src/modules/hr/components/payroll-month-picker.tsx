"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { Input } from "@/components/ui/input";

export function PayrollMonthPicker({ month }: { month: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function setMonth(value: string) {
    const params = new URLSearchParams(searchParams);
    if (value) params.set("month", value);
    else params.delete("month");
    router.replace(`${pathname}?${params.toString()}`);
  }

  return (
    <Input
      type="month"
      value={month}
      onChange={(e) => setMonth(e.target.value)}
      className="w-44"
      aria-label="Payroll month"
    />
  );
}
