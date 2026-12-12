import { de } from "@/lib/strings/de";
import { formatDate, formatDateTime, formatNumber, formatTime } from "@/lib/strings/format";
import ruleSetJson from "@/lib/rules/data/rule-set.json";
import playbooksJson from "@/lib/rules/data/playbooks.json";
import { generateCaseFileHtml } from "@/lib/case-file/render";
import { PLAYBOOK_VERSION, RULE_SET_VERSION } from "@/lib/rules/load";
import type { Case, Entry } from "@/lib/domain/types";

/**
 * interface-language/spec.md, tasks 1.2-1.4: whole sentences for every
 * count, German conventions, and neither *Sie* nor *du* anywhere a
 * tenant reads -- the string resource and the versioned content alike.
 */

/** Every string in the resource, with each function called on sample arguments. */
function allStrings(node: unknown): string[] {
  if (typeof node === "string") return [node];
  if (typeof node === "function") {
    const samples = [1, 2, 7].map((n) =>
      (node as (...args: unknown[]) => unknown)(...Array.from({ length: node.length }, () => n)),
    );
    return samples.flatMap((s) => (typeof s === "string" ? [s] : []));
  }
  if (node && typeof node === "object") return Object.values(node).flatMap(allStrings);
  return [];
}

const ADDRESS_FORMS = /\b(Sie|Ihnen|Ihr|Ihre|Ihrem|Ihren|Ihrer|Ihres|du|dich|dir|dein|deine|deinem|deinen|deiner)\b/;

describe("the string resource and the versioned content (tasks 1.1, 1.4, 1.5)", () => {
  const content = [
    ...allStrings(de),
    ...ruleSetJson.rules.flatMap((r) => [r.label, r.basis, r.note]),
    ...Object.values(playbooksJson.playbooks).flat().flatMap((s) => [s.label, s.hint]),
  ];

  it("uses neither Sie nor du in any case form", () => {
    const offending = content.filter((s) => ADDRESS_FORMS.test(s));
    expect(offending).toEqual([]);
  });

  it("carries no English sentence where a tenant reads", () => {
    const english = /\b(the|and|your|you|must|please|file|entry|not)\b/i;
    expect(content.filter((s) => english.test(s))).toEqual([]);
  });

  it("calls the application Digitale Miet-Akte, never Mieter Buddy (demo-only-presentation)", () => {
    // "Mieter Buddy" stays the project's internal name, never shown.
    expect(content.filter((s) => /Mieter[ -]?Buddy/i.test(s))).toEqual([]);
    expect(de.meta.title).toBe("Digitale Miet-Akte");
  });

  it("keeps every sourced figure in the recast playbook hints", () => {
    const hints = Object.values(playbooksJson.playbooks).flat().map((s) => s.hint).join(" ");
    for (const figure of ["Umweltbundesamt", "5 Minuten", "10 bis 20 Minuten", "40–60 %", "65–70 %", "70–80 %"]) {
      expect(hints).toContain(figure);
    }
  });
});

describe("counted variants are whole sentences (task 1.2)", () => {
  it("reads one entry and one day in the singular", () => {
    expect(de.home.entryCount(1)).toBe("1 Eintrag");
    expect(de.home.entryCount(3)).toBe("3 Einträge");
    expect(de.home.fileBehind(1, 1)).toBe("Die Fallakte ist 1 Eintrag und 1 Tag hinter der Arbeitskopie zurück.");
    expect(de.home.fileBehind(1, 4)).toContain("1 Eintrag und 4 Tage");
    expect(de.home.fileBehind(3, 1)).toContain("3 Einträge und 1 Tag");
    expect(de.home.fileBehind(1, 0)).toBe("Die Fallakte ist 1 Eintrag hinter der Arbeitskopie zurück.");
    expect(de.caseFile.recordedLater(1)).toBe("aufgezeichnet 1 Tag später");
  });

  it("never produces a plural noun after the number one", () => {
    const joined = allStrings(de).join(" ");
    expect(joined).not.toMatch(/\b1 (Einträge|Tage|Dateien|Minuten)\b/);
  });
});

describe("German conventions (task 1.3)", () => {
  it("writes decimals with a comma and dates as TT.MM.JJJJ on a 24-hour clock", () => {
    expect(formatNumber(18.5)).toBe("18,5");
    expect(formatDate("2026-09-22")).toBe("22.09.2026");
    const local = new Date(2026, 8, 22, 20, 5).toISOString();
    expect(formatTime(local)).toBe("20:05");
    expect(formatDateTime(local)).toBe("22.09.2026, 20:05");
  });

  it("renders a measurement of 18.5 °C as 18,5 °C while the block keeps the stored value", () => {
    const caseRecord: Case = {
      id: "c",
      name: "Feuchtigkeit",
      defectType: "damp_mould",
      roomOrLocation: "Bad",
      noticedOn: "2026-01-01",
      state: "open",
      createdAt: "2026-01-01T09:00:00.000Z",
      ruleSetVersion: RULE_SET_VERSION,
      playbookVersion: PLAYBOOK_VERSION,
    };
    const entry: Entry = {
      id: "e",
      caseId: "c",
      kind: "measurement",
      occurredAt: "2026-01-02T08:00:00.000Z",
      recordedAt: "2026-01-02T08:00:00.000Z",
      text: "",
      measurement: { tempC: 18.5, humidityPct: 72, room: "Bad" },
      attachmentIds: [],
      deleted: false,
    };
    const html = generateCaseFileHtml({ case: caseRecord, entries: [entry], attachments: [], obligations: [] });
    expect(html).toContain("18,5 °C");
    expect(html).toContain('"tempC":18.5');
  });
});
