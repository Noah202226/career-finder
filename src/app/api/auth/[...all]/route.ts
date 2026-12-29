import { NextResponse } from "next/server";
import { authRouteHandler } from "@/lib/auth-server";

export async function GET(request: Request) {
  if (!authRouteHandler) {
    return NextResponse.json(
      {
        error:
          "Better Auth backend is not configured. Set NEXT_PUBLIC_CONVEX_URL and NEXT_PUBLIC_CONVEX_SITE_URL in .env.local.",
      },
      { status: 503 },
    );
  }
  return authRouteHandler.GET(request);
}

export async function POST(request: Request) {
  if (!authRouteHandler) {
    return NextResponse.json(
      {
        error:
          "Better Auth backend is not configured. Set NEXT_PUBLIC_CONVEX_URL and NEXT_PUBLIC_CONVEX_SITE_URL in .env.local.",
      },
      { status: 503 },
    );
  }
  return authRouteHandler.POST(request);
}
