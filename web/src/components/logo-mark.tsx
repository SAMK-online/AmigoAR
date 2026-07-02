import { cn } from "@/lib/utils"

interface LogoMarkProps {
  tone?: "ink" | "white"
  className?: string
}

/** AR Autopilot's icon mark. */
export function LogoMark({ tone = "ink", className }: LogoMarkProps) {
  if (tone === "white") {
    return (
      <img
        src="/logo-icon-white.png"
        alt=""
        aria-hidden="true"
        className={cn("size-8 object-contain", className)}
      />
    )
  }

  return (
    <>
      <img
        src="/logo-icon.png"
        alt=""
        aria-hidden="true"
        className={cn("size-8 object-contain dark:hidden", className)}
      />
      <img
        src="/logo-icon-white.png"
        alt=""
        aria-hidden="true"
        className={cn("hidden size-8 object-contain dark:block", className)}
      />
    </>
  )
}
