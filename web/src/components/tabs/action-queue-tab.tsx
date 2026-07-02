import { useMemo, useState } from "react"
import { Download } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { PriorityBadge } from "@/components/priority-badge"
import { actionQueueToCsv } from "@/lib/csv"
import { formatDate, preciseCurrency, toDateInputValue } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { Invoice, Priority } from "@/lib/types"

export type QueueRow = Invoice & { email_draft: string; draft_source: string }

const FILTER_PRIORITIES: Priority[] = ["Escalation", "High", "Medium", "Low"]

export function ActionQueueTab({
  queue,
  analysisDate,
}: {
  queue: QueueRow[]
  analysisDate: Date
}) {
  const [onlyFollowup, setOnlyFollowup] = useState(true)
  const [selected, setSelected] = useState<Set<Priority>>(new Set(FILTER_PRIORITIES))

  const filtered = useMemo(() => {
    return queue.filter((row) => {
      if (!selected.has(row.priority)) return false
      if (onlyFollowup && !row.needs_followup_today) return false
      return true
    })
  }, [queue, selected, onlyFollowup])

  function togglePriority(priority: Priority) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(priority)) next.delete(priority)
      else next.add(priority)
      return next
    })
  }

  function handleExport() {
    const csv = actionQueueToCsv(queue)
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `ar_action_queue_${toDateInputValue(analysisDate)}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  return (
    <Card className="overflow-hidden">
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <CardTitle>Action queue</CardTitle>
            <CardDescription>
              Prioritized open receivables with suggested next actions.
            </CardDescription>
          </div>
          <Button onClick={handleExport} variant="default" size="sm">
            <Download className="size-4" />
            Export queue CSV
          </Button>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-3">
          <div className="flex items-center gap-2">
            <Switch id="followup-only" checked={onlyFollowup} onCheckedChange={setOnlyFollowup} />
            <Label htmlFor="followup-only" className="cursor-pointer text-sm">
              Only follow-up due today
            </Label>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {FILTER_PRIORITIES.map((p) => {
              const active = selected.has(p)
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => togglePriority(p)}
                  className={cn(
                    "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                    active
                      ? "border-primary/40 bg-primary/10 text-primary"
                      : "border-border bg-transparent text-muted-foreground hover:bg-muted"
                  )}
                  aria-pressed={active}
                >
                  {p}
                </button>
              )
            })}
          </div>
        </div>
      </CardHeader>
      <CardContent className="px-0">
        <div className="max-h-[460px] overflow-auto">
          <Table>
            <TableHeader className="sticky top-0 z-10 bg-card">
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Invoice</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="text-right">Overdue</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Follow-up</TableHead>
                <TableHead>Suggested action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="h-24 text-center text-muted-foreground">
                    No invoices match the current filters.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((row) => (
                  <TableRow key={row.invoice_number}>
                    <TableCell className="font-medium">{row.customer_name}</TableCell>
                    <TableCell className="text-muted-foreground">{row.contact_name}</TableCell>
                    <TableCell className="font-mono text-xs">{row.invoice_number}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {preciseCurrency(row.invoice_amount)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {row.days_overdue}d
                    </TableCell>
                    <TableCell>
                      <PriorityBadge priority={row.priority} />
                    </TableCell>
                    <TableCell>
                      {row.needs_followup_today ? (
                        <Badge className="border-transparent bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
                          Due today
                        </Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="max-w-[280px] text-sm text-muted-foreground">
                      {row.suggested_action}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
        <p className="px-6 py-3 text-xs text-muted-foreground">
          Showing {filtered.length} of {queue.length} open invoices as of{" "}
          {formatDate(analysisDate)}. Export includes all {queue.length} rows with generated
          fields and drafts.
        </p>
      </CardContent>
    </Card>
  )
}
