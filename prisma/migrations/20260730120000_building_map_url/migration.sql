-- No existing building has latitude/longitude set, so this is a clean swap
-- (a pasted Google Maps link replaces manual lat/long entry).
ALTER TABLE "building" DROP COLUMN "latitude";
ALTER TABLE "building" DROP COLUMN "longitude";
ALTER TABLE "building" ADD COLUMN "mapUrl" TEXT;
