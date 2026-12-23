import React from "react"
import { factories, setMockResponse, urls } from "api/test-utils"
import { renderWithProviders, screen, within } from "@/test-utils"
import FeaturedSection from "./FeaturedSection"
import useExploreResources from "./useExploreResources"

jest.mock("./useExploreResources")
const mockUseExploreResources = jest.mocked(useExploreResources)

type Featured = ReturnType<typeof useExploreResources>["featured"]

const setup = (featured: Partial<Featured>) => {
  // The cards' bookmark buttons ask who is signed in.
  setMockResponse.get(urls.userMe.get(), { is_authenticated: false })
  setMockResponse.get(urls.userLists.membershipList(), [])
  setMockResponse.get(urls.learningPaths.membershipList(), [])
  mockUseExploreResources.mockReturnValue({
    featured: {
      video: undefined,
      reading: undefined,
      episodes: [],
      videoLoading: false,
      readingLoading: false,
      episodesLoading: false,
      ...featured,
    },
  } as ReturnType<typeof useExploreResources>)
  renderWithProviders(<FeaturedSection />)
}

/** The grid holding Featured's columns. */
const columns = () =>
  screen.getByRole("heading", { name: "Featured" }).nextElementSibling!

describe("FeaturedSection", () => {
  test("shows the video beside the reading and episodes", async () => {
    const video = factories.learningResources.video()
    const reading = factories.learningResources.documentResource()
    setup({ video, reading })

    await screen.findByRole("heading", { name: video.title })
    screen.getByRole("heading", { name: reading.title })
    screen.getByRole("region", { name: "Featured" })
    expect(getComputedStyle(columns()).gridTemplateColumns).toBe(
      "minmax(0, 680fr) minmax(0, 540fr)",
    )
  })

  test("gives the reading and episodes the full width when there is no video", async () => {
    const reading = factories.learningResources.documentResource()
    setup({ reading })

    await screen.findByRole("heading", { name: reading.title })
    expect(columns().children).toHaveLength(1)
    expect(getComputedStyle(columns()).gridTemplateColumns).toBe(
      "minmax(0, 1fr)",
    )
  })

  test("leaves out the episode list when there are no episodes", async () => {
    const reading = factories.learningResources.documentResource()
    setup({ reading })

    await screen.findByRole("heading", { name: reading.title })
    expect(screen.queryByRole("list")).not.toBeInTheDocument()
  })

  test("shows the episodes in a list", async () => {
    const episodes = Array.from({ length: 3 }, () =>
      factories.learningResources.podcastEpisode(),
    )
    setup({ episodes })

    const list = await screen.findByRole("list")
    expect(within(list).getAllByRole("listitem")).toHaveLength(3)
  })

  test("keeps the video's column while the video loads", () => {
    setup({ videoLoading: true })

    expect(columns().children).toHaveLength(2)
  })

  test("is hidden when it has nothing to show", () => {
    setup({})

    expect(
      screen.queryByRole("region", { name: "Featured" }),
    ).not.toBeInTheDocument()
  })
})
