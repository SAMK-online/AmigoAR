import { useRef, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import {
  ArrowLeft,
  ArrowRight,
  Filter,
  FlameKindling,
  ListChecks,
  Mail,
  Sparkles,
  TrendingUp,
  Upload,
  Wand2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ThemeToggle } from "@/components/theme-toggle"
import { LogoMark } from "@/components/logo-mark"
import { cn } from "@/lib/utils"
import { currency } from "@/lib/format"
import type { ArSummary } from "@/lib/types"

interface LandingPageProps {
  summary: ArSummary | null
  aiEnabled: boolean
  model: string
  onLaunch: () => void
}

const NAV_LINKS = [
  { label: "Aging", to: "/dashboard/aging" },
  { label: "Risk", to: "/dashboard/risk" },
  { label: "Action queue", to: "/dashboard/queue" },
  { label: "AI Copilot", to: "/dashboard/copilot" },
  { label: "How it works", href: "#how-it-works" },
]

const FEATURES = [
  {
    icon: Sparkles,
    tag: "AI Copilot",
    description:
      "A streaming daily briefing written by AI — what to chase first today, and why, backed by real numbers.",
  },
  {
    icon: TrendingUp,
    tag: "Aging dashboard",
    description:
      "Current, 1–30, 31–60, and 61+ buckets computed automatically from your invoice CSV.",
  },
  {
    icon: FlameKindling,
    tag: "Risk ranking",
    description:
      "Top-5 highest-risk accounts by priority, oldest overdue, and outstanding balance.",
  },
  {
    icon: ListChecks,
    tag: "Action queue",
    description:
      "A prioritized follow-up list with filters and one-click CSV export for your team.",
  },
  {
    icon: Mail,
    tag: "Email drafts",
    description:
      "Review-ready friendly, firm, and escalation drafts — rewrite any of them with AI in one click.",
  },
  {
    icon: Filter,
    tag: "Clean exclusions",
    description:
      "Paid and closed invoices are automatically set aside, never polluting your AR metrics.",
  },
]

const SEGMENTS = [
  "Multi-specialty groups",
  "Ambulatory surgery centers",
  "Behavioral health networks",
  "Physical therapy groups",
  "Diagnostic imaging",
]

const STEPS = [
  {
    icon: Upload,
    title: "Load",
    tab: "copilot",
    description:
      "Drop in a CSV or start with the bundled sample data — no setup, no account required.",
  },
  {
    icon: TrendingUp,
    title: "Analyze",
    tab: "aging",
    description:
      "Every invoice is scored, bucketed by aging, and ranked by priority the moment it loads.",
  },
  {
    icon: FlameKindling,
    title: "Prioritize",
    tab: "risk",
    description:
      "The action queue and risk ranking surface exactly which accounts need attention today.",
  },
  {
    icon: Wand2,
    title: "Act",
    tab: "email",
    description:
      "Generate a prioritized AI briefing and review-ready follow-up emails in seconds, not hours.",
  },
]

const RELIABILITY_STATS = [
  { value: "100%", label: "Rule-based, auditable aging and priority — no black box" },
  { value: "0", label: "Invoices silently dropped between CSV and action queue" },
  { value: "3", label: "Tones an AI draft can be rewritten in — friendly, firm, escalation" },
]

function NavLink({ href, to, label }: { href?: string; to?: string; label: string }) {
  const className =
    "rounded-md px-3 py-2 text-sm text-ink transition-opacity hover:opacity-60 dark:text-foreground"
  if (to) {
    return (
      <Link to={to} className={className}>
        {label}
      </Link>
    )
  }
  return (
    <a href={href} className={className}>
      {label}
    </a>
  )
}

function StatBig({ value, label }: { value: string; label: string }) {
  return (
    <div className="space-y-3">
      <p className="text-sm font-medium text-white/80">{label}</p>
      <p className="font-serif text-6xl font-normal tracking-tight text-white sm:text-7xl">
        {value}
      </p>
    </div>
  )
}

export function LandingPage({ summary, aiEnabled, model, onLaunch }: LandingPageProps) {
  const navigate = useNavigate()
  const [activeStep, setActiveStep] = useState(0)
  const carouselRef = useRef<HTMLDivElement>(null)

  function scrollCarousel(direction: 1 | -1) {
    carouselRef.current?.scrollBy({ left: direction * 320, behavior: "smooth" })
  }

  const step = STEPS[activeStep]

  return (
    <div className="min-h-screen bg-paper dark:bg-background">
      {/* ================= NAVIGATION ================= */}
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6 sm:px-8">
        <div className="flex items-center gap-2.5">
          <LogoMark />
          <span className="font-serif text-2xl font-medium tracking-tight text-ink dark:text-foreground">
            AR Autopilot
          </span>
        </div>

        <div className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => (
            <NavLink key={link.label} {...link} />
          ))}
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden items-center gap-2 text-xs text-ink-muted sm:inline-flex dark:text-muted-foreground">
            <span
              className={cn(
                "size-1.5 rounded-full",
                aiEnabled ? "bg-status-good" : "bg-ink-faint"
              )}
            />
            {aiEnabled ? "AI copilot live" : "Template mode"}
          </span>
          <ThemeToggle />
          <Button onClick={onLaunch} className="bg-terracotta text-white hover:bg-terracotta-dark">
            Launch demo
            <ArrowRight className="size-4" />
          </Button>
        </div>
      </nav>

      {/* ================= HERO ================= */}
      <section className="mx-auto grid max-w-7xl items-center gap-16 px-6 pt-12 pb-24 sm:px-8 lg:grid-cols-2">
        <div className="space-y-8">
          <h1 className="font-serif text-5xl leading-[1.05] text-ink sm:text-6xl lg:text-7xl dark:text-foreground">
            Chase the invoices that actually matter.
          </h1>
          <p className="max-w-md border-l-2 border-terracotta/30 pl-6 text-lg leading-relaxed text-ink-muted dark:text-muted-foreground">
            AR Autopilot turns a raw invoice CSV into an aging dashboard, a prioritized
            follow-up queue, and review-ready customer emails — with an AI copilot that tells
            your team exactly what to do first today.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Button
              size="lg"
              onClick={onLaunch}
              className="bg-terracotta text-white hover:bg-terracotta-dark"
            >
              Launch live demo
              <ArrowRight className="size-4" />
            </Button>
            <Button size="lg" variant="outline" asChild>
              <a href="#how-it-works">See how it works</a>
            </Button>
          </div>
        </div>

        {/* Hero visual */}
        <div className="relative">
          <div className="relative aspect-[7/5] overflow-hidden rounded-2xl shadow-2xl">
            <img
              src="/hero-illustration.jpg"
              alt="AR Autopilot dashboard showing aging buckets, an AI copilot, and generated follow-up emails"
              className="size-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* ================= SEGMENTS BAR ================= */}
      <section className="border-t border-gray-100 py-12 dark:border-border">
        <div className="mx-auto max-w-7xl px-6 sm:px-8">
          <p className="label-caps mb-8 text-center">Built for revenue cycle teams across</p>
          <div className="flex flex-wrap items-center justify-center gap-x-12 gap-y-4">
            {SEGMENTS.map((segment) => (
              <span
                key={segment}
                className="font-serif text-xl text-ink-faint dark:text-muted-foreground"
              >
                {segment}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ================= STATS BAND (Terracotta) ================= */}
      {summary ? (
        <section className="bg-terracotta py-20">
          <div className="mx-auto grid max-w-7xl gap-12 divide-y divide-white/20 px-6 text-center sm:px-8 md:grid-cols-3 md:divide-x md:divide-y-0">
            <StatBig label="Total outstanding" value={currency(summary.total_outstanding)} />
            <StatBig label="Overdue amount" value={currency(summary.overdue_amount)} />
            <StatBig label="Follow-ups due today" value={String(summary.followup_today_count)} />
          </div>
          <p className="mt-10 text-center text-xs tracking-wide text-white/70 uppercase">
            Live numbers computed from the bundled sample dataset — no fake screenshots
          </p>
        </section>
      ) : null}

      {/* ================= FEATURE CAROUSEL ================= */}
      <section id="features" className="mx-auto max-w-7xl px-6 py-24 sm:px-8">
        <div className="mx-auto mb-12 max-w-xl text-center">
          <p className="label-caps mb-3">Everything, automated</p>
          <h2 className="font-serif text-4xl text-ink sm:text-5xl dark:text-foreground">
            Everything an AR analyst does by hand.
          </h2>
        </div>

        <div ref={carouselRef} className="scrollbar-hide flex gap-6 overflow-x-auto pb-4">
          {FEATURES.map(({ icon: Icon, tag, description }) => (
            <div
              key={tag}
              className="group relative aspect-[4/3] min-w-[280px] overflow-hidden rounded-2xl bg-gradient-to-br from-navy to-navy-light"
            >
              <div className="absolute top-4 left-4 rounded-full bg-white/85 px-3.5 py-1.5 text-sm font-medium text-ink backdrop-blur">
                {tag}
              </div>
              <div className="flex h-full flex-col items-start justify-end p-6">
                <Icon className="mb-3 size-8 text-white/70 transition-transform duration-500 group-hover:scale-110" />
                <p className="text-sm leading-relaxed text-white/90">{description}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => scrollCarousel(-1)}
            aria-label="Scroll left"
            className="flex size-10 items-center justify-center rounded-full border border-gray-200 transition hover:bg-fog dark:border-border dark:hover:bg-muted"
          >
            <ArrowLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollCarousel(1)}
            aria-label="Scroll right"
            className="flex size-10 items-center justify-center rounded-full border border-gray-200 transition hover:bg-fog dark:border-border dark:hover:bg-muted"
          >
            <ArrowRight className="size-4" />
          </button>
        </div>
      </section>

      {/* ================= NAVY STATEMENT SECTION ================= */}
      <section id="engine" className="bg-navy px-6 py-32 sm:px-8">
        <div className="mx-auto max-w-4xl">
          <p className="label-caps mb-6 text-white/50">The AR Autopilot engine</p>
          <h2 className="font-serif text-4xl leading-tight text-white/95 sm:text-5xl lg:text-6xl">
            Every invoice is scored against the same aging and priority rules, every time.
            <br />
            <span className="text-white/50">
              An AI copilot reads the whole portfolio before it writes a single word.
            </span>
          </h2>
        </div>
      </section>

      {/* ================= PROCESS ================= */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-6 py-32 sm:px-8">
        <div className="mb-20 text-center">
          <h2 className="font-serif mb-4 text-4xl text-ink sm:text-5xl dark:text-foreground">
            From CSV to action plan in four steps
          </h2>
          <p className="font-serif text-2xl text-ink-faint sm:text-3xl dark:text-muted-foreground">
            No setup, no account, no manual spreadsheet work.
          </p>
        </div>

        <div className="grid items-center gap-16 lg:grid-cols-12">
          {/* Left: process steps */}
          <div className="space-y-1 lg:col-span-4">
            {STEPS.map((s, index) => (
              <button
                key={s.title}
                type="button"
                onClick={() => setActiveStep(index)}
                className={cn(
                  "relative block w-full py-2 pt-2 pb-2 pl-6 text-left transition-colors",
                  index === activeStep
                    ? "text-ink dark:text-foreground"
                    : "text-ink-faint hover:text-ink-muted dark:text-muted-foreground"
                )}
              >
                <span
                  className={cn(
                    "absolute top-3 bottom-3 left-0 w-[3px] rounded-full transition-colors",
                    index === activeStep ? "bg-terracotta" : "bg-transparent"
                  )}
                />
                <span className="mr-3 font-mono text-xs">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="text-sm font-medium tracking-wider uppercase">{s.title}</span>
              </button>
            ))}

            <div className="mt-12 pl-6">
              <h3 className="font-serif mb-4 text-3xl text-ink dark:text-foreground">
                {step.title}
              </h3>
              <p className="mb-6 max-w-sm leading-relaxed text-ink-muted dark:text-muted-foreground">
                {step.description}
              </p>
              <Button variant="outline" onClick={() => navigate(`/dashboard/${step.tab}`)}>
                Explore in demo
              </Button>
            </div>
          </div>

          {/* Center: visual */}
          <div className="flex justify-center lg:col-span-4">
            <div className="relative size-64">
              <div className="absolute inset-0 rotate-6 rounded-2xl border border-gray-100 bg-gradient-to-tr from-gray-100 to-white shadow-xl dark:border-border dark:from-muted dark:to-card" />
              <div className="absolute inset-0 -rotate-3 rounded-2xl border border-gray-100 bg-gradient-to-tr from-gray-50 to-white shadow-xl dark:border-border dark:from-muted dark:to-card" />
              <div className="absolute inset-0 flex items-center justify-center rounded-2xl border border-gray-100 bg-white shadow-2xl dark:border-border dark:bg-card">
                <div className="text-center">
                  <div className="mb-1 text-xs tracking-widest text-gray-400 uppercase">
                    Step {String(activeStep + 1).padStart(2, "0")}
                  </div>
                  <step.icon className="mx-auto size-8 text-terracotta" />
                  <div className="font-serif mt-2 text-2xl text-ink dark:text-foreground">
                    {step.title}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4" />
        </div>

        {/* Bottom stats */}
        <div className="mt-32 border-t border-gray-200 pt-12 dark:border-border">
          <p className="label-caps mb-10 text-center">Deterministic. Auditable. Fast.</p>
          <div className="grid gap-8 divide-gray-200 text-center md:grid-cols-3 md:divide-x dark:divide-border">
            {RELIABILITY_STATS.map((stat) => (
              <div key={stat.label}>
                <span className="font-serif text-5xl text-ink dark:text-foreground">
                  {stat.value}
                </span>
                <span className="mt-2 block text-sm text-ink-muted dark:text-muted-foreground">
                  {stat.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= AI CALLOUT ================= */}
      <section className="border-t border-gray-100 dark:border-border">
        <div className="mx-auto max-w-4xl px-6 py-24 text-center sm:px-8">
          <Badge className="gap-1 border-transparent bg-terracotta-muted text-terracotta-dark">
            <Sparkles className="size-3" />
            {aiEnabled && model ? `Powered by ${model}` : "AI copilot"}
          </Badge>
          <h2 className="font-serif mt-6 text-3xl text-ink sm:text-4xl dark:text-foreground">
            See it work on real invoice data.
          </h2>
          <p className="mx-auto mt-3 max-w-md text-ink-muted dark:text-muted-foreground">
            Jump straight into the dashboard with sample data already loaded, or upload your
            own CSV once you're in. No key configured yet? The app keeps working with
            built-in templates — nothing breaks.
          </p>
          <Button
            size="lg"
            onClick={onLaunch}
            className="mt-8 bg-terracotta text-white hover:bg-terracotta-dark"
          >
            Launch live demo
            <ArrowRight className="size-4" />
          </Button>
        </div>
      </section>

      {/* ================= FOOTER (Terracotta) ================= */}
      <footer className="bg-terracotta px-6 pt-24 pb-12 text-white sm:px-8">
        <div className="mx-auto mb-20 grid max-w-7xl gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <div className="mb-6 flex items-center gap-2">
              <LogoMark tone="white" />
              <span className="font-serif text-3xl">AR Autopilot</span>
            </div>
            <p className="font-serif max-w-xs text-2xl leading-snug text-white/80">
              A local, open portfolio prototype for healthcare revenue operations teams.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 md:grid-cols-3 lg:col-span-8">
            <div className="space-y-4">
              <h4 className="mb-2 text-sm font-medium">Product</h4>
              <Link to="/dashboard/aging" className="block text-xs tracking-wider text-white/70 uppercase hover:text-white">
                Aging
              </Link>
              <Link to="/dashboard/risk" className="block text-xs tracking-wider text-white/70 uppercase hover:text-white">
                Risk ranking
              </Link>
              <Link to="/dashboard/queue" className="block text-xs tracking-wider text-white/70 uppercase hover:text-white">
                Action queue
              </Link>
              <Link to="/dashboard/email" className="block text-xs tracking-wider text-white/70 uppercase hover:text-white">
                Email drafts
              </Link>
            </div>
            <div className="space-y-4">
              <h4 className="mb-2 text-sm font-medium">How it works</h4>
              <a href="#how-it-works" className="block text-xs tracking-wider text-white/70 uppercase hover:text-white">
                Four-step flow
              </a>
              <Link to="/dashboard/copilot" className="block text-xs tracking-wider text-white/70 uppercase hover:text-white">
                AI copilot
              </Link>
              <button
                type="button"
                onClick={onLaunch}
                className="block text-left text-xs tracking-wider text-white/70 uppercase hover:text-white"
              >
                Launch demo
              </button>
            </div>
            <div className="space-y-4">
              <h4 className="mb-2 text-sm font-medium">About</h4>
              <p className="text-xs leading-relaxed tracking-wide text-white/70">
                Built with React, TypeScript, and AI. Runs entirely on local sample data by
                default — bring your own CSV any time.
              </p>
            </div>
          </div>
        </div>

        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 border-t border-white/20 pt-8 md:flex-row">
          <p className="text-xs tracking-widest text-white/50 uppercase">
            AR Autopilot — portfolio prototype, not a production billing system
          </p>
        </div>
      </footer>
    </div>
  )
}
