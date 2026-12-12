# platform-storage Specification

## Purpose

Keeps the case alive across two stores with different jobs — a working copy in the browser so nothing is lost mid-session, and the tenant's own file as the durable copy — and gates the application behind a signed-in address.

**This build is a plain web app (C70).** No installable PWA, no service worker, no offline, and **no local notifications**. The file solves eviction more completely than installation did; what went with it was the only privacy-safe act-timed prompt channel, which is recorded as a loss rather than absorbed.

## Requirements

### Requirement: Sign in with an emailed code, once
The system SHALL require sign-in before a case can be created or opened, by taking an email address, mailing a six-digit code, and accepting that code **in the same browser tab**. The system SHALL NOT use a magic link: a link opens in the device's default browser, which may not be the browser holding the working copy.

**The demo (`demo-mode`) is the one part of the application reachable without signing in.** It can neither create nor open a case, holds nothing on the server, and never touches the working copy; everything a tenant can create or open still requires sign-in.

The system SHALL NOT create an account — no password, no session table, no reset flow, no recovery mechanism, and no case content on the server. On success the pairing SHALL persist locally and the screen SHALL NOT be shown again until local storage is lost.

Being emailed a daily reminder SHALL be a separate opt-in, defaulting to off, because the address was collected to sign in and that is a different purpose.

#### Scenario: Signing in
- **WHEN** a tenant enters their email address
- **THEN** a six-digit code is emailed and requested in the same tab, and entering it signs them in

#### Scenario: The screen is seen once
- **WHEN** a signed-in tenant returns to the application
- **THEN** they are not asked to sign in again

#### Scenario: A code that does not work
- **WHEN** a tenant enters an invalid, expired or already-used code
- **THEN** it is refused with a message that does not reveal whether the address is known

#### Scenario: Reminder consent is separate
- **WHEN** a tenant signs in
- **THEN** the daily-reminder opt-in is presented separately and defaults to off

#### Scenario: Signing in without a network
- **WHEN** a tenant tries to sign in with no connection
- **THEN** the application says sign-in requires a network rather than failing silently

#### Scenario: The demo without signing in
- **WHEN** a visitor who has not signed in enters the demo
- **THEN** they can use the fictional case, and every path to creating or opening a case of their own leads to sign-in

### Requirement: Two stores, each with one job
The system SHALL keep the working copy in IndexedDB, written after every entry without the tenant acting, and SHALL treat the tenant's case file as the durable copy. The working copy SHALL survive a refresh, a closed tab and days between sessions.

#### Scenario: Nothing is lost mid-session
- **WHEN** a tenant adds an entry and the tab is closed without saving a file
- **THEN** the entry is in the working copy when they return

### Requirement: Write the file back where the browser allows it, and say how far behind it is everywhere else
Where the browser can hold a write handle to the tenant's chosen file, the system SHALL write it back after every entry without further action. Where it cannot — which is every mobile browser — the system SHALL keep the working copy current and SHALL show how far the file is behind it, in entries and in elapsed time, until the tenant saves.

The capability is not uniform and the specification does not pretend otherwise: `showSaveFilePicker` is desktop-Chromium only, so on mobile the file is only as fresh as the last save. This indicator is the only thing standing between a tenant and a stale copy.

#### Scenario: A browser that can write back
- **WHEN** a tenant on desktop Chromium adds an entry to a case opened from a file
- **THEN** the file is updated without them doing anything

#### Scenario: A browser that cannot
- **WHEN** a tenant on a phone adds three entries over two days without saving
- **THEN** the home screen shows that the file is three entries and two days behind, until they save

### Requirement: The application requires a network to load
The system SHALL state plainly that it needs a connection to load and to sign in, and SHALL NOT imply offline capability it does not have.

#### Scenario: No signal at the defect
- **WHEN** a tenant opens or reloads the application where there is no signal
- **THEN** it cannot load, which is a stated limitation of this build rather than a fault

### Requirement: Handle storage limits and unavailability without silent data loss
The system SHALL warn when working-copy usage reaches 150MB of a 200MB budget, and SHALL fail a save atomically if the quota is exceeded mid-save, keeping the working copy consistent and naming what could be removed. Where IndexedDB is unavailable, including private-browsing mode, the system SHALL block with an explicit message rather than holding data only in memory.

#### Scenario: Quota exceeded mid-save
- **WHEN** the storage quota is exceeded while saving
- **THEN** the save fails atomically, the working copy stays consistent, and the tenant is told what to remove

#### Scenario: IndexedDB unavailable
- **WHEN** IndexedDB is unavailable, such as in private browsing
- **THEN** the application blocks with an explicit message rather than silently keeping data in memory
