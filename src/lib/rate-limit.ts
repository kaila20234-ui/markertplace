import { prisma } from "@/lib/prisma";

// Returns true if the action is allowed, false if the caller has exceeded the limit.
// Also opportunistically cleans up old rows so this table doesn't grow unbounded.
export async function checkRateLimit(key: string, maxAttempts: number, windowSeconds: number): Promise<boolean> {
  const windowStart = new Date(Date.now() - windowSeconds * 1000);

  const recentCount = await prisma.rateLimitAttempt.count({
    where: { key, createdAt: { gte: windowStart } }
  });

  if (recentCount >= maxAttempts) return false;

  await prisma.rateLimitAttempt.create({ data: { key } });

  // Cheap, infrequent cleanup — only run ~1% of the time so this doesn't add
  // latency to every single request.
  if (Math.random() < 0.01) {
    prisma.rateLimitAttempt.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 24 * 60 * 60 * 1000) } } }).catch(() => {});
  }

  return true;
}

// Best-effort client IP extraction behind common proxies/load balancers (Vercel included).
export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "unknown";
}
