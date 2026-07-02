import { useSearchParams } from "react-router-dom"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { PriorityBadge } from "@/components/priority-badge"
import { CustomerRiskSheet } from "@/components/customer-risk-sheet"
import { topRiskAccounts } from "@/lib/ar-logic"
import { preciseCurrency } from "@/lib/format"
import type { Invoice, Priority } from "@/lib/types"

export function RiskTab({ invoices }: { invoices: Invoice[] }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const selectedCustomer = searchParams.get("customer")

  const accounts = topRiskAccounts(invoices)

  const open = invoices.filter((i) => i.is_open_ar)
  const breakdown = new Map<Priority, { count: number; amount: number }>()
  for (const inv of open) {
    const entry = breakdown.get(inv.priority) ?? { count: 0, amount: 0 }
    entry.count += 1
    entry.amount += inv.invoice_amount
    breakdown.set(inv.priority, entry)
  }
  const breakdownRows = [...breakdown.entries()]
    .map(([priority, v]) => ({ priority, ...v }))
    .sort((a, b) => b.amount - a.amount)

  function openCustomer(name: string) {
    setSearchParams({ customer: name })
  }

  return (
    <div className="grid gap-4 lg:grid-cols-5">
      <Card className="lg:col-span-3">
        <CardHeader>
          <CardTitle>Top 5 highest-risk accounts</CardTitle>
          <CardDescription>
            Ranked by highest priority, then oldest overdue and outstanding balance. Click a
            row for the full risk breakdown.
          </CardDescription>
        </CardHeader>
        <CardContent className="px-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead className="text-right">Open</TableHead>
                <TableHead className="text-right">Outstanding</TableHead>
                <TableHead className="text-right">Oldest overdue</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead className="text-right">Follow-ups</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {accounts.map((a) => (
                <TableRow
                  key={a.customer_name}
                  onClick={() => openCustomer(a.customer_name)}
                  className="cursor-pointer transition-colors hover:bg-accent/40"
                >
                  <TableCell className="font-medium">{a.customer_name}</TableCell>
                  <TableCell className="text-right tabular-nums">{a.open_invoices}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {preciseCurrency(a.outstanding_amount)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {a.oldest_days_overdue}d
                  </TableCell>
                  <TableCell>
                    <PriorityBadge priority={a.highest_priority} />
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{a.followups_due}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Priority breakdown</CardTitle>
          <CardDescription>Open invoices grouped by follow-up priority.</CardDescription>
        </CardHeader>
        <CardContent className="px-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Priority</TableHead>
                <TableHead className="text-right">Invoices</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {breakdownRows.map((r) => (
                <TableRow key={r.priority}>
                  <TableCell>
                    <PriorityBadge priority={r.priority} />
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{r.count}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {preciseCurrency(r.amount)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <CustomerRiskSheet
        invoices={invoices}
        customerName={selectedCustomer}
        onClose={() => setSearchParams({})}
      />
    </div>
  )
}
