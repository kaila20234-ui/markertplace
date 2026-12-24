import { NextResponse } from "next/server";
import crypto from "crypto";
import { requireApiRole } from "@/lib/account-access";

// The browser uploads the actual file bytes straight to Cloudinary — this route only
// hands back a signature proving the upload was authorized by a signed-in user, so the
// Cloudinary API secret never has to leave the server.
export async function POST() {
  const access = await requireApiRole("SELLER");
  if (!("userId" in access)) return access;

  if (!process.env.CLOUDINARY_API_SECRET || !process.env.CLOUDINARY_CLOUD_NAME) {
    return NextResponse.json({ error: "Image upload isn't configured yet." }, { status: 503 });
  }

  const timestamp = Math.round(Date.now() / 1000);
  const folder = "marketplace-listings";

  const signature = crypto
    .createHash("sha1")
    .update(`folder=${folder}&timestamp=${timestamp}${process.env.CLOUDINARY_API_SECRET}`)
    .digest("hex");

  return NextResponse.json({
    timestamp,
    signature,
    folder,
    apiKey: process.env.CLOUDINARY_API_KEY,
    cloudName: process.env.CLOUDINARY_CLOUD_NAME
  });
}
