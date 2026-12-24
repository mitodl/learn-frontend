import { factories, requests, setMockResponse, urls } from "api/test-utils"
import Page from "./page"
import { getServerFlags } from "@/common/serverFeatureFlags"
import { FeatureFlags } from "@/common/feature_flags"

jest.mock("@/common/serverFeatureFlags", () => ({ getServerFlags: jest.fn() }))
const mockGetServerFlags = jest.mocked(getServerFlags)

jest.mock("@/app/getQueryClient", () => {
  const { makeBrowserQueryClient } = jest.requireActual("@/app/getQueryClient")
  return { getQueryClient: () => makeBrowserQueryClient({ maxRetries: 0 }) }
})

const SEARCH_RESPONSE = {
  count: 0,
  next: null,
  previous: null,
  results: [],
  metadata: {
    aggregations: {},
    suggestions: [],
  },
}

beforeEach(() => {
  mockGetServerFlags.mockResolvedValue({})
  setMockResponse.get(
    urls.offerors.list(),
    factories.learningResources.offerors({ count: 0 }),
  )
  setMockResponse.get(expect.stringContaining(urls.search.resources()), {
    ...SEARCH_RESPONSE,
  })
  setMockResponse.get(expect.stringContaining(urls.search.vectorResources()), {
    ...SEARCH_RESPONSE,
  })
})

afterEach(() => {
  delete process.env.NEXT_PUBLIC_DISABLE_HYBRID_SEARCH
})

test("prefetches vector results by default", async () => {
  await Page({
    params: Promise.resolve({}),
    searchParams: Promise.resolve({ q: "test" }),
  })

  expect(requests({ path: urls.search.vectorResources() })).toHaveBeenMade()
  expect(requests({ path: urls.search.resources() })).not.toHaveBeenMade()
})

test("prefetches OpenSearch results when vector_search is disabled", async () => {
  await Page({
    params: Promise.resolve({}),
    searchParams: Promise.resolve({ q: "test", vector_search: "false" }),
  })

  expect(requests({ path: urls.search.resources() })).toHaveBeenMade()
  expect(requests({ path: urls.search.vectorResources() })).not.toHaveBeenMade()
})

test("prefetches OpenSearch results when the env kill switch is set", async () => {
  process.env.NEXT_PUBLIC_DISABLE_HYBRID_SEARCH = "true"

  await Page({
    params: Promise.resolve({}),
    searchParams: Promise.resolve({ q: "test" }),
  })

  expect(requests({ path: urls.search.resources() })).toHaveBeenMade()
  expect(requests({ path: urls.search.vectorResources() })).not.toHaveBeenMade()
})

test("prefetches OpenSearch results when the server's disable-hybrid-search flag is on", async () => {
  mockGetServerFlags.mockResolvedValue({
    [FeatureFlags.DisableHybridSearch]: true,
  })

  await Page({
    params: Promise.resolve({}),
    searchParams: Promise.resolve({ q: "test" }),
  })

  expect(requests({ path: urls.search.resources() })).toHaveBeenMade()
  expect(requests({ path: urls.search.vectorResources() })).not.toHaveBeenMade()
})

test("vector_search=true overrides the env kill switch", async () => {
  process.env.NEXT_PUBLIC_DISABLE_HYBRID_SEARCH = "true"

  await Page({
    params: Promise.resolve({}),
    searchParams: Promise.resolve({ q: "test", vector_search: "true" }),
  })

  expect(requests({ path: urls.search.vectorResources() })).toHaveBeenMade()
  expect(requests({ path: urls.search.resources() })).not.toHaveBeenMade()
})

test("prefetches vector results when vector_search is enabled", async () => {
  await Page({
    params: Promise.resolve({}),
    searchParams: Promise.resolve({
      q: "test",
      vector_search: "true",
      topic: "Physics",
    }),
  })

  const vectorRequests = requests({ path: urls.search.vectorResources() })
  expect(vectorRequests).toHaveBeenMade()
  expect(requests({ path: urls.search.resources() })).not.toHaveBeenMade()

  const { searchParams } = vectorRequests[0]
  expect(searchParams.get("hybrid_search")).toBe("true")
  expect(searchParams.get("q")).toBe("test")
  expect(searchParams.has("topic")).toBe(false)
  expect(searchParams.has("limit")).toBe(false)
  expect(searchParams.has("offset")).toBe(false)
})
