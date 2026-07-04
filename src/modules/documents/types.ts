import type {
  DocumentCategoryValue,
  DocumentLinkTypeValue,
} from "@/modules/documents/schemas";

/** Serializable DTOs passed from document pages into client components. */

export type DocumentRow = {
  id: string;
  name: string;
  category: DocumentCategoryValue;
  fileKey: string;
  fileUrl: string;
  fileType: string | null;
  fileSize: number | null;
  expiryDate: string | null;
  linkedType: DocumentLinkTypeValue;
  linkedId: string | null;
  linkedLabel: string | null;
  notes: string | null;
  uploadedByName: string | null;
  createdAt: string;
  isExpired: boolean;
  expiresSoon: boolean;
};

/** Options for the link picker, grouped by record type. */
export type LinkOption = { id: string; label: string };
export type LinkOptions = Record<
  Exclude<DocumentLinkTypeValue, "NONE">,
  LinkOption[]
>;
