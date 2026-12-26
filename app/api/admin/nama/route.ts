import { NextResponse, type NextRequest } from "next/server";
import { renameAccess, renameVisitor } from "@/lib/admin-queries";
import { ADMIN_COOKIE, verifySession } from "@/lib/auth";
import { RenameBody } from "@/lib/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// proxy.ts only guards /admin/:path*, so this route checks the admin session itself.
export async function POST(req: NextRequest) {
  if (!(await verifySession(req.cookies.get(ADMIN_COOKIE)?.value))) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  const parsed = RenameBody.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }
  const body = parsed.data;

  let updated: number;
  if ("id" in body) {
    updated = await renameAccess(body.id, body.nama);
  } else {
    const result = await renameVisitor(body.norm, body.nama, body.gabung ?? false);
    if (result.updated === 0 && result.existing > 0) {
      return NextResponse.json({ error: "name_exists", existing: result.existing }, { status: 409 });
    }
    updated = result.updated;
  }

  if (updated === 0) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true, updated });
}
