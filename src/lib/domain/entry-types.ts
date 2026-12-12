import type { Direction, Entry, EntryKind } from "./types";

/**
 * The seven entry types a tenant chooses from, named for what they did
 * (journal/spec.md, C71), over the six stored kinds, which do not
 * change in this build. *Foto* stores `attachment`; both *Nachricht*
 * types store `communication`, told apart by `direction`. The stored
 * kind is never shown to a tenant.
 */
export type EntryType =
  | "measurement"
  | "ventilation"
  | "photo"
  | "incoming"
  | "outgoing"
  | "note"
  | "correction";

/** In the order the entry form offers them. */
export const ENTRY_TYPES: EntryType[] = [
  "measurement",
  "ventilation",
  "photo",
  "incoming",
  "outgoing",
  "note",
  "correction",
];

export function kindOf(type: EntryType): EntryKind {
  switch (type) {
    case "photo":
      return "attachment";
    case "incoming":
    case "outgoing":
      return "communication";
    default:
      return type;
  }
}

export function directionOf(type: EntryType): Direction | undefined {
  if (type === "incoming") return "in";
  if (type === "outgoing") return "out";
  return undefined;
}

/**
 * The type an entry is shown as. A communication without a direction
 * cannot be stored, so reading one as outgoing is only a fallback for a
 * hand-edited file.
 */
export function typeOf(entry: Pick<Entry, "kind" | "direction">): EntryType {
  switch (entry.kind) {
    case "attachment":
      return "photo";
    case "communication":
      return entry.direction === "in" ? "incoming" : "outgoing";
    default:
      return entry.kind;
  }
}

/** The type a playbook step's expected kind pre-selects in the form. */
export function typeForExpectedKind(kind: EntryKind): EntryType {
  return typeOf({ kind, direction: kind === "communication" ? "out" : undefined });
}

/**
 * Which files a type takes (evidence-capture/spec.md): *Foto* images
 * only; the types that carry correspondence or a note also PDF and
 * email; the rest none. Nothing else is taken -- every accepted file is
 * one the case file either renders safely or only offers for download.
 * The form, the picker's `accept` and processAttachmentFile all read
 * this, so they cannot disagree.
 */
export type FileRule = "none" | "images" | "documents";

export function fileRuleFor(type: EntryType): FileRule {
  switch (type) {
    case "photo":
      return "images";
    case "note":
    case "incoming":
    case "outgoing":
      return "documents";
    default:
      return "none";
  }
}

/** A hint to the device's picker only; processAttachmentFile is the gate. */
export function acceptAttributeFor(type: EntryType): string | undefined {
  const rule = fileRuleFor(type);
  if (rule === "images") return "image/*";
  if (rule === "documents") return "image/*,application/pdf,.eml,message/rfc822";
  return undefined;
}
