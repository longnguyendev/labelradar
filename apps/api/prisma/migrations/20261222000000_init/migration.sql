-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMIN', 'EXECUTIVE');

-- CreateEnum
CREATE TYPE "Industry" AS ENUM ('APPAREL', 'FOOTWEAR', 'BOTH');

-- CreateEnum
CREATE TYPE "VnPresenceType" AS ENUM ('DIRECT_FACTORY', 'OEM_ODM_OUTSOURCING', 'SOURCING_OFFICE', 'UNVERIFIED');

-- CreateEnum
CREATE TYPE "PriorityTrack" AS ENUM ('DIRECT_VENDOR_PORTAL', 'FACTORY_FIRST_PITCH', 'WATCHLIST');

-- CreateEnum
CREATE TYPE "BrandStatus" AS ENUM ('NEW', 'MAPPED', 'CONTACTED', 'REPLIED', 'RFQ', 'WON', 'PAUSED');

-- CreateEnum
CREATE TYPE "FactoryStatus" AS ENUM ('ACTIVE', 'VERIFYING', 'PAUSED');

-- CreateEnum
CREATE TYPE "ContactConfidence" AS ENUM ('HIGH', 'MEDIUM', 'LOW');

-- CreateEnum
CREATE TYPE "Channel" AS ENUM ('EMAIL', 'LINKEDIN', 'PORTAL', 'CALL');

-- CreateEnum
CREATE TYPE "TargetType" AS ENUM ('BRAND', 'FACTORY', 'CONTACT');

-- CreateEnum
CREATE TYPE "EntityType" AS ENUM ('BRAND', 'FACTORY');

-- CreateEnum
CREATE TYPE "ImportType" AS ENUM ('BRANDS', 'FACTORIES', 'CONTACTS');

