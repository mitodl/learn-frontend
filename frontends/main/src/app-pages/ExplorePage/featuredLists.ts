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
  /** Four videos for the cards; its shorts go to the shorts player. */
  watch: "explore-watch",
  /** Podcast episodes: one featured, five more. */
  listen: "explore-listen",
  /** Documents: three large cards and four text-only ones. */
  read: "explore-read",
} as const

/**
 * The slots behind the "How much time do you have?" columns, in column order.
 * Each column shows its path's first items, of any type.
 */
export const EXPLORE_TIME_SLUGS = {
  twoMinutes: "explore-time-2-minutes",
  twentyMinutes: "explore-time-20-minutes",
  hour: "explore-time-hour",
  weekend: "explore-time-weekend",
} as const

export const EXPLORE_LISTS_PARAMS = {
  slug: [...Object.values(EXPLORE_SLUGS), ...Object.values(EXPLORE_TIME_SLUGS)],
}

/**
 * The most the learning_resources list endpoint returns in one page
 * (DefaultPagination's max_limit), which bounds the one request for every
 * slot's resources.
 */
const MAX_LIST_LIMIT = 100

/**
 * How many of each time slot's items the page fetches: a column shows two,
 * and two more stand in for any the request doesn't return.
 */
export const TIME_ITEMS_PER_SLOT = 4

/**
 * How many of each section slot's items the page fetches: what the time
 * slots leave of one request, shared out. Places drop items of the wrong
 * type, so this is well past what any section shows; still, an item further
 * down a path than this is never seen, so an editor keeps a slot's items
 * near the top.
 */
export const MAX_ITEMS_PER_SLOT = Math.floor(
  (MAX_LIST_LIMIT -
    TIME_ITEMS_PER_SLOT * Object.keys(EXPLORE_TIME_SLUGS).length) /
    Object.keys(EXPLORE_SLUGS).length,
)

const TIME_SLUG_SET = new Set<string>(Object.values(EXPLORE_TIME_SLUGS))

/** How many of a slot's items the page fetches and looks at. */
export const itemsPerSlot = (slug: string): number =>
  TIME_SLUG_SET.has(slug) ? TIME_ITEMS_PER_SLOT : MAX_ITEMS_PER_SLOT

/** The ids behind every slot's items, for the one resource request. */
export const exploreResourceIds = (lists: FeaturedList[]): number[] =>
  featuredListResourceIds(lists, (list) => itemsPerSlot(list.slug))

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
