import { useMemo } from "react"
import { useQuery } from "@tanstack/react-query"
import { ResourceTypeEnum } from "api"
import type { LearningResource, VideoResource } from "api"
import { featuredListsQueries } from "api/hooks/featuredLists"
import {
  learningResourceQueries,
  podcastEpisodeQueries,
  videoQueries,
} from "api/hooks/learningResources"
import { VIDEO_SHORT_CATEGORY } from "@/common/constants"
import {
  DOCUMENTS_PARAMS,
  DOCUMENT_SLICES,
  EPISODE_SLICES,
  PODCAST_EPISODES_PARAMS,
  SHORTS_COUNT,
  TIME_ITEMS_SHOWN,
  VIDEOS_PARAMS,
  VIDEO_SLICES,
} from "./queryParams"
import {
  EXPLORE_LISTS_PARAMS,
  EXPLORE_SLUGS,
  EXPLORE_TIME_SLUGS,
  exploreResourceIds,
  exploreResourcesQuery,
  itemsPerSlot,
} from "./featuredLists"

type Slice = readonly [start: number, end: number]

const take = <T>(items: T[] | undefined, [start, end]: Slice): T[] =>
  items?.slice(start, end) ?? []

const size = ([start, end]: Slice) => end - start

const ofType = (items: LearningResource[], type: ResourceTypeEnum) =>
  items.filter((item) => item.resource_type === type)

/** A vertical video short, shown in Watch's shorts player, not as a card. */
const isShort = (item: LearningResource): item is VideoResource =>
  item.resource_type === ResourceTypeEnum.Video &&
  item.resource_category === VIDEO_SHORT_CATEGORY

/** The videos a card can show: lectures and demonstrations, not shorts. */
const lectures = (items: LearningResource[]): LearningResource[] =>
  ofType(items, ResourceTypeEnum.Video).filter((item) => !isShort(item))

/** The items another section doesn't already show. */
const notShown = <T extends { id: number }>(
  items: T[] | undefined,
  shown: (T | undefined)[],
): T[] => {
  const ids = new Set(shown.map((item) => item?.id))
  return items?.filter((item) => !ids.has(item.id)) ?? []
}

/**
 * The items of each Explore slot, in the slot's order: the resources of the
 * learning path an editor chose for it.
 */
const useCuratedItems = () => {
  /**
   * Curation is optional: a failed request leaves its sections on the newest
   * resources, so it doesn't go to the error boundary, as a 400, 401 or 403
   * otherwise would, and isn't retried, which would keep every section on
   * skeletons for seconds.
   */
  const lists = useQuery({
    ...featuredListsQueries.list(EXPLORE_LISTS_PARAMS),
    throwOnError: false,
    retry: false,
  })
  const ids = useMemo(
    () => exploreResourceIds(lists.data?.results ?? []),
    [lists.data],
  )
  const resources = useQuery({
    ...exploreResourcesQuery(ids),
    enabled: ids.length > 0,
    throwOnError: false,
    retry: false,
  })
  const items = useMemo(() => {
    const byId = new Map(
      resources.data?.results.map((resource) => [resource.id, resource]),
    )
    const slot = (slug: string): LearningResource[] =>
      (
        lists.data?.results.find((list) => list.slug === slug)?.resource_ids ??
        []
      )
        .slice(0, itemsPerSlot(slug))
        .map((id) => byId.get(id))
        .filter((resource) => resource !== undefined)
    return {
      featured: slot(EXPLORE_SLUGS.featured),
      watch: slot(EXPLORE_SLUGS.watch),
      listen: slot(EXPLORE_SLUGS.listen),
      read: slot(EXPLORE_SLUGS.read),
      time: {
        twoMinutes: slot(EXPLORE_TIME_SLUGS.twoMinutes),
        twentyMinutes: slot(EXPLORE_TIME_SLUGS.twentyMinutes),
        hour: slot(EXPLORE_TIME_SLUGS.hour),
        weekend: slot(EXPLORE_TIME_SLUGS.weekend),
      },
    }
  }, [lists.data, resources.data])
  return {
    ...items,
    // A failed request counts as an empty slot, so its section falls back.
    isLoading: lists.isLoading || (ids.length > 0 && resources.isLoading),
  }
}

/**
 * The page's resources, each section's share already picked out.
 *
 * Featured, Watch, Listen and Read show their slot's items, keeping only the
 * types each place shows. Where a slot has nothing to show, because it has no
 * path or no item of the right type, the place shows the newest resources
 * instead: the newest that no other section shows, so nothing appears twice.
 * No video card shows a short, curated or not. With every slot empty, that is each section's slice in queryParams.
 * Featured falls back part by part: its video, its reading and its episodes.
 * Watch's slot feeds both of its parts: its regular videos fill the cards and
 * its shorts fill the shorts player, each falling back on its own.
 *
 * Each section's loading flag covers its slot until the slot is known not to
 * be filled, so a curated section never flashes its fallback.
 *
 * "How much time do you have?" shows only its slots: each column, the first
 * items of its path, of any type, and nothing when its slot is empty. The
 * newest resources would not fit a column's length of time.
 */
