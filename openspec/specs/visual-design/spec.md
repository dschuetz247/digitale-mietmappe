# visual-design Specification

## Purpose

Fixes how the interface is presented and what the presentation may not cost — legibility at the minimum viewport, meaning never carried by colour alone, no request to another origin, and no marks of a former design — so the look can change without any of those being lost.

## Requirements

### Requirement: One dark theme
The interface SHALL be presented in a single dark theme, regardless of the device's light or dark setting. There SHALL be no light variant of the interface.

One theme is one set of contrasts to check. Nothing in the other capabilities depends on a second.

#### Scenario: A device set to light mode
- **WHEN** a tenant opens the application on a device set to light mode
- **THEN** every screen is presented in the dark theme

### Requirement: Legible at the minimum viewport
All text SHALL meet WCAG 2.2 level AA contrast against its background — at least 4.5:1, or 3:1 for large text — and boundaries of interactive controls SHALL meet 3:1. At a 360 px viewport no text SHALL be smaller than 12 CSS px, and body text SHALL be at least 16 CSS px. Explanatory small print MAY be set between 12 and 16 CSS px, provided it sits under a larger heading or label that it explains. Explanatory small print means a step's hint, an obligation's rule details, the demo's disclaimer and the landing page's description. Every interactive control SHALL offer a target of at least 24 × 24 CSS px, and the primary action on each screen at least 44 CSS px in height.

The application is used one-handed, often in a dim room in front of a defect. Where the adopted design's own values fall short of these, these win. Small print is the exception because it explains rather than instructs: the heading above it carries what a tenant must take in at a glance.

#### Scenario: Secondary text
- **WHEN** a hint, a date or any other secondary text is shown
- **THEN** its contrast against the surface behind it is at least 4.5:1

#### Scenario: A status chip at 360 px
- **WHEN** the home screen is shown at a 360 px viewport
- **THEN** no chip text is smaller than 12 CSS px and every chip's text meets the contrast above

#### Scenario: The primary action
- **WHEN** a screen offers its primary action
- **THEN** the control is at least 44 CSS px high

#### Scenario: The disclaimer's small print
- **WHEN** the demo's disclaimer is shown at a 360 px viewport
- **THEN** its body text is no smaller than 12 CSS px, each part sits under a larger heading, and every line meets the contrast above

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

### Requirement: No marks of a former design appear
The application SHALL NOT show the logo, avatars or illustrations of the *One X Figma Template – Task Management Mobile App*, or of any other third-party design it does not use under a licence. The mark and wordmark in the header SHALL be the application's own.

#### Scenario: The header
- **WHEN** any screen of the application is shown
- **THEN** its header carries the application's own mark and name, and no template logo or avatar appears anywhere on it

### Requirement: The case file keeps its own presentation
The exported case file SHALL NOT take on the application's theme. It SHALL keep a light, printable presentation of its own, readable with nothing installed, JavaScript disabled and no network, whatever the application looks like.

The file is read by an adviser and often printed; a dark page serves neither.

#### Scenario: Printing an exported file
- **WHEN** an adviser prints a case file exported from the dark-themed application
- **THEN** it prints as dark text on a light page, with nothing in it depending on the application's styles

### Requirement: Decorative motion is optional
Motion that only decorates SHALL stop when the device asks for reduced motion. This covers background movement, the pulse on an elapsed state and the transitions into and out of a screen or sheet. No information SHALL be conveyed by motion alone, and with motion stopped every screen SHALL present the same content in the same states.

A tenant reading a dispute late at night, or one who is prone to motion sickness, should not have to look at drifting light to use the record.

#### Scenario: Reduced motion requested
- **WHEN** a tenant opens any screen on a device set to reduce motion
- **THEN** nothing on the screen moves on its own, and opening the day sheet shows it in place without a slide

#### Scenario: An elapsed obligation without motion
- **WHEN** an elapsed obligation is shown on a device set to reduce motion
- **THEN** it is still labelled elapsed and is still the most prominent state, without its pulse

### Requirement: Translucent surfaces keep their contrast
Where a surface lets the background show through, the contrast that `Legible at the minimum viewport` requires SHALL hold against that surface laid over the brightest colour the background presents at any point, not only over the plain base colour. Where the device cannot blur or blend the background, the surface SHALL be shown opaque in a colour that meets the same contrast.

#### Scenario: Secondary text on a glass card over the brightest light
- **WHEN** a hint or date is shown on a translucent card where the background light is at its brightest
- **THEN** its contrast against the card as composited there is at least 4.5:1

#### Scenario: A browser without background blur
- **WHEN** a screen is shown in a browser that does not support background blur
- **THEN** every translucent surface is shown opaque, and its text still meets the contrast above
