These tasks assume `propagate-c71-interface-decisions` has been built, or is built first: it moves every string into one resource file and settles the structure of the components restyled here. Requirements are in `specs/visual-design/spec.md`; the how is in `design.md`.

## 1. Theme foundation

- [x] 1.1 Replace the light `:root` and the `.dark` block in `src/app/globals.css` with one dark token set taken from the One X template's colour styles, keeping the shadcn variable names, and verify every screen renders dark with the device set to light mode
- [x] 1.2 Load Inter through the framework's font module and bind it to `--font-sans`, replacing Geist and the self-referencing mapping, and verify the body's computed font is Inter and the network log shows no request to `fonts.googleapis.com` or `fonts.gstatic.com`
- [x] 1.3 Add a Jest test that computes the WCAG contrast ratio for every foreground/background token pair the interface uses, failing below 4.5:1 for text and 3:1 for control boundaries, adjust the tokens until it passes, and verify it rejects a secondary grey one step darker than the template's dimmest (the template's own greys pass, C79)

## 2. Components

- [x] 2.1 Add card and badge components alongside the existing button and input, and give the button a pill-shaped primary variant at least 44 CSS px high, and verify each renders in the dark theme on a test page or story
- [x] 2.2 Give the badge one variant per state — elapsed filled, open outlined, done outlined and muted — plus one for a gap tally, each always showing its word at no less than 12 CSS px, and verify in a greyscale screenshot that every state reads from its label and elapsed is the most prominent
- [x] 2.3 Present each due item and step row as a card carrying its state badge, with order and content unchanged, and verify the existing due-list and ordering tests pass untouched
- [x] 2.4 Restyle the sign-in, home and add-entry screens with the new components, with no field, control or string added or removed, and verify at a 360 px viewport that nothing scrolls horizontally, body text is at least 16 CSS px, and every control's target is at least 24 × 24 CSS px
- [x] 2.5 Set a text wordmark in the header in place of the template's logo, with no avatar, and verify no template image asset exists in the repository

## 3. Attribution and the case file

- [x] 3.1 Add a credits section to the README naming the *One X Figma Template – Task Management Mobile App* by One X Group, linking the Figma file and the CC BY 4.0 licence and stating that the design was changed, and verify all three links resolve
- [x] 3.2 Add the one-line in-app credit, held in the string resource, at the foot of the sign-in and home screens, and verify it names One X Group, links the licence and says the design was changed
- [x] 3.3 Add a render test asserting the exported case file references none of the application's stylesheets or theme variables and sets a light background, and verify the existing case-file render tests pass untouched

## 4. Verification

- [x] 4.1 Walk through every screen at a 360 px viewport in a browser, and verify the network log shows no presentational request to another origin, no text is below 12 CSS px, and no colour pair is in use that the contrast test does not cover
