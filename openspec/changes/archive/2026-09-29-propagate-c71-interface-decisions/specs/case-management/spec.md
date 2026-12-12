## MODIFIED Requirements

### Requirement: Forget the working copy
The system SHALL let a tenant clear the working copy and the stored pairing in one action, behind a typed confirmation that states the action is irreversible.

The system SHALL NOT claim to delete the case file. That file is the tenant's, in their own storage, and the application cannot reach it — the confirmation SHALL say so rather than implying a deletion service exists.

**This action and the erasure of the stored address SHALL be presented as two distinct actions**, each naming what it does not touch. Clearing the device removes the working copy and the pairing and leaves nothing held elsewhere to delete; erasing the address — `reminders` — deletes what the provider holds and leaves the record on the device intact. Conflating them is the failure worth designing against, because only one of the two removes anything the provider is holding, and a tenant who wanted that and got the other has destroyed their own record for nothing.

#### Scenario: Forgetting the working copy
- **WHEN** a tenant confirms "forget everything" by typing the confirmation
- **THEN** the working copy and the pairing are cleared, and the tenant is told their case file is untouched and theirs to delete

#### Scenario: The two erasures side by side
- **WHEN** a tenant looks for a way to be forgotten
- **THEN** both actions are offered separately, each stating what it leaves alone, and neither is worded so that it could be read as performing the other
