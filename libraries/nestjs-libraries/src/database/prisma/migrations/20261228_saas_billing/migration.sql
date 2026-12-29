-- Additive only. Safe to run on the live database.
ALTER TABLE "Organization" ADD COLUMN IF NOT EXISTS "complimentary" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Organization" ADD COLUMN IF NOT EXISTS "graceUntil" TIMESTAMP(3);

CREATE TABLE IF NOT EXISTS "BillingReceipt" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "provider" TEXT NOT NULL,
  "externalId" TEXT NOT NULL,
  "amount" INTEGER NOT NULL,
  "currency" TEXT NOT NULL,
  "status" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "BillingReceipt_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "BillingReceipt_provider_externalId_key" ON "BillingReceipt"("provider", "externalId");
CREATE INDEX IF NOT EXISTS "BillingReceipt_organizationId_idx" ON "BillingReceipt"("organizationId");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'BillingReceipt_organizationId_fkey'
  ) THEN
    ALTER TABLE "BillingReceipt"
      ADD CONSTRAINT "BillingReceipt_organizationId_fkey"
      FOREIGN KEY ("organizationId") REFERENCES "Organization"("id")
      ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

-- Existing production workspaces keep full access without paying.
UPDATE "Organization"
SET "complimentary" = true
WHERE "id" IN (
  SELECT uo."organizationId"
  FROM "UserOrganization" uo
  JOIN "User" u ON u."id" = uo."userId"
  WHERE lower(u."email") IN (
    'thetechmejora@gmail.com',
    'ksnentclinic@gmail.com',
    'toothdoctor.in@gmail.com',
    'hospitalsrsp@gmail.com'
  )
);
