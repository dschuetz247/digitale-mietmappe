## Purpose

Lets anyone see the whole application over one fictional case without pairing a device, while making sure the demo can neither be mistaken for a real case nor used to keep one, and leaves nothing behind once its tab is gone.

## ADDED Requirements

### Requirement: The demo is reached from the sign-in screen
The sign-in screen SHALL always offer a way into the demo, separate from and less prominent than pairing a device.

#### Scenario: A visitor on the sign-in screen
- **WHEN** a visitor opens the sign-in screen
- **THEN** a demo button is shown beside pairing, and pressing it shows the disclaimer rather than a case

### Requirement: A disclaimer comes before the case
Before any demo case is shown, the system SHALL show a disclaimer stating: that nobody has checked the dates against the law; that the three-day prompt is the product's own, not a statutory period; that the record is not evidence and is not tamper-evident; that nothing is promised about correctness, availability or fitness for any purpose; that the case is fictional; that everything entered stays in the browser and goes with the tab; that a demo file cannot be opened as a real case; and that the demo is not for a real defect, for which a device is paired instead. It SHALL limit liability only as far as the law allows, and SHALL NOT claim that no liability exists at all.

The visitor SHALL proceed only by an explicit action. Declining SHALL return to the sign-in screen with nothing stored.

#### Scenario: Declining
- **WHEN** a visitor on the disclaimer chooses to go back
- **THEN** the sign-in screen is shown and no demo database exists

#### Scenario: Proceeding
- **WHEN** a visitor on the disclaimer chooses to start the demo
- **THEN** the demo case opens

### Requirement: One fictional case, current on every start
Starting the demo SHALL load one fictional damp case whose dates are set relative to the moment it loads, and whose obligations are derived by the same engine as a real case's rather than stored with it. It SHALL carry entries of several kinds, at least one entry recorded late, and exactly one photograph.

#### Scenario: Starting the demo on any day
- **WHEN** the demo is started, on whatever date
- **THEN** the case shows obligations due relative to that date — some open, not all elapsed — and its overview shows recorded, partly recorded and missed days

### Requirement: The demo never touches the working copy
The demo SHALL be held in a browser store of its own. Starting, using and ending the demo SHALL leave the working copy and the pairing of a paired browser exactly as they were.

#### Scenario: A paired browser tries the demo
- **WHEN** a paired tenant with a working copy of twelve entries starts the demo, adds entries to it and ends it
- **THEN** the working copy still holds the same twelve entries, unchanged, and the pairing is intact

### Requirement: Every demo screen says it is a demo
Every screen of the demo SHALL carry a banner saying it is a demo with a fictional case, and the banner SHALL offer to end the demo.

#### Scenario: Moving through the demo
- **WHEN** a visitor opens the home screen, the entry form, a day or an entry in the demo
- **THEN** each carries the demo banner with a way to end the demo

### Requirement: The demo shows a case and cannot keep one
In the demo a visitor SHALL be able to add entries of every kind, satisfy due items, set follow-ups, and use the overview, day and entry views, exactly as in a real case. The demo SHALL NOT offer to start a case, open a case file, forget the working copy, opt into reminders or unsubscribe. Where a real case would offer those, the demo SHALL say that pairing a device is how to record a real defect.

#### Scenario: Adding an entry
- **WHEN** a visitor adds a measurement to the demo case
- **THEN** it is saved and appears like any entry, and the due item it answers is satisfied

#### Scenario: Looking for a new case
- **WHEN** a visitor looks on the demo home screen for a way to start a case or open a file
- **THEN** neither is offered, and the screen says that pairing a device is how to record a real defect

### Requirement: The demo lasts as long as its tab
The demo SHALL survive a reload of its tab. Ending it from the banner SHALL delete its store and return to the sign-in screen. Once its tab is closed the demo SHALL be unreachable, and its store SHALL be deleted the next time the application loads in that browser. A second tab SHALL start a demo of its own, and ending or loading one tab SHALL NOT delete another open tab's demo.

A page gets no dependable moment to run code when a tab or browser closes; deleting at the next load is the nearest the platform allows. A browser that restores tabs on restart restores the demo with them, because the browser treats that tab as never closed.

#### Scenario: Reloading
- **WHEN** a visitor adds an entry in the demo and reloads the tab
- **THEN** the demo case is shown with that entry

#### Scenario: Closing the tab
- **WHEN** a visitor closes the demo tab and later opens the application in the same browser
- **THEN** no demo data remains and the demo's store has been deleted

#### Scenario: Two tabs
- **WHEN** a demo is open in one tab and the application is loaded in a second tab
- **THEN** the first tab's demo is untouched, and a demo started in the second tab is independent of it

#### Scenario: Ending the demo
- **WHEN** a visitor chooses to end the demo from the banner
- **THEN** its store is deleted and the sign-in screen is shown

### Requirement: The demo never calls the backend
The demo SHALL need no session, no address and no server endpoint. Nothing it holds SHALL leave the browser except in a file the visitor exports.

#### Scenario: A whole demo session
- **WHEN** a visitor goes from the demo button through the disclaimer, adds entries, exports and ends the demo
- **THEN** no request reaches the sign-in, session or reminder endpoints

### Requirement: A demo export is watermarked throughout
A case file exported from the demo SHALL carry a demo notice in its header, on every section and on every entry, and a watermark visible on every printed page, stating that the case is a fictional demo.

#### Scenario: Printing a demo file
- **WHEN** an adviser prints a case file exported from the demo
- **THEN** every page shows the demo watermark, and the header, each section and each entry say the case is a fictional demo
