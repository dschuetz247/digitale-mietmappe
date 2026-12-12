## MODIFIED Requirements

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
