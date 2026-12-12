import { RULE_SET_VERSION, PLAYBOOK_VERSION } from "@/lib/rules/load";
import { caseFileName, generateCaseFileHtml, slugifyCaseName } from "@/lib/case-file/render";
import { CaseFileRefusedError, parseCaseFileHtml } from "@/lib/case-file/parse";
import type { Attachment, Case, Entry, Obligation } from "@/lib/domain/types";
import { de } from "@/lib/strings/de";

const CASE_RECORD: Case = {
  id: "case-1",
  name: "Feuchtigkeit Schlafzimmer",
  defectType: "damp_mould",
  roomOrLocation: "Schlafzimmer, Nordwand",
  noticedOn: "2026-01-01",
  state: "open",
  createdAt: "2026-01-01T09:00:00.000Z",
  ruleSetVersion: RULE_SET_VERSION,
  playbookVersion: PLAYBOOK_VERSION,
};

describe("slugifyCaseName / caseFileName", () => {
  it("slugifies umlauts and spaces", () => {
    expect(slugifyCaseName("Feuchtigkeit Schlafzimmer")).toBe("feuchtigkeit-schlafzimmer");
  });

  // Requirement change (demo-only-presentation, export-backup/spec.md): the
  // file is named after the application's shown name, no longer case-….
  it("names the file digitale-miet-akte-<slug>-<date>.html", () => {
    expect(caseFileName(CASE_RECORD, new Date("2026-03-15T12:00:00.000Z"))).toBe(
      "digitale-miet-akte-feuchtigkeit-schlafzimmer-2026-03-15.html",
    );
  });
});

