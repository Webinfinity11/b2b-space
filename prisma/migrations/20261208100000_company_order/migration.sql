ALTER TABLE "Company" ADD COLUMN "sortOrder" INTEGER;

-- Verified companies keep the order members see today.
UPDATE "Company" c SET "sortOrder" = r.n * 10
FROM (SELECT "id", ROW_NUMBER() OVER (ORDER BY "createdAt" DESC) AS n FROM "Company" WHERE "verificationStatus" = 'VERIFIED') r
WHERE c."id" = r."id";
