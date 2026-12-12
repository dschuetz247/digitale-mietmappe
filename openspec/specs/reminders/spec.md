# reminders Specification

## Purpose

Nudges a tenant who has gone quiet to come back and record, and carries the sign-in code. Since C70 this is the only backend job and the only channel of any kind — there are no local notifications, so nothing act-timed reaches anyone.

## Requirements

### Requirement: Hold an address and a send time, and nothing else
The service SHALL store `{email, optedIn, dailySendTime}` plus short-lived sign-in codes. It SHALL NOT receive or store any obligation, due time, schedule, defect type or case content.

A per-case send schedule would disclose the defect even with an empty body, because the application's bundled playbook prompts at known times and a matching pattern would identify the case against an address that identifies a person. The timing is the content.

#### Scenario: What the service knows
- **WHEN** the stored records for two participants with very different cases are compared
- **THEN** they differ only by address, chosen send time and opt-in state

### Requirement: Send one identical daily nudge, opt-in
The service SHALL send at most one message a day to each opted-in participant, at their chosen time, identical for every participant and invariant to whether anything is outstanding — saying only that their case may need attention. No send SHALL be triggered by an obligation falling due.

#### Scenario: Two participants, one message
- **WHEN** two opted-in participants receive the daily nudge on the same day
- **THEN** the bodies are byte-identical

#### Scenario: Nothing outstanding
- **WHEN** a participant has no outstanding obligations
- **THEN** they receive the same message as everyone else, because the service does not know

### Requirement: Deliverability is part of the build
Because the sign-in code and the nudge share a channel, the system SHALL send from a transactional provider with SPF, DKIM and DMARC configured, and SHALL offer to resend a sign-in code.

Mail landing in spam no longer merely loses a reminder — it locks the tenant out of the application entirely.

#### Scenario: A code that did not arrive
- **WHEN** a tenant reports no code
- **THEN** they can request another, and the screen tells them to check spam and how to reach the pilot

### Requirement: One-click unsubscribe
The service SHALL provide one-click unsubscribe in every daily nudge, which deletes the stored address and stops the daily mail. It SHALL NOT prevent the tenant signing in again.

**The same erasure SHALL be reachable from inside the application**, not only from a link in a mail the tenant may have deleted or never received. Invoked there it SHALL delete the stored address and end the device's pairing, and SHALL state plainly that the record on the device is untouched and can still be exported.

A tenant who wants to be forgotten SHALL NOT have to find an old email to do it, and SHALL NOT have to guess which of the two erasures they need: this one removes what the provider holds, and clearing the device — `case-management` — removes what the device holds. Neither SHALL be described in terms that could be read as doing the other's work.

#### Scenario: Unsubscribing
- **WHEN** a participant clicks unsubscribe
- **THEN** the stored address is deleted, no further nudges are sent, and they can still sign in

#### Scenario: Unsubscribing from inside the application
- **WHEN** a tenant chooses to unsubscribe and erase their address in the application and confirms it
- **THEN** the stored address is deleted, the pairing ends, and they are told the record on this device is unaffected and still exportable

#### Scenario: No mail to hand
- **WHEN** a tenant never opted in to the daily nudge, or has deleted every mail carrying the link
- **THEN** the erasure is still reachable from inside the application
