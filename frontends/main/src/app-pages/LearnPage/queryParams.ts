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
 * Asks for more than it shows: the index sets a start date only when a course
 * is loaded, so dates that have since passed sort first and are dropped too.
 */
export const STARTING_SOON_PARAMS: LearningResourcesSearchApiLearningResourcesSearchRetrieveRequest =
  {
    resource_type_group: ["course"],
    free: true,
    sortby: "upcoming",
    limit: 30,
  }

/** Featured Courses' slot. The home page's Learn card shows the same one. */
export const FEATURED_COURSES_SLUG = "learn"

/** Recommended Path's slot. */
export const RECOMMENDED_PATH_SLUG = "learn-recommended-path"

/** Both of the page's featured list slots, in one request. */
export const LEARN_LISTS_PARAMS = {
  slug: [FEATURED_COURSES_SLUG, RECOMMENDED_PATH_SLUG],
}

/** One large card, two beside it, and four in a row below. */
export const FEATURED_COURSES_COUNT = 7

/**
 * shortcut: the courses come from the list endpoint's default page of 10, so
 * a longer path shows its first 10. Pass a limit if paths grow past that.
 */
export const RECOMMENDED_PATH_COUNT = 10

const slotIds = (lists: FeaturedList[], slug: string, count: number) =>
  lists.find((list) => list.slug === slug)?.resource_ids.slice(0, count) ?? []

/** The ids of the courses Featured Courses shows, in the slot's order. */
export const featuredCourseIds = (lists: FeaturedList[] = []): number[] =>
  slotIds(lists, FEATURED_COURSES_SLUG, FEATURED_COURSES_COUNT)

/** The ids of the recommended path's courses, in the path's order. */
export const recommendedPathIds = (lists: FeaturedList[] = []): number[] =>
  slotIds(lists, RECOMMENDED_PATH_SLUG, RECOMMENDED_PATH_COUNT)

/**
 * Server prefetch of the slots and each one's courses, so Featured Courses
 * and Recommended Path render with them. Best-effort: a failure leaves the
 * browser to fetch them.
 */
export const prefetchLearnLists = async (queryClient: QueryClient) => {
  try {
    const lists = await queryClient.fetchQuery(
      featuredListsQueries.list(LEARN_LISTS_PARAMS),
    )
    await Promise.all(
      [featuredCourseIds(lists.results), recommendedPathIds(lists.results)]
        .filter((ids) => ids.length)
        // The query useLearningResourcesBulkList(ids) runs.
        .map((ids) =>
          queryClient.prefetchQuery(
            learningResourceQueries.list({ resource_id: ids }),
          ),
        ),
    )
  } catch {
    // The sections fetch for themselves.
  }
}
