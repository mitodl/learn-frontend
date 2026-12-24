import React from "react"
import { renderWithProviders, screen, within } from "@/test-utils"
import { factories } from "api/test-utils"
import FeaturedSection from "./FeaturedSection"
import useExploreResources from "./useExploreResources"
import { exploreResources, skeletons } from "./exploreTestUtils"

jest.mock("./useExploreResources")
jest.mock("@/page-components/ResourceCard/ResourceCard", () => ({
  ...jest.requireActual("@/page-components/ResourceCard/ResourceCard"),
  useResourceCard: () =>
    jest.requireActual("./exploreTestUtils").resourceCardStub(),
}))
const mockUseExploreResources = jest.mocked(useExploreResources)

type Featured = ReturnType<typeof useExploreResources>["featured"]

const setup = (featured: Partial<Featured>) => {
  mockUseExploreResources.mockReturnValue(exploreResources({ featured }))
  renderWithProviders(<FeaturedSection />)
}

/** The grid holding Featured's columns. */
const columns = () =>
  screen.getByRole("heading", { name: "Featured" }).nextElementSibling!

const lr = factories.learningResources

describe("FeaturedSection", () => {
  test("shows the video beside the reading and episodes", () => {
    const video = lr.video()
    const reading = lr.documentResource()
    const episodes = [lr.podcastEpisode(), lr.podcastEpisode()]
    setup({ video, reading, episodes })

    const section = screen.getByRole("region", { name: "Featured" })
    for (const resource of [video, reading]) {
      expect(
        within(section).getByRole("heading", {
          level: 3,
          name: resource.title,
        }),
      ).toBeInTheDocument()
    }
    const list = within(section).getByRole("list")
    episodes.forEach((episode) => {
      expect(
        within(list).getByRole("link", { name: episode.title }),
      ).toHaveAttribute("href", episode.learn_url)
    })
    expect(getComputedStyle(columns()).gridTemplateColumns).toBe(
      "minmax(0, 680fr) minmax(0, 540fr)",
    )
  })

  test("gives the reading and episodes the full width when there is no video", () => {
    const reading = lr.documentResource()
    const episode = lr.podcastEpisode()
    setup({ reading, episodes: [episode] })

    expect(
      screen.getByRole("heading", { level: 3, name: reading.title }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole("link", { name: episode.title }),
    ).toBeInTheDocument()
    expect(columns().children).toHaveLength(1)
    expect(getComputedStyle(columns()).gridTemplateColumns).toBe(
      "minmax(0, 1fr)",
    )
  })

  test("leaves out the episode list when there are no episodes", () => {
    setup({ video: lr.video(), reading: lr.documentResource() })
    expect(screen.queryByRole("list")).not.toBeInTheDocument()
  })

  test("shows the episodes in a list", () => {
    setup({ episodes: [lr.podcastEpisode(), lr.podcastEpisode()] })
    expect(
      within(screen.getByRole("list")).getAllByRole("listitem"),
    ).toHaveLength(2)
  })

  test("keeps the video's column while the video loads", () => {
    setup({ videoLoading: true })
    expect(columns().children).toHaveLength(2)
  })

  test("shows placeholders, not nothing, while loading", () => {
    setup({ videoLoading: true, readingLoading: true, episodesLoading: true })

    expect(screen.getByRole("region", { name: "Featured" })).toBeInTheDocument()
    expect(skeletons().length).toBeGreaterThan(0)
    expect(screen.queryByRole("link")).not.toBeInTheDocument()
  })

  test("is hidden when it has nothing to show", () => {
    setup({})
    expect(
      screen.queryByRole("region", { name: "Featured" }),
    ).not.toBeInTheDocument()
  })
})
