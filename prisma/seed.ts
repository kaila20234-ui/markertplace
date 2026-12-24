import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  const managerPassword = process.env.SEED_MANAGER_PASSWORD;
  if (!adminPassword || adminPassword.length < 12) {
    throw new Error("Set SEED_ADMIN_PASSWORD to a unique password with at least 12 characters.");
  }
  if (!managerPassword || managerPassword.length < 12) {
    throw new Error("Set SEED_MANAGER_PASSWORD to a unique password with at least 12 characters.");
  }

  await prisma.plan.createMany({
    data: [
      { name: "Free", priceMonthly: 0, maxListings: 5, boostedSearch: false, hasStorefront: true, hasAnalytics: false },
      { name: "Basic", priceMonthly: 250000, maxListings: 20, boostedSearch: false, hasStorefront: true, hasAnalytics: false },
      { name: "Pro", priceMonthly: 750000, maxListings: 100, boostedSearch: true, hasStorefront: true, hasAnalytics: true },
      { name: "Premium", priceMonthly: 1500000, maxListings: 1000, boostedSearch: true, hasStorefront: true, hasAnalytics: true }
    ],
    skipDuplicates: true
  });

  const categories = [
    "Electronics",
    "Fashion",
    "Home & Furniture",
    "Vehicles",
    "Beauty & Health",
    "Phones & Tablets"
  ];

  for (const name of categories) {
    await prisma.category.upsert({
      where: { slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-") },
      update: {},
      create: {
        name,
        slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-")
      }
    });
  }

  await prisma.platformSettings.upsert({
    where: { id: "singleton" },
    update: {},
    create: { id: "singleton" }
  });

  const adminPasswordHash = await bcrypt.hash(adminPassword, 10);
  await prisma.user.upsert({
    where: { email: "admin@marketplace.local" },
    update: {},
    create: {
      name: "Platform Admin",
      email: "admin@marketplace.local",
      passwordHash: adminPasswordHash,
      role: "ADMIN",
      isAdmin: true,
      isVerified: true
    }
  });

  const managerPasswordHash = await bcrypt.hash(managerPassword, 10);
  await prisma.user.upsert({
    where: { email: "manager@marketplace.local" },
    update: {
      passwordHash: managerPasswordHash,
      role: "MANAGER",
      isAdmin: false,
      isVerified: true
    },
    create: {
      name: "Platform Manager",
      email: "manager@marketplace.local",
      passwordHash: managerPasswordHash,
      role: "MANAGER",
      isAdmin: false,
      isVerified: true
    }
  });

  console.log("Seed complete: plans, categories, platform settings, admin, and manager accounts were created.");
  console.log("Admin login: admin@marketplace.local (password set with SEED_ADMIN_PASSWORD).");
  console.log("Manager login: manager@marketplace.local (password set with SEED_MANAGER_PASSWORD).");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
