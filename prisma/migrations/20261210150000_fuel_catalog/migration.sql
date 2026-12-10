ALTER TABLE "FuelRequest" ADD COLUMN "discount" DECIMAL(18,2), ADD COLUMN "comment" TEXT;

CREATE TABLE "FuelProduct" (
  "id" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "octane" TEXT,
  "note" TEXT,
  "price" DECIMAL(18,2),
  "discount" DECIMAL(18,2) NOT NULL DEFAULT 0.25,
  "isVisible" BOOLEAN NOT NULL DEFAULT true,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "FuelProduct_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "FuelProduct_companyId_sortOrder_idx" ON "FuelProduct"("companyId", "sortOrder");
ALTER TABLE "FuelProduct" ADD CONSTRAINT "FuelProduct_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "FuelClientDiscount" (
  "sellerCompanyId" TEXT NOT NULL,
  "buyerCompanyId" TEXT NOT NULL,
  "discount" DECIMAL(18,2) NOT NULL,
  CONSTRAINT "FuelClientDiscount_pkey" PRIMARY KEY ("sellerCompanyId", "buyerCompanyId")
);
ALTER TABLE "FuelClientDiscount" ADD CONSTRAINT "FuelClientDiscount_buyerCompanyId_fkey" FOREIGN KEY ("buyerCompanyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Starting list for Gulf, without prices: Gulf enters them itself.
INSERT INTO "FuelProduct" ("id", "companyId", "name", "octane", "sortOrder")
SELECT 'fuel_' || c."id" || '_' || f.n, c."id", f.name, f.octane, f.n
FROM "Company" c,
(VALUES (1, 'სუპერი', '98'), (2, 'პრემიუმი', '95'), (3, 'რეგულარი+', '93'), (4, 'რეგულარი', '92'), (5, 'ევრო დიზელი', NULL), (6, 'დიზელი', NULL)) AS f(n, name, octane)
WHERE c."slug" = 'gulf';
