-- Add platform owner role and richer delivery-tracking order statuses.
ALTER TYPE "UserRole" ADD VALUE IF NOT EXISTS 'SUPERADMIN';
ALTER TYPE "OrderStatus" ADD VALUE IF NOT EXISTS 'DRIVER_ASSIGNED';
ALTER TYPE "OrderStatus" ADD VALUE IF NOT EXISTS 'PICKED_UP';
ALTER TYPE "OrderStatus" ADD VALUE IF NOT EXISTS 'NEAR_DESTINATION';
ALTER TYPE "OrderStatus" ADD VALUE IF NOT EXISTS 'DELIVERED';

-- Quotation package commerce.
CREATE TYPE "PackageType" AS ENUM (
  'CATERING',
  'EVENT',
  'BIRTHDAY',
  'WEDDING',
  'CORPORATE',
  'SCHOOL_EVENT',
  'COMMUNITY_EVENT',
  'CUSTOM'
);

CREATE TABLE "quotation_packages" (
  "id" TEXT NOT NULL,
  "restaurantId" TEXT NOT NULL,
  "type" "PackageType" NOT NULL DEFAULT 'CATERING',
  "title" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "images" TEXT[] NOT NULL,
  "includedItems" TEXT[] NOT NULL,
  "minQuantity" INTEGER NOT NULL DEFAULT 1,
  "maxQuantity" INTEGER,
  "basePrice" DOUBLE PRECISION NOT NULL,
  "pricePerPerson" DOUBLE PRECISION,
  "leadTimeHours" INTEGER NOT NULL DEFAULT 48,
  "pickupAvailable" BOOLEAN NOT NULL DEFAULT true,
  "deliveryAvailable" BOOLEAN NOT NULL DEFAULT true,
  "deliveryCost" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "estimatedCompletionTime" INTEGER,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "quotation_packages_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "quotation_package_items" (
  "id" TEXT NOT NULL,
  "quotationPackageId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "quantity" INTEGER NOT NULL DEFAULT 1,
  "unit" TEXT,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,

  CONSTRAINT "quotation_package_items_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "quotation_packages_restaurantId_slug_key" ON "quotation_packages"("restaurantId", "slug");
CREATE INDEX "quotation_packages_restaurantId_idx" ON "quotation_packages"("restaurantId");
CREATE INDEX "quotation_packages_type_idx" ON "quotation_packages"("type");
CREATE INDEX "quotation_package_items_quotationPackageId_idx" ON "quotation_package_items"("quotationPackageId");

ALTER TABLE "quotation_packages"
  ADD CONSTRAINT "quotation_packages_restaurantId_fkey"
  FOREIGN KEY ("restaurantId") REFERENCES "restaurants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "quotation_package_items"
  ADD CONSTRAINT "quotation_package_items_quotationPackageId_fkey"
  FOREIGN KEY ("quotationPackageId") REFERENCES "quotation_packages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Platform-held payments, commissions, and settlement tracking.
ALTER TABLE "payments"
  ADD COLUMN "platformCommissionRate" DOUBLE PRECISION NOT NULL DEFAULT 0.15,
  ADD COLUMN "commissionAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
  ADD COLUMN "restaurantPayoutAmount" DOUBLE PRECISION NOT NULL DEFAULT 0;

CREATE TYPE "PayoutStatus" AS ENUM ('PENDING', 'PROCESSING', 'PAID', 'FAILED', 'CANCELED');
CREATE TYPE "SettlementStatus" AS ENUM ('OPEN', 'PROCESSING', 'SETTLED', 'FAILED');

CREATE TABLE "restaurant_balances" (
  "id" TEXT NOT NULL,
  "restaurantId" TEXT NOT NULL,
  "grossRevenue" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "commissionTotal" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "refundsTotal" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "pendingPayoutAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "paidOutAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "currency" TEXT NOT NULL DEFAULT 'ZAR',
  "lastCalculatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "restaurant_balances_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "restaurant_payouts" (
  "id" TEXT NOT NULL,
  "restaurantId" TEXT NOT NULL,
  "amount" DOUBLE PRECISION NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'ZAR',
  "status" "PayoutStatus" NOT NULL DEFAULT 'PENDING',
  "provider" TEXT,
  "providerRef" TEXT,
  "periodStart" TIMESTAMP(3),
  "periodEnd" TIMESTAMP(3),
  "notes" TEXT,
  "reviewedById" TEXT,
  "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "processedAt" TIMESTAMP(3),
  "paidAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "restaurant_payouts_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "settlement_reports" (
  "id" TEXT NOT NULL,
  "restaurantId" TEXT NOT NULL,
  "periodStart" TIMESTAMP(3) NOT NULL,
  "periodEnd" TIMESTAMP(3) NOT NULL,
  "grossRevenue" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "commissionAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "refundAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "payoutAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "orderCount" INTEGER NOT NULL DEFAULT 0,
  "quotationCount" INTEGER NOT NULL DEFAULT 0,
  "status" "SettlementStatus" NOT NULL DEFAULT 'OPEN',
  "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "settledAt" TIMESTAMP(3),
  "metadata" JSONB,

  CONSTRAINT "settlement_reports_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "restaurant_balances_restaurantId_key" ON "restaurant_balances"("restaurantId");
CREATE INDEX "restaurant_payouts_restaurantId_idx" ON "restaurant_payouts"("restaurantId");
CREATE INDEX "restaurant_payouts_status_idx" ON "restaurant_payouts"("status");
CREATE INDEX "settlement_reports_restaurantId_idx" ON "settlement_reports"("restaurantId");
CREATE INDEX "settlement_reports_periodStart_periodEnd_idx" ON "settlement_reports"("periodStart", "periodEnd");

ALTER TABLE "restaurant_balances"
  ADD CONSTRAINT "restaurant_balances_restaurantId_fkey"
  FOREIGN KEY ("restaurantId") REFERENCES "restaurants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "restaurant_payouts"
  ADD CONSTRAINT "restaurant_payouts_restaurantId_fkey"
  FOREIGN KEY ("restaurantId") REFERENCES "restaurants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "restaurant_payouts"
  ADD CONSTRAINT "restaurant_payouts_reviewedById_fkey"
  FOREIGN KEY ("reviewedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "settlement_reports"
  ADD CONSTRAINT "settlement_reports_restaurantId_fkey"
  FOREIGN KEY ("restaurantId") REFERENCES "restaurants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
