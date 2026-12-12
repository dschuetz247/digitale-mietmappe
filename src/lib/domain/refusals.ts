/**
 * The refusals a tenant can meet, by code. The store refuses in its own
 * terms -- an English message for whoever reads a stack trace -- and
 * carries one of these codes; what the tenant reads is looked up by
 * code in the string resource (`@/lib/strings/de`), so no store wording
 * ever reaches a screen (C76). A refusal with no code is a programming
 * error rather than something the tenant did, and shows the generic
 * message.
 */
export type RefusalCode =
  | "caseNameLength"
  | "caseLocationLength"
  | "noticedOnInvalid"
  | "noticedOnFuture"
  | "workingCopyExists"
  | "entryTextTooLong"
  | "measurementMissing"
  | "temperatureOutOfRange"
  | "humidityOutOfRange"
  | "ventilationMissing"
  | "durationOutOfRange"
  | "directionMissing"
  | "counterpartyMissing"
  | "photoRoomMissing"
  | "correctionTargetMissing"
  | "occurredAtInvalid"
  | "occurredAtFuture"
  | "dismissalReasonMissing"
  | "obligationAlreadyClosed"
  | "occurrenceSuperseded"
  | "versionNotBundled";
