import type {
  LeaseStatusValue,
  PaymentFrequencyValue,
} from "@/modules/leasing/schemas";

/** Serializable DTOs passed from leasing pages into client components. */

export type LeaseListRow = {
  id: string;
  leaseNumber: string;
  status: LeaseStatusValue;
  tenantName: string;
  unitLabel: string; // "Marina Tower 1 · 1204"
  startDate: string;
  endDate: string;
  rentAmount: number;
  paidAmount: number;
  overdueCount: number;
  isExpired: boolean;
  expiresSoon: boolean;
};

export type LeaseDetailDto = {
  id: string;
  leaseNumber: string;
  status: LeaseStatusValue;
  unitId: string;
  tenantId: string;
  startDate: string;
  endDate: string;
  rentAmount: number;
  paymentFrequency: PaymentFrequencyValue;
  securityDeposit: number | null;
  commissionAmount: number | null;
  noticePeriodDays: number;
  notes: string | null;
};

export type RentPaymentRow = {
  id: string;
  sequence: number;
  dueDate: string;
  amount: number;
  method: string;
  chequeNumber: string | null;
  bankName: string | null;
  status: "PENDING" | "PAID" | "BOUNCED" | "CANCELLED";
  paidAt: string | null;
  reference: string | null;
  notes: string | null;
  isOverdue: boolean;
};

export type UnitOption = {
  id: string;
  label: string; // "Marina Tower 1 · 1204 (Available)"
  status: string;
};

export type TenantOption = {
  id: string;
  name: string;
};
