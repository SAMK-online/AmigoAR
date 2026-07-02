import { AlertOctagon, AlertTriangle, ArrowUpCircle, CheckCircle2, MinusCircle } from "lucide-react"
import type { Priority } from "@/lib/types"
import { cn } from "@/lib/utils"

const PRIORITY_STYLES: Record<
  Priority,
  { className: string; Icon: typeof AlertOctagon }
> = {
  Escalation: {
    className:
      "border-transparent bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300",
    Icon: AlertOctagon,
  },
  High: {
    className:
      "border-transparent bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300",
    Icon: AlertTriangle,
  },
  Medium: {
    className:
      "border-transparent bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
    Icon: ArrowUpCircle,
  },
  Low: {
    className:
      "border-transparent bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
    Icon: CheckCircle2,
  },
  Excluded: {
    className:
      "border-transparent bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
    Icon: MinusCircle,
  },
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  const { className, Icon } = PRIORITY_STYLES[priority]
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold",
        className
      )}
    >
      <Icon className="size-3" aria-hidden />
      {priority}
    </span>
  )
}
