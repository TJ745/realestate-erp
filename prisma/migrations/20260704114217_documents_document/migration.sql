-- CreateEnum
CREATE TYPE "DocumentCategory" AS ENUM ('CONTRACT', 'EMIRATES_ID', 'PASSPORT', 'TITLE_DEED', 'CHEQUE', 'LICENSE', 'INVOICE', 'PHOTO', 'OTHER');

-- CreateEnum
CREATE TYPE "DocumentLinkType" AS ENUM ('NONE', 'CONTACT', 'BUILDING', 'UNIT', 'LEASE', 'SALE', 'TICKET', 'EMPLOYEE');

-- CreateTable
CREATE TABLE "document" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" "DocumentCategory" NOT NULL DEFAULT 'OTHER',
    "fileKey" TEXT NOT NULL,
    "fileUrl" TEXT NOT NULL,
    "fileType" TEXT,
    "fileSize" INTEGER,
    "expiryDate" TIMESTAMP(3),
    "linkedType" "DocumentLinkType" NOT NULL DEFAULT 'NONE',
    "linkedId" TEXT,
    "linkedLabel" TEXT,
    "notes" TEXT,
    "extractedText" TEXT,
    "uploadedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "document_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "document_companyId_category_idx" ON "document"("companyId", "category");

-- CreateIndex
CREATE INDEX "document_companyId_expiryDate_idx" ON "document"("companyId", "expiryDate");

-- CreateIndex
CREATE INDEX "document_companyId_linkedType_linkedId_idx" ON "document"("companyId", "linkedType", "linkedId");

-- AddForeignKey
ALTER TABLE "document" ADD CONSTRAINT "document_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "document" ADD CONSTRAINT "document_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
