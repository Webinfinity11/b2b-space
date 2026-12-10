CREATE TABLE "FuelRequest" (
  "id" TEXT NOT NULL,
  "sellerCompanyId" TEXT NOT NULL,
  "buyerCompanyId" TEXT NOT NULL,
  "buyerUserId" TEXT NOT NULL,
  "fuel" TEXT NOT NULL,
  "liters" DECIMAL(18,3) NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'NEW',
  "unitPrice" DECIMAL(18,2),
  "invoiceId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "FuelRequest_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "FuelRequest_sellerCompanyId_status_idx" ON "FuelRequest"("sellerCompanyId", "status");
CREATE INDEX "FuelRequest_buyerCompanyId_idx" ON "FuelRequest"("buyerCompanyId");
ALTER TABLE "FuelRequest" ADD CONSTRAINT "FuelRequest_buyerCompanyId_fkey" FOREIGN KEY ("buyerCompanyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
