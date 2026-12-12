import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

/**
 * A surface for one due item, step row or section (visual-design,
 * aurora-glass-redesign). Glass by default; `solid` for a card nested in
 * glass, so the background blur never stacks.
 */
const cardVariants = cva("rounded-3xl p-5 text-card-foreground", {
  variants: {
    variant: {
      glass: "glass",
      solid: "glass-solid",
    },
  },
  defaultVariants: { variant: "glass" },
})

function Card({
  className,
  variant,
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof cardVariants>) {
  return <div data-slot="card" className={cn(cardVariants({ variant }), className)} {...props} />
}

export { Card, cardVariants }
