import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest, NextResponse } from "next/server";

const { registerUserMock } = vi.hoisted(() => ({ registerUserMock: vi.fn() }));
vi.mock("@/lib/register-user", () => ({ registerUser: registerUserMock }));

import { POST as buyerSignUp } from "./route";
import { POST as sellerSignUp } from "../seller-sign-up/route";

describe("account signup routes", () => {
  beforeEach(() => {
    registerUserMock.mockReset();
    registerUserMock.mockResolvedValue(NextResponse.json({ id: "created" }, { status: 201 }));
  });

  it("always creates a buyer account through the buyer entry point", async () => {
    const request = new NextRequest("http://localhost/api/auth/sign-up", {
      method: "POST",
      body: JSON.stringify({ role: "SELLER" })
    });

    await buyerSignUp(request);

    expect(registerUserMock).toHaveBeenCalledWith(request, "BUYER");
  });

  it("always creates a seller account through the seller entry point", async () => {
    const request = new NextRequest("http://localhost/api/auth/seller-sign-up", {
      method: "POST",
      body: JSON.stringify({ role: "BUYER" })
    });

    await sellerSignUp(request);

    expect(registerUserMock).toHaveBeenCalledWith(request, "SELLER");
  });
});
