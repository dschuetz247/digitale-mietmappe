import { entryRoute, isDemoOnly } from "@/lib/deployment";

/**
 * demo-mode/spec.md (demo-only-presentation), "A deployment can be
 * demo-only": one build, two behaviours, chosen by NEXT_PUBLIC_DEMO_ONLY.
 */
describe("deployment mode", () => {
  const original = process.env.NEXT_PUBLIC_DEMO_ONLY;
  afterEach(() => {
    if (original === undefined) delete process.env.NEXT_PUBLIC_DEMO_ONLY;
    else process.env.NEXT_PUBLIC_DEMO_ONLY = original;
  });

  it("is the full application when the flag is unset", () => {
    delete process.env.NEXT_PUBLIC_DEMO_ONLY;
    expect(isDemoOnly()).toBe(false);
    expect(entryRoute()).toBe("/sign-in");
  });

  it("is demo-only only when the flag is exactly \"true\"", () => {
    process.env.NEXT_PUBLIC_DEMO_ONLY = "true";
    expect(isDemoOnly()).toBe(true);
    expect(entryRoute()).toBe("/");
    for (const other of ["false", "1", "TRUE", ""]) {
      process.env.NEXT_PUBLIC_DEMO_ONLY = other;
      expect(isDemoOnly()).toBe(false);
    }
  });
});
