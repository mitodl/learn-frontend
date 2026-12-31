import type { LearningResourcesSearchApiLearningResourcesSearchRetrieveRequest as SearchRequest } from "api"
import { querifiedSearchUrl } from "@/common/urls"

/**
 * The featured list slot behind "Why the price is different": an editor's
 * learning path of two courses, the academic one first.
 */
export const PRICE_COMPARISON_SLUG = "earn-price-comparison"
export const PRICE_COMPARISON_LISTS_PARAMS = { slug: [PRICE_COMPARISON_SLUG] }

/**
 * What "All credentials" searches: every course and program that ends in a
 * certificate.
 */
export const CREDENTIAL_SEARCH_PARAMS = {
  certification: ["true"],
  resource_type: ["course", "program"],
}

type CategoryLink = {
  label: string
  /** The search the count comes from, and the search page the link opens. */
  params: Record<string, string | string[]>
}

/** The banner's links, each a search with its count beside it. */
export const CATEGORY_LINKS = {
  academicCourses: {
    label: "Academic courses",
    params: {
      resource_type: "course",
      certification: "true",
      professional: "false",
    },
  },
  micromasters: {
    label: "MicroMasters® programs",
    params: { resource_type: "program", certification_type: "micromasters" },
  },
  professionalCourses: {
    label: "Professional courses",
    params: {
      resource_type: "course",
      certification: "true",
      professional: "true",
    },
  },
  executiveEducation: {
    label: "Executive education",
    params: { offered_by: "see" },
  },
} satisfies Record<string, CategoryLink>

const toList = (value: string | string[]) =>
  Array.isArray(value) ? value : [value]

/** A banner link's params as a search request that counts its results. */
export const countRequest = (link: CategoryLink): SearchRequest => {
  const {
    resource_type: resourceType,
    certification,
    professional,
    ...rest
  } = link.params
  const request: Record<string, unknown> = { limit: 0 }
  if (resourceType) request.resource_type = toList(resourceType)
  if (certification) request.certification = certification === "true"
  if (professional) request.professional = professional === "true"
  for (const [key, value] of Object.entries(rest)) {
    request[key] = toList(value)
  }
  return request as SearchRequest
}

/** A banner link's search page. */
export const categoryHref = (link: CategoryLink) => {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(link.params)) {
    toList(value).forEach((v) => params.append(key, v))
  }
  return querifiedSearchUrl(params)
}

/** How many credentials there are, for "All credentials (295)". */
export const CREDENTIALS_COUNT_REQUEST: SearchRequest = {
  limit: 0,
  certification: true,
  resource_type: ["course", "program"],
}

/** Every credential, on the search page. */
export const ALL_CREDENTIALS_HREF = querifiedSearchUrl(
  new URLSearchParams([
    ["certification", "true"],
    ["resource_type", "course"],
    ["resource_type", "program"],
  ]),
)
