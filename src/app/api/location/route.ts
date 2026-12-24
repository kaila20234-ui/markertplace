import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const { location } = await req.json();

  const res = NextResponse.json({ location: location || null });

  if (location) {
    res.cookies.set("pref_location", location, {
      maxAge: 60 * 60 * 24 * 90, // 90 days
      path: "/",
      sameSite: "lax"
    });
  } else {
    res.cookies.delete("pref_location");
  }

  return res;
}
