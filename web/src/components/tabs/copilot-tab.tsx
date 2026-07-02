import { useRef, useState } from "react"
import { Loader2, Sparkles, TerminalSquare } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Markdown } from "@/components/markdown"
import { streamBriefing, type BriefingPayload } from "@/lib/ai"
import { openArView, topRiskAccounts } from "@/lib/ar-logic"
import type { ArSummary, Invoice } from "@/lib/types"

function buildPayload(
  invoices: Invoice[],
  summary: ArSummary,
  analysisDate: string
): BriefingPayload {
  const followUps = openArView(invoices)
    .filter((i) => i.needs_followup_today)
    .slice(0, 12)
    .map((i) => ({
      customer_name: i.customer_name,
      invoice_number: i.invoice_number,
      invoice_amount: i.invoice_amount,
      days_overdue: i.days_overdue,
      priority: i.priority,
    }))

  return {
    analysis_date: analysisDate,
    summary: {
      total_outstanding: summary.total_outstanding,
      overdue_amount: summary.overdue_amount,
      overdue_count: summary.overdue_count,
      followup_today_count: summary.followup_today_count,
      bucket_amounts: summary.bucket_amounts,
    },
    top_risk_accounts: topRiskAccounts(invoices),
    follow_ups_due: followUps,
  }
}

export function CopilotTab({
  invoices,
  summary,
  analysisDate,
  aiEnabled,
  model,
}: {
  invoices: Invoice[]
  summary: ArSummary
  analysisDate: string
  aiEnabled: boolean
  model: string
}) {
  const [briefing, setBriefing] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  async function handleGenerate() {
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    setBriefing("")
    setError(null)
    setLoading(true)
    try {
      await streamBriefing(
        buildPayload(invoices, summary, analysisDate),
        (delta) => setBriefing((prev) => prev + delta),
        controller.signal
      )
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="size-5 text-primary" />
              AR Copilot briefing
            </CardTitle>
            <CardDescription>
              A live, model-written plan for today — prioritized from your current portfolio.
              {aiEnabled && model ? (
                <span className="ml-1 text-muted-foreground">Powered by {model}.</span>
              ) : null}
            </CardDescription>
          </div>
          {aiEnabled ? (
            <Button onClick={handleGenerate} disabled={loading}>
              {loading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Sparkles className="size-4" />
              )}
              {loading ? "Thinking…" : briefing ? "Regenerate" : "Generate briefing"}
            </Button>
          ) : null}
        </div>
      </CardHeader>
      <CardContent>
        {!aiEnabled ? (
          <Alert>
            <TerminalSquare className="size-4" />
            <AlertTitle>Turn on the AI copilot</AlertTitle>
            <AlertDescription>
              <span>
                Add an <code className="rounded bg-muted px-1 py-0.5 text-xs">ANTHROPIC_API_KEY</code>{" "}
                to a <code className="rounded bg-muted px-1 py-0.5 text-xs">.env</code> file and run{" "}
                <code className="rounded bg-muted px-1 py-0.5 text-xs">npm run dev</code>. The
                copilot writes a prioritized daily briefing and can draft every follow-up email.
                Without a key the app still works using deterministic templates.
              </span>
            </AlertDescription>
          </Alert>
        ) : error ? (
          <Alert variant="destructive">
            <AlertTitle>Couldn't generate the briefing</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : briefing ? (
          <div className="rounded-lg border bg-muted/30 p-4">
            <Markdown text={briefing} />
            {loading ? (
              <span className="mt-1 inline-block h-4 w-2 animate-pulse bg-primary align-middle" />
            ) : null}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-primary/10">
              <Sparkles className="size-6 text-primary" />
            </div>
            <p className="max-w-md text-sm text-muted-foreground">
              Generate a decision-ready briefing that reads your aging, risk accounts, and
              follow-up queue, then tells you exactly what to chase first today.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
