import type { LeadStageValue } from "@/modules/crm/schemas";

/** Serializable DTOs passed from CRM pages into client components. */

export type ContactTypeValue =
  | "BUYER"
  | "SELLER"
  | "INVESTOR"
  | "LANDLORD"
  | "TENANT"
  | "CORPORATE";

export type ContactListRow = {
  id: string;
  name: string;
  types: ContactTypeValue[];
  email: string | null;
  phone: string | null;
  city: string | null;
  source: string | null;
  assignedToName: string | null;
  leadCount: number;
  createdAt: string;
};

export type ContactDetailDto = {
  id: string;
  firstName: string;
  lastName: string;
  types: ContactTypeValue[];
  email: string | null;
  phone: string | null;
  whatsapp: string | null;
  organization: string | null;
  jobTitle: string | null;
  nationality: string | null;
  address: string | null;
  city: string | null;
  source: string | null;
  tags: string[];
  status: "ACTIVE" | "ARCHIVED";
  assignedToId: string | null;
  branchId: string | null;
  createdAt: string;
};

export type LeadCardDto = {
  id: string;
  title: string;
  stage: LeadStageValue;
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  interest: "BUY" | "RENT" | "SELL" | "INVEST";
  budgetMin: number | null;
  budgetMax: number | null;
  score: number;
  contactId: string;
  contactName: string;
  assignedToId: string | null;
  assignedToName: string | null;
  assignedToImage: string | null;
  stageChangedAt: string;
  createdAt: string;
};

export type LeadDetailDto = LeadCardDto & {
  source: string | null;
  expectedCloseDate: string | null;
  lostReason: string | null;
  branchId: string | null;
};

export type ActivityDto = {
  id: string;
  type:
    | "NOTE"
    | "CALL"
    | "EMAIL"
    | "WHATSAPP"
    | "MEETING"
    | "TASK"
    | "STAGE_CHANGE"
    | "SYSTEM";
  content: string;
  authorName: string | null;
  dueAt: string | null;
  completedAt: string | null;
  createdAt: string;
};

export type MemberOption = {
  id: string;
  name: string;
  image: string | null;
};

export type ContactOption = {
  id: string;
  name: string;
};
