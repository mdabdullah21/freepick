import { NextRequest, NextResponse } from "next/server";

import { SessionUser, verifyToken } from "@/lib/auth";

export function getSessionUser(request: NextRequest): SessionUser | null {
  const token = request.cookies.get("token")?.value;
  if (!token) return null;

  try {
    return verifyToken(token);
  } catch {
    return null;
  }
}

export function unauthorizedResponse() {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}
