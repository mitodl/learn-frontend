import type { LearningResource } from "api"

/** A course's own number, such as "6.100L": its primary listing's. */
export const courseNumber = (
  resource: LearningResource,
): string | undefined => {
  if (resource.resource_type !== "course") return undefined
  const numbers = resource.course.course_numbers ?? []
  const primary = numbers.find((n) => n.listing_type === "primary")
  return (primary ?? numbers[0])?.value || undefined
}

const names = (items: { name: string }[] | undefined) =>
  (items ?? []).map((item) => item.name).join(", ")

/**
 * How long a course runs, how it's delivered and its pace, on one line:
 * "4 weeks · Online · Instructor-paced". Empty when it says none of them.
 */
export const courseFactsLine = (resource: LearningResource): string =>
  [
    "duration" in resource ? resource.duration : "",
    names(resource.delivery),
    names(resource.pace),
  ]
    .filter(Boolean)
    .join(" · ")
