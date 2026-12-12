## MODIFIED Requirements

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
