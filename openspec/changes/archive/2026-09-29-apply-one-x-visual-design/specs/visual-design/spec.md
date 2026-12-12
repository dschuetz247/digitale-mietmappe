## Purpose

Fixes how the interface is presented and what the presentation may not cost — legibility at the minimum viewport, meaning never carried by colour alone, no request to another origin, and the licence of the adopted design honoured — so the look can change without any of those being lost.

## ADDED Requirements

### Requirement: One dark theme
The interface SHALL be presented in a single dark theme, regardless of the device's light or dark setting. There SHALL be no light variant of the interface.

One theme is one set of contrasts to check. Nothing in the other capabilities depends on a second.

#### Scenario: A device set to light mode
- **WHEN** a tenant opens the application on a device set to light mode
- **THEN** every screen is presented in the dark theme

### Requirement: Legible at the minimum viewport
All text SHALL meet WCAG 2.2 level AA contrast against its background — at least 4.5:1, or 3:1 for large text — and boundaries of interactive controls SHALL meet 3:1. At a 360 px viewport no text SHALL be smaller than 12 CSS px, and body text SHALL be at least 16 CSS px. Every interactive control SHALL offer a target of at least 24 × 24 CSS px, and the primary action on each screen at least 44 CSS px in height.

The application is used one-handed, often in a dim room in front of a defect. Where the adopted design's own values fall short of these, these win.

#### Scenario: Secondary text
- **WHEN** a hint, a date or any other secondary text is shown
- **THEN** its contrast against the surface behind it is at least 4.5:1

#### Scenario: A status chip at 360 px
- **WHEN** the home screen is shown at a 360 px viewport
- **THEN** no chip text is smaller than 12 CSS px and every chip's text meets the contrast above

#### Scenario: The primary action
- **WHEN** a screen offers its primary action
- **THEN** the control is at least 44 CSS px high

### Requirement: A state is never conveyed by colour alone
Every presented state of an obligation — elapsed, open, done — and every gap tally SHALL carry its meaning in text. Colour and weight MAY reinforce it; elapsed SHALL be the most prominent of the states.

#### Scenario: Viewed without colour
- **WHEN** the home screen is viewed in greyscale
- **THEN** every obligation's state can still be read from its label

#### Scenario: An elapsed obligation beside open ones
- **WHEN** an elapsed obligation is shown alongside open and done ones
- **THEN** it is the most prominent of them

### Requirement: No presentational request leaves the application's origin
Fonts, icons, images and stylesheets used to present the interface SHALL be served from the application's own origin. Loading any screen SHALL NOT cause the browser to request a presentational resource from a third party.

A font fetched from a third party discloses every visitor's address to it, which an application whose claim is that nothing leaves the device cannot afford.

#### Scenario: Loading a screen
- **WHEN** any screen of the application loads
- **THEN** no request for a font, icon, image or stylesheet goes to an origin other than the application's own

### Requirement: The adopted design is credited
The application SHALL credit the design it is based on — the *One X Figma Template – Task Management Mobile App* by One X Group — with a link to the CC BY 4.0 licence and a statement that the design was changed, in one line inside the application and in the project's README. The template's own logo and illustrations SHALL NOT appear in the application.

#### Scenario: Finding the credit in the application
- **WHEN** a tenant looks at the foot of the sign-in screen or the home screen
- **THEN** a line credits One X Group, links the licence and says the design was changed

#### Scenario: The template's marks
- **WHEN** any screen of the application is shown
- **THEN** it carries neither the template's logo nor its avatars

### Requirement: The case file keeps its own presentation
The exported case file SHALL NOT take on the application's theme. It SHALL keep a light, printable presentation of its own, readable with nothing installed, JavaScript disabled and no network, whatever the application looks like.

The file is read by an adviser and often printed; a dark page serves neither.

#### Scenario: Printing an exported file
- **WHEN** an adviser prints a case file exported from the dark-themed application
- **THEN** it prints as dark text on a light page, with nothing in it depending on the application's styles
