import type { AgingBucket } from "./types"

type OpenBucket = Exclude<AgingBucket, "Excluded">

/** URL-safe slugs for aging buckets, used in ?bucket= query params. */
export const BUCKET_SLUGS: Record<OpenBucket, string> = {
  Current: "current",
  "1 to 30": "1-30",
  "31 to 60": "31-60",
  "61+": "61-plus",
}

const SLUG_TO_BUCKET: Record<string, OpenBucket> = Object.fromEntries(
  Object.entries(BUCKET_SLUGS).map(([bucket, slug]) => [slug, bucket as OpenBucket])
) as Record<string, OpenBucket>

export function bucketFromSlug(slug: string | null): OpenBucket | null {
  if (!slug) return null
  return SLUG_TO_BUCKET[slug] ?? null
}
