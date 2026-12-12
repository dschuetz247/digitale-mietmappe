import fs from "fs";
import path from "path";

/**
 * visual-design/spec.md, "Legible at the minimum viewport": every text
 * pair the interface uses meets WCAG 2.2 AA (4.5:1), and every control
 * boundary 3:1. Reads the token values straight from globals.css, so a
 * change there that breaks a pair fails here (task 1.3; glass surfaces
 * added by aurora-glass-redesign, task 1.1).
 */

const css = fs.readFileSync(path.join(__dirname, "..", "globals.css"), "utf8");
const rootBlock = css.match(/:root\s*\{([\s\S]*?)\n\}/)![1];
const tokens = Object.fromEntries(
  [...rootBlock.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)].map((m) => [m[1], m[2]]),
);
/** The glass surfaces' opacity: a plain number, so the hex pattern above skips it. */
const glassAlpha = Number(rootBlock.match(/--glass-alpha:\s*([\d.]+)\s*;/)?.[1]);

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** `top` at `alpha` over `bottom`, as Tailwind's `bg-x/30` renders it. */
function blend(top: string, alpha: number, bottom: string): string {
  const ch = (hex: string, i: number) => parseInt(hex.slice(i, i + 2), 16);
  return (
    "#" +
    [1, 3, 5]
      .map((i) => Math.round(ch(top, i) * alpha + ch(bottom, i) * (1 - alpha)))
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")
  );
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** [foreground token, background token] for text a tenant reads. */
const TEXT_PAIRS: [string, string][] = [
  ["foreground", "background"],
  ["foreground", "card"],
  ["card-foreground", "card"],
  ["muted-foreground", "background"],
  ["muted-foreground", "card"],
  ["primary-foreground", "primary"],
  ["secondary-foreground", "secondary"],
  ["accent-foreground", "accent"],
  ["destructive", "background"],
  ["destructive", "card"],
  ["status-elapsed-foreground", "status-elapsed"],
  ["status-open", "card"],
  ["status-done", "card"],
  ["status-gap", "card"],
  ["status-open", "background"],
  // Overview squares: nothing due is faint glass with a muted symbol. The
  // other states are tints, checked in STATE_TINTS below -- a requirement
  // change (status-colours-and-density): the solid fills, foreground on
  // chart-2 and background on status-gap, are gone.
  ["muted-foreground", "muted"], // nothing due
  ["status-done", "background"],
  ["status-missed", "card"],
  // Gradient text (the case title, the wordmark): every stop on the base.
  ["gradient-from", "background"],
  ["gradient-via", "background"],
  ["gradient-to", "background"],
  // The primary button's gradient runs from primary to primary-deep.
  ["primary-foreground", "primary-deep"],
];

/** [boundary token, surface token] for controls and outlined chips. */
const BOUNDARY_PAIRS: [string, string][] = [
  ["input", "background"],
  ["input", "card"],
  ["border", "card"],
  ["ring", "background"],
  ["ring", "card"],
  ["status-elapsed", "card"],
];

/**
 * Text on the translucent fills the components use: outline buttons
 * (`bg-input/30`) and destructive buttons (`bg-destructive/20`), on both
 * surfaces they appear on. Inputs have a transparent fill, so their text
 * and placeholders are the plain-surface pairs above.
 */
const BLENDED_TEXT: [string, string, string][] = ["background", "card"].flatMap((surface) => [
  ["foreground", blend(tokens.input, 0.3, tokens[surface]), `foreground on input/30 over ${surface}`],
  ["destructive", blend(tokens.destructive, 0.2, tokens[surface]), `destructive on destructive/20 over ${surface}`],
] as [string, string, string][]);

/**
 * visual-design/spec.md (aurora-glass-redesign), "Translucent surfaces keep
 * their contrast": a glass surface is the card colour at --glass-alpha, and
 * is checked where the background light is brightest (--aurora-peak).
 */
const glass = () => blend(tokens.card, glassAlpha, tokens["aurora-peak"]);

const GLASS_TEXT: [string, () => string, string][] = [
  ["foreground", glass, "glass"],
  ["muted-foreground", glass, "glass"],
  ["destructive", glass, "glass"],
  ["status-open", glass, "glass"],
  ["status-done", glass, "glass"],
  ["status-gap", glass, "glass"],
  // Badge tints (ui/badge.tsx): each state's word on its own 15% tint over glass.
  ["status-open", () => blend(tokens["status-open"], 0.15, glass()), "status-open/15 over glass"],
  ["status-gap", () => blend(tokens["status-gap"], 0.15, glass()), "status-gap/15 over glass"],
  // Outline buttons and input fields over glass, at rest and hovered.
  ["foreground", () => blend(tokens.input, 0.3, glass()), "input/30 over glass"],
  ["foreground", () => blend(tokens.input, 0.5, glass()), "input/50 over glass"],
  ["muted-foreground", () => blend(tokens.input, 0.3, glass()), "placeholder on input/30 over glass"],
];

const GLASS_BOUNDARIES: string[] = ["input", "border", "ring", "status-elapsed"];

/**
 * status-colours-and-density: badges and calendar squares are one recipe --
 * the state colour at 18 % over the surface, its word or symbol in the full
 * colour. Checked over glass and over the opaque card it falls back to.
 */
const TINT_ALPHA = 0.18;
const STATE_TINTS: [string, string, () => string][] = ["status-open", "status-done", "status-gap", "status-missed"].flatMap(
  (state) => [
    [state, "own tint over glass", () => blend(tokens[state], TINT_ALPHA, glass())],
    [state, "own tint over card", () => blend(tokens[state], TINT_ALPHA, tokens.card)],
  ] as [string, string, () => string][],
);

describe("theme contrast (visual-design/spec.md, task 1.3)", () => {
  it("defines every token the pairs use as a hex colour", () => {
    for (const [fg, bg] of [...TEXT_PAIRS, ...BOUNDARY_PAIRS]) {
      expect(tokens[fg]).toMatch(/^#/);
      expect(tokens[bg]).toMatch(/^#/);
    }
  });

  it.each(TEXT_PAIRS)("text %s on %s meets 4.5:1", (fg, bg) => {
    expect(contrast(tokens[fg], tokens[bg])).toBeGreaterThanOrEqual(4.5);
  });

  it.each(BLENDED_TEXT)("text %s on a translucent fill (%s, %s) meets 4.5:1", (fg, bg) => {
    expect(contrast(tokens[fg], bg)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(BOUNDARY_PAIRS)("boundary %s on %s meets 3:1", (fg, bg) => {
    expect(contrast(tokens[fg], tokens[bg])).toBeGreaterThanOrEqual(3);
  });

  // Requirement change (aurora-glass-redesign): the secondary grey is no
  // longer pinned to the former template's #8e8ba0 (C79). It is held to the
  // same 4.5:1 by the pairs above and below, like every other token.

  it("defines the glass opacity and the background's brightest colour", () => {
    expect(glassAlpha).toBeGreaterThan(0);
    expect(glassAlpha).toBeLessThan(1);
    expect(tokens["aurora-peak"]).toMatch(/^#/);
  });

  it("draws no background light brighter than --aurora-peak", () => {
    const lights = Object.keys(tokens).filter((k) => k.startsWith("aurora-"));
    expect(lights.length).toBeGreaterThan(1);
    for (const k of lights) {
      expect(luminance(tokens[k])).toBeLessThanOrEqual(luminance(tokens["aurora-peak"]));
    }
  });

  it.each(GLASS_TEXT)("text %s on a glass surface (%#: %s) meets 4.5:1", (fg, surface) => {
    expect(contrast(tokens[fg], surface())).toBeGreaterThanOrEqual(4.5);
  });

  it.each(STATE_TINTS)("state %s on its %s meets 4.5:1", (fg, _, surface) => {
    expect(contrast(tokens[fg], surface())).toBeGreaterThanOrEqual(4.5);
  });

  it("keeps offen clearly apart from green, so it never reads as done", () => {
    // Hue of each colour; done is green, open must sit far from it.
    const hue = (hex: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
      const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
      const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
      return (h * 60 + 360) % 360;
    };
    expect(Math.abs(hue(tokens["status-done"]) - 140)).toBeLessThan(30); // green
    expect(Math.abs(hue(tokens["status-open"]) - hue(tokens["status-done"]))).toBeGreaterThan(90);
  });

  it.each(GLASS_BOUNDARIES)("boundary %s on a glass surface meets 3:1", (fg) => {
    expect(contrast(tokens[fg], glass())).toBeGreaterThanOrEqual(3);
  });

  it("rejects a secondary grey that falls short on a card", () => {
    // The pairs must catch a grey only just too dark: halfway from the
    // current grey to the card colour is well below AA.
    expect(contrast(blend(tokens["muted-foreground"], 0.5, tokens.card), tokens.card)).toBeLessThan(4.5);
  });
});
