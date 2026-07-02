import { useMemo } from "react"
import { useSearchParams } from "react-router-dom"
import { X } from "lucide-react"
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
import { AgingChart } from "@/components/aging-chart"
import { PriorityBadge } from "@/components/priority-badge"
import { openArView } from "@/lib/ar-logic"
import { bucketFromSlug } from "@/lib/aging-filter"
import { formatDate, preciseCurrency } from "@/lib/format"
import type { ArSummary, Invoice } from "@/lib/types"

export function AgingTab({
  invoices,
  summary,
}: {
  invoices: Invoice[]
  summary: ArSummary
}) {
  const [searchParams, setSearchParams] = useSearchParams()
  const bucket = bucketFromSlug(searchParams.get("bucket"))
  const overdueOnly = searchParams.get("filter") === "overdue"

  const openInvoices = useMemo(() => {
    const open = openArView(invoices)
    if (bucket) return open.filter((inv) => inv.aging_bucket === bucket)
    if (overdueOnly) return open.filter((inv) => inv.days_overdue > 0)
    return open
  }, [invoices, bucket, overdueOnly])

  const filterLabel = bucket ? `${bucket} AR` : overdueOnly ? "Overdue only" : null

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Aging mix</CardTitle>
          <CardDescription>
            Outstanding open AR by aging bucket as of the selected analysis date.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AgingChart summary={summary} />
        </CardContent>
      </Card>

      <Card className="overflow-hidden">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle>Open invoices</CardTitle>
              <CardDescription>{openInvoices.length} open receivable(s).</CardDescription>
            </div>
            {filterLabel ? (
              <button
                type="button"
                onClick={() => setSearchParams({})}
                className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary transition-colors hover:bg-primary/15"
              >
                Filtered: {filterLabel}
                <X className="size-3" />
              </button>
            ) : null}
          </div>
        </CardHeader>
        <CardContent className="px-0">
          <div className="max-h-[420px] overflow-auto">
            <Table>
              <TableHeader className="sticky top-0 z-10 bg-card">
                <TableRow>
                  <TableHead>Customer</TableHead>
                  <TableHead>Invoice</TableHead>
                  <TableHead>Due</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-right">Days overdue</TableHead>
                  <TableHead>Bucket</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {openInvoices.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="h-24 text-center text-muted-foreground">
                      No invoices match this filter.
                    </TableCell>
                  </TableRow>
                ) : (
                  openInvoices.map((inv) => (
                    <TableRow key={inv.invoice_number}>
                      <TableCell className="font-medium">{inv.customer_name}</TableCell>
                      <TableCell className="font-mono text-xs">
                        {inv.invoice_number}
                      </TableCell>
                      <TableCell className="tabular-nums">{formatDate(inv.due_date)}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {preciseCurrency(inv.invoice_amount)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {inv.days_overdue}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{inv.aging_bucket}</Badge>
                      </TableCell>
                      <TableCell>
                        <PriorityBadge priority={inv.priority} />
                      </TableCell>
                      <TableCell className="text-muted-foreground">{inv.status}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
