## Context

The motivation is in `proposal.md` under Why. The requirements are in `specs/visual-design/spec.md`, and the main `visual-design` spec still applies apart from the credit requirement this change removes.

What exists today:

- **Theme.** `src/app/globals.css` holds one dark `:root` token set from `apply-one-x-visual-design`. Dark is forced by `@custom-variant dark (&)` and `color-scheme: dark`. Tailwind v4 is configured in `@theme inline`. `tw-animate-css` is the only animation library.
- **Contrast test.** `src/app/__tests__/theme-contrast.test.ts` reads `:root` with a regex, which picks up only six-digit hex values. It checks text pairs at 4.5:1 and boundaries at 3:1, and has a `blend(top, alpha, bottom)` helper for translucent fills. It pins `muted-foreground` to `#8e8ba0`.
- **Components.** `src/components/ui/` contains `button` (with a `pill` size at `h-11`), `card`, `badge` (one variant per state) and `input`. They are built on `@base-ui/react`, and `cn` comes from the `cn` package.
- **Screens.**
  - Home (`case-workspace.tsx`) shows, in order: the case title and entry count, status lines, the today badge, `OverviewCard`, `DueList`, then the action column (add entry as a pill, export, open, start new, forget, erase), and finally `DesignCredit`.
  - The day sheet is a fixed `bg-black/60` scrim with an opaque card.
  - The entry types in `entry-form.tsx` are already radio inputs.
- **Constraints from other specs that the layout has to respect:**
  - `case-overview`: the home screen begins with the overview, the overview is the same size however long the case has run, and the home screen does not grow.
  - `playbooks`: due rows are cards that open and close, and start closed.
  - `obligations-engine`: elapsed first, then open, then done.

## Goals / Non-Goals

**Goals:**
- Replace the look in one pass, so that the specs see no change in screen content, order or behaviour.
- Keep contrast checkable by the existing unit test, including on translucent surfaces.
- Keep decorative effects cheap on a low-end Android phone.

**Non-Goals:**
- New screens, new controls, or tenant-facing copy beyond the removed credit.
- Stat tiles or a summary block above the overview. `case-overview` rules them out, and the due list already answers "what is due".
- A light theme or a theme toggle.
- Restyling the exported case file.

## Decisions

**Glass is the card colour at a fixed opacity, not white at a low opacity.**
- A glass surface is `--card` at `--glass-alpha`, around 0.72, with a backdrop blur, a 1 px gradient edge drawn as a masked pseudo-element, and a faint inner highlight along the top.
- The alternative was a white wash at 6 %, the common "glassmorphism" recipe. Its text contrast depends almost entirely on what lies behind it, so no token pair could vouch for it.
- With the card colour at a known opacity, the composite is `blend(card, glassAlpha, auroraPeak)`, and the existing test can check it.
- `--aurora-peak` is a token naming the brightest colour the background light reaches. Both the background component and the test read it.
- `--glass-alpha` is written as a plain number. The test reads it with its own small regex, because the hex regex does not see it.

**Opaque fallback through `@supports`.**
- Under `@supports not (backdrop-filter: blur(1px))`, the glass utility falls back to `background: var(--card)`, which is opaque.
- `--card` already passes the plain pairs, so the fallback is covered with no extra test.

**Background light as one fixed, `aria-hidden` layer.**
- `AuroraBackground` is mounted once in `layout.tsx`. It is fixed, behind content, and `pointer-events-none`.
- It draws three large blurred radial gradients plus a noise texture. The noise is an inline SVG data URI, so nothing is requested from another origin.
- Only `transform` is animated, using a 60-second `aurora-drift` keyframe, so the work stays on the compositor.
- A canvas or WebGL shader was the alternative. It costs battery, needs JavaScript and adds nothing a blur doesn't.

