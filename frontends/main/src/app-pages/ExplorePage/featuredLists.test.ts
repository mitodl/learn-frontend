import { QueryClient } from "@tanstack/react-query"
import type { FeaturedList } from "api"
import { factories, makeRequest, setMockResponse, urls } from "api/test-utils"
import { featuredListsQueries } from "api/hooks/featuredLists"
import {
  EXPLORE_LISTS_PARAMS,
  EXPLORE_SLUGS,
  EXPLORE_TIME_SLUGS,
  MAX_ITEMS_PER_SLOT,
  TIME_ITEMS_PER_SLOT,
  exploreResourceIds,
  exploreResourcesQuery,
  prefetchExploreLists,
} from "./featuredLists"

const featuredList = (slug: string, resourceIds: number[]): FeaturedList => ({
  slug,
  resource_list_id: 100,
  title: `Featured ${slug}`,
  description: "",
  resource_ids: resourceIds,
})

const page = <T>(results: T[]) => ({
  count: results.length,
  next: null,
  previous: null,
  results,
})

const makeQueryClient = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } })

describe("exploreResourceIds", () => {
  test("merges every slot's ids, without repeats, in ascending order", () => {
    const ids = exploreResourceIds([
      featuredList(EXPLORE_SLUGS.featured, [30, 10, 20]),
      featuredList(EXPLORE_SLUGS.listen, [20, 40]),
      featuredList(EXPLORE_SLUGS.read, [5]),
    ])
    expect(ids).toEqual([5, 10, 20, 30, 40])
  })

  test("takes at most MAX_ITEMS_PER_SLOT ids from each slot", () => {
    const long = Array.from({ length: MAX_ITEMS_PER_SLOT + 5 }, (_, i) => i + 1)
    const ids = exploreResourceIds([featuredList(EXPLORE_SLUGS.read, long)])
    expect(ids).toEqual(long.slice(0, MAX_ITEMS_PER_SLOT))
  })

  test("takes at most TIME_ITEMS_PER_SLOT ids from each time slot", () => {
    const long = Array.from({ length: 10 }, (_, i) => i + 1)
    const ids = exploreResourceIds([
      featuredList(EXPLORE_TIME_SLUGS.hour, long),
    ])
    expect(ids).toEqual(long.slice(0, TIME_ITEMS_PER_SLOT))
  })

  test("is empty when no slot has items", () => {
    expect(
      exploreResourceIds([featuredList(EXPLORE_SLUGS.featured, [])]),
    ).toEqual([])
    expect(exploreResourceIds([])).toEqual([])
  })
})

test("every slot's items fit in one page of the list endpoint", () => {
  expect(
    MAX_ITEMS_PER_SLOT * Object.keys(EXPLORE_SLUGS).length +
      TIME_ITEMS_PER_SLOT * Object.keys(EXPLORE_TIME_SLUGS).length,
  ).toBeLessThanOrEqual(100)
})

test("asks for the section slots and the time slots", () => {
  expect(EXPLORE_LISTS_PARAMS.slug).toEqual([
    "explore-featured",
    "explore-watch",
    "explore-listen",
    "explore-read",
    "explore-time-2-minutes",
    "explore-time-20-minutes",
    "explore-time-hour",
    "explore-time-weekend",
  ])
})

describe("prefetchExploreLists", () => {
  test("prefetches the slots and, in one request, their resources", async () => {
    const resources = [
      factories.learningResources.video(),
      factories.learningResources.podcastEpisode(),
    ]
    const lists = page([
      featuredList(EXPLORE_SLUGS.featured, [resources[0].id]),
      featuredList(EXPLORE_SLUGS.listen, [resources[1].id]),
    ])
    const ids = exploreResourceIds(lists.results)
    setMockResponse.get(urls.featuredLists.list(EXPLORE_LISTS_PARAMS), lists)
    // The request asks for every id: past the endpoint's default page of 10.
    setMockResponse.get(
      urls.learningResources.list({ resource_id: ids, limit: ids.length }),
      page(resources),
    )
    const queryClient = makeQueryClient()

    await prefetchExploreLists(queryClient)

    expect(
      queryClient.getQueryData(
        featuredListsQueries.list(EXPLORE_LISTS_PARAMS).queryKey,
      ),
    ).toEqual(lists)
    expect(
      queryClient.getQueryData(exploreResourcesQuery(ids).queryKey),
    ).toEqual(page(resources))
  })

  test("requests no resources when every slot is empty", async () => {
    setMockResponse.get(
      urls.featuredLists.list(EXPLORE_LISTS_PARAMS),
      page([featuredList(EXPLORE_SLUGS.featured, [])]),
    )
    const queryClient = makeQueryClient()

    await prefetchExploreLists(queryClient)

    expect(makeRequest).toHaveBeenCalledTimes(1)
  })

  test("resolves when the slots can't be fetched", async () => {
    setMockResponse.get(urls.featuredLists.list(EXPLORE_LISTS_PARAMS), null, {
      code: 500,
    })
    const queryClient = makeQueryClient()

    await expect(prefetchExploreLists(queryClient)).resolves.toBeUndefined()
    expect(makeRequest).toHaveBeenCalledTimes(1)
  })
})
