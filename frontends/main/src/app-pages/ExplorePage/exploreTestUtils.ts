import type useExploreResources from "./useExploreResources"

type ExploreResources = ReturnType<typeof useExploreResources>
type Featured = ExploreResources["featured"]
type Listen = ExploreResources["listen"]

/**
 * The hook's type says these single items are always there, but they are
 * undefined when there is nothing to show, which is what the sections check.
 * Featured's and Listen's parts merge into their defaults.
 */
type Overrides = Omit<Partial<ExploreResources>, "featured" | "listen"> & {
  featured?: Partial<Featured>
  listen?: Omit<Listen, "feature" | "picked"> & {
    feature?: Listen["feature"]
    picked?: boolean
  }
}

/**
 * What useExploreResources returns, loaded and empty, with the given parts
 * replaced. For tests that render a section without the API.
 */
const exploreResources = ({
  featured,
  listen,
  ...overrides
}: Overrides = {}): ExploreResources =>
  ({
    featured: {
      video: undefined,
      reading: undefined,
      episodes: [],
      videoLoading: false,
      readingLoading: false,
      episodesLoading: false,
      ...featured,
    },
    watch: [],
    watchLoading: false,
    shorts: [],
    shortsLoading: false,
    listen: { feature: undefined, more: [], picked: false, ...listen },
    listenLoading: false,
    read: { top: [], bottom: [] },
    readLoading: false,
    time: { twoMinutes: [], twentyMinutes: [], hour: [], weekend: [] },
    timeLoading: false,
    ...overrides,
  }) as ExploreResources

/** A stand-in for useResourceCard, which would ask the API for the user. */
const resourceCardStub = () => ({
  onClick: jest.fn(),
  anchorEl: null,
  handleClosePopover: jest.fn(),
  handleAddToLearningPathClick: null,
  handleAddToUserListClick: null,
  inUserList: false,
  inLearningPath: false,
})

const skeletons = () => document.querySelectorAll(".MuiSkeleton-root")

export { exploreResources, resourceCardStub, skeletons }
