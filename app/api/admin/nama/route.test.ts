import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ADMIN_COOKIE, signSession } from "@/lib/auth";

const { renameAccess, renameVisitor } = vi.hoisted(() => ({ renameAccess: vi.fn(), renameVisitor: vi.fn() }));
vi.mock("@/lib/admin-queries", () => ({ renameAccess, renameVisitor }));

import { POST } from "./route";

const id = "7d2f4c1e-6f0b-4a53-9c43-0d6d4a1f2b11";

async function post(body: unknown, { login = true } = {}) {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (login) headers.cookie = `${ADMIN_COOKIE}=${await signSession()}`;
  const res = await POST(
    new NextRequest("http://localhost/api/admin/nama", {
      method: "POST",
      headers,
      body: typeof body === "string" ? body : JSON.stringify(body),
    })
  );
  return { status: res.status, body: await res.json() };
}

beforeEach(() => {
  vi.stubEnv("ADMIN_SESSION_SECRET", "test-secret");
  renameAccess.mockReset().mockResolvedValue(1);
  renameVisitor.mockReset().mockResolvedValue({ updated: 3, existing: 0 });
});

describe("POST /api/admin/nama", () => {
  it("refuses without an admin session and changes nothing", async () => {
    expect((await post({ id, nama: "Budi" }, { login: false })).status).toBe(401);
    expect(renameAccess).not.toHaveBeenCalled();
  });

  it("renames one access with the normalized name", async () => {
    expect(await post({ id, nama: " Budi  S " })).toEqual({ status: 200, body: { ok: true, updated: 1 } });
    expect(renameAccess).toHaveBeenCalledWith(id, "Budi S");
    expect(renameVisitor).not.toHaveBeenCalled();
  });

  it("renames every access under a name", async () => {
    expect(await post({ norm: "bdui", nama: "Budi" })).toEqual({ status: 200, body: { ok: true, updated: 3 } });
    expect(renameVisitor).toHaveBeenCalledWith("bdui", "Budi", false);
  });

  it("asks for confirmation when the name is already used", async () => {
    renameVisitor.mockResolvedValue({ updated: 0, existing: 2 });
    expect(await post({ norm: "bdui", nama: "Budi" })).toEqual({
      status: 409,
      body: { error: "name_exists", existing: 2 },
    });
  });

  it("merges once confirmed", async () => {
    renameVisitor.mockResolvedValue({ updated: 3, existing: 2 });
    expect((await post({ norm: "bdui", nama: "Budi", gabung: true })).status).toBe(200);
    expect(renameVisitor).toHaveBeenCalledWith("bdui", "Budi", true);
  });

  it("reports a target that no longer exists", async () => {
    renameAccess.mockResolvedValue(0);
    renameVisitor.mockResolvedValue({ updated: 0, existing: 0 });
    expect((await post({ id, nama: "Budi" })).status).toBe(404);
    expect((await post({ norm: "bdui", nama: "Budi" })).status).toBe(404);
  });

  it("rejects an invalid name or body", async () => {
    expect((await post({ id, nama: " " })).status).toBe(400);
    expect((await post("{")).status).toBe(400);
    expect(renameAccess).not.toHaveBeenCalled();
  });
});
