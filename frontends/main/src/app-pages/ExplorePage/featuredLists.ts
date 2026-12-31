import type { QueryClient } from "@tanstack/react-query"
import type { FeaturedList } from "api"
import { learningResourceQueries } from "api/hooks/learningResources"
import {
  featuredListResourceIds,
  prefetchFeaturedLists,
} from "@/common/featuredLists"

/**
 * The featured list slots behind the Explore page's sections. Editors choose
 * each slot's learning path in the Django admin; a section whose slot is empty
 * shows the newest resources instead (see useExploreResources).
 *
 * Kept out of the "use client" section files, like queryParams: the route
 * imports these values.
 */
export const EXPLORE_SLUGS = {
  /** A video, a reading and three podcast episodes. */
  featured: "explore-featured",
  /** Four videos. */
  watch: "explore-watch",
  /** Podcast episodes: one featured, five more. */
  listen: "explore-listen",
  /** Documents: three large cards and four text-only ones. */
  read: "explore-read",
} as const

export const EXPLORE_LISTS_PARAMS = { slug: Object.values(EXPLORE_SLUGS) }

/**
 * The most the learning_resources list endpoint returns in one page
 * (DefaultPagination's max_limit), which bounds the one request for every
 * slot's resources.
 */
const MAX_LIST_LIMIT = 100

/**
 * How many of each slot's items the page fetches: the most that lets every
 * slot fit in one request. Places drop items of the wrong type, so this is
 * well past what any section shows; still, an item further down a path than
 * this is never seen, so an editor keeps a slot's items near the top.
 */
export const MAX_ITEMS_PER_SLOT = Math.floor(
  MAX_LIST_LIMIT / Object.keys(EXPLORE_SLUGS).length,
)

/** The ids behind every slot's items, for the one resource request. */
export const exploreResourceIds = (lists: FeaturedList[]): number[] =>
  featuredListResourceIds(lists, MAX_ITEMS_PER_SLOT)

/**
 * The request for the slots' resources. Passes `limit`: the endpoint's
 * default page of 10 is fewer than the slots can ask for.
 */
export const exploreResourcesQuery = (ids: number[]) =>
  learningResourceQueries.list({ resource_id: ids, limit: ids.length })

/**
 * Server prefetch of the slots and their resources, so curated sections
 * render with their items.
 */
export const prefetchExploreLists = (queryClient: QueryClient) =>
  prefetchFeaturedLists(queryClient, {
    listsParams: EXPLORE_LISTS_PARAMS,
    resourceIds: exploreResourceIds,
    resourcesQuery: exploreResourcesQuery,
  })
