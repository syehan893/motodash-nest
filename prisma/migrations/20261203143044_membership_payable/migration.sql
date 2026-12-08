/*
  Warnings:

  - Added the required column `owner_id` to the `membership_packages` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "jobs" ADD COLUMN     "payable_cents" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "membership_packages" ADD COLUMN     "owner_id" UUID NOT NULL;

-- CreateTable
CREATE TABLE "membership_package_services" (
    "id" UUID NOT NULL,
    "package_id" UUID NOT NULL,
    "service_name" TEXT NOT NULL,

    CONSTRAINT "membership_package_services_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "membership_package_services_package_id_service_name_key" ON "membership_package_services"("package_id", "service_name");

-- CreateIndex
CREATE INDEX "membership_packages_owner_id_idx" ON "membership_packages"("owner_id");

-- AddForeignKey
ALTER TABLE "membership_packages" ADD CONSTRAINT "membership_packages_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "membership_package_services" ADD CONSTRAINT "membership_package_services_package_id_fkey" FOREIGN KEY ("package_id") REFERENCES "membership_packages"("id") ON DELETE CASCADE ON UPDATE CASCADE;
