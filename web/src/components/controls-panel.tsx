import { useRef } from "react"
import { FileUp, RotateCcw } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { toDateInputValue } from "@/lib/format"

interface ControlsPanelProps {
  sourceLabel: string
  isSample: boolean
  analysisDate: Date
  onUploadFile: (file: File) => void
  onDateChange: (date: Date) => void
  onReset: () => void
}

export function ControlsPanel({
  sourceLabel,
  isSample,
  analysisDate,
  onUploadFile,
  onDateChange,
  onReset,
}: ControlsPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  return (
    <Card className="lg:sticky lg:top-6">
      <CardHeader>
        <CardTitle className="text-base">Controls</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="csv-upload">Invoice CSV</Label>
          <input
            ref={inputRef}
            id="csv-upload"
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) onUploadFile(file)
              e.target.value = ""
            }}
          />
          <Button
            variant="outline"
            className="w-full justify-start"
            onClick={() => inputRef.current?.click()}
          >
            <FileUp className="size-4" />
            Upload CSV
          </Button>
          <p className="text-xs text-muted-foreground">
            Data source:{" "}
            <span className="font-medium text-foreground">{sourceLabel}</span>
          </p>
          {!isSample ? (
            <Button variant="ghost" size="sm" className="h-8 px-2" onClick={onReset}>
              <RotateCcw className="size-3.5" />
              Reset to sample
            </Button>
          ) : null}
        </div>

        <Separator />

        <div className="space-y-2">
          <Label htmlFor="analysis-date">Analysis date</Label>
          <Input
            id="analysis-date"
            type="date"
            value={toDateInputValue(analysisDate)}
            onChange={(e) => {
              if (e.target.value) onDateChange(new Date(`${e.target.value}T00:00:00Z`))
            }}
          />
          <p className="text-xs text-muted-foreground">
            Aging and follow-up rules are evaluated against this date for repeatable demos.
          </p>
        </div>

        <Separator />

        <div className="rounded-md bg-muted/50 p-3 text-xs text-muted-foreground">
          Email drafts and the AI Copilot briefing work from built-in templates by default.
          Add an API key to the server .env to power both with AI.
        </div>
      </CardContent>
    </Card>
  )
}
