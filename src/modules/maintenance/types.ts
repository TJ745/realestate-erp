import type {
  ServiceCategoryValue,
  TicketStatusValue,
} from "@/modules/maintenance/schemas";

/** Serializable DTOs passed from maintenance pages into client components. */

export type TicketListRow = {
  id: string;
  ticketNumber: string;
  title: string;
  category: ServiceCategoryValue;
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  status: TicketStatusValue;
  locationLabel: string; // "Marina Tower 1 · 1204" or "Marina Tower 1"
  assigneeName: string | null;
  vendorName: string | null;
  createdAt: string;
};

export type TicketDetailDto = {
  id: string;
  ticketNumber: string;
  title: string;
  description: string | null;
  category: ServiceCategoryValue;
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  status: TicketStatusValue;
  buildingId: string | null;
  unitId: string | null;
  tenantContactId: string | null;
  scheduledAt: string | null;
  invoiceAmount: number | null;
  vendorRating: number | null;
};

export type TicketUpdateRow = {
  id: string;
  content: string;
  isSystem: boolean;
  authorName: string | null;
  createdAt: string;
};

export type VendorRow = {
  id: string;
  name: string;
  category: ServiceCategoryValue;
  contactPerson: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  taxNumber: string | null;
  status: "ACTIVE" | "INACTIVE";
  notes: string | null;
  jobCount: number;
  openJobs: number;
  avgRating: number | null;
};

export type BuildingOption = { id: string; name: string };
export type UnitPickerOption = {
  id: string;
  buildingId: string;
  label: string;
};
export type TenantPickerOption = { id: string; name: string };
export type TechnicianOption = { id: string; name: string };
export type VendorOption = { id: string; name: string; category: string };
