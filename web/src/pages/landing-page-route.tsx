import { useNavigate } from "react-router-dom"
import { LandingPage } from "@/components/landing-page"
import { useArData } from "@/context/ar-data-context"

export function LandingPageRoute() {
  const navigate = useNavigate()
  const { summary, ai } = useArData()

  return (
    <LandingPage
      summary={summary}
      aiEnabled={ai.enabled}
      model={ai.model}
      onLaunch={() => navigate("/dashboard/copilot")}
    />
  )
}
