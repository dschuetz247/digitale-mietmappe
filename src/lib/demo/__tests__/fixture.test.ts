import { buildDemoBundle, loadDemoCase } from "@/lib/demo/fixture";
import { DEMO_PHOTO_BYTES } from "@/lib/demo/demo-photo";
import { generateCaseFileHtml } from "@/lib/case-file/render";
import { parseCaseFileHtml } from "@/lib/case-file/parse";
import { getDb } from "@/lib/domain/db";
import { listEntriesForCase, listObligationsForCase } from "@/lib/domain/store";
import { deriveOverview } from "@/lib/domain/overview";
import { recordedLateByDays } from "@/lib/domain/entry-display";
import { getPinnedPlaybookSteps } from "@/lib/rules/load";

/** add-demo-mode, tasks 2.1-2.3: the fictional case, current on any start date. */

const STARTS = [
  new Date("2026-09-29T11:30:00.000Z"),
  new Date("2027-01-15T06:05:00.000Z"),
  new Date("2027-03-29T21:40:00.000Z"), // just after the spring clock change
];

describe("buildDemoBundle (task 2.2)", () => {
  it.each(STARTS)("builds a valid case file for a start at %s", (now) => {
    const bundle = buildDemoBundle(now);
    const html = generateCaseFileHtml({ ...bundle, today: now });
    const reread = parseCaseFileHtml(html);
    expect(reread.entryCount).toBe(bundle.entries.length);

    for (const e of bundle.entries) {
      expect(new Date(e.occurredAt).getTime()).toBeLessThanOrEqual(new Date(e.recordedAt).getTime());
      expect(new Date(e.recordedAt).getTime()).toBeLessThanOrEqual(now.getTime());
    }
  });

  it("carries every kind the demo needs, one photo, and one entry recorded more than 48 hours late", () => {
    const bundle = buildDemoBundle(STARTS[0]);
    const kinds = new Set(bundle.entries.map((e) => e.kind));
    for (const kind of ["measurement", "ventilation", "attachment", "communication", "note", "correction"]) {
      expect(kinds.has(kind as never)).toBe(true);
    }
    const messages = bundle.entries.filter((e) => e.kind === "communication");
    expect(messages.some((m) => m.direction === "in")).toBe(true);
    expect(messages.some((m) => m.direction === "out")).toBe(true);
    expect(messages.every((m) => m.counterparty)).toBe(true);
    expect(bundle.attachments).toHaveLength(1);
    expect(bundle.attachments[0].byteSize).toBe(DEMO_PHOTO_BYTES);
    expect(bundle.entries.some((e) => (recordedLateByDays(e) ?? 0) > 2)).toBe(true);
    expect(bundle.obligations).toEqual([]);
  });

  it("records the room of its photograph (photo-room)", () => {
    const photos = buildDemoBundle(STARTS[0]).entries.filter((e) => e.kind === "attachment");
    expect(photos.length).toBeGreaterThan(0);
    for (const p of photos) expect(p.room?.trim()).toBeTruthy();
  });

  it("mentions no trade firm and sets no follow-up on an incoming message (demo-only-presentation)", () => {
    const bundle = buildDemoBundle(STARTS[0]);
    const text = bundle.entries.map((e) => `${e.text} ${e.counterparty ?? ""}`).join(" ");
    expect(text).not.toMatch(/Maler|Handwerk|Besichtigungstermin/i);
    const incoming = bundle.entries.filter((e) => e.kind === "communication" && e.direction === "in");
    expect(incoming.length).toBeGreaterThan(0);
    expect(incoming.filter((e) => e.followUpOn)).toEqual([]);
  });
});

describe("loadDemoCase (task 2.3)", () => {
  beforeEach(async () => {
    const db = getDb();
    await Promise.all([db.cases.clear(), db.entries.clear(), db.attachments.clear(), db.obligations.clear()]);
  });

  it("exports a case file with no legal citation and no old name (demo-only-presentation)", async () => {
    // obligations-engine/spec.md: no obligation's details cite a legal source,
    // on screen or in an exported file; the name shown is Digitale Miet-Akte.
    // Rendered as the demo exports it: the loaded case with its derived
    // obligations, marked as a demo (the export marks it so from the demo
    // database's name, which this test does not use).
    const now = STARTS[0];
    const bundle = buildDemoBundle(now);
    const caseRecord = await loadDemoCase(now);
    const obligations = await listObligationsForCase(caseRecord.id);
    const html = generateCaseFileHtml({ ...bundle, case: caseRecord, obligations, today: now, demo: true });
    expect(obligations.length).toBeGreaterThan(0);
    expect(html).toContain("Fiktives Regelwerk");
    expect(html).toMatch(/Digitalen? Miet-Akte/);
    expect(html).not.toMatch(/§|\bBGB\b|Mieter[ -]?Buddy/);
  });

  it.each(STARTS)("leaves open obligations and all three day states for a start at %s", async (now) => {
    const caseRecord = await loadDemoCase(now);
    const [obligations, entries] = await Promise.all([
      listObligationsForCase(caseRecord.id),
      listEntriesForCase(caseRecord.id),
    ]);

    expect(obligations.some((o) => o.state === "open")).toBe(true);
    expect(obligations.find((o) => o.kind === "notify_landlord")?.state).toBe("done");

    const overview = deriveOverview({
      caseRecord,
      steps: getPinnedPlaybookSteps(caseRecord),
      entries,
      obligations,
      today: now,
    });
    const states = new Set([...overview.days.values()].map((d) => d.state));
    expect(states.has("all")).toBe(true);
    expect(states.has("some")).toBe(true);
    expect(states.has("none")).toBe(true);
  });
});
