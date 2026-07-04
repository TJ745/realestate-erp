import type { PaymentFrequencyValue } from "@/modules/leasing/schemas";

const FREQUENCY_MONTHS: Record<PaymentFrequencyValue, number> = {
  MONTHLY: 1,
  QUARTERLY: 3,
  SEMI_ANNUAL: 6,
  ANNUAL: 12,
};

export type ScheduledInstallment = {
  sequence: number;
  dueDate: Date;
  amount: number;
};

function addMonths(date: Date, months: number): Date {
  const result = new Date(date);
  const day = result.getDate();
  result.setMonth(result.getMonth() + months);
  // Clamp overflow (e.g. Jan 31 + 1 month → Feb 28, not Mar 3).
  if (result.getDate() < day) result.setDate(0);
  return result;
}

/**
 * Splits the term rent into equal installments due at the start of each
 * period. Rounding: every installment is rounded to 2dp and the final one
 * absorbs the remainder, so the schedule always sums to the exact rent.
 */
export function generateSchedule(
  startDate: Date,
  endDate: Date,
  rentAmount: number,
  frequency: PaymentFrequencyValue,
): ScheduledInstallment[] {
  const interval = FREQUENCY_MONTHS[frequency];
  const dueDates: Date[] = [];
  for (
    let due = new Date(startDate);
    due < endDate;
    due = addMonths(due, interval)
  ) {
    dueDates.push(new Date(due));
    if (dueDates.length >= 60) break; // safety net: max 60 installments
  }
  if (dueDates.length === 0) dueDates.push(new Date(startDate));

  const count = dueDates.length;
  const base = Math.round((rentAmount / count) * 100) / 100;
  return dueDates.map((dueDate, index) => ({
    sequence: index + 1,
    dueDate,
    amount:
      index === count - 1
        ? Math.round((rentAmount - base * (count - 1)) * 100) / 100
        : base,
  }));
}
