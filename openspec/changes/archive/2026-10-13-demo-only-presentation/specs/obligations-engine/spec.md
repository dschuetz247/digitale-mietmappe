## MODIFIED Requirements

### Requirement: Every obligation records the rule-set version that produced it
Each obligation SHALL carry the rule-set version that produced its date, and SHALL display it on request alongside the rule's `basis` and `note`. A rule's `basis` SHALL state that the rule set is fictional and SHALL NOT cite a statute, a court decision or any other legal source. Neither the basis nor the note SHALL say what the tenant is entitled to. Obligations SHALL NOT be re-derived against a newer rule set.

This is how the product shows *what to do* without advising *what the tenant is entitled to*. Citing a statute beside a date was meant to show that the date comes from a rule rather than the product's judgement (C70). Shown to visitors who have not been told what the product is, a citation reads as legal advice. Calling the rule set fictional makes the same point without the misreading.

#### Scenario: A date is challenged later
- **WHEN** a tenant or adviser asks where a date came from
- **THEN** the obligation shows its rule-set version, the basis "Fiktives Regelwerk", and the note stating the period is a product prompt

#### Scenario: No legal citation anywhere
- **WHEN** any obligation's details are shown on screen or in an exported case file
- **THEN** no text in them cites a statute or other legal source

#### Scenario: A case pinned to a rule set the application does not carry
- **WHEN** a case is opened whose pinned rule-set version is not bundled with the application
- **THEN** it is refused with that version named, nothing is changed, and nothing is re-derived against the bundled rule set
