export const DASHBOARD_TABS = ["copilot", "aging", "risk", "queue", "email", "excluded"] as const

export type DashboardTab = (typeof DASHBOARD_TABS)[number]

export function isDashboardTab(value: string | undefined): value is DashboardTab {
  return !!value && (DASHBOARD_TABS as readonly string[]).includes(value)
}
