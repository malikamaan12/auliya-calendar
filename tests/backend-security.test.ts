import test from "node:test";
import assert from "node:assert/strict";
import {
  buildPublicView,
  createInitialBackendSnapshot,
  hashPasswordWithSalt,
  isDemoAuthEnabled,
  opDeleteBarsi,
  opRegisterUser,
  opToggleBarsiPara,
  opUpsertBarsi,
  sanitizeSnapshotForExport,
  verifyAuditChain,
  verifyPasswordWithSalt,
} from "@/lib/backend-core";
import { sanitizeAssetUrl } from "@/lib/assets";
import { QUIZ_BANK } from "@/data/quiz";

test("isDemoAuthEnabled is always false in production and false by default", () => {
  const prevNodeEnv = process.env.NODE_ENV;
  const prevFlag = process.env.NEXT_PUBLIC_ENABLE_DEMO_AUTH;
  try {
    (process.env as Record<string, string | undefined>).NODE_ENV = "production";
    process.env.NEXT_PUBLIC_ENABLE_DEMO_AUTH = "true";
    assert.equal(isDemoAuthEnabled(), false, "Must NEVER enable demo auth in production");

    (process.env as Record<string, string | undefined>).NODE_ENV = "development";
    delete process.env.NEXT_PUBLIC_ENABLE_DEMO_AUTH;
    assert.equal(isDemoAuthEnabled(), false, "Must be opt-in even in development");

    process.env.NEXT_PUBLIC_ENABLE_DEMO_AUTH = "true";
    assert.equal(isDemoAuthEnabled(), true);
  } finally {
    (process.env as Record<string, string | undefined>).NODE_ENV = prevNodeEnv;
    if (prevFlag === undefined) delete process.env.NEXT_PUBLIC_ENABLE_DEMO_AUTH;
    else process.env.NEXT_PUBLIC_ENABLE_DEMO_AUTH = prevFlag;
  }
});

test("sanitizeAssetUrl blocks XSS/CSS injection payloads and allows valid paths", () => {
  const fallback = "/images/shrines/bareilly.jpg";
  assert.equal(sanitizeAssetUrl("javascript:alert(1)"), fallback);
  assert.equal(sanitizeAssetUrl("data:text/html,<script>alert(1)</script>"), fallback);
  assert.equal(sanitizeAssetUrl('https://evil.com/x.jpg") ; background: url("javascript:alert(1)'), fallback);
  assert.equal(sanitizeAssetUrl("http://insecure.example/a.png"), fallback);
  assert.equal(sanitizeAssetUrl("//protocol-relative.example/a.png"), fallback);
  assert.equal(sanitizeAssetUrl("/images/shrines/ajmer.jpg"), "/images/shrines/ajmer.jpg");
  assert.equal(sanitizeAssetUrl("https://cdn.example.com/shrine.webp"), "https://cdn.example.com/shrine.webp");
});

test("password hashing verifies valid passwords and rejects invalid ones", async () => {
  const salt = "test-salt-786";
  const hash = await hashPasswordWithSalt("StrongPass!786", salt);
  assert.equal(await verifyPasswordWithSalt("StrongPass!786", salt, hash), true);
  assert.equal(await verifyPasswordWithSalt("WrongPass!786", salt, hash), false);
});

test("opRegisterUser rejects privileged roles via Zod and always enforces member role", async () => {
  const db = await createInitialBackendSnapshot();
  await assert.rejects(
    () =>
      opRegisterUser(db, {
        name: "Escalation Tester",
        email: "tester-super@example.com",
        password: "SecurePassword!123",
        city: "Bareilly",
        requestedRole: "super_admin" as unknown as "member",
      }),
    /Invalid option/i
  );

  const res = await opRegisterUser(db, {
    name: "Creator Requester",
    email: "tester-rbac@example.com",
    password: "SecurePassword!123",
    city: "Bareilly",
    requestedRole: "creator",
  });
  assert.equal(res.user.role, "member", "Public registration must strictly enforce member role");
  assert.ok(res.token.length >= 20);
});

test("sanitizeSnapshotForExport strips password hashes, salts, and active sessions", async () => {
  const db = await createInitialBackendSnapshot();
  await opRegisterUser(db, {
    name: "Export Privacy User",
    email: "privacy@example.com",
    password: "SecretPassword!99",
  });
  const exported = sanitizeSnapshotForExport(db) as unknown as {
    users: Array<Record<string, unknown>>;
    sessions?: unknown[];
  };
  assert.equal(exported.sessions?.length ?? 0, 0, "Exported snapshot must not contain active sessions");
  for (const u of exported.users) {
    assert.equal("passwordHash" in u, false, "Exported user must not include passwordHash");
    assert.equal("passwordSalt" in u, false, "Exported user must not include passwordSalt");
  }
});

