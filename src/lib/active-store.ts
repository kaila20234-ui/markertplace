import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

const ACTIVE_STORE_COOKIE = "active_store_id";

// Returns the seller id whose listings/orders/messages the current user should see.
// Defaults to the logged-in user's own store. If they've switched (via the cookie set
// in setActiveStore) to a store they're an accepted staff member of, returns that
// owner's id instead — re-verified against the database every time, never trusted
// from the cookie alone, since a stale or tampered cookie must never grant access.
export async function getActiveSellerId(userId: string): Promise<string> {
  const cookieStore = await cookies();
  const activeStoreId = cookieStore.get(ACTIVE_STORE_COOKIE)?.value;

  if (!activeStoreId || activeStoreId === userId) return userId;

  const membership = await prisma.storeStaff.findUnique({
    where: { ownerId_staffUserId: { ownerId: activeStoreId, staffUserId: userId } }
  });

  if (membership?.status === "ACCEPTED") return activeStoreId;

  return userId; // not authorized for that store — silently fall back to their own
}

export { ACTIVE_STORE_COOKIE };
