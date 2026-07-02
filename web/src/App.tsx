import { Navigate, Route, Routes } from "react-router-dom"

import { ArDataProvider } from "@/context/ar-data-context"
import { LandingPageRoute } from "@/pages/landing-page-route"
import { DashboardPage } from "@/pages/dashboard-page"

export default function App() {
  return (
    <ArDataProvider>
      <Routes>
        <Route path="/" element={<LandingPageRoute />} />
        <Route path="/dashboard" element={<Navigate to="/dashboard/copilot" replace />} />
        <Route path="/dashboard/:tab" element={<DashboardPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </ArDataProvider>
  )
}
