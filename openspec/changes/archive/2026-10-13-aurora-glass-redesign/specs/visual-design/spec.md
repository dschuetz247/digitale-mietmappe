## ADDED Requirements

### Requirement: No marks of a former design appear
The application SHALL NOT show the logo, avatars or illustrations of the *One X Figma Template – Task Management Mobile App*, or of any other third-party design it does not use under a licence. The mark and wordmark in the header SHALL be the application's own.

#### Scenario: The header
- **WHEN** any screen of the application is shown
- **THEN** its header carries the application's own mark and name, and no template logo or avatar appears anywhere on it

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

## REMOVED Requirements

### Requirement: The adopted design is credited
**Reason**: The interface no longer uses the *One X Figma Template – Task Management Mobile App*. Its colours, cards, chips and buttons are replaced by the application's own design, and CC BY 4.0 asks for attribution only where the work is used. The rule that the template's marks never appear carries on in *No marks of a former design appear*.
**Migration**: Remove the in-app credit line at the foot of the sign-in and home screens and its strings, and the Credits section of the README. Record the decision in `docs/mieter-buddy-master.md` as superseding C77's adopted look and C79's pinned grey.
