import type { LearningResourcesSearchApiLearningResourcesSearchRetrieveRequest } from "api"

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
