import { createUploadthing, type FileRouter } from "uploadthing/next";
import { UploadThingError } from "uploadthing/server";

import { getSessionContext, hasPermission } from "@/lib/auth/session";

const f = createUploadthing();

/**
 * All uploads flow through this router. Auth + RBAC run in middleware;
 * the Document row is created afterwards by the createDocument action
 * (client passes back key/url with the metadata form).
 */
export const fileRouter = {
  documentUploader: f({
    image: { maxFileSize: "8MB", maxFileCount: 5 },
    pdf: { maxFileSize: "16MB", maxFileCount: 5 },
    blob: { maxFileSize: "16MB", maxFileCount: 5 },
  })
    .middleware(async () => {
      const ctx = await getSessionContext();
      if (!ctx?.membership) throw new UploadThingError("Sign in first.");
      if (!hasPermission(ctx, "document:upload")) {
        throw new UploadThingError("Missing permission: document:upload");
      }
      return { userId: ctx.user.id, companyId: ctx.membership.companyId };
    })
    .onUploadComplete(async ({ file }) => {
      return { fileKey: file.key, fileUrl: file.ufsUrl };
    }),
} satisfies FileRouter;

export type AppFileRouter = typeof fileRouter;
