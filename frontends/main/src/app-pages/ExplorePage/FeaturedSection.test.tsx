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

const lr = factories.learningResources

/** The grid holding Featured's columns. */
const columns = () =>
  screen.getByRole("heading", { name: "Featured" }).nextElementSibling!

describe("FeaturedSection", () => {
  test("shows the video, the reading and the episodes under a hidden heading", () => {
    const video = lr.video()
    const reading = lr.documentResource()
    const episodes = [lr.podcastEpisode(), lr.podcastEpisode()]
    mockUseExploreResources.mockReturnValue(
      exploreResources({ featured: { video, reading, episodes } }),
    )
    renderWithProviders(<FeaturedSection />)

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

  test("leaves out the episode list when there are no episodes", () => {
    mockUseExploreResources.mockReturnValue(
      exploreResources({
        featured: {
          video: lr.video(),
          reading: lr.documentResource(),
          episodes: [],
        },
      }),
    )
    renderWithProviders(<FeaturedSection />)
    expect(screen.queryByRole("list")).not.toBeInTheDocument()
  })

  test("gives the reading and episodes the full width without a video", () => {
    const reading = lr.documentResource()
    const episode = lr.podcastEpisode()
    mockUseExploreResources.mockReturnValue(
      exploreResources({
        featured: { video: undefined, reading, episodes: [episode] },
      }),
    )
    renderWithProviders(<FeaturedSection />)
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

  test("is hidden when it has nothing to show", () => {
    mockUseExploreResources.mockReturnValue(exploreResources())
    renderWithProviders(<FeaturedSection />)
    expect(
      screen.queryByRole("region", { name: "Featured" }),
    ).not.toBeInTheDocument()
  })

  test("shows placeholders, not nothing, while loading", () => {
    mockUseExploreResources.mockReturnValue(
      exploreResources({
        videosLoading: true,
        documentsLoading: true,
        episodesLoading: true,
      }),
    )
    renderWithProviders(<FeaturedSection />)
    expect(screen.getByRole("region", { name: "Featured" })).toBeInTheDocument()
    expect(skeletons().length).toBeGreaterThan(0)
    expect(screen.queryByRole("link")).not.toBeInTheDocument()
  })
})