**Motion is declared only inside `@media (prefers-reduced-motion: no-preference)`.**
- Every decorative keyframe (`aurora-drift`, `glow-pulse`, the sheet's `slide-up`) and every transition is attached in that one media block. Under `reduce` nothing is attached, so the static state is the default, not an override.
- Testing this through computed styles needs a real browser. Instead, a Jest test reads `globals.css` and asserts that every `animation` declaration sits inside that media block, in the same way the contrast test reads tokens. The walkthrough confirms the result in the browser.

**Palette starts from these values and is tuned until the test passes.**
- background `#07060f`, card `#141127`, foreground `#f5f3ff`, muted-foreground near `#a09cc0`.
- primary `#7c6cff`, with a gradient toward `#4f46e5` in the button only. accent and ring `#4fd1ff`. border and input near `#6f6a99`.
- Status colours: elapsed `#ff4d6d` (filled, with a glow), open `#4fd1ff`, done follows muted-foreground, gap `#ffc46b`.
- aurora-peak near `#2a1f5c`.
- Where a value fails the test, the value moves, as it did in `apply-one-x-visual-design`.

**Prominence of elapsed is carried by fill and glow, never only by the pulse.**
- The badge variants stay as they are, and the words stay.
- Elapsed is filled, with a red glow and a pulsing dot.
- Open has a cyan tint and edge. Done is muted, with no tint. Gap has an amber tint.
- With motion off, elapsed is still the only filled and glowing chip.
- Each state also gets a lucide icon (`AlertTriangle`, `Clock`, `CheckCircle2`). The icon is `aria-hidden`, so accessible names are unchanged.

**Second face: Space Grotesk via `next/font/google`, bound to `--font-heading`.**
- `next/font/google` serves it from the application's own origin, as Inter is today.
- Inter stays the body face. Space Grotesk is used for headings and numerals, with `tabular-nums` on dates and counts.
- Geist was considered but rejected: it is close enough to Inter that a second face would add little.

**Home layout keeps its order. The add-entry pill moves into a fixed foot bar.**
- The order stays: header bar, case title (gradient text) with entry count and today badge, status lines, overview, due list, secondary actions.
- The *Eintrag erfassen* pill moves from the action column into a glass bar fixed to the bottom of the viewport, padded for the safe area. The column keeps the rest.
- The `main` area gets bottom padding equal to the bar's height, so nothing is hidden under it.
- This is the same control, so the home screen does not grow.
- The support chat button sits above the bar.

**Header becomes a sticky glass bar with the application's own mark.**
- The mark is a small house outline, drawn as an inline SVG with a violet-to-cyan stroke, next to the wordmark.
- `DesignCredit` and its `de.credit` strings are removed. The two screens that rendered it lose only that footer.

**Day sheet becomes a glass bottom sheet.**
- It has a blurred scrim, a drag-handle bar (decorative and `aria-hidden`, not a gesture), and `slide-up` when motion is allowed.
- Focus handling, Escape and the URL `?day=` behaviour are unchanged.

## Risks / Trade-offs

- [Backdrop blur is slow on low-end Android, and every glass surface adds a layer] → Blur is used only on the header, the foot bar, the sheet and top-level cards. Nested surfaces use the solid card variant. The aurora animates `transform` only.
- [Glow and gradient make the interface read as "loud" to a stressed tenant] → Glow is reserved for the primary action and elapsed. Everything else is quiet glass, and the drift is slow and low-contrast.
- [A component uses a colour pair the test does not list] → The walkthrough task checks every screen. New pairs introduced by this change (badge tints over glass) are added to the test first.
- [Removing the credit while the One X look is still visible in one screen] → The credit is removed in the same task group that restyles the last screen, not before.
- [The fixed foot bar covers content on short viewports] → Bottom padding on `main`, plus a check at 360×640 in the walkthrough.

## Migration Plan

None for data. The styling ships with the next deployment, and rollback is a revert. The decision log in `docs/mieter-buddy-master.md` gains an entry superseding C77 and C79. At archive, the main `visual-design` spec's Purpose sentence ("the licence of the adopted design honoured") is updated to match.
