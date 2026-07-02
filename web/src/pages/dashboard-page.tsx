import { Navigate, useNavigate, useParams } from "react-router-dom"
import {
  AlertCircle,
  ArrowLeft,
  BellRing,
  CalendarClock,
  CircleDollarSign,
  Receipt,
  Sparkles,
} from "lucide-react"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { StatCard } from "@/components/stat-card"
import { ControlsPanel } from "@/components/controls-panel"
import { ThemeToggle } from "@/components/theme-toggle"
import { LogoMark } from "@/components/logo-mark"
import { CopilotTab } from "@/components/tabs/copilot-tab"
import { AgingTab } from "@/components/tabs/aging-tab"
import { RiskTab } from "@/components/tabs/risk-tab"
import { ActionQueueTab } from "@/components/tabs/action-queue-tab"
import { EmailDraftsTab } from "@/components/tabs/email-drafts-tab"
import { ExcludedTab } from "@/components/tabs/excluded-tab"

import { useArData } from "@/context/ar-data-context"
import { AGING_BUCKETS } from "@/lib/ar-logic"
import { BUCKET_SLUGS } from "@/lib/aging-filter"
import { currency, formatDate } from "@/lib/format"
import { isDashboardTab } from "@/lib/dashboard-tabs"

export function DashboardPage() {
  const navigate = useNavigate()
  const { tab } = useParams<{ tab: string }>()
  const {
    sourceLabel,
    isSample,
    analysisDate,
    setAnalysisDate,
    ai,
    invoices,
    error,
    summary,
    queue,
    invoicesByNumber,
    handleUpload,
    handleReset,
  } = useArData()

  if (!isDashboardTab(tab)) {
    return <Navigate to="/dashboard/copilot" replace />
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate("/")}
              className="flex items-center gap-3 rounded-md transition-opacity hover:opacity-80"
              aria-label="Back to overview"
            >
              <LogoMark className="size-8" />
              <div className="text-left">
                <p className="text-xs font-semibold tracking-wider text-primary uppercase">
                  AR Autopilot
                </p>
                <h1 className="text-sm font-semibold sm:text-base">
                  Invoice Aging &amp; Follow-Up
                </h1>
              </div>
            </button>
          </div>
          <div className="flex items-center gap-2">
            <Badge
              variant="outline"
              className={
                ai.enabled
                  ? "gap-1 border-primary/30 text-primary"
                  : "gap-1 text-muted-foreground"
              }
            >
              <Sparkles className="size-3" />
              {ai.enabled ? "AI on" : "Templates"}
            </Badge>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate("/")}
              className="hidden sm:inline-flex"
            >
              <ArrowLeft className="size-3.5" />
              Overview
            </Button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1320px] px-4 py-6 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
          <aside>
            <ControlsPanel
              sourceLabel={sourceLabel}
              isSample={isSample}
              analysisDate={analysisDate}
              onUploadFile={handleUpload}
              onDateChange={setAnalysisDate}
              onReset={handleReset}
            />
          </aside>

          <div className="min-w-0 space-y-6">
            {error ? (
              <Alert variant="destructive">
                <AlertCircle className="size-4" />
                <AlertTitle>Could not process the CSV</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            ) : summary ? (
              <>
                <section className="rounded-xl border border-primary/20 bg-primary/5 p-4">
                  <p className="text-sm leading-relaxed text-foreground/90">
                    As of{" "}
                    <span className="font-semibold">{formatDate(analysisDate)}</span>,{" "}
                    <span className="font-semibold">{summary.overdue_count}</span> open
                    invoice(s) are overdue, representing{" "}
                    <span className="font-semibold">{currency(summary.overdue_amount)}</span>{" "}
                    of{" "}
                    <span className="font-semibold">
                      {currency(summary.total_outstanding)}
                    </span>{" "}
                    outstanding.{" "}
                    <span className="font-semibold">{summary.followup_today_count}</span>{" "}
                    invoice(s) need follow-up today.
                  </p>
                </section>

                <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  <StatCard
                    label="Total outstanding"
                    value={currency(summary.total_outstanding)}
                    hint={`${summary.open_invoice_count} open invoices`}
                    Icon={CircleDollarSign}
                    accent="teal"
                    to="/dashboard/aging"
                  />
                  <StatCard
                    label="Overdue amount"
                    value={currency(summary.overdue_amount)}
                    hint={`${summary.overdue_count} overdue invoices`}
                    Icon={Receipt}
                    accent="amber"
                    to="/dashboard/aging?filter=overdue"
                  />
                  <StatCard
                    label="Overdue invoices"
                    value={String(summary.overdue_count)}
                    hint={`${summary.excluded_invoice_count} excluded`}
                    Icon={CalendarClock}
                    accent="amber"
                    to="/dashboard/aging?filter=overdue"
                  />
                  <StatCard
                    label="Follow-ups today"
                    value={String(summary.followup_today_count)}
                    hint="Overdue & 7+ days since contact"
                    Icon={BellRing}
                    accent="red"
                    to="/dashboard/queue"
                  />
                </section>

                <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  {AGING_BUCKETS.map((bucket) => (
                    <StatCard
                      key={bucket}
                      label={`${bucket} AR`}
                      value={currency(summary.bucket_amounts[bucket])}
                      to={`/dashboard/aging?bucket=${BUCKET_SLUGS[bucket]}`}
                    />
                  ))}
                </section>

                <Tabs
                  value={tab}
                  onValueChange={(v) => navigate(`/dashboard/${v}`)}
                  className="w-full"
                >
                  <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1">
                    <TabsTrigger value="copilot" className="gap-1">
                      <Sparkles className="size-3.5" />
                      AI Copilot
                    </TabsTrigger>
                    <TabsTrigger value="aging">Aging</TabsTrigger>
                    <TabsTrigger value="risk">Risk</TabsTrigger>
                    <TabsTrigger value="queue">Action Queue</TabsTrigger>
                    <TabsTrigger value="email">Email Drafts</TabsTrigger>
                    <TabsTrigger value="excluded">Excluded</TabsTrigger>
                  </TabsList>

                  <TabsContent value="copilot" className="mt-4">
                    <CopilotTab
                      invoices={invoices}
                      summary={summary}
                      analysisDate={formatDate(analysisDate)}
                      aiEnabled={ai.enabled}
                      model={ai.model}
                    />
                  </TabsContent>
                  <TabsContent value="aging" className="mt-4">
                    <AgingTab invoices={invoices} summary={summary} />
                  </TabsContent>
                  <TabsContent value="risk" className="mt-4">
                    <RiskTab invoices={invoices} />
                  </TabsContent>
                  <TabsContent value="queue" className="mt-4">
                    <ActionQueueTab queue={queue} analysisDate={analysisDate} />
                  </TabsContent>
                  <TabsContent value="email" className="mt-4">
                    <EmailDraftsTab
                      queue={queue}
                      invoicesByNumber={invoicesByNumber}
                      aiEnabled={ai.enabled}
                    />
                  </TabsContent>
                  <TabsContent value="excluded" className="mt-4">
                    <ExcludedTab invoices={invoices} />
                  </TabsContent>
                </Tabs>
              </>
            ) : null}
          </div>
        </div>
      </main>
    </div>
  )
}
