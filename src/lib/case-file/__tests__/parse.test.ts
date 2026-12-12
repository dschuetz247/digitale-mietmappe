import { RULE_SET_VERSION, PLAYBOOK_VERSION } from "@/lib/rules/load";
import { generateCaseFileHtml } from "@/lib/case-file/render";
import { CaseFileRefusedError, parseCaseFileHtml } from "@/lib/case-file/parse";
import type { Case, Entry } from "@/lib/domain/types";

const CASE_RECORD: Case = {
  id: "case-1",
  name: "Feuchtigkeit Schlafzimmer",
  defectType: "damp_mould",
  roomOrLocation: "Schlafzimmer",
  noticedOn: "2026-01-01",
  state: "open",
  createdAt: "2026-01-01T09:00:00.000Z",
  ruleSetVersion: RULE_SET_VERSION,
  playbookVersion: PLAYBOOK_VERSION,
};

const ENTRY: Entry = {
  id: "e1",
  caseId: "case-1",
  kind: "note",
  occurredAt: "2026-01-01T08:00:00.000Z",
  recordedAt: "2026-01-01T08:00:00.000Z",
  text: "hello",
  attachmentIds: [],
  deleted: false,
};

function validHtml(): string {
  return generateCaseFileHtml({ case: CASE_RECORD, entries: [ENTRY], attachments: [], obligations: [] });
}

describe("parseCaseFileHtml (task 9.2, 9.3)", () => {
  it("round-trips a file this app just wrote", () => {
    const bundle = parseCaseFileHtml(validHtml());
    expect(bundle.case).toEqual(CASE_RECORD);
    expect(bundle.entries).toEqual([ENTRY]);
    expect(bundle.entryCount).toBe(1);
  });

  it("refuses a file with no format marker at all", () => {
    expect(() => parseCaseFileHtml("<html><body>not a case file</body></html>")).toThrow(
      CaseFileRefusedError,
    );
  });

  it("refuses a file whose data block isn't valid JSON", () => {
    const broken = validHtml().replace(
      /<script[^>]*id="mieter-buddy-data"[^>]*>([\s\S]*?)<\/script>/,
      `<script type="application/json" id="mieter-buddy-data">{not json</script>`,
    );
    expect(() => parseCaseFileHtml(broken)).toThrow(CaseFileRefusedError);
  });

  it("refuses a file from a newer format version than this app supports", () => {
    const html = validHtml().replace('"formatVersion":1', '"formatVersion":999');
    expect(() => parseCaseFileHtml(html)).toThrow(CaseFileRefusedError);
  });

  it("refuses a file whose entryCount disagrees with its actual entries", () => {
    const html = validHtml().replace('"entryCount":1', '"entryCount":2');
    expect(() => parseCaseFileHtml(html)).toThrow(CaseFileRefusedError);
  });

  it("refuses a file missing the entries array entirely (truncated)", () => {
    const html = validHtml().replace(/"entries":\[.*?\],"attachments"/, '"attachments"');
    expect(() => parseCaseFileHtml(html)).toThrow(CaseFileRefusedError);
  });

  it("never returns a value when it throws -- nothing partially loads", () => {
    let bundle: unknown;
    try {
      bundle = parseCaseFileHtml("garbage");
    } catch {
      // expected
    }
    expect(bundle).toBeUndefined();
  });
});

describe("the communication fields in the case file (tasks 6.1, 6.2)", () => {
  const MESSAGE: Entry = {
    id: "e2",
    caseId: "case-1",
    kind: "communication",
    direction: "out",
    counterparty: "Hausverwaltung Brandt",
    occurredAt: "2026-01-02T08:00:00.000Z",
    recordedAt: "2026-01-02T08:00:00.000Z",
    text: "Mangel schriftlich gemeldet",
    attachmentIds: [],
    deleted: false,
  };

  it("carries direction and counterparty in the rendered body and back through the block", () => {
    const html = generateCaseFileHtml({ case: CASE_RECORD, entries: [MESSAGE], attachments: [], obligations: [] });
    expect(html).toContain("Ausgehend an Hausverwaltung Brandt");
    expect(html).toContain("Ausgehende Nachricht");
    const [entry] = parseCaseFileHtml(html).entries;
    expect(entry.direction).toBe("out");
    expect(entry.counterparty).toBe("Hausverwaltung Brandt");
  });

  it("renders German conventions in the body while the block keeps ISO 8601", () => {
    const html = generateCaseFileHtml({ case: CASE_RECORD, entries: [MESSAGE], attachments: [], obligations: [] });
    expect(html).toMatch(/\d{2}\.\d{2}\.2026, \d{2}:\d{2}/);
    expect(parseCaseFileHtml(html).entries[0].occurredAt).toBe("2026-01-02T08:00:00.000Z");
  });

  it("accepts a file whose entries carry neither new field", () => {
    const withoutFields = { ...ENTRY };
    const html = generateCaseFileHtml({ case: CASE_RECORD, entries: [withoutFields], attachments: [], obligations: [] });
    const [entry] = parseCaseFileHtml(html).entries;
    expect(entry.direction).toBeUndefined();
    expect(entry.counterparty).toBeUndefined();
  });
});