describe("generateCaseFileHtml (task 9.1)", () => {
  it("carries all three notices", () => {
    const html = generateCaseFileHtml({ case: CASE_RECORD, entries: [], attachments: [], obligations: [] });
    expect(html).toMatch(/Metadaten wurden nicht erhalten/);
    expect(html).toMatch(/nicht fälschungssicher und kein Beweis/);
    expect(html).toMatch(/nicht anwaltlich geprüft/);
  });

  it("has no external script, stylesheet or network reference", () => {
    const html = generateCaseFileHtml({ case: CASE_RECORD, entries: [], attachments: [], obligations: [] });
    expect(html).not.toMatch(/<script(?![^>]*type="application\/json")/i);
    expect(html).not.toMatch(/https?:\/\//);
    expect(html).not.toMatch(/<link/i);
  });

  it("shows both timestamps and a late marker past 48 hours", () => {
    const lateEntry: Entry = {
      id: "e1",
      caseId: "case-1",
      kind: "note",
      occurredAt: "2026-01-01T08:00:00.000Z",
      recordedAt: "2026-01-05T08:00:00.000Z", // 4 days later
      text: "Recorded late",
      attachmentIds: [],
      deleted: false,
    };
    const html = generateCaseFileHtml({
      case: CASE_RECORD,
      entries: [lateEntry],
      attachments: [],
      obligations: [],
    });
    expect(html).toMatch(/aufgezeichnet 4 Tage später/);
  });

  it("does not show a late marker within 48 hours", () => {
    const onTimeEntry: Entry = {
      id: "e1",
      caseId: "case-1",
      kind: "note",
      occurredAt: "2026-01-01T08:00:00.000Z",
      recordedAt: "2026-01-01T10:00:00.000Z",
      text: "Same day",
      attachmentIds: [],
      deleted: false,
    };
    const html = generateCaseFileHtml({
      case: CASE_RECORD,
      entries: [onTimeEntry],
      attachments: [],
      obligations: [],
    });
    expect(html).not.toMatch(/Tage später/);
  });

  it("splits obligations into elapsed and everything else", () => {
    const elapsed: Obligation = {
      id: "o1",
      caseId: "case-1",
      kind: "notify_landlord",
      dueOn: "2026-01-01",
      dueAt: "2026-01-01T00:00:00.000Z",
      label: "Elapsed one",
      state: "elapsed",
      ruleSetVersion: RULE_SET_VERSION,
      createdAt: "2026-01-01T00:00:00.000Z",
    };
    const open: Obligation = { ...elapsed, id: "o2", label: "Open one", state: "open" };

    const html = generateCaseFileHtml({
      case: CASE_RECORD,
      entries: [],
      attachments: [],
      obligations: [elapsed, open],
    });
    const elapsedIndex = html.indexOf("Fristen bereits verstrichen");
    const openIndex = html.indexOf("Offene und erledigte Fristen");
    const elapsedOneIndex = html.indexOf("Elapsed one");
    const openOneIndex = html.indexOf("Open one");

    expect(elapsedIndex).toBeLessThan(elapsedOneIndex);
    expect(elapsedOneIndex).toBeLessThan(openIndex);
    expect(openIndex).toBeLessThan(openOneIndex);
  });

  it("inlines an attachment as a data: URI", () => {
    const entry: Entry = {
      id: "e1",
      caseId: "case-1",
      kind: "attachment",
      occurredAt: "2026-01-01T08:00:00.000Z",
      recordedAt: "2026-01-01T08:00:00.000Z",
      text: "",
      attachmentIds: ["a1"],
      deleted: false,
    };
    const attachment: Attachment = {
      id: "a1",
      caseId: "case-1",
      entryId: "e1",
      mimeType: "image/jpeg",
      byteSize: 4,
      data: "ZmFrZQ==",
      metadataPreserved: false,
    };
    const html = generateCaseFileHtml({
      case: CASE_RECORD,
      entries: [entry],
      attachments: [attachment],
      obligations: [],
    });
    expect(html).toContain('data:image/jpeg;base64,ZmFrZQ==');
  });

  it("embeds a machine-readable block whose entryCount matches", () => {
    const entry: Entry = {
      id: "e1",
      caseId: "case-1",
      kind: "note",
      occurredAt: "2026-01-01T08:00:00.000Z",
      recordedAt: "2026-01-01T08:00:00.000Z",
      text: "x",
      attachmentIds: [],
      deleted: false,
    };
    const html = generateCaseFileHtml({
      case: CASE_RECORD,
      entries: [entry],
      attachments: [],
      obligations: [],
    });
    const match = html.match(/<script[^>]*id="mieter-buddy-data"[^>]*>([\s\S]*?)<\/script>/);
    expect(match).toBeTruthy();
    const bundle = JSON.parse(match![1]);
    expect(bundle.entryCount).toBe(1);
    expect(bundle.format).toBe("mieter-buddy-case");
  });

  it("escapes free text so a tenant's own text cannot inject markup", () => {
    const entry: Entry = {
      id: "e1",
      caseId: "case-1",
      kind: "note",
      occurredAt: "2026-01-01T08:00:00.000Z",
      recordedAt: "2026-01-01T08:00:00.000Z",
      text: "<script>alert(1)</script>",
      attachmentIds: [],
      deleted: false,
    };
    const html = generateCaseFileHtml({
      case: CASE_RECORD,
      entries: [entry],
      attachments: [],
      obligations: [],
    });
    expect(html).not.toContain("<script>alert(1)</script>");
    expect(html).toContain("&lt;script&gt;");
  });

  it("does not let entry text close the embedded data script tag early", () => {
    const entry: Entry = {
      id: "e1",
      caseId: "case-1",
      kind: "note",
      occurredAt: "2026-01-01T08:00:00.000Z",
      recordedAt: "2026-01-01T08:00:00.000Z",
      text: "Landlord wrote </script><script>alert(1)</script> in the letter",
      attachmentIds: [],
      deleted: false,
    };
    const html = generateCaseFileHtml({
      case: CASE_RECORD,
      entries: [entry],
      attachments: [],
      obligations: [],
    });

    // The data block must still be intact and parseable -- if the
    // entry text had closed it early, this match would fail or the
    // JSON would be truncated garbage.
    const match = html.match(/<script[^>]*id="mieter-buddy-data"[^>]*>([\s\S]*?)<\/script>/);
    expect(match).toBeTruthy();
    const bundle = JSON.parse(match![1]);
    expect(bundle.entries[0].text).toContain("</script>"); // round-trips correctly
  });

  it("shows an obligation's rule-set version, basis and note in the rendered body, not just the data block", () => {
    const obligation: Obligation = {
      id: "o1",
      caseId: "case-1",
      kind: "notify_landlord",
      dueOn: "2026-01-04",
      dueAt: "2026-01-04T00:00:00.000Z",
      label: "Tell the landlord about the defect, in writing",
      state: "open",
      ruleSetVersion: RULE_SET_VERSION,
      createdAt: "2026-01-01T00:00:00.000Z",
    };
    const html = generateCaseFileHtml({
      case: CASE_RECORD,
      entries: [],
      attachments: [],
      obligations: [obligation],
    });
    expect(html).toContain(RULE_SET_VERSION);
    // Requirement change (demo-only-presentation): the basis names the fictional
    // rule set, and the note no longer compares with a statutory period.
    expect(html).toContain("Fiktives Regelwerk"); // the rule's basis
    expect(html).toMatch(/Vorgabe der App/); // the rule's note
  });

  it("renders entries in chronological order regardless of input order", () => {
    const makeEntry = (id: string, occurredAt: string): Entry => ({
      id,
      caseId: "case-1",
      kind: "note",
      occurredAt,
      recordedAt: occurredAt,
      text: id,
      attachmentIds: [],
      deleted: false,
    });
    const html = generateCaseFileHtml({
      case: CASE_RECORD,
      entries: [
        makeEntry("third", "2026-01-03T08:00:00.000Z"),
        makeEntry("first", "2026-01-01T08:00:00.000Z"),
        makeEntry("second", "2026-01-02T08:00:00.000Z"),
      ],
      attachments: [],
      obligations: [],
    });
    const firstIndex = html.indexOf(">first<");
    const secondIndex = html.indexOf(">second<");
    const thirdIndex = html.indexOf(">third<");
    expect(firstIndex).toBeLessThan(secondIndex);
    expect(secondIndex).toBeLessThan(thirdIndex);
  });

  it("does not carry the clock-inconsistency notice for an ordinary case", () => {
    const html = generateCaseFileHtml({ case: CASE_RECORD, entries: [], attachments: [], obligations: [] });
    expect(html).not.toMatch(/Geräteuhr/);
  });

  it("carries the clock-inconsistency notice when the case is flagged", () => {
    const html = generateCaseFileHtml({
      case: { ...CASE_RECORD, clockInconsistent: true },
      entries: [],
      attachments: [],
      obligations: [],
    });
    expect(html).toMatch(/Geräteuhr sprang.*zurück/);
  });

  it("produces one file carrying entries, attachments and obligations together", () => {
    const entry: Entry = {
      id: "e1",
      caseId: "case-1",
      kind: "attachment",
      occurredAt: "2026-01-01T08:00:00.000Z",
      recordedAt: "2026-01-01T08:00:00.000Z",
      text: "With a photo",
      attachmentIds: ["a1"],
      deleted: false,
    };
    const attachment: Attachment = {
      id: "a1",
      caseId: "case-1",
      entryId: "e1",
      mimeType: "image/jpeg",
      byteSize: 4,
      data: "ZmFrZQ==",
      metadataPreserved: false,
    };
    const obligation: Obligation = {
      id: "o1",
      caseId: "case-1",
      kind: "notify_landlord",
      dueOn: "2026-01-04",
      dueAt: "2026-01-04T00:00:00.000Z",
      label: "Tell the landlord",
      state: "open",
      ruleSetVersion: RULE_SET_VERSION,
      createdAt: "2026-01-01T00:00:00.000Z",
    };

    const html = generateCaseFileHtml({
      case: CASE_RECORD,
      entries: [entry],
      attachments: [attachment],
      obligations: [obligation],
    });

    expect(html).toContain("With a photo");
    expect(html).toContain("data:image/jpeg;base64,ZmFrZQ==");
    expect(html).toContain("Tell the landlord");

    const match = html.match(/<script[^>]*id="mieter-buddy-data"[^>]*>([\s\S]*?)<\/script>/);
    const bundle = JSON.parse(match![1]);
    expect(bundle.entries).toHaveLength(1);
    expect(bundle.attachments).toHaveLength(1);
    expect(bundle.obligations).toHaveLength(1);
  });
});

describe("the case file keeps its own presentation (visual-design/spec.md, task 3.3)", () => {
  const html = generateCaseFileHtml({ case: CASE_RECORD, entries: [], attachments: [], obligations: [] });

  it("references none of the application's stylesheets or theme variables", () => {
    expect(html).not.toMatch(/<link/i);
    expect(html).not.toMatch(/var\(--/);
    expect(html).not.toMatch(/globals\.css|_next\//);
  });

  it("prints dark text on a light page, whatever the application looks like", () => {
    expect(html).toMatch(/body \{[^}]*background: #fff;/);
    expect(html).toMatch(/body \{[^}]*color: #111;/);
    expect(html).toMatch(/color-scheme: light/);
  });
});

describe("demo exports (add-demo-mode, tasks 4.1-4.3)", () => {
  const entry: Entry = {
    id: "e1",
    caseId: "case-1",
    kind: "note",
    occurredAt: "2026-01-02T08:00:00.000Z",
    recordedAt: "2026-01-02T08:00:00.000Z",
    text: "Fleck an der Wand",
    attachmentIds: [],
    deleted: false,
  };

  it("leaves a real case file without any demo flag, so its round trip is unchanged", () => {
    const html = generateCaseFileHtml({ case: CASE_RECORD, entries: [entry], attachments: [], obligations: [] });
    expect(html).not.toContain('"demo"');
    expect(html).not.toContain("demo-notice\">");
    expect(parseCaseFileHtml(html).entries).toEqual([entry]);
  });

  it("watermarks a demo file on every page, section and entry, and flags it in the block", () => {
    const html = generateCaseFileHtml({ case: CASE_RECORD, entries: [entry, { ...entry, id: "e2" }], attachments: [], obligations: [], demo: true });
    expect(html).toContain('class="demo-watermark"');
    expect(html).toMatch(/\.demo-watermark \{ position: fixed;/);
    expect(html).toContain("DEMO – FIKTIVER FALL");
    // header, notices, obligations, entries sections + one per entry
    expect(html.match(/<p class="demo-notice">/g)!.length).toBeGreaterThanOrEqual(4 + 2);
    expect(html).toContain('"demo":true');
  });

  it("names a demo file demo-digitale-miet-akte-… (requirement change, demo-only-presentation)", () => {
    expect(caseFileName(CASE_RECORD, new Date("2026-03-15T12:00:00.000Z"), true)).toBe(
      "demo-digitale-miet-akte-feuchtigkeit-schlafzimmer-2026-03-15.html",
    );
  });

  it("refuses to open a demo file, saying it is one", () => {
    const html = generateCaseFileHtml({ case: CASE_RECORD, entries: [entry], attachments: [], obligations: [], demo: true });
    expect(() => parseCaseFileHtml(html)).toThrow(CaseFileRefusedError);
    expect(() => parseCaseFileHtml(html)).toThrow(/Demo/);
  });
});

/**
 * export-backup/spec.md (broaden-entry-attachments): images inline, PDFs
 * embedded, everything else -- emails, and whatever a hand-edited file
 * claims -- only a download link, never content.
 */
describe("attachments never run as active content", () => {
  function caseFileWith(mimeType: string, originalFileName = "anhang"): string {
    const entry: Entry = {
      id: "e1",
      caseId: "case-1",
      kind: "note",
      occurredAt: "2026-01-01T08:00:00.000Z",
      recordedAt: "2026-01-01T08:00:00.000Z",
      text: "",
      attachmentIds: ["a1"],
      deleted: false,
    };
    const attachment: Attachment = {
      id: "a1",
      caseId: "case-1",
      entryId: "e1",
      mimeType,
      byteSize: 4,
      data: "ZmFrZQ==",
      originalFileName,
      metadataPreserved: false,
    };
    return generateCaseFileHtml({ case: CASE_RECORD, entries: [entry], attachments: [attachment], obligations: [] });
  }

  it.each(["message/rfc822", "text/html"])("offers a %s attachment only as a download", (mimeType) => {
    const html = caseFileWith(mimeType, "Vermieter.eml");

    expect(html).not.toMatch(/<(embed|iframe|object)\b/);
    expect(html).toContain(
      '<a href="data:application/octet-stream;base64,ZmFrZQ==" download="Vermieter.eml">',
    );
    expect(html).not.toContain(`data:${mimeType}`);
  });

  it("shows an SVG only as an image", () => {
    const html = caseFileWith("image/svg+xml");

    expect(html).toContain('<img src="data:image/svg+xml;base64,ZmFrZQ=="');
    expect(html).not.toMatch(/<(embed|iframe|object)\b/);
  });

  it("escapes a hand-edited type and a file name carrying markup", () => {
    const html = caseFileWith('x" onload="alert(1)', "<script>alert(1)</script>.eml");

    expect(html).not.toContain('onload="alert(1)"');
    expect(html).not.toContain("<script>alert(1)");
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;.eml");
  });

  it("still embeds a PDF, with a link to download it", () => {
    const html = caseFileWith("application/pdf", "brief.pdf");

    expect(html).toContain('<embed src="data:application/pdf;base64,ZmFrZQ==" type="application/pdf"');
    expect(html).toContain('download="brief.pdf"');
  });
});

/** journal/spec.md (photo-room), "A photograph records its room". */
describe("a photograph's room in the case file", () => {
  const photo = (room?: string): Entry => ({
    id: "p1",
    caseId: "case-1",
    kind: "attachment",
    occurredAt: "2026-01-01T08:00:00.000Z",
    recordedAt: "2026-01-01T08:00:00.000Z",
    text: "Nordwand",
    attachmentIds: [],
    deleted: false,
    ...(room !== undefined && { room }),
  });
  const render = (entry: Entry) =>
    generateCaseFileHtml({ case: CASE_RECORD, entries: [entry], attachments: [], obligations: [] });

  it("shows the room to the reader and carries it in the data block", () => {
    const html = render(photo("Schlafzimmer"));
    expect(html).toContain(de.caseFile.photoRoom("Schlafzimmer"));
    expect(parseCaseFileHtml(html).entries[0].room).toBe("Schlafzimmer");
  });

  it("shows no room line for a photo recorded before rooms were asked", () => {
    const html = render(photo());
    expect(html).not.toContain(de.caseFile.photoRoom(""));
    expect(parseCaseFileHtml(html).entries[0].room).toBeUndefined();
  });

  it("escapes the room like any other tenant text", () => {
    expect(render(photo("<b>Bad</b>"))).toContain(de.caseFile.photoRoom("&lt;b&gt;Bad&lt;/b&gt;"));
  });
});
