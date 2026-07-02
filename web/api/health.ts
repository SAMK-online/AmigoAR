import type { VercelRequest, VercelResponse } from "@vercel/node"
import { hasKey, MODEL } from "./_lib/ai"

export default function handler(_req: VercelRequest, res: VercelResponse) {
  res.status(200).json({ ai: hasKey(), model: MODEL })
}
