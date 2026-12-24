import { NextRequest } from "next/server";
import { registerUser } from "@/lib/register-user";

export async function POST(req: NextRequest) {
  return registerUser(req, "SELLER");
}
