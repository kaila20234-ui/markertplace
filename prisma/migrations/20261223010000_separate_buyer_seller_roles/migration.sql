CREATE TYPE "Role_new" AS ENUM ('BUYER', 'SELLER', 'ADMIN');

ALTER TABLE "User" ADD COLUMN "role_new" "Role_new";

UPDATE "User" AS u
SET "role_new" = CASE
  WHEN u."isAdmin" OR u."role"::text = 'ADMIN' THEN 'ADMIN'::"Role_new"
  WHEN EXISTS (
    SELECT 1 FROM "Listing" AS l WHERE l."sellerId" = u."id"
  ) THEN 'SELLER'::"Role_new"
  ELSE 'BUYER'::"Role_new"
END;

ALTER TABLE "User" ALTER COLUMN "role" DROP DEFAULT;
ALTER TABLE "User" DROP COLUMN "role";
ALTER TABLE "User" RENAME COLUMN "role_new" TO "role";
ALTER TABLE "User" ALTER COLUMN "role" SET NOT NULL;
ALTER TABLE "User" ALTER COLUMN "role" SET DEFAULT 'BUYER';

DROP TYPE "Role";
ALTER TYPE "Role_new" RENAME TO "Role";
