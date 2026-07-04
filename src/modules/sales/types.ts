import type { SaleStatusValue } from "@/modules/sales/schemas";

/** Serializable DTOs passed from sales pages into client components. */

export type SaleListRow = {
  id: string;
  saleNumber: string;
  status: SaleStatusValue;
  buyerName: string;
  unitLabel: string;
  agentName: string | null;
  offerPrice: number;
  agreedPrice: number | null;
  paidAmount: number;
  createdAt: string;
};

export type SaleDetailDto = {
  id: string;
  saleNumber: string;
  status: SaleStatusValue;
  unitId: string;
  buyerId: string;
  leadId: string | null;
  agentId: string | null;
  offerPrice: number;
  agreedPrice: number | null;
  commissionRate: number | null;
  commissionAmount: number | null;
  agreementDate: string | null;
  completionDate: string | null;
  cancelledAt: string | null;
  cancellationReason: string | null;
  notes: string | null;
};

export type SalePaymentRow = {
  id: string;
  sequence: number;
  label: string | null;
  dueDate: string;
  amount: number;
  method: string;
  chequeNumber: string | null;
  bankName: string | null;
  status: "PENDING" | "PAID" | "BOUNCED" | "CANCELLED";
  paidAt: string | null;
  reference: string | null;
  isOverdue: boolean;
};

export type SaleUnitOption = { id: string; label: string };
export type BuyerOption = { id: string; name: string };
export type AgentOption = { id: string; name: string };
export type LeadOption = { id: string; title: string };
