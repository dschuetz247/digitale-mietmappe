import { isDemoOnly } from "@/lib/deployment";
import { de } from "@/lib/strings/de";

/**
 * Where a real case offers to start, open or forget a case, the demo says
 * it cannot keep one -- and points to pairing only where the deployment
 * offers it (demo-mode/spec.md, demo-only-presentation).
 */
export function DemoKeepNotice() {
  return (
    <p className="text-muted-foreground text-sm">
      {de.demo.cannotKeep}
      {!isDemoOnly() && <> {de.demo.pairingHint}</>}
    </p>
  );
}
