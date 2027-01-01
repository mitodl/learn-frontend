import React from "react"
import { QueryClientProvider } from "@tanstack/react-query"
import type { FeaturedList, LearningResource } from "api"
import { factories, makeRequest, setMockResponse, urls } from "api/test-utils"
import { renderHook, waitFor } from "@/test-utils"
import { makeBrowserQueryClient } from "@/app/getQueryClient"
import { videoQueries } from "api/hooks/learningResources"
import { VIDEO_SHORT_CATEGORY } from "@/common/constants"
import {
  EXPLORE_LISTS_PARAMS,
  EXPLORE_SLUGS,
  EXPLORE_TIME_SLUGS,
  exploreResourceIds,
} from "./featuredLists"
import {
  DOCUMENTS_PARAMS,
  PODCAST_EPISODES_PARAMS,
  VIDEOS_PARAMS,
} from "./queryParams"
import useExploreResources from "./useExploreResources"

const lr = factories.learningResources

const page = <T,>(results: T[]) => ({
  count: results.length,
  next: null,
  previous: null,
  results,
})

const featuredList = (slug: string, resourceIds: number[]): FeaturedList => ({
  slug,
  resource_list_id: 100,
  title: `Featured ${slug}`,
  description: "",
  resource_ids: resourceIds,
})

/** The newest resources of each type, which sections fall back to. */
const makeNewest = () => ({
  videos: Array.from({ length: 6 }, () => lr.video()),
  episodes: Array.from({ length: 9 }, () => lr.podcastEpisode()),
  documents: Array.from({ length: 8 }, () => lr.documentResource()),
})

const SLUGS = { ...EXPLORE_SLUGS, ...EXPLORE_TIME_SLUGS }

type Slots = Partial<Record<keyof typeof SLUGS, LearningResource[]>>

const setupApis = ({
  slots = {} as Slots,
  newest = makeNewest(),
  /** A failed featured lists request's status. */
  listsFail = undefined as number | undefined,
  /** A failed slot resources request's status. */
  resourcesFail = undefined as number | undefined,
  /** The featured lists response, when it resolves later. */
  listsResponse = undefined as Promise<unknown> | undefined,
} = {}) => {
  const lists = Object.entries(slots).map(([key, items]) =>
    featuredList(
      SLUGS[key as keyof typeof SLUGS],
      items.map((item) => item.id),
    ),
  )
  if (listsFail) {
    setMockResponse.get(urls.featuredLists.list(EXPLORE_LISTS_PARAMS), null, {
      code: listsFail,
    })
  } else {
    setMockResponse.get(
      urls.featuredLists.list(EXPLORE_LISTS_PARAMS),
      listsResponse ?? page(lists),
    )
  }
  const ids = exploreResourceIds(lists)
  if (ids.length) {
    const byId = new Map(
      Object.values(slots)
        .flat()
        .map((item) => [item.id, item]),
    )
    // Reversed: the sections keep each path's order, not the response's.
    setMockResponse.get(
      urls.learningResources.list({ resource_id: ids, limit: ids.length }),
      resourcesFail ? null : page([...byId.values()].reverse()),
      { code: resourcesFail ?? 200 },
    )
  }
  setMockResponse.get(urls.videos.list(VIDEOS_PARAMS), page(newest.videos))
  setMockResponse.get(
    urls.podcastEpisodes.list(PODCAST_EPISODES_PARAMS),
    page(newest.episodes),
  )
  setMockResponse.get(
    urls.learningResources.list(DOCUMENTS_PARAMS),
    page(newest.documents),
  )
  return newest
}

type Resources = ReturnType<typeof useExploreResources>

/** Every section's loading flag, in page order. */
const loadingFlags = ({
  featured,
  watchLoading,
  shortsLoading,
  listenLoading,
  readLoading,
  timeLoading,
}: Resources) => [
  featured.videoLoading,
  featured.readingLoading,
  featured.episodesLoading,
  watchLoading,
  shortsLoading,
  listenLoading,
  readLoading,
  timeLoading,
]

const renderExploreResources = (
  client = makeBrowserQueryClient({ maxRetries: 0 }),
) => {
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return renderHook(() => useExploreResources(), { wrapper })
}

const loadExploreResources = async (
  client?: ReturnType<typeof makeBrowserQueryClient>,
) => {
  const { result } = renderExploreResources(client)
  await waitFor(() => {
    expect(loadingFlags(result.current)).toEqual(Array(8).fill(false))
  })
  return result.current
}

