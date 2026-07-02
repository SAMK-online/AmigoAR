import { Mail, User } from "lucide-react"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { PriorityBadge } from "@/components/priority-badge"
import { customerRiskDetail } from "@/lib/ar-logic"
import { formatDate, preciseCurrency } from "@/lib/format"
import type { Invoice } from "@/lib/types"

export function CustomerRiskSheet({
  invoices,
  customerName,
  onClose,
}: {
  invoices: Invoice[]
  customerName: string | null
  onClose: () => void
}) {
  const detail = customerName ? customerRiskDetail(invoices, customerName) : null

  return (
    <Sheet open={!!detail} onOpenChange={(next) => !next && onClose()}>
      <SheetContent className="w-full gap-0 overflow-y-auto sm:max-w-xl">
        {detail ? (
          <>
            <SheetHeader className="border-b pb-4">
              <div className="flex items-start justify-between gap-3 pr-8">
                <div>
                  <SheetTitle className="text-lg">{detail.customer_name}</SheetTitle>
                  <SheetDescription>
                    Detailed risk analysis across {detail.open_invoices} open invoice(s).
                  </SheetDescription>
                </div>
                <PriorityBadge priority={detail.highest_priority} />
              </div>
            </SheetHeader>

            <div className="space-y-6 p-4">
              <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <Stat label="Outstanding" value={preciseCurrency(detail.outstanding_amount)} />
                <Stat label="Open invoices" value={String(detail.open_invoices)} />
                <Stat label="Oldest overdue" value={`${detail.oldest_days_overdue}d`} />
                <Stat label="Follow-ups due" value={String(detail.followups_due)} />
                <Stat label="Risk score" value={detail.risk_score.toFixed(1)} />
              </section>

              <p className="rounded-md bg-muted/50 p-3 text-xs leading-relaxed text-muted-foreground">
                Risk score combines follow-up priority, days overdue, invoice size, and
                whether a follow-up is due today — higher means more urgent.
              </p>

              <section className="space-y-2">
                <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  Contact
                </h3>
                <div className="space-y-1.5 rounded-md border p-3 text-sm">
                  <div className="flex items-center gap-2">
                    <User className="size-3.5 text-muted-foreground" />
                    <span>{detail.contact_name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="size-3.5 text-muted-foreground" />
                    <a href={`mailto:${detail.customer_email}`} className="text-primary hover:underline">
                      {detail.customer_email}
                    </a>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Account owner: {detail.account_owner}
                  </p>
                </div>
              </section>

              <section className="space-y-2">
                <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  Open invoices
                </h3>
                <div className="overflow-hidden rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Invoice</TableHead>
                        <TableHead>Due</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                        <TableHead className="text-right">Overdue</TableHead>
                        <TableHead>Bucket</TableHead>
                        <TableHead>Follow-up</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {detail.invoices.map((inv) => (
                        <TableRow key={inv.invoice_number}>
                          <TableCell className="font-mono text-xs">
                            {inv.invoice_number}
                          </TableCell>
                          <TableCell className="tabular-nums">
                            {formatDate(inv.due_date)}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {preciseCurrency(inv.invoice_amount)}
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {inv.days_overdue}d
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{inv.aging_bucket}</Badge>
                          </TableCell>
                          <TableCell>
                            {inv.needs_followup_today ? (
                              <Badge className="border-transparent bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
                                Due today
                              </Badge>
                            ) : (
                              <span className="text-xs text-muted-foreground">—</span>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </section>

              <section className="space-y-2">
                <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  Suggested actions
                </h3>
                <ul className="space-y-1.5 text-sm text-muted-foreground">
                  {detail.invoices.map((inv) => (
                    <li key={inv.invoice_number} className="flex items-baseline gap-2">
                      <span className="font-mono text-xs text-foreground">
                        {inv.invoice_number}
                      </span>
                      <span>{inv.suggested_action}</span>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border p-2.5">
      <p className="text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
        {label}
      </p>
      <p className="mt-0.5 text-base font-semibold tabular-nums">{value}</p>
    </div>
  )
}