-- CreateEnum
CREATE TYPE "ImportStatus" AS ENUM ('PREVIEWED', 'COMMITTED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "PortalStatus" AS ENUM ('NOT_STARTED', 'PREPARING', 'SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "FactoryRole" AS ENUM ('TIER_1', 'TIER_2');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'EXECUTIVE',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "brands" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "industry" "Industry" NOT NULL DEFAULT 'APPAREL',
    "segment" TEXT,
    "country" TEXT,
    "vn_presence_type" "VnPresenceType" NOT NULL DEFAULT 'UNVERIFIED',
    "supplier_portal_url" TEXT,
    "first_seen_month" TEXT NOT NULL,
    "last_verified_month" TEXT,
    "source_url" TEXT,
    "priority_track" "PriorityTrack" NOT NULL DEFAULT 'WATCHLIST',
    "priority_approved" BOOLEAN NOT NULL DEFAULT false,
    "priority_approved_at" TIMESTAMP(3),
    "status" "BrandStatus" NOT NULL DEFAULT 'NEW',
    "assigned_to_id" TEXT,
    "notes" TEXT,
    "is_new_this_month" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "brands_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "factories" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "tax_code" TEXT,
    "name" TEXT NOT NULL,
    "province" TEXT NOT NULL,
    "industrial_park" TEXT,
    "certifications" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "label_types_fit" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "status" "FactoryStatus" NOT NULL DEFAULT 'ACTIVE',
    "source_url" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "factories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "brand_factories" (
    "id" TEXT NOT NULL,
    "brand_id" TEXT NOT NULL,
    "factory_id" TEXT NOT NULL,
    "relationship_source_url" TEXT,
    "verified_at" TIMESTAMP(3),
    "role" "FactoryRole" NOT NULL DEFAULT 'TIER_1',
    "label_opportunity" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "brand_factories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contacts" (
    "id" TEXT NOT NULL,
    "factory_id" TEXT,
    "brand_id" TEXT,
    "full_name" TEXT NOT NULL,
    "role" TEXT,
    "email" TEXT,
    "phone" TEXT,
    "linkedin_url" TEXT,
    "source_url" TEXT,
    "confidence" "ContactConfidence" NOT NULL DEFAULT 'LOW',
    "is_verified" BOOLEAN NOT NULL DEFAULT false,
    "track" "PriorityTrack" NOT NULL DEFAULT 'WATCHLIST',
    "verified_date" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "contacts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "activities" (
    "id" TEXT NOT NULL,
    "target_type" "TargetType" NOT NULL,
    "target_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "channel" "Channel" NOT NULL,
    "stage" TEXT NOT NULL,
    "note" TEXT,
    "next_follow_up_date" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "activities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "partner_portals" (
    "id" TEXT NOT NULL,
    "brand_id" TEXT NOT NULL,
    "portal_url" TEXT,
    "sourcing_type" TEXT,
    "checklist" JSONB NOT NULL DEFAULT '[]',
    "deadline" TIMESTAMP(3),
    "status" "PortalStatus" NOT NULL DEFAULT 'NOT_STARTED',
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "partner_portals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "monthly_snapshots" (
    "id" TEXT NOT NULL,
    "month" TEXT NOT NULL,
    "total_brands" INTEGER NOT NULL,
    "new_brands_count" INTEGER NOT NULL,
    "total_factories" INTEGER NOT NULL,
    "total_contacts" INTEGER NOT NULL,
    "valid_contacts" INTEGER NOT NULL DEFAULT 0,
    "outreach_sent" INTEGER NOT NULL,
    "replies" INTEGER NOT NULL,
    "rfq_count" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "monthly_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "import_batches" (
    "id" TEXT NOT NULL,
    "type" "ImportType" NOT NULL,
    "month" TEXT NOT NULL,
    "file_name" TEXT,
    "status" "ImportStatus" NOT NULL DEFAULT 'PREVIEWED',
    "summary" JSONB NOT NULL,
    "rows" JSONB NOT NULL,
    "row_count" INTEGER NOT NULL,
    "created_by_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "committed_at" TIMESTAMP(3),

    CONSTRAINT "import_batches_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "brands_slug_key" ON "brands"("slug");

-- CreateIndex
CREATE INDEX "brands_first_seen_month_idx" ON "brands"("first_seen_month");

-- CreateIndex
CREATE INDEX "brands_status_idx" ON "brands"("status");

-- CreateIndex
CREATE INDEX "brands_assigned_to_id_idx" ON "brands"("assigned_to_id");

-- CreateIndex
CREATE UNIQUE INDEX "factories_slug_key" ON "factories"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "factories_tax_code_key" ON "factories"("tax_code");

-- CreateIndex
CREATE INDEX "factories_province_idx" ON "factories"("province");

-- CreateIndex
CREATE INDEX "brand_factories_factory_id_idx" ON "brand_factories"("factory_id");

-- CreateIndex
CREATE UNIQUE INDEX "brand_factories_brand_id_factory_id_key" ON "brand_factories"("brand_id", "factory_id");

-- CreateIndex
CREATE INDEX "contacts_brand_id_idx" ON "contacts"("brand_id");

-- CreateIndex
CREATE INDEX "contacts_factory_id_idx" ON "contacts"("factory_id");

-- CreateIndex
CREATE INDEX "activities_target_type_target_id_idx" ON "activities"("target_type", "target_id");

-- CreateIndex
CREATE INDEX "activities_next_follow_up_date_idx" ON "activities"("next_follow_up_date");

-- CreateIndex
CREATE INDEX "activities_user_id_idx" ON "activities"("user_id");

-- CreateIndex
CREATE INDEX "activities_created_at_idx" ON "activities"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "partner_portals_brand_id_key" ON "partner_portals"("brand_id");

-- CreateIndex
CREATE UNIQUE INDEX "monthly_snapshots_month_key" ON "monthly_snapshots"("month");

-- CreateIndex
CREATE INDEX "import_batches_created_at_idx" ON "import_batches"("created_at");

-- AddForeignKey
ALTER TABLE "brands" ADD CONSTRAINT "brands_assigned_to_id_fkey" FOREIGN KEY ("assigned_to_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "brand_factories" ADD CONSTRAINT "brand_factories_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "brands"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "brand_factories" ADD CONSTRAINT "brand_factories_factory_id_fkey" FOREIGN KEY ("factory_id") REFERENCES "factories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contacts" ADD CONSTRAINT "contacts_factory_id_fkey" FOREIGN KEY ("factory_id") REFERENCES "factories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contacts" ADD CONSTRAINT "contacts_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "brands"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activities" ADD CONSTRAINT "activities_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "partner_portals" ADD CONSTRAINT "partner_portals_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "brands"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "import_batches" ADD CONSTRAINT "import_batches_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

