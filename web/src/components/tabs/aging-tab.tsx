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
import { formatDate, preciseCurrency } from "@/lib/format"
import type { ArSummary, Invoice } from "@/lib/types"

export function AgingTab({
  invoices,
  summary,
}: {
  invoices: Invoice[]
  summary: ArSummary
}) {
  const openInvoices = openArView(invoices)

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
          <CardTitle>Open invoices</CardTitle>
          <CardDescription>{openInvoices.length} open receivable(s).</CardDescription>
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
                {openInvoices.map((inv) => (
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
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
