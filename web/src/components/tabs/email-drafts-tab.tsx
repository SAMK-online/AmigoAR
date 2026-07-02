import { useState } from "react"
import { Check, ChevronDown, Copy, Loader2, Mail, Sparkles } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { PriorityBadge } from "@/components/priority-badge"
import { generateAiDraft, type AiDraftResult, type DraftTone } from "@/lib/ai"
import { preciseCurrency } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { Invoice } from "@/lib/types"
import type { QueueRow } from "./action-queue-tab"

function defaultTone(row: QueueRow): DraftTone {
  if (row.draft_type === "Escalation") return "escalation"
  if (row.draft_type === "Friendly reminder") return "friendly"
  return "firm"
}

function DraftCard({
  row,
  invoice,
  defaultOpen,
  aiEnabled,
  override,
  onGenerated,
}: {
  row: QueueRow
  invoice: Invoice
  defaultOpen: boolean
  aiEnabled: boolean
  override?: AiDraftResult
  onGenerated: (invoiceNumber: string, result: AiDraftResult) => void
}) {
  const [open, setOpen] = useState(defaultOpen)
  const [copied, setCopied] = useState(false)
  const [tone, setTone] = useState<DraftTone>(defaultTone(row))
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const body = override?.body ?? row.email_draft
  const source = override?.source ?? row.draft_source
  const isAi = source.startsWith("AI")

  async function copy() {
    try {
      await navigator.clipboard.writeText(body)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    } catch {
      // Clipboard unavailable (e.g. insecure context) — no-op.
    }
  }

  async function rewrite() {
    setLoading(true)
    setError(null)
    try {
      const result = await generateAiDraft(invoice, tone)
      onGenerated(row.invoice_number, result)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card className="overflow-hidden py-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/50"
        aria-expanded={open}
      >
        <PriorityBadge priority={row.priority} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{row.customer_name}</p>
          <p className="truncate text-xs text-muted-foreground">
            {row.invoice_number} · {row.days_overdue} days overdue ·{" "}
            {preciseCurrency(row.invoice_amount)}
          </p>
        </div>
        {isAi ? (
          <Badge className="gap-1 border-transparent bg-primary/10 text-primary">
            <Sparkles className="size-3" />
            AI
          </Badge>
        ) : null}
        {row.needs_followup_today ? (
          <Badge className="border-transparent bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
            Due today
          </Badge>
        ) : null}
        <ChevronDown
          className={cn(
            "size-4 shrink-0 text-muted-foreground transition-transform",
            open && "rotate-180"
          )}
        />
      </button>

      {open ? (
        <CardContent className="border-t px-4 py-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span>
                Bucket: <span className="text-foreground">{row.aging_bucket}</span>
              </span>
              <span>
                Source: <span className="text-foreground">{source}</span>
              </span>
            </div>
            {aiEnabled ? (
              <div className="flex items-center gap-2">
                <Select value={tone} onValueChange={(v) => setTone(v as DraftTone)}>
                  <SelectTrigger size="sm" className="h-8 w-[130px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="friendly">Friendly</SelectItem>
                    <SelectItem value="firm">Firm</SelectItem>
                    <SelectItem value="escalation">Escalation</SelectItem>
                  </SelectContent>
                </Select>
                <Button size="sm" onClick={rewrite} disabled={loading}>
                  {loading ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="size-3.5" />
                  )}
                  {loading ? "Writing…" : "Rewrite with AI"}
                </Button>
              </div>
            ) : null}
          </div>

          {error ? <p className="mb-2 text-xs text-destructive">{error}</p> : null}

          <div className="relative">
            <pre className="max-h-72 overflow-auto rounded-md border bg-muted/40 p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap">
              {body}
            </pre>
            <Button
              size="sm"
              variant="secondary"
              onClick={copy}
              className="absolute top-2 right-2"
            >
              {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
              {copied ? "Copied" : "Copy"}
            </Button>
          </div>
        </CardContent>
      ) : null}
    </Card>
  )
}

export function EmailDraftsTab({
  queue,
  invoicesByNumber,
  aiEnabled,
}: {
  queue: QueueRow[]
  invoicesByNumber: Map<string, Invoice>
  aiEnabled: boolean
}) {
  const overdue = queue.filter((row) => row.days_overdue > 0)

  const [overrides, setOverrides] = useState<Record<string, AiDraftResult>>({})
  const [bulk, setBulk] = useState({ running: false, done: 0, total: 0 })
  const [bulkError, setBulkError] = useState<string | null>(null)

  function handleGenerated(invoiceNumber: string, result: AiDraftResult) {
    setOverrides((prev) => ({ ...prev, [invoiceNumber]: result }))
  }

  async function draftAll() {
    setBulkError(null)
    setBulk({ running: true, done: 0, total: overdue.length })
    for (let i = 0; i < overdue.length; i++) {
      const row = overdue[i]
      const invoice = invoicesByNumber.get(row.invoice_number) ?? row
      try {
        const result = await generateAiDraft(invoice, defaultTone(row))
        handleGenerated(row.invoice_number, result)
      } catch (e) {
        setBulkError((e as Error).message)
        setBulk((b) => ({ ...b, running: false }))
        return
      }
      setBulk((b) => ({ ...b, done: i + 1 }))
    }
    setBulk((b) => ({ ...b, running: false }))
  }

  if (overdue.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center gap-2 py-12 text-center">
          <Mail className="size-8 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            No overdue invoices need draft emails for this analysis date.
          </p>
        </CardContent>
      </Card>
    )
  }

  const draftedCount = Object.keys(overrides).length

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {overdue.length} review-ready draft(s)
          {draftedCount > 0 ? ` · ${draftedCount} AI-drafted` : ""}.{" "}
          {!aiEnabled ? "Add an API key to draft these with AI." : ""}
        </p>
        {aiEnabled ? (
          <Button size="sm" onClick={draftAll} disabled={bulk.running}>
            {bulk.running ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Sparkles className="size-4" />
            )}
            {bulk.running
              ? `Drafting ${bulk.done}/${bulk.total}…`
              : "Draft all with AI"}
          </Button>
        ) : null}
      </div>

      {bulkError ? (
        <p className="text-xs text-destructive">{bulkError}</p>
      ) : null}

      {overdue.map((row) => (
        <DraftCard
          key={row.invoice_number}
          row={row}
          invoice={invoicesByNumber.get(row.invoice_number) ?? row}
          defaultOpen={row.needs_followup_today}
          aiEnabled={aiEnabled}
          override={overrides[row.invoice_number]}
          onGenerated={handleGenerated}
        />
      ))}
    </div>
  )
}
