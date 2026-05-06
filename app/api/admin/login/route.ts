import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE,
  adminCookieAttributes,
  checkAdminPassword,
  signSession,
} from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const contentType = req.headers.get("content-type") ?? "";
  let password: string | null = null;

  if (contentType.includes("application/json")) {
    try {
      const body = (await req.json()) as { password?: unknown };
      if (typeof body.password === "string") password = body.password;
    } catch {
      // fall through
    }
  } else {
    const form = await req.formData();
    const value = form.get("password");
    if (typeof value === "string") password = value;
  }

  if (!password || !checkAdminPassword(password)) {
    return NextResponse.redirect(new URL("/admin/login?error=1", req.url), 303);
  }

  const token = await signSession();
  const res = NextResponse.redirect(new URL("/admin", req.url), 303);
  res.headers.append(
    "Set-Cookie",
    `${ADMIN_COOKIE}=${token}; ${adminCookieAttributes()}`
  );
  return res;
}
