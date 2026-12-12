## MODIFIED Requirements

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
