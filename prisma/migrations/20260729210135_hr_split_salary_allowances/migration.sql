-- Preserve existing figures: baseSalary -> basicSalary (rename, no data loss),
-- allowances (single lump sum) -> otherAllowances (best-effort bucket, since
-- the prior single figure can't be retroactively split into named categories).
ALTER TABLE "employee" RENAME COLUMN "baseSalary" TO "basicSalary";
ALTER TABLE "employee" RENAME COLUMN "allowances" TO "otherAllowances";

ALTER TABLE "employee" ADD COLUMN "housingAllowance" DECIMAL(14,2);
ALTER TABLE "employee" ADD COLUMN "transportationAllowance" DECIMAL(14,2);
ALTER TABLE "employee" ADD COLUMN "mobileAllowance" DECIMAL(14,2);
ALTER TABLE "employee" ADD COLUMN "foodAllowance" DECIMAL(14,2);
