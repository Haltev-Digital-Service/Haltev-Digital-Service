import { describe, expect, it } from "vitest";
import { canTransition, nextStatus } from "@/features/content-items/machine";
import { calendarWeeks, utcToZonedParts, zonedToUtc } from "@/lib/dates";
import { fmtDateTime, fmtNumber } from "@/lib/format";
import { can } from "@/lib/permissions";

describe("state machine", () => {
  it("hanya Owner yang approve", () => {
    expect(canTransition("menunggu_review_brief", "APPROVE_BRIEF", "owner")).toBe(true);
    expect(canTransition("menunggu_review_brief", "APPROVE_BRIEF", "admin")).toBe(false);
    expect(canTransition("menunggu_review_brief", "APPROVE_BRIEF", "staff")).toBe(false);
  });
  it("menolak lompatan status", () => {
    expect(() => nextStatus("draft", "APPROVE_PREVIEW", "owner")).toThrow();
    expect(canTransition("tayang", "CANCEL", "admin")).toBe(false);
  });
});

describe("izin", () => {
  it("sesuai matriks PRD", () => {
    expect(can("staff", "review.decide")).toBe(false);
    expect(can("owner", "member.invite_staff")).toBe(true);
    expect(can("owner", "plan.write")).toBe(false);
    expect(can(null, "content.view")).toBe(false);
  });
});

describe("format dan zona waktu", () => {
  it("format Indonesia", () => {
    expect(fmtNumber(83132)).toBe("83.132");
    expect(fmtDateTime(new Date("2026-11-23T12:00:00Z"), "Asia/Jakarta")).toBe("Sen, 23 Nov · 19.00");
  });
  it("konversi bolak-balik WIB dan WITA", () => {
    expect(zonedToUtc("2026-11-23", "19:00", "Asia/Makassar").toISOString()).toBe("2026-11-23T11:00:00.000Z");
    expect(utcToZonedParts(new Date("2026-11-23T18:30:00Z"), "Asia/Jakarta")).toEqual({ date: "2026-11-24", time: "01:30" });
  });
  it("minggu kalender Senin–Minggu", () => {
    const weeks = calendarWeeks("2026-11-25", "2026-12-01");
    expect(weeks[0][0]).toBe("2026-11-23");
    expect(weeks).toHaveLength(2);
  });
});