const useExploreResources = () => {
  const curated = useCuratedItems()
  const videos = useQuery(videoQueries.list(VIDEOS_PARAMS))
  const episodes = useQuery(podcastEpisodeQueries.list(PODCAST_EPISODES_PARAMS))
  const documents = useQuery(learningResourceQueries.list(DOCUMENTS_PARAMS))
  const v = videos.data && lectures(videos.data.results)
  // Shorts have the shorts player.
  const s = videos.data?.results.filter(isShort)
  const e = episodes.data?.results
  const d = documents.data?.results

  // What each curated section shows, which Featured's fallbacks skip.
  const featuredVideo = lectures(curated.featured)[0]
  const featuredReading = ofType(curated.featured, ResourceTypeEnum.Document)[0]
  const featuredEpisodes = take(
    ofType(curated.featured, ResourceTypeEnum.PodcastEpisode),
    [0, size(EPISODE_SLICES.featured)],
  )
  const watchVideos = take(lectures(curated.watch), [
    0,
    size(VIDEO_SLICES.watch),
  ])
  const watchShorts = take(curated.watch.filter(isShort), [0, SHORTS_COUNT])
  const listenCount =
    size(EPISODE_SLICES.listenFeature) + size(EPISODE_SLICES.more)
  const listenEpisodes = take(
    ofType(curated.listen, ResourceTypeEnum.PodcastEpisode),
    [0, listenCount],
  )
  const readTop = size(DOCUMENT_SLICES.readTop)
  const readCount = readTop + size(DOCUMENT_SLICES.readBottom)
  const readDocuments = take(ofType(curated.read, ResourceTypeEnum.Document), [
    0,
    readCount,
  ])

  // Featured's fallbacks skip what curated sections show; the sections' fallbacks
  // skip what Featured shows.
  const shownVideo =
    featuredVideo ??
    take(notShown(v, watchVideos), [0, size(VIDEO_SLICES.featured)])[0]
  const shownReading =
    featuredReading ??
    take(notShown(d, readDocuments), [0, size(DOCUMENT_SLICES.featured)])[0]
  const shownEpisodes = featuredEpisodes.length
    ? featuredEpisodes
    : take(notShown(e, listenEpisodes), [0, size(EPISODE_SLICES.featured)])
  const watch = watchVideos.length
    ? watchVideos
    : take(notShown(v, [shownVideo]), [0, size(VIDEO_SLICES.watch)])
  // Featured shows no shorts, so the newest shorts need not skip it.
  const shorts = watchShorts.length ? watchShorts : take(s, [0, SHORTS_COUNT])
  const listen = listenEpisodes.length
    ? listenEpisodes
    : take(notShown(e, shownEpisodes), [0, listenCount])
  const read = readDocuments.length
    ? readDocuments
    : take(notShown(d, [shownReading]), [0, readCount])

  /** Loading until the slot is in, then until its fallback is, if it needs one. */
  const loading = (hasCurated: boolean, fallbackLoading: boolean) =>
    curated.isLoading || (!hasCurated && fallbackLoading)

  return {
    featured: {
      video: shownVideo,
      reading: shownReading,
      episodes: shownEpisodes,
      videoLoading: loading(!!featuredVideo, videos.isLoading),
      readingLoading: loading(!!featuredReading, documents.isLoading),
      episodesLoading: loading(featuredEpisodes.length > 0, episodes.isLoading),
    },
    watch,
    watchLoading: loading(watchVideos.length > 0, videos.isLoading),
    shorts,
    shortsLoading: loading(watchShorts.length > 0, videos.isLoading),
    listen: {
      feature: listen[0],
      more: listen.slice(1),
      /** Whether an editor chose the episodes, rather than the newest. */
      picked: listenEpisodes.length > 0,
    },
    listenLoading: loading(listenEpisodes.length > 0, episodes.isLoading),
    read: { top: read.slice(0, readTop), bottom: read.slice(readTop) },
    readLoading: loading(readDocuments.length > 0, documents.isLoading),
    time: {
      twoMinutes: take(curated.time.twoMinutes, [0, TIME_ITEMS_SHOWN]),
      twentyMinutes: take(curated.time.twentyMinutes, [0, TIME_ITEMS_SHOWN]),
      hour: take(curated.time.hour, [0, TIME_ITEMS_SHOWN]),
      weekend: take(curated.time.weekend, [0, TIME_ITEMS_SHOWN]),
    },
    timeLoading: curated.isLoading,
  }
}

export default useExploreResources
