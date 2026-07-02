import { Bar, BarChart, CartesianGrid, Cell, LabelList, XAxis, YAxis } from "recharts"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { AGING_BUCKETS } from "@/lib/ar-logic"
import { compactCurrency, preciseCurrency } from "@/lib/format"
import type { ArSummary } from "@/lib/types"

// Ordinal ramp: Current (recessive) -> 61+ (severe). Validated blue ramp.
const BUCKET_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
]

const chartConfig = {
  amount: { label: "Outstanding" },
} satisfies ChartConfig

export function AgingChart({ summary }: { summary: ArSummary }) {
  const data = AGING_BUCKETS.map((bucket, index) => ({
    bucket,
    amount: summary.bucket_amounts[bucket],
    fill: BUCKET_COLORS[index],
  }))

  return (
    <ChartContainer config={chartConfig} className="h-[300px] w-full">
      <BarChart data={data} margin={{ top: 24, right: 12, left: 4, bottom: 4 }}>
        <CartesianGrid vertical={false} stroke="var(--border)" strokeOpacity={0.6} />
        <XAxis
          dataKey="bucket"
          tickLine={false}
          axisLine={false}
          tickMargin={10}
          className="text-xs"
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={52}
          tickFormatter={(v: number) => compactCurrency(v)}
          className="text-xs"
        />
        <ChartTooltip
          cursor={{ fill: "var(--muted)", opacity: 0.4 }}
          content={
            <ChartTooltipContent
              labelKey="bucket"
              formatter={(value) => (
                <span className="font-mono font-medium tabular-nums">
                  {preciseCurrency(Number(value))}
                </span>
              )}
            />
          }
        />
        <Bar dataKey="amount" radius={[4, 4, 0, 0]} maxBarSize={96}>
          {data.map((entry) => (
            <Cell key={entry.bucket} fill={entry.fill} />
          ))}
          <LabelList
            dataKey="amount"
            position="top"
            offset={8}
            className="fill-foreground text-xs font-medium"
            formatter={(v) => {
              const n = Number(v)
              return n > 0 ? compactCurrency(n) : ""
            }}
          />
        </Bar>
      </BarChart>
    </ChartContainer>
  )
}
