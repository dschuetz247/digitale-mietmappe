import fs from "fs";
import path from "path";

/**
 * visual-design/spec.md (aurora-glass-redesign), "Decorative motion is
 * optional": every decorative animation is attached only inside
 * `@media (prefers-reduced-motion: no-preference)`, so under `reduce`
 * nothing is attached and the static state is the default rather than an
 * override. Reads globals.css and the components' class strings, the way
 * the contrast test reads the tokens.
 */

const SRC = path.join(__dirname, "..", "..");
const css = fs.readFileSync(path.join(SRC, "app", "globals.css"), "utf8");
const MOTION_QUERY = "@media (prefers-reduced-motion: no-preference)";
const KEYFRAMES = ["aurora-drift", "glow-pulse", "sheet-up"];

/** The bodies of every block opened by `opener`, and the CSS with them cut out. */
function splitBlocks(text: string, opener: string): { inside: string; outside: string } {
  let inside = "";
  let outside = "";
  let rest = text;
  for (let at = rest.indexOf(opener); at !== -1; at = rest.indexOf(opener)) {
    outside += rest.slice(0, at);
    let i = rest.indexOf("{", at) + 1;
    const start = i;
    for (let depth = 1; depth > 0; i++) {
      if (rest[i] === "{") depth++;
      else if (rest[i] === "}") depth--;
    }
    inside += rest.slice(start, i - 1);
    rest = rest.slice(i);
  }
  return { inside, outside: outside + rest };
}

function sourceFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return e.name === "__tests__" ? [] : sourceFiles(p);
    return e.name.endsWith(".tsx") ? [p] : [];
  });
}

describe("decorative motion is optional (visual-design/spec.md)", () => {
  const { inside, outside } = splitBlocks(css, MOTION_QUERY);

  it("attaches no animation outside the no-preference media query", () => {
    expect(outside).not.toMatch(/\banimation(-name)?\s*:/);
  });

  it.each(KEYFRAMES)("defines %s and attaches it only under no-preference", (name) => {
    expect(css).toContain(`@keyframes ${name}`);
    expect(inside).toMatch(new RegExp(`animation:[^;]*\\b${name}\\b`));
  });

  it("lets a component animate or move only behind motion-safe:", () => {
    const offenders = sourceFiles(SRC).flatMap((file) =>
      [...fs.readFileSync(file, "utf8").matchAll(/(\S*)\b(animate-[\w-]+|transition-(?:all|transform))\b/g)]
        .filter((m) => !m[1].endsWith("motion-safe:"))
        .map((m) => `${path.relative(SRC, file)}: ${m[1]}${m[2]}`),
    );
    expect(offenders).toEqual([]);
  });
});
