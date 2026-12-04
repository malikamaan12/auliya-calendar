import { NextResponse } from "next/server";
import { loadServerDatabase } from "@/lib/backend-server";

export async function GET() {
  const db = await loadServerDatabase();
  return NextResponse.json({
    status: "ok",
    platform: db.platformSettings.platformTitle,
    madhhab: "Hanafi (Mithlayn)",
    rbacRoles: ["super_admin", "editor", "creator", "member"],
    counts: {
      auliyaProfiles: db.auliyaRecords.filter((a) => a.status === "Published").length,
      ursEvents: db.ursEvents.filter((u) => u.status === "Published").length,
      modules: db.modules.length,
    },
    security: {
      passwordHashing: "PBKDF2-SHA256-100k",
      auditIntegrity: "SHA-256-Chained",
      sessionTransport: "HttpOnly-Cookie+Bearer",
    },
    timestamp: new Date().toISOString(),
  });
}
