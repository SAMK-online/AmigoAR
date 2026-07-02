import { Card, CardContent } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { excludedView } from "@/lib/ar-logic"
import { formatDate, preciseCurrency } from "@/lib/format"
import type { Invoice } from "@/lib/types"

export function ExcludedTab({ invoices }: { invoices: Invoice[] }) {
  const excluded = excludedView(invoices)

  if (excluded.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-sm text-muted-foreground">
          No paid, closed, or otherwise excluded invoices were found.
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="overflow-hidden">
      <CardContent className="px-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Customer</TableHead>
              <TableHead>Invoice</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead>Due</TableHead>
              <TableHead>Reason</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {excluded.map((inv) => (
              <TableRow key={inv.invoice_number}>
                <TableCell className="font-medium">{inv.customer_name}</TableCell>
                <TableCell className="font-mono text-xs">{inv.invoice_number}</TableCell>
                <TableCell>
                  <Badge variant="secondary">{inv.status}</Badge>
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {preciseCurrency(inv.invoice_amount)}
                </TableCell>
                <TableCell className="tabular-nums">{formatDate(inv.due_date)}</TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {inv.suggested_action}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
