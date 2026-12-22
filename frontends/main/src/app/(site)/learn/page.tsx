import React from "react"
import type { Metadata } from "next"
import { HydrationBoundary, dehydrate } from "@tanstack/react-query"
import { testimonialsQueries } from "api/hooks/testimonials"
import {
  learningResourceQueries,
  schoolQueries,
} from "api/hooks/learningResources"
import type { AppPageProps } from "@/common/searchParams"
import { getMetadataAsync, safeGenerateMetadata } from "@/common/metadata"
import { getQueryClient } from "@/app/getQueryClient"
import { prefetchDrawerResource } from "@/page-components/LearningResourceDrawer/prefetchDrawerResource"
import { FEATURED_TESTIMONIAL_PARAMS } from "@/page-components/LearnerStories/queryParams"
import LearnPage from "@/app-pages/LearnPage/LearnPage"
import {
  STARTING_SOON_PARAMS,
  prefetchFeaturedCourses,
} from "@/app-pages/LearnPage/queryParams"
import { FeatureFlags, flagFallback } from "@/common/feature_flags"
import { getServerFlags } from "@/common/serverFeatureFlags"
import FlagGate from "@/page-components/FlagGate/FlagGate"

export async function generateMetadata({
  searchParams,
}: AppPageProps<"/learn">): Promise<Metadata> {
  return safeGenerateMetadata(async () => {
    return await getMetadataAsync({
      title: "Free MIT courses",
      description:
        "Study subjects in depth with free MIT courses, from approachable introductions to rigorous academic materials.",
      searchParams,
    })
  })
}

const Page: React.FC<AppPageProps<"/learn">> = async ({ searchParams }) => {
  const queryClient = getQueryClient()
  /**
   * As on Explore: the same value the gate renders with first. Off, the page
   * is not found, so there is nothing to prefetch.
   */
  const enabled = flagFallback(
    FeatureFlags.HomePageRedesign,
    await getServerFlags(),
  )

  if (enabled) {
    await Promise.all([
      prefetchDrawerResource(queryClient, searchParams),
      prefetchFeaturedCourses(queryClient),
      queryClient.prefetchQuery(
        testimonialsQueries.list(FEATURED_TESTIMONIAL_PARAMS),
      ),
      queryClient.prefetchQuery(
        learningResourceQueries.search(STARTING_SOON_PARAMS),
      ),
      queryClient.prefetchQuery(schoolQueries.list()),
    ])
  }

  return (
    <FlagGate flag={FeatureFlags.HomePageRedesign}>
      <HydrationBoundary state={dehydrate(queryClient)}>
        <LearnPage />
      </HydrationBoundary>
    </FlagGate>
  )
}

export default Page
