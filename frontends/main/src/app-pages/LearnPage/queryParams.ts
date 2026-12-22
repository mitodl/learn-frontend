import type { QueryClient } from "@tanstack/react-query"
import type {
  FeaturedList,
  LearningResourcesSearchApiLearningResourcesSearchRetrieveRequest,
} from "api"
import { featuredListsQueries } from "api/hooks/featuredLists"
import { learningResourceQueries } from "api/hooks/learningResources"

/**
 * Query params for the Learn page, shared with the route so the server
 * prefetches exactly the queries the sections read. Kept out of the section
 * files: a server component importing a value from one that uses hooks gets a
 * client reference, not the value.
 */

/** How many courses Starting Soon shows: one beside the countdown, four in a list. */
export const STARTING_SOON_COUNT = 5

/**
 * Free courses, soonest start first. Only courses with a future run have a
 * start date to sort by; the rest follow them, so the section drops them.
 * Asks for more than it shows, in case a start date has passed since the
 * search index was last updated.
 */
export const STARTING_SOON_PARAMS: LearningResourcesSearchApiLearningResourcesSearchRetrieveRequest =
  {
    resource_type_group: ["course"],
    free: true,
    sortby: "upcoming",
    limit: 10,
  }

/** Featured Courses' slot. The home page's Learn card shows the same one. */
export const FEATURED_COURSES_SLUG = "learn"

export const FEATURED_COURSES_PARAMS = { slug: [FEATURED_COURSES_SLUG] }

/** One large card, two beside it, and four in a row below. */
export const FEATURED_COURSES_COUNT = 7

/** The ids of the courses Featured Courses shows, in the slot's order. */
export const featuredCourseIds = (lists: FeaturedList[] = []): number[] =>
  lists
    .find((list) => list.slug === FEATURED_COURSES_SLUG)
    ?.resource_ids.slice(0, FEATURED_COURSES_COUNT) ?? []

/**
 * Server prefetch of Featured Courses' two queries, so it renders with its
 * courses. Best-effort: a failure leaves the browser to fetch them.
 */
export const prefetchFeaturedCourses = async (queryClient: QueryClient) => {
  try {
    const lists = await queryClient.fetchQuery(
      featuredListsQueries.list(FEATURED_COURSES_PARAMS),
    )
    const ids = featuredCourseIds(lists.results)
    if (ids.length) {
      // The query useLearningResourcesBulkList(ids) runs.
      await queryClient.prefetchQuery(
        learningResourceQueries.list({ resource_id: ids }),
      )
    }
  } catch {
    // The section fetches for itself.
  }
}
