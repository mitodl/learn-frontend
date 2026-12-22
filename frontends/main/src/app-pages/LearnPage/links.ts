import { querifiedSearchUrl } from "@/common/urls"

/** Free courses: what the hero's search and topic pills search within. */
export const FREE_COURSE_PARAMS = {
  resource_type_group: "course",
  free: "true",
}

/** All free courses: where Featured Courses' "Browse all courses" goes. */
export const FREE_COURSES = querifiedSearchUrl(FREE_COURSE_PARAMS)

/**
 * Where Recommended Path's "View learning path" goes. Empty for now: learning
 * path pages are only for editors, so there is no public page to send
 * learners to. The button is hidden while this is empty.
 */
export const RECOMMENDED_PATH_URL: string = ""

/** Starting Soon's courses on the search page, under its "Upcoming" sort. */
export const UPCOMING_COURSES = querifiedSearchUrl({
  ...FREE_COURSE_PARAMS,
  sortby: "upcoming",
})

export const freeCoursesOnTopic = (topic: string) =>
  querifiedSearchUrl({ ...FREE_COURSE_PARAMS, topic })

/** OpenCourseWare: open materials that need no account. */
export const SELF_STUDY_COURSES = querifiedSearchUrl({
  resource_type_group: "course",
  platform: "ocw",
})

/**
 * Free courses that need an account. By platform, not offeror, so the OCW
 * courses hosted on the Open Learning Library are counted here.
 */
export const ONLINE_COURSES = querifiedSearchUrl([
  ["resource_type_group", "course"],
  ["free", "true"],
  ["platform", "mitxonline"],
  ["platform", "oll"],
])
