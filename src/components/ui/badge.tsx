import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { CircleCheck, CircleDashed, CircleMinus, Clock, TriangleAlert, type LucideIcon } from "lucide-react"
import { cn } from "cn"

/**
 * An obligation's state, or a step's gap tally (visual-design/spec.md: a
 * state is never conveyed by colour alone -- the word is always there, at
 * no less than 12 px). The icon only reinforces it and is hidden from
 * assistive technology. Elapsed is the only filled, glowing state and so
 * the most prominent with motion or without; its pulse is decoration
 * (aurora-glass-redesign). Open (violet), done (green) and gap (amber) are
 * 18 % tints; dismissed is muted (status-colours-and-density).
 */
const badgeVariants = cva(
  "inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-xs leading-4 font-semibold whitespace-nowrap",
  {
    variants: {
      variant: {
        elapsed: "border-status-elapsed bg-status-elapsed text-status-elapsed-foreground glow-elapsed",
        open: "border-status-open/60 bg-status-open/18 text-status-open",
        done: "border-status-done/60 bg-status-done/18 text-status-done",
        dismissed: "border-muted-foreground/50 text-muted-foreground",
        gap: "border-status-gap/60 bg-status-gap/18 text-status-gap",
      },
    },
    defaultVariants: { variant: "open" },
  }
)

type Variant = NonNullable<VariantProps<typeof badgeVariants>["variant"]>

const ICON: Record<Variant, LucideIcon> = {
  elapsed: TriangleAlert,
  open: Clock,
  done: CircleCheck,
  dismissed: CircleMinus,
  gap: CircleDashed,
}

function Badge({
  className,
  variant,
  children,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  const Icon = ICON[variant ?? "open"]
  return (
    <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props}>
      {variant === "elapsed" ? (
        <span aria-hidden="true" className="relative inline-flex size-3 items-center justify-center">
          <span aria-hidden="true" className="motion-glow-pulse absolute inset-0 rounded-full bg-current/40" />
          <Icon aria-hidden="true" className="relative size-3" />
        </span>
      ) : (
        <Icon aria-hidden="true" className="size-3" />
      )}
      {children}
    </span>
  )
}

export { Badge, badgeVariants }
