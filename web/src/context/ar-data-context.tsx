import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react"

import { checkAiHealth } from "@/lib/ai"
import { parseCsv } from "@/lib/csv"
import { SAMPLE_INVOICES_CSV } from "@/data/sample-invoices"
import { analyzeInvoices, buildActionQueue, summarizeInvoices } from "@/lib/ar-logic"
import { generateEmailDraft } from "@/lib/email-generator"
import type { ArSummary, Invoice } from "@/lib/types"
import type { QueueRow } from "@/components/tabs/action-queue-tab"

const SAMPLE_ROWS = parseCsv(SAMPLE_INVOICES_CSV)

interface ArDataContextValue {
  sourceLabel: string
  isSample: boolean
  analysisDate: Date
  setAnalysisDate: (date: Date) => void
  ai: { enabled: boolean; model: string }
  invoices: Invoice[]
  error: string | null
  summary: ArSummary | null
  queue: QueueRow[]
  invoicesByNumber: Map<string, Invoice>
  handleUpload: (file: File) => void
  handleReset: () => void
}

const ArDataContext = createContext<ArDataContextValue | null>(null)

/** Shared invoice/analysis/AI state, hoisted above the router so it persists across page navigation. */
export function ArDataProvider({ children }: { children: ReactNode }) {
  const [rows, setRows] = useState<Record<string, unknown>[]>(SAMPLE_ROWS)
  const [sourceLabel, setSourceLabel] = useState("Bundled sample data")
  const [isSample, setIsSample] = useState(true)
  const [analysisDate, setAnalysisDate] = useState<Date>(() => {
    const now = new Date()
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
  })
  const [ai, setAi] = useState<{ enabled: boolean; model: string }>({
    enabled: false,
    model: "",
  })

  useEffect(() => {
    let active = true
    checkAiHealth().then((h) => {
      if (active) setAi({ enabled: h.ai, model: h.model })
    })
    return () => {
      active = false
    }
  }, [])

  const { invoices, error } = useMemo(() => {
    try {
      return { invoices: analyzeInvoices(rows, analysisDate), error: null as string | null }
    } catch (e) {
      return { invoices: [], error: (e as Error).message }
    }
  }, [rows, analysisDate])

  const summary = useMemo(
    () => (invoices.length ? summarizeInvoices(invoices) : null),
    [invoices]
  )

  const queue = useMemo<QueueRow[]>(
    () =>
      buildActionQueue(invoices).map((inv) => {
        const draft = generateEmailDraft(inv)
        return { ...inv, email_draft: draft.body, draft_source: draft.source }
      }),
    [invoices]
  )

  const invoicesByNumber = useMemo(() => {
    const map = new Map<string, Invoice>()
    for (const inv of invoices) map.set(inv.invoice_number, inv)
    return map
  }, [invoices])

  function handleUpload(file: File) {
    const reader = new FileReader()
    reader.onload = () => {
      const parsed = parseCsv(String(reader.result ?? ""))
      setRows(parsed)
      setSourceLabel(file.name)
      setIsSample(false)
    }
    reader.readAsText(file)
  }

  function handleReset() {
    setRows(SAMPLE_ROWS)
    setSourceLabel("Bundled sample data")
    setIsSample(true)
  }

  const value: ArDataContextValue = {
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
  }

  return <ArDataContext.Provider value={value}>{children}</ArDataContext.Provider>
}

export function useArData(): ArDataContextValue {
  const ctx = useContext(ArDataContext)
  if (!ctx) throw new Error("useArData must be used within an ArDataProvider")
  return ctx
}
