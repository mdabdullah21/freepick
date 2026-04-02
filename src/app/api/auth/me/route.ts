import { NextRequest, NextResponse } from "next/server";

import { getSessionUser, unauthorizedResponse } from "@/lib/api";

export async function GET(request: NextRequest) {
  const user = getSessionUser(request);
  if (!user) return unauthorizedResponse();

  return NextResponse.json({ user });
}
