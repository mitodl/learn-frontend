import React from "react"
import type { Metadata } from "next"
import { HydrationBoundary, dehydrate } from "@tanstack/react-query"
import { featuredListsQueries } from "api/hooks/featuredLists"
import { learningResourceQueries } from "api/hooks/learningResources"
import type { AppPageProps } from "@/common/searchParams"
import { FeatureFlags, flagFallback } from "@/common/feature_flags"
import { getServerFlags } from "@/common/serverFeatureFlags"
import { getMetadataAsync, safeGenerateMetadata } from "@/common/metadata"
import { getQueryClient } from "@/app/getQueryClient"
import EarnPage from "@/app-pages/EarnPage/EarnPage"
import {
  PRICE_COMPARISON_LISTS_PARAMS,
  PRICE_COMPARISON_SLUG,
} from "@/app-pages/EarnPage/queryParams"
import { prefetchDrawerResource } from "@/page-components/LearningResourceDrawer/prefetchDrawerResource"
import ExploreFlagGate from "../explore/ExploreFlagGate"

/**
 * getMetadataAsync rather than standardizeMetadata: the cards open the
 * resource drawer, so a `?resource=` variant of this page needs its own
 * metadata.
 */
export async function generateMetadata({
  searchParams,
}: AppPageProps<"/earn">): Promise<Metadata> {
  return safeGenerateMetadata(async () => {
    return await getMetadataAsync({
      title: "Earn",
      description:
        "Earn a certificate or credential from MIT: academic, professional, and Universal Learning.",
      searchParams,
    })
  })
}

/**
 * "Why the price is different": the slot, then its two courses. Best-effort:
 * a failure leaves the browser to fetch them.
 */
const prefetchPriceComparison = async (
  queryClient: ReturnType<typeof getQueryClient>,
) => {
  try {
    const lists = await queryClient.fetchQuery(
      featuredListsQueries.list(PRICE_COMPARISON_LISTS_PARAMS),
    )
    const ids =
      lists.results
        .find((list) => list.slug === PRICE_COMPARISON_SLUG)
        ?.resource_ids.slice(0, 2) ?? []
    if (ids.length) {
      await queryClient.prefetchQuery(
        learningResourceQueries.list({ resource_id: ids }),
      )
    }
  } catch {
    // The section fetches for itself.
  }
}

const Page: React.FC<AppPageProps<"/earn">> = async ({ searchParams }) => {
  const queryClient = getQueryClient()
  /**
   * The same value the gate renders with first. Off, the page is not found,
   * so there is nothing to prefetch.
   */
  const enabled = flagFallback(
    FeatureFlags.HomePageRedesign,
    await getServerFlags(),
  )

  if (enabled) {
    await Promise.all([
      prefetchDrawerResource(queryClient, searchParams),
      prefetchPriceComparison(queryClient),
    ])
  }

  return (
    <ExploreFlagGate>
      <HydrationBoundary state={dehydrate(queryClient)}>
        <EarnPage />
      </HydrationBoundary>
    </ExploreFlagGate>
  )
}

export default Page
