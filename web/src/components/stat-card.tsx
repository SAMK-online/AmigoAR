import type { LucideIcon } from "lucide-react"
import { Link } from "react-router-dom"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"

interface StatCardProps {
  label: string
  value: string
  hint?: string
  Icon?: LucideIcon
  accent?: "default" | "teal" | "amber" | "red"
  to?: string
}

const ACCENTS: Record<NonNullable<StatCardProps["accent"]>, string> = {
  default: "text-muted-foreground",
  teal: "text-primary",
  amber: "text-amber-600 dark:text-amber-400",
  red: "text-red-600 dark:text-red-400",
}

export function StatCard({ label, value, hint, Icon, accent = "default", to }: StatCardProps) {
  const card = (
    <Card
      className={cn(
        "gap-0 py-0",
        to && "transition-colors hover:border-primary/40 hover:bg-accent/40"
      )}
    >
      <CardContent className="flex items-start justify-between gap-3 p-4">
        <div className="min-w-0">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            {label}
          </p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight tabular-nums">
            {value}
          </p>
          {hint ? (
            <p className="mt-1 truncate text-xs text-muted-foreground">{hint}</p>
          ) : null}
        </div>
        {Icon ? (
          <div
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted",
              ACCENTS[accent]
            )}
          >
            <Icon className="size-5" aria-hidden />
          </div>
        ) : null}
      </CardContent>
    </Card>
  )

  if (!to) return card

  return (
    <Link to={to} className="block rounded-xl focus-visible:ring-2 focus-visible:ring-ring/50">
      {card}
    </Link>
  )
}
