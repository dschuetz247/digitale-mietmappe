/**
 * Which application this deployment is (demo-mode/spec.md,
 * demo-only-presentation): the full one, or the demo alone. One build, two
 * behaviours, chosen by NEXT_PUBLIC_DEMO_ONLY. Next inlines the variable at
 * build time -- it must be written out literally for that -- so the proxy,
 * server and client components all read the same value, and changing it
 * needs a redeploy.
 */
export function isDemoOnly(): boolean {
  return process.env.NEXT_PUBLIC_DEMO_ONLY === "true";
}

/** Where a visitor enters the application, and where the demo returns to. */
export function entryRoute(): "/" | "/sign-in" {
  return isDemoOnly() ? "/" : "/sign-in";
}
