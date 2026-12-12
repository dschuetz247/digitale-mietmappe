import {
  ENTRY_TYPES,
  acceptAttributeFor,
  directionOf,
  fileRuleFor,
  kindOf,
  typeForExpectedKind,
  typeOf,
} from "@/lib/domain/entry-types";
import { de } from "@/lib/strings/de";

/** journal/spec.md, task 2.1: seven types named for the act, over six stored kinds. */
describe("entry types over stored kinds (task 2.1)", () => {
  it("offers exactly the seven types, in German, and never Anhang", () => {
    expect(ENTRY_TYPES.map((t) => de.entryForm.types[t])).toEqual([
      "Messung",
      "Lüften",
      "Foto",
      "Eingehende Nachricht",
      "Ausgehende Nachricht",
      "Notiz",
      "Korrektur",
    ]);
    expect(JSON.stringify(de)).not.toMatch(/Anhang/);
  });

  it("stores a Foto as kind attachment, and both Nachricht types as communication told apart by direction", () => {
    expect(kindOf("photo")).toBe("attachment");
    expect(kindOf("incoming")).toBe("communication");
    expect(kindOf("outgoing")).toBe("communication");
    expect(directionOf("incoming")).toBe("in");
    expect(directionOf("outgoing")).toBe("out");
    expect(directionOf("measurement")).toBeUndefined();
    expect(directionOf("note")).toBeUndefined();
  });

  it("round-trips every type through its stored kind and direction", () => {
    for (const type of ENTRY_TYPES) {
      expect(typeOf({ kind: kindOf(type), direction: directionOf(type) })).toBe(type);
    }
  });

  it("pre-selects the type a playbook step expects", () => {
    expect(typeForExpectedKind("attachment")).toBe("photo");
    expect(typeForExpectedKind("measurement")).toBe("measurement");
  });
});

/** evidence-capture/spec.md (broaden-entry-attachments): which files each type takes. */
describe("files per entry type", () => {
  it("lets Foto take images only", () => {
    expect(fileRuleFor("photo")).toBe("images");
    expect(acceptAttributeFor("photo")).toBe("image/*");
  });

  it.each(["note", "incoming", "outgoing"] as const)("lets %s take images, PDF and email", (type) => {
    expect(fileRuleFor(type)).toBe("documents");
    expect(acceptAttributeFor(type)).toBe("image/*,application/pdf,.eml,message/rfc822");
  });

  it.each(["measurement", "ventilation", "correction"] as const)("gives %s no files", (type) => {
    expect(fileRuleFor(type)).toBe("none");
    expect(acceptAttributeFor(type)).toBeUndefined();
  });
});
