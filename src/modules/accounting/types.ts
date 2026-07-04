import type {
  ExpenseCategoryValue,
  ExpenseStatusValue,
  InvoiceStatusValue,
  LineItem,
} from "@/modules/accounting/schemas";

/** Serializable DTOs passed from accounting pages into client components. */

export type IncomeRow = {
  id: string;
  source: "RENT" | "SALE" | "INVOICE";
  description: string;
  counterparty: string; // tenant / buyer / billed contact
  paidAt: string;
  amount: number;
  reference: string | null;
  href: string; // link to the source record
};

export type ExpenseRow = {
  id: string;
  category: ExpenseCategoryValue;
  description: string;
  amount: number;
  expenseDate: string;
  vendorId: string | null;
  vendorName: string | null;
  buildingId: string | null;
  buildingName: string | null;
  method: string | null;
  reference: string | null;
  status: ExpenseStatusValue;
  paidAt: string | null;
  notes: string | null;
  /** Derived rows (maintenance invoices) are read-only. */
  derived: boolean;
};

export type InvoiceRow = {
  id: string;
  invoiceNumber: string;
  contactId: string;
  contactName: string;
  title: string | null;
  lineItems: LineItem[];
  subtotal: number;
  taxRate: number | null;
  total: number;
  issueDate: string;
  dueDate: string;
  status: InvoiceStatusValue;
  paidAt: string | null;
  notes: string | null;
  isOverdue: boolean;
};

export type MonthlyFlow = {
  /** "2026-07" */
  month: string;
  income: number;
  expenses: number;
  net: number;
};

export type ContactBillOption = { id: string; name: string };
export type ExpenseVendorOption = { id: string; name: string };
export type ExpenseBuildingOption = { id: string; name: string };