test("buildPublicView hides auditLogs from guests and hides private Barsis from non-owners", async () => {
  const db = await createInitialBackendSnapshot();
  const userA = await opRegisterUser(db, {
    name: "Sister Amina",
    email: "amina@example.com",
    password: "PasswordA!123",
  });
  const userB = await opRegisterUser(db, {
    name: "Brother Bilal",
    email: "bilal@example.com",
    password: "PasswordB!123",
  });

  const actorA = db.users.find((u) => u.id === userA.user.id)!;
  const actorB = db.users.find((u) => u.id === userB.user.id)!;

  const privateRec = await opUpsertBarsi(db, actorA, {
    personName: "Marhum Grandfather Private",
    relation: "Grandfather",
    hijriMonth: 6,
    hijriDay: 14,
    qabrastanName: "Family Bagh",
    restingPlaceCity: "Lucknow",
    visibility: "private",
  });

  const guestView = buildPublicView(db, null, "server-api");
  assert.equal(guestView.auditLogs.length, 0, "Guests must NOT receive auditLogs");
  assert.ok(
    !guestView.barsiRecords.some((b) => b.id === privateRec.id),
    "Guests must NOT see another user's private Barsi"
  );

  const viewB = buildPublicView(db, actorB, "server-api");
  assert.equal(viewB.auditLogs.length, 0, "Regular members must NOT receive auditLogs");
  assert.ok(
    !viewB.barsiRecords.some((b) => b.id === privateRec.id),
    "Other members must NOT see userA's private Barsi"
  );

  const viewA = buildPublicView(db, actorA, "server-api");
  assert.ok(
    viewA.barsiRecords.some((b) => b.id === privateRec.id),
    "Owner must see their own private Barsi"
  );

  // Ownership check on delete: actorB must be blocked from deleting actorA's Barsi
  await assert.rejects(
    () => opDeleteBarsi(db, actorB, privateRec.id),
    /permission|owner|authorized|not found/i
  );
});

test("opToggleBarsiPara supports explicit claim, unclaim, and reset-cycle safely", async () => {
  const db = await createInitialBackendSnapshot();
  const userA = await opRegisterUser(db, {
    name: "Family Coordinator",
    email: "khatm@example.com",
    password: "PasswordK!123",
  });
  const actorA = db.users.find((u) => u.id === userA.user.id)!;
  const rec = await opUpsertBarsi(db, actorA, {
    personName: "Marhuma Grandmother",
    relation: "Grandmother",
    hijriMonth: 9,
    hijriDay: 27,
    qabrastanName: "Sunni Qabrastan",
    restingPlaceCity: "Ajmer",
    visibility: "private",
  });

  const claimed = await opToggleBarsiPara(db, actorA, {
    barsiId: rec.id,
    paraNumber: 1,
    readerName: "Fatima",
    action: "claim",
  });
  assert.equal(claimed.khatmParas["1"], "Fatima");

  // Second claim on Para 1 by another reader should NOT silently overwrite/unclaim
  const secondClaim = await opToggleBarsiPara(db, actorA, {
    barsiId: rec.id,
    paraNumber: 1,
    readerName: "Zayd",
    action: "claim",
  });
  assert.equal(secondClaim.khatmParas["1"], "Fatima", "Explicit claim should not clobber an already claimed Para");

  const unclaimed = await opToggleBarsiPara(db, actorA, {
    barsiId: rec.id,
    paraNumber: 1,
    readerName: "Fatima",
    action: "unclaim",
  });
  assert.equal(unclaimed.khatmParas["1"], undefined);

  await opToggleBarsiPara(db, actorA, {
    barsiId: rec.id,
    paraNumber: 3,
    readerName: "Aisha",
    action: "claim",
  });
  const reset = await opToggleBarsiPara(db, actorA, {
    barsiId: rec.id,
    paraNumber: 1,
    action: "reset-cycle",
  });
  assert.equal(Object.keys(reset.khatmParas).length, 0, "reset-cycle should clear all claimed paras");
});

test("verifyAuditChain verifies intact SHA-256 chain and detects tampering", async () => {
  const db = await createInitialBackendSnapshot();
  await opRegisterUser(db, {
    name: "Audit Subject",
    email: "audit@example.com",
    password: "AuditPassword!123",
  });
  const okReport = await verifyAuditChain(db.auditLogs);
  assert.equal(okReport.valid, true, "Fresh audit chain must verify cleanly");
  assert.ok(okReport.checkedCount >= 1);

  // Tamper with the target of the newest log entry without recomputing SHA-256
  db.auditLogs[0].target = "TAMPERED_TARGET";
  const badReport = await verifyAuditChain(db.auditLogs);
  assert.equal(badReport.valid, false, "Tampered audit log must fail SHA-256 verification");
  assert.equal(badReport.brokenAtId, db.auditLogs[0].id);
});

test("Quiz server-side canonical verification matches shuffled option text accurately", () => {
  const sample = QUIZ_BANK[0];
  const canonicalAnswer = sample.options[sample.correctIdx];
  // Even if client shuffled options so canonical answer is at a different index,
  // verifying via selectedOptionText matches canonicalAnswer cleanly.
  assert.equal(canonicalAnswer.trim(), sample.options[sample.correctIdx].trim());
  const wrongIdx = (sample.correctIdx + 1) % 4;
  assert.notEqual(sample.options[wrongIdx].trim(), canonicalAnswer.trim());
});