const short = () => lr.video({ resource_category: VIDEO_SHORT_CATEGORY })

describe("useExploreResources", () => {
  test("each time column shows its slot's first two items, of any type, in path order", async () => {
    const quick = [lr.video(), lr.podcastEpisode(), lr.video()]
    const weekend = [lr.documentResource(), lr.course()]
    setupApis({ slots: { twoMinutes: quick, weekend } })

    const { time } = await loadExploreResources()

    expect(time.twoMinutes).toEqual(quick.slice(0, 2))
    expect(time.weekend).toEqual(weekend)
    // An empty slot shows nothing: the newest resources don't fill it.
    expect(time.twentyMinutes).toEqual([])
    expect(time.hour).toEqual([])
  })

  test("time columns are empty when no slot is filled", async () => {
    setupApis()

    const { time } = await loadExploreResources()

    expect(time).toEqual({
      twoMinutes: [],
      twentyMinutes: [],
      hour: [],
      weekend: [],
    })
  })

  test("shows the newest resources when no slot is filled", async () => {
    const newest = setupApis()
    const { videos, episodes, documents } = newest

    const resources = await loadExploreResources()

    expect(resources.featured.video).toEqual(videos[0])
    expect(resources.featured.reading).toEqual(documents[0])
    expect(resources.featured.episodes).toEqual(episodes.slice(0, 3))
    expect(resources.watch).toEqual(videos.slice(1, 5))
    expect(resources.listen.feature).toEqual(episodes[3])
    expect(resources.listen.more).toEqual(episodes.slice(4, 9))
    expect(resources.listen.picked).toBe(false)
    expect(resources.read.top).toEqual(documents.slice(1, 4))
    expect(resources.read.bottom).toEqual(documents.slice(4, 8))
    // No slot has items, so their resources aren't requested.
    expect(makeRequest).not.toHaveBeenCalledWith(
      expect.objectContaining({ url: expect.stringContaining("resource_id=") }),
    )
  })

  test("Featured shows its slot's first video, first document and first three episodes", async () => {
    const episodes = Array.from({ length: 4 }, () => lr.podcastEpisode())
    const video = lr.video()
    const reading = lr.documentResource()
    setupApis({
      slots: {
        featured: [episodes[0], reading, video, episodes[1], lr.video()]
          .concat(episodes.slice(2))
          .concat([lr.documentResource()]),
      },
    })

    const { featured } = await loadExploreResources()

    expect(featured.video).toEqual(video)
    expect(featured.reading).toEqual(reading)
    expect(featured.episodes).toEqual(episodes.slice(0, 3))
  })

  test("Watch starts at the newest video and leaves out a curated featured video", async () => {
    const newest = makeNewest()
    const curated = newest.videos[2]
    setupApis({ slots: { featured: [curated] }, newest })

    const { featured, watch } = await loadExploreResources()

    expect(featured.video).toEqual(curated)
    expect(watch).toEqual(
      newest.videos.filter((video) => video !== curated).slice(0, 4),
    )
  })

  test("Watch shows its slot's first four videos in path order, leaving out other types", async () => {
    const videos = Array.from({ length: 5 }, () => lr.video())
    setupApis({
      slots: { watch: [videos[0], lr.podcastEpisode(), ...videos.slice(1)] },
    })

    const { watch } = await loadExploreResources()

    expect(watch).toEqual(videos.slice(0, 4))
  })

  test("Featured's newest video skips the videos a curated Watch shows", async () => {
    const newest = makeNewest()
    setupApis({
      slots: { watch: [newest.videos[1], newest.videos[0]] },
      newest,
    })

    const { featured, watch } = await loadExploreResources()

    expect(watch).toEqual([newest.videos[1], newest.videos[0]])
    expect(featured.video).toEqual(newest.videos[2])
  })

  test("Featured falls back part by part", async () => {
    const episodes = Array.from({ length: 3 }, () => lr.podcastEpisode())
    const newest = setupApis({ slots: { featured: episodes } })

    const { featured, watch } = await loadExploreResources()

    expect(featured.episodes).toEqual(episodes)
    expect(featured.video).toEqual(newest.videos[0])
    expect(featured.reading).toEqual(newest.documents[0])
    expect(watch).toEqual(newest.videos.slice(1, 5))
  })

  test("Listen shows its slot's episodes in path order, leaving out other types", async () => {
    const episodes = Array.from({ length: 7 }, () => lr.podcastEpisode())
    setupApis({
      slots: { listen: [episodes[0], lr.video(), ...episodes.slice(1)] },
    })

    const { listen } = await loadExploreResources()

    expect(listen.feature).toEqual(episodes[0])
    expect(listen.more).toEqual(episodes.slice(1, 6))
    expect(listen.picked).toBe(true)
  })

  test("Read shows its slot's documents, three then four, leaving out other types", async () => {
    const documents = Array.from({ length: 8 }, () => lr.documentResource())
    setupApis({
      slots: { read: [lr.podcastEpisode(), ...documents] },
    })

    const { read } = await loadExploreResources()

    expect(read.top).toEqual(documents.slice(0, 3))
    expect(read.bottom).toEqual(documents.slice(3, 7))
  })

  test("a slot with nothing of the type its section shows falls back", async () => {
    const newest = setupApis({
      slots: { listen: [lr.video()], read: [lr.podcastEpisode()] },
    })

    const { listen, read } = await loadExploreResources()

    expect(listen.feature).toEqual(newest.episodes[3])
    expect(listen.more).toEqual(newest.episodes.slice(4, 9))
    expect(listen.picked).toBe(false)
    expect(read.top).toEqual(newest.documents.slice(1, 4))
  })

  test("leaves video shorts out of Featured and Watch", async () => {
    const newest = makeNewest()
    newest.videos = [short(), ...newest.videos.slice(0, 3), short()].concat(
      newest.videos.slice(3),
    )
    setupApis({ newest })

    const { featured, watch, shorts } = await loadExploreResources()

    const lectures = newest.videos.filter(
      (video) => video.resource_category !== VIDEO_SHORT_CATEGORY,
    )
    expect(featured.video).toEqual(lectures[0])
    expect(watch).toEqual(lectures.slice(1, 5))
    // With the Watch slot empty, the newest shorts go to the shorts player.
    expect(shorts).toEqual([newest.videos[0], newest.videos[4]])
  })

  test("Watch's slot sends its shorts to the shorts player and its other videos to the cards, each in path order", async () => {
    const short = () => lr.video({ resource_category: VIDEO_SHORT_CATEGORY })
    const lectures = Array.from({ length: 4 }, () => lr.video())
    const shortsInPath = [short(), short(), short()]
    const newest = makeNewest()
    newest.videos = [short(), ...newest.videos]
    setupApis({
      slots: {
        watch: [
          shortsInPath[0],
          lectures[0],
          shortsInPath[1],
          ...lectures.slice(1),
          shortsInPath[2],
        ],
      },
      newest,
    })

    const { watch, shorts } = await loadExploreResources()

    expect(watch).toEqual(lectures)
    expect(shorts).toEqual(shortsInPath)
  })

  test("the shorts player falls back to the newest shorts when Watch's slot has none", async () => {
    const short = () => lr.video({ resource_category: VIDEO_SHORT_CATEGORY })
    const lectures = Array.from({ length: 4 }, () => lr.video())
    const newest = makeNewest()
    const newestShorts = [short(), short()]
    newest.videos = [newestShorts[0], ...newest.videos, newestShorts[1]]
    setupApis({ slots: { watch: lectures }, newest })

    const { watch, shorts } = await loadExploreResources()

    expect(watch).toEqual(lectures)
    expect(shorts).toEqual(newestShorts)
  })

  test("leaves curated video shorts out of Featured and Watch", async () => {
    const lecture = lr.video()
    const newest = setupApis({
      slots: { featured: [short(), lecture], watch: [short(), short()] },
    })

    const { featured, watch } = await loadExploreResources()

    expect(featured.video).toEqual(lecture)
    // Watch's slot has only shorts, so it falls back.
    expect(watch).toEqual(newest.videos.slice(0, 4))
  })

  test.each([500, 403])(
    "falls back to the newest resources when the slot resources request fails with %i",
    async (status) => {
      const newest = setupApis({
        slots: {
          featured: [lr.video()],
          listen: [lr.podcastEpisode()],
          read: [lr.documentResource()],
        },
        resourcesFail: status,
      })

      const { featured, listen, read } = await loadExploreResources()

      expect(featured.video).toEqual(newest.videos[0])
      expect(listen.feature).toEqual(newest.episodes[3])
      expect(read.top).toEqual(newest.documents.slice(1, 4))
    },
  )

  test("doesn't retry a failed slots request, so the fallbacks show at once", async () => {
    // The browser client's own retries, which wait 1s, 2s and 4s.
    const newest = setupApis({ listsFail: 500 })

    const { featured } = await loadExploreResources(makeBrowserQueryClient())

    expect(featured.video).toEqual(newest.videos[0])
    const listsCalls = jest
      .mocked(makeRequest)
      .mock.calls.filter(([{ url }]) => url.includes("featured_lists"))
    expect(listsCalls).toHaveLength(1)
  })

  test("keeps every section loading until the slots are in", async () => {
    let resolveLists: (value: unknown) => void = () => {}
    const listsResponse = new Promise((resolve) => {
      resolveLists = resolve
    })
    const video = lr.video()
    setupApis({ listsResponse })
    // The slot resources the lists will ask for, once they're in.
    setMockResponse.get(
      urls.learningResources.list({ resource_id: [video.id], limit: 1 }),
      page([video]),
    )
    const client = makeBrowserQueryClient({ maxRetries: 0 })
    const { result } = renderExploreResources(client)

    // The newest resources are in, but the slots aren't.
    await waitFor(() => {
      expect(
        client.getQueryState(videoQueries.list(VIDEOS_PARAMS).queryKey)?.status,
      ).toBe("success")
    })
    expect(loadingFlags(result.current)).toEqual(Array(8).fill(true))

    resolveLists(page([featuredList(EXPLORE_SLUGS.featured, [video.id])]))
    await waitFor(() => {
      expect(loadingFlags(result.current)).toEqual(Array(8).fill(false))
    })
    expect(result.current.featured.video).toEqual(video)
  })

  test("the newest shorts still fill the player when the Featured slot has a short", async () => {
    const newest = makeNewest()
    const newestShorts = [short(), short(), short()]
    newest.videos = [...newestShorts, ...newest.videos]
    setupApis({ slots: { featured: [newestShorts[1]] }, newest })

    const { featured, shorts } = await loadExploreResources()

    // Featured shows no shorts, so it falls back to the newest lecture.
    expect(featured.video).toEqual(newest.videos[3])
    expect(shorts).toEqual(newestShorts)
  })

  test("the shorts player is empty when there are no shorts at all", async () => {
    setupApis()

    const { shorts } = await loadExploreResources()

    expect(shorts).toEqual([])
  })

  test.each([500, 403])(
    "falls back to the newest resources when the slots request fails with %i",
    async (status) => {
      const newest = setupApis({ listsFail: status })

      const { featured, listen, read } = await loadExploreResources()

      expect(featured.video).toEqual(newest.videos[0])
      expect(listen.feature).toEqual(newest.episodes[3])
      expect(read.top).toEqual(newest.documents.slice(1, 4))
    },
  )

  test("Listen's newest episodes skip the episodes a curated Featured shows", async () => {
    const newest = makeNewest()
    const curated = [newest.episodes[0], newest.episodes[2], newest.episodes[4]]
    setupApis({ slots: { featured: curated }, newest })

    const { featured, listen } = await loadExploreResources()

    expect(featured.episodes).toEqual(curated)
    const rest = newest.episodes.filter((episode) => !curated.includes(episode))
    expect(listen.feature).toEqual(rest[0])
    expect(listen.more).toEqual(rest.slice(1, 6))
  })

  test("Featured's newest reading skips the documents a curated Read shows", async () => {
    const newest = makeNewest()
    const curated = [newest.documents[0], newest.documents[1]]
    setupApis({ slots: { read: curated }, newest })

    const { featured, read } = await loadExploreResources()

    expect(read.top).toEqual(curated)
    expect(featured.reading).toEqual(newest.documents[2])
  })

  test("Featured's newest episodes skip the episodes a curated Listen shows", async () => {
    const newest = makeNewest()
    const curated = [newest.episodes[1], newest.episodes[0]]
    setupApis({ slots: { listen: curated }, newest })

    const { featured, listen } = await loadExploreResources()

    expect(listen.feature).toEqual(curated[0])
    expect(featured.episodes).toEqual(newest.episodes.slice(2, 5))
  })
})
