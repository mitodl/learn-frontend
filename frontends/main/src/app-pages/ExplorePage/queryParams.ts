import type {
  LearningResourcesApiLearningResourcesListRequest,
  PodcastEpisodesApiPodcastEpisodesListRequest,
  VideosApiVideosListRequest,
} from "api"

/**
 * Query params for the Explore page, shared with the route so the server
 * prefetches exactly the queries the sections read. Kept out of the "use
 * client" section files: a server component importing a value from one gets a
 * client reference, not the value.
 *
 * There is one query per resource type. Featured, Watch, Listen and Read fall
 * back to them where their featured list slot has nothing to show (see
 * featuredLists and useExploreResources), each taking the newest items no
 * other section shows. With every slot empty, those are the slices below.
 */

/** The featured row's video, then Watch's four. */
export const VIDEO_SLICES = { featured: [0, 1], watch: [1, 5] } as const

/**
 * The most shorts Watch's shorts player lists: its playing short and the
 * thumbnails it pages through, five at a time.
 */
export const SHORTS_COUNT = 10

/** The items each "How much time do you have?" column shows. */
export const TIME_ITEMS_SHOWN = 2

/**
 * More than the five shown: the newest videos are mostly shorts, which the
 * page leaves out (the home page shows them on their own), and the API can't
 * filter them by category. The shorts among them are the shorts player's
 * fallback.
 */
export const VIDEOS_PARAMS: VideosApiVideosListRequest = {
  limit: 20,
  sortby: "new",
}

/**
 * The featured row's three episodes, then Listen's featured episode and its
 * five "More episodes".
 */
export const EPISODE_SLICES = {
  featured: [0, 3],
  listenFeature: [3, 4],
  more: [4, 9],
} as const

export const PODCAST_EPISODES_PARAMS: PodcastEpisodesApiPodcastEpisodesListRequest =
  {
    limit: EPISODE_SLICES.more[1],
    sortby: "new",
  }

/**
 * The featured row's reading, then Read's three large cards and its row of
 * four. Readings are documents: lecture notes, textbooks, case studies and
 * the like.
 */
export const DOCUMENT_SLICES = {
  featured: [0, 1],
  readTop: [1, 4],
  readBottom: [4, 8],
} as const

export const DOCUMENTS_PARAMS: LearningResourcesApiLearningResourcesListRequest =
  {
    resource_type: ["document"],
    limit: DOCUMENT_SLICES.readBottom[1],
    sortby: "new",
  }
