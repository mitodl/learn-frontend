import type React from "react"
import { renderWithProviders, screen } from "@/test-utils"
import { setMockResponse, urls } from "api/test-utils"
import { testimonialsQueries } from "api/hooks/testimonials"
import {
  learningResourceQueries,
  schoolQueries,
} from "api/hooks/learningResources"
import { FeatureFlags } from "@/common/feature_flags"
import { getServerFlags } from "@/common/serverFeatureFlags"
import { useFeatureFlag } from "@/common/useFeatureFlag"
import { useFeatureFlagsSettled } from "@/common/useFeatureFlagsSettled"
import { FEATURED_TESTIMONIAL_PARAMS } from "@/page-components/LearnerStories/queryParams"
import { featuredListsQueries } from "api/hooks/featuredLists"
import {
  FEATURED_COURSES_PARAMS,
  STARTING_SOON_PARAMS,
} from "@/app-pages/LearnPage/queryParams"
import Page, { generateMetadata } from "./page"

jest.mock("@/common/useFeatureFlagsSettled", () => ({
  useFeatureFlagsSettled: jest.fn(),
}))
jest.mock("@/common/useFeatureFlag")
jest.mock("@/common/serverFeatureFlags", () => ({ getServerFlags: jest.fn() }))
jest.mock("@/app/getQueryClient", () => {
  const actual = jest.requireActual("@/app/getQueryClient")
  return {
    ...actual,
    getQueryClient: () => actual.makeBrowserQueryClient({ maxRetries: 0 }),
  }
})

const props = { params: Promise.resolve({}), searchParams: Promise.resolve({}) }

/** The query keys the route dehydrates for the client. */
const prefetchedKeys = async () => {
  const element = (await Page(props)) as React.ReactElement<{
    children: React.ReactElement<{
      state: { queries: { queryKey: unknown }[] }
    }>
  }>
  return element.props.children.props.state.queries.map((q) => q.queryKey)
}

describe("learn page.tsx", () => {
  beforeEach(() => {
    jest.mocked(getServerFlags).mockResolvedValue({})
    setMockResponse.get(urls.testimonials.list(FEATURED_TESTIMONIAL_PARAMS), {
      count: 0,
      next: null,
      previous: null,
      results: [],
    })
    setMockResponse.get(urls.search.resources(STARTING_SOON_PARAMS), {
      count: 0,
      next: null,
      previous: null,
      results: [],
      metadata: { aggregations: {}, suggestions: [] },
    })
    setMockResponse.get(urls.featuredLists.list(FEATURED_COURSES_PARAMS), {
      count: 0,
      next: null,
      previous: null,
      results: [],
    })
    setMockResponse.get(urls.schools.list(), {
      count: 0,
      next: null,
      previous: null,
      results: [],
    })
  })

  test("prefetches the page's queries when the redesign is on", async () => {
    jest
      .mocked(getServerFlags)
      .mockResolvedValue({ [FeatureFlags.HomePageRedesign]: true })
    const keys = await prefetchedKeys()
    expect(keys).toContainEqual(
      testimonialsQueries.list(FEATURED_TESTIMONIAL_PARAMS).queryKey,
    )
    expect(keys).toContainEqual(schoolQueries.list().queryKey)
    expect(keys).toContainEqual(
      featuredListsQueries.list(FEATURED_COURSES_PARAMS).queryKey,
    )
    expect(keys).toContainEqual(
      learningResourceQueries.search(STARTING_SOON_PARAMS).queryKey,
    )
  })

  test("prefetches nothing when the redesign is off", async () => {
    jest
      .mocked(getServerFlags)
      .mockResolvedValue({ [FeatureFlags.HomePageRedesign]: false })
    expect(await prefetchedKeys()).toEqual([])
  })

  test("renders the Learn page when the home page redesign is on", async () => {
    jest.mocked(useFeatureFlagsSettled).mockReturnValue(true)
    jest.mocked(useFeatureFlag).mockReturnValue(true)
    setMockResponse.get(urls.userMe.get(), { is_authenticated: false })
    renderWithProviders(await Page(props))
    screen.getByRole("heading", {
      level: 1,
      name: "MIT courses. Free to learn",
    })
  })

  test("sets the title and description metadata", async () => {
    const metadata = await generateMetadata(props)
    expect(String(metadata.title)).toContain("Free MIT courses")
    expect(metadata.description).toBe(
      "Study subjects in depth with free MIT courses, from approachable introductions to rigorous academic materials.",
    )
  })
})
