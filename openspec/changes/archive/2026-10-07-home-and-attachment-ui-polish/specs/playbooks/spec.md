# Spec Delta

## MODIFIED Requirements

### Requirement: Show what to record, with its guidance, where the work happens
The system SHALL show due steps on the home screen, each with its label and hint, and SHALL carry that guidance into the entry form when a tenant acts on a step — so the explanation of what to record is present at the moment of recording rather than only in a list.

**A recurring step SHALL occupy one row, not one row per occurrence.** The row SHALL carry the step's label and hint, the current occurrence — the one the tenant can act on — and a tally of the series to date. Rows SHALL be ordered by when their current occurrence falls due, alongside the obligations that do not recur.

**Each due row SHALL be a card that opens and closes, and SHALL start closed.** A closed card SHALL show the label, the state, when the current occurrence falls due and, for a recurring step, its tally, so the list still answers "what is due" at a glance. The open card SHALL show the hint. Whether a card is open SHALL NOT be stored: every time the home screen is shown, every card starts closed again.

**Acting on a step SHALL require opening its card.** The controls that record or dismiss a step SHALL be shown only in the open card, with the hint above them. The hint is the sentence that tells a tenant to take the reading now rather than write it up later from memory, and the whole recording series depends on that behaviour. It need not be read every time the list is glanced at, but it SHALL be in front of the tenant every time they decide to act.

#### Scenario: Acting on a due step
- **WHEN** a tenant opens a due step's card on the home screen and taps the control to record it
- **THEN** the entry form opens with the step's kind pre-filled and its label and hint shown, and the entry is linked to that step

#### Scenario: A step that has run for months
- **WHEN** a twice-daily step has fallen due more than a hundred times
- **THEN** the home screen shows it as one row carrying the next thing to do and how the series stands, not as a list of occurrences

#### Scenario: The hint at first sight
- **WHEN** a tenant opens the home screen
- **THEN** every due card is closed and shows its label, state, due time and, for a recurring step, its tally; the hint is not shown until the card is opened

#### Scenario: No way to act past the hint
- **WHEN** a tenant wants to record or dismiss a due step
- **THEN** the only controls that do so are in the step's open card, below its hint

#### Scenario: Open cards do not stay open
- **WHEN** a tenant opens a card, leaves the home screen, and returns to it or reloads the page
- **THEN** that card is closed again
