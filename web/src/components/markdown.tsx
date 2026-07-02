import { Fragment } from "react"

/** Minimal markdown renderer for AI briefings: ## headings, numbered/bulleted lists, **bold**, paragraphs. */
export function Markdown({ text }: { text: string }) {
  const lines = text.split("\n")
  const blocks: React.ReactNode[] = []
  let list: { ordered: boolean; items: string[] } | null = null

  const flushList = (key: string) => {
    if (!list) return
    const items = list.items.map((item, i) => (
      <li key={i} className="leading-relaxed">
        {renderInline(item)}
      </li>
    ))
    blocks.push(
      list.ordered ? (
        <ol key={key} className="ml-5 list-decimal space-y-1.5 text-sm">
          {items}
        </ol>
      ) : (
        <ul key={key} className="ml-5 list-disc space-y-1.5 text-sm">
          {items}
        </ul>
      )
    )
    list = null
  }

  lines.forEach((raw, index) => {
    const line = raw.trimEnd()
    const key = `b${index}`

    if (/^##\s+/.test(line)) {
      flushList(`l${index}`)
      blocks.push(
        <h3 key={key} className="mt-4 mb-1.5 text-sm font-semibold tracking-wide text-primary uppercase first:mt-0">
          {line.replace(/^##\s+/, "")}
        </h3>
      )
      return
    }

    const ordered = line.match(/^\s*\d+\.\s+(.*)$/)
    const bullet = line.match(/^\s*[-*]\s+(.*)$/)
    if (ordered) {
      if (!list || !list.ordered) {
        flushList(`l${index}`)
        list = { ordered: true, items: [] }
      }
      list.items.push(ordered[1])
      return
    }
    if (bullet) {
      if (!list || list.ordered) {
        flushList(`l${index}`)
        list = { ordered: false, items: [] }
      }
      list.items.push(bullet[1])
      return
    }

    flushList(`l${index}`)
    if (line.trim() !== "") {
      blocks.push(
        <p key={key} className="text-sm leading-relaxed text-foreground/90">
          {renderInline(line)}
        </p>
      )
    }
  })
  flushList("l-final")

  return <div className="space-y-2">{blocks}</div>
}

function renderInline(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g)
  return parts.map((part, i) => {
    const bold = part.match(/^\*\*([^*]+)\*\*$/)
    if (bold) {
      return (
        <strong key={i} className="font-semibold text-foreground">
          {bold[1]}
        </strong>
      )
    }
    return <Fragment key={i}>{part}</Fragment>
  })
}
